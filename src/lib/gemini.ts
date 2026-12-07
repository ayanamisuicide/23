import { storage } from '@unbound-app/api';
import { messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import {
	clearModelCooldown,
	clearTranslationCache,
	getCachedTranslation,
	getCacheSize,
	getModelCooldownSeconds,
	getModelCooldownUntil,
	isModelOnCooldown,
	resetAllCooldowns,
	setCachedTranslation,
	setModelCooldown,
} from '~/lib/gemini-cache';
import {
	buildThinkingConfig,
	cleanApiKey,
	filterRawGeminiModels,
	getModelTier,
	rankModels,
	type ModelInfo,
	type ModelTier,
	type RawModel,
} from '~/lib/gemini-models';
import {
	buildBatchTranslationPrompt,
	buildGlossaryRules,
	buildSingleTranslationPrompt,
	buildTranslationCacheKey,
	chunkBatchItems,
	parseBatchJson,
	type PreparedBatchItem,
} from '~/lib/gemini-prompt';
import { recordBatchTranslationStat, recordTranslationStat } from '~/lib/stats';
import {
	isAlreadyInTargetScript,
	protectDiscordTokens,
	restoreDiscordTokens,
} from '~/lib/text-guard';

export {
	cleanApiKey,
	clearTranslationCache,
	getCacheSize,
	getModelCooldownSeconds,
	getModelTier,
	rankModels,
	type ModelInfo,
	type ModelTier,
};

export type TranslationResult = {
	translated: string;
	usedModel: string;
	targetLang: string;
	latencyMs: number;
	cached?: boolean;
};

export type TranslateOptions = {
	bypassCache?: boolean;
	targetLang?: string;
	disableTwoWay?: boolean;
	contextLines?: readonly string[];
	skipStats?: boolean;
};

export type BatchInputItem = {
	id: string;
	text: string;
};

export type BatchTranslateOptions = {
	targetLang?: string;
	onModelAttempt?: (modelShortId: string, attemptIndex: number) => void;
	onChunkTranslated?: (chunk: Map<string, TranslationResult>) => void;
};

export type BatchTranslationResult = {
	translations: Map<string, TranslationResult>;
	usedModel?: string;
};

export const DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MODELS_KEY = '_cachedModels';
const MODELS_UPDATED_KEY = '_cachedModelsAt';
const MAX_MODEL_PAGES = 5;
const REQUEST_TIMEOUT_MS = 10_000;
const NORMAL_TIMEOUT_MS = 30_000;
const BATCH_FAST_TIMEOUT_MS = 18_000;
const BATCH_NORMAL_TIMEOUT_MS = 35_000;
const SPEED_TEST_SAMPLE = 'Hello! Everything works smoothly and fast.';

const DAILY_COOLDOWN_MS = 30 * 60 * 1000;
const RATE_LIMIT_COOLDOWN_MS = 65 * 1000;
const ERROR_COOLDOWN_MS = 10 * 60 * 1000;
const TIMEOUT_COOLDOWN_MS = 60 * 1000;

class FatalApiError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'FatalApiError';
	}
}

type GoogleErrorBody = {
	error?: {
		code?: number;
		message?: string;
		status?: string;
		details?: { reason?: string }[];
	};
};

type GenerateContentResponse = {
	candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
};

type GenerateContentOptions = {
	thinkingConfig?: Record<string, unknown>;
	responseMimeType?: string;
	timeoutMs?: number;
};

type ModelCallResult =
	| { ok: true; text: string }
	| { ok: false; error: string };

function getBucket() {
	return storage.getBucket();
}

export function getApiBase(): string {
	const custom = (settings.apiBaseUrl ?? '').trim().replace(/\/+$/, '');

	return custom || DEFAULT_API_BASE;
}

export function getCachedModels(): ModelInfo[] {
	const raw = getBucket().get<string>(MODELS_KEY, '[]');

	try {
		const parsed: unknown = JSON.parse(raw);

		if (!Array.isArray(parsed)) return [];

		const valid = parsed.filter(
			(item): item is Omit<ModelInfo, 'tier'> =>
				typeof item === 'object' &&
				item !== null &&
				typeof (item as ModelInfo).shortId === 'string' &&
				typeof (item as ModelInfo).name === 'string',
		);

		return rankModels(
			valid.map((item) => ({
				name: item.name,
				shortId: item.shortId,
				displayName: item.displayName || item.shortId,
			})),
		);
	} catch {
		return [];
	}
}

function saveCachedModels(models: ModelInfo[]): void {
	const bucket = getBucket();

	bucket.set(MODELS_KEY, JSON.stringify(models));
	bucket.set(MODELS_UPDATED_KEY, Date.now());
}

async function readApiError(res: Response): Promise<{ detail: string; fatal: boolean }> {
	const raw = (await res.text()).trim();
	let message = '';
	let status = '';
	let reason = '';

	if (raw) {
		try {
			const parsed = JSON.parse(raw) as GoogleErrorBody;

			message = parsed.error?.message?.trim() ?? '';
			status = parsed.error?.status?.trim() ?? '';
			reason = parsed.error?.details?.find((d) => typeof d.reason === 'string')?.reason ?? '';
		} catch {
			message = raw.slice(0, 140);
		}
	}

	const tag = reason || status;
	const prefix = tag ? `HTTP ${res.status} ${tag}` : `HTTP ${res.status}`;
	const detail = message ? `${prefix}: ${message}` : prefix;
	const lowered = detail.toLowerCase();
	const fatal =
		res.status === 401 ||
		res.status === 403 ||
		lowered.includes('api_key_invalid') ||
		lowered.includes('api key not valid') ||
		lowered.includes('user location is not supported') ||
		lowered.includes('permission_denied');

	return { detail, fatal };
}

async function fetchWithTimeout(
	url: string,
	init: RequestInit,
	timeoutMs: number,
): Promise<Response> {
	if (typeof AbortController === 'undefined') {
		return fetch(url, init);
	}

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);

	try {
		return await fetch(url, { ...init, signal: controller.signal });
	} finally {
		clearTimeout(timer);
	}
}

function isAbortError(error: unknown): boolean {
	return (
		error instanceof Error &&
		(error.name === 'AbortError' || error.message.toLowerCase().includes('abort'))
	);
}

function isThinkingConfigError(detail: string): boolean {
	const lowered = detail.toLowerCase();

	return (
		lowered.includes('thinking') &&
		(lowered.includes('budget') ||
			lowered.includes('level') ||
			lowered.includes('config') ||
			lowered.includes('not supported') ||
			lowered.includes('invalid'))
	);
}

function isGenerationConfigFallbackError(detail: string): boolean {
	if (isThinkingConfigError(detail)) return true;

	const lowered = detail.toLowerCase();

	return (
		lowered.includes('responsemimetype') ||
		lowered.includes('response_mime_type') ||
		lowered.includes('json mode') ||
		lowered.includes('mime')
	);
}

export async function fetchAndFilterModels(
	rawApiKey: string,
	options?: { resetCooldowns?: boolean },
): Promise<ModelInfo[]> {
	const apiKey = cleanApiKey(rawApiKey);
	const apiBase = getApiBase();
	const rawModels: RawModel[] = [];
	let pageToken: string | undefined;

	for (let page = 0; page < MAX_MODEL_PAGES; page++) {
		const query = pageToken
			? `pageSize=100&pageToken=${encodeURIComponent(pageToken)}`
			: 'pageSize=100';

		const res = await fetchWithTimeout(
			`${apiBase}/models?${query}`,
			{
				headers: { 'x-goog-api-key': apiKey },
			},
			15_000,
		);

		if (!res.ok) {
			const { detail } = await readApiError(res);

			throw new Error(`Failed to fetch models (${detail})`);
		}

		const data = (await res.json()) as {
			models?: RawModel[];
			nextPageToken?: string;
		};

		if (Array.isArray(data.models)) {
			rawModels.push(...data.models);
		}

		if (!data.nextPageToken) break;

		pageToken = data.nextPageToken;
	}

	const ranked = filterRawGeminiModels(rawModels);

	if (options?.resetCooldowns) {
		resetAllCooldowns();
	}

	saveCachedModels(ranked);

	return ranked;
}

async function getAvailableModelPool(apiKey: string): Promise<ModelInfo[]> {
	let pool = getCachedModels();
	const updatedAt = getBucket().get<number>(MODELS_UPDATED_KEY, 0);
	const stale = Date.now() - updatedAt > CACHE_TTL_MS;

	if (!pool.length) {
		pool = await fetchAndFilterModels(apiKey);
	} else if (settings.autoRefreshModels && stale) {
		void fetchAndFilterModels(apiKey).catch(() => undefined);
	}

	if (!pool.length) {
		throw new Error('No suitable Gemini models left after filtering.');
	}

	const disabledSet = new Set(settings.disabledModels ?? []);
	const enabled = pool.filter((model) => !disabledSet.has(model.shortId));

	if (!enabled.length) {
		throw new Error(messages.ALL_MODELS_DISABLED);
	}

	const now = Date.now();
	const ready = enabled.filter((model) => !isModelOnCooldown(model.shortId, now));

	if (!ready.length) {
		const earliest = [...enabled].sort(
			(a, b) => getModelCooldownUntil(a.shortId) - getModelCooldownUntil(b.shortId),
		)[0];

		clearModelCooldown(earliest.shortId);

		return [earliest];
	}

	return ready;
}

async function requestGenerateContent(
	apiBase: string,
	apiKey: string,
	shortId: string,
	prompt: string,
	options?: GenerateContentOptions,
): Promise<Response> {
	const generationConfig: Record<string, unknown> = { temperature: 0.15 };

	if (options?.thinkingConfig) {
		generationConfig.thinkingConfig = options.thinkingConfig;
	}

	if (options?.responseMimeType) {
		generationConfig.responseMimeType = options.responseMimeType;
	}

	const timeoutMs = options?.timeoutMs ?? (settings.fastMode ? REQUEST_TIMEOUT_MS : NORMAL_TIMEOUT_MS);

	return fetchWithTimeout(
		`${apiBase}/models/${shortId}:generateContent`,
		{
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-goog-api-key': apiKey,
			},
			body: JSON.stringify({
				contents: [{ parts: [{ text: prompt }] }],
				generationConfig,
			}),
		},
		timeoutMs,
	);
}

function extractResponseText(data: GenerateContentResponse): string {
	const parts = data.candidates?.[0]?.content?.parts ?? [];

	return parts
		.filter((part) => !part.thought)
		.map((part) => part.text ?? '')
		.join('')
		.trim();
}

async function handleQuotaCooldown(res: Response, shortId: string): Promise<string> {
	const errBody = (await res.text()).toLowerCase();
	const isDaily = errBody.includes('perday') || errBody.includes('daily');

	setModelCooldown(shortId, isDaily ? DAILY_COOLDOWN_MS : RATE_LIMIT_COOLDOWN_MS);

	return `Quota exceeded for ${shortId} (${res.status})`;
}

async function callModelForText(params: {
	apiBase: string;
	apiKey: string;
	shortId: string;
	prompt: string;
	responseMimeType?: string;
	timeoutMs?: number;
}): Promise<ModelCallResult> {
	const { apiBase, apiKey, shortId, prompt, responseMimeType, timeoutMs } = params;
	const thinkingConfig = buildThinkingConfig(shortId, Boolean(settings.fastMode));

	let res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
		thinkingConfig,
		responseMimeType,
		timeoutMs,
	});

	if (res.status === 429 || res.status === 503) {
		return { ok: false, error: await handleQuotaCooldown(res, shortId) };
	}

	if (!res.ok) {
		let { detail, fatal } = await readApiError(res);
		const shouldRetryPlain =
			res.status === 400 &&
			(responseMimeType
				? isGenerationConfigFallbackError(detail)
				: Boolean(thinkingConfig) && isThinkingConfigError(detail));

		if (shouldRetryPlain) {
			res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, { timeoutMs });

			if (res.status === 429 || res.status === 503) {
				return { ok: false, error: await handleQuotaCooldown(res, shortId) };
			}

			if (!res.ok) {
				({ detail, fatal } = await readApiError(res));
			}
		}

		if (!res.ok) {
			if (fatal) {
				throw new FatalApiError(detail);
			}

			setModelCooldown(shortId, ERROR_COOLDOWN_MS);

			return { ok: false, error: `${shortId}: ${detail}` };
		}
	}

	const data = (await res.json()) as GenerateContentResponse;
	const text = extractResponseText(data);

	if (!text) {
		return { ok: false, error: `${shortId}: empty response` };
	}

	return { ok: true, text };
}

function resolveTargetLang(text: string, options?: TranslateOptions): string {
	const explicit = options?.targetLang?.trim();

	if (explicit) return explicit;

	const primary = (settings.targetLang ?? '').trim() || 'Russian';

	if (!options?.disableTwoWay && settings.smartTwoWay) {
		const secondary = (settings.secondaryLang ?? '').trim() || 'English';

		if (
			secondary.toLowerCase() !== primary.toLowerCase() &&
			isAlreadyInTargetScript(text, primary)
		) {
			return secondary;
		}
	}

	return primary;
}

export async function translateWithAutoQuota(
	text: string,
	options?: TranslateOptions,
): Promise<TranslationResult> {
	const apiKey = cleanApiKey(settings.apiKey ?? '');

	if (!apiKey) {
		throw new Error('Gemini API Key is not set in plugin settings.');
	}

	const protectedText = protectDiscordTokens(text);

	if (!protectedText.hasTranslatable) {
		throw new Error(messages.NOTHING_TO_TRANSLATE);
	}

	const customPrompt = settings.customPrompt ?? '';
	const targetLang = resolveTargetLang(text, options);
	const glossaryBlock = buildGlossaryRules(settings.glossary ?? '', text);
	const { prompt, contextBlock } = buildSingleTranslationPrompt({
		customPrompt,
		targetLang,
		masked: protectedText.masked,
		hasPlaceholders: protectedText.tokens.length > 0,
		glossaryBlock,
		contextLines: options?.contextLines,
	});
	const cacheKey = buildTranslationCacheKey(
		targetLang,
		customPrompt,
		glossaryBlock,
		contextBlock,
		text,
	);

	if (!options?.bypassCache) {
		const cached = getCachedTranslation(cacheKey);

		if (cached) {
			if (!options?.skipStats) {
				recordTranslationStat(cached.usedModel, 0, true);
			}

			return { ...cached, latencyMs: 0, cached: true };
		}
	}

	const apiBase = getApiBase();
	const pool = await getAvailableModelPool(apiKey);
	const startedAt = Date.now();

	let lastError = 'Translation failed';
	let networkFailures = 0;

	for (const model of pool) {
		try {
			const call = await callModelForText({
				apiBase,
				apiKey,
				shortId: model.shortId,
				prompt,
			});

			if (!call.ok) {
				lastError = call.error;
				continue;
			}

			const translated = restoreDiscordTokens(call.text, protectedText.tokens);
			const latencyMs = Math.max(1, Date.now() - startedAt);
			const entry = { translated, usedModel: model.shortId, targetLang };

			setCachedTranslation(cacheKey, entry);

			if (!options?.skipStats) {
				recordTranslationStat(model.shortId, latencyMs, false);
			}

			return { ...entry, latencyMs, cached: false };
		} catch (error) {
			if (error instanceof FatalApiError) {
				throw error;
			}

			if (isAbortError(error)) {
				setModelCooldown(model.shortId, TIMEOUT_COOLDOWN_MS);
				lastError = `${model.shortId}: timeout`;
				continue;
			}

			lastError = error instanceof Error ? error.message : String(error);
			networkFailures += 1;

			if (networkFailures >= 2) {
				throw new Error(`Network error: ${lastError}`);
			}
		}
	}

	throw new Error(`All enabled models failed or hit quota. Last error: ${lastError}`);
}

export async function runSpeedTest(): Promise<TranslationResult> {
	return translateWithAutoQuota(SPEED_TEST_SAMPLE, {
		bypassCache: true,
		disableTwoWay: true,
		skipStats: true,
	});
}

export async function translateBatchWithAutoQuota(
	items: readonly BatchInputItem[],
	options?: BatchTranslateOptions,
): Promise<BatchTranslationResult> {
	const apiKey = cleanApiKey(settings.apiKey ?? '');

	if (!apiKey) {
		throw new Error('Gemini API Key is not set in plugin settings.');
	}

	const customPrompt = settings.customPrompt ?? '';
	const rawGlossary = settings.glossary ?? '';
	const targetLang = options?.targetLang?.trim() || (settings.targetLang ?? '').trim() || 'Russian';
	const translations = new Map<string, TranslationResult>();
	const cachedChunk = new Map<string, TranslationResult>();
	const uncached: PreparedBatchItem[] = [];
	let cachedCount = 0;

	for (const item of items) {
		const protectedText = protectDiscordTokens(item.text);

		if (!protectedText.hasTranslatable) continue;

		const itemGlossary = buildGlossaryRules(rawGlossary, item.text);
		const cacheKey = buildTranslationCacheKey(targetLang, customPrompt, itemGlossary, '', item.text);
		const cached = getCachedTranslation(cacheKey);

		if (cached) {
			const res: TranslationResult = { ...cached, latencyMs: 0, cached: true };

			translations.set(item.id, res);
			cachedChunk.set(item.id, res);
			cachedCount += 1;
			continue;
		}

		uncached.push({
			id: item.id,
			text: item.text,
			cacheKey,
			masked: protectedText.masked,
			tokens: protectedText.tokens,
		});
	}

	if (cachedChunk.size > 0) {
		options?.onChunkTranslated?.(cachedChunk);
		recordBatchTranslationStat('', 0, 0, cachedCount);
	}

	if (!uncached.length) {
		return { translations };
	}

	const apiBase = getApiBase();
	const timeoutMs = settings.fastMode ? BATCH_FAST_TIMEOUT_MS : BATCH_NORMAL_TIMEOUT_MS;
	const chunks = chunkBatchItems(uncached);
	let lastUsedModel: string | undefined;

	for (const chunk of chunks) {
		const prompt = buildBatchTranslationPrompt({
			customPrompt,
			targetLang,
			chunk,
			rawGlossary,
		});
		const pool = await getAvailableModelPool(apiKey);
		const startedAt = Date.now();
		let lastError = 'Batch translation failed';
		let networkFailures = 0;
		let attemptIndex = 0;
		let chunkDone = false;

		for (const model of pool) {
			try {
				options?.onModelAttempt?.(model.shortId, attemptIndex);
				attemptIndex += 1;

				const call = await callModelForText({
					apiBase,
					apiKey,
					shortId: model.shortId,
					prompt,
					responseMimeType: 'application/json',
					timeoutMs,
				});

				if (!call.ok) {
					lastError = call.error;
					continue;
				}

				const parsed = parseBatchJson(call.text);

				if (!parsed) {
					lastError = `${model.shortId}: invalid batch JSON`;
					continue;
				}

				const latencyMs = Math.max(1, Date.now() - startedAt);
				const chunkMap = new Map<string, TranslationResult>();

				for (let i = 0; i < chunk.length; i++) {
					const rawTranslated = parsed[String(i)];

					if (!rawTranslated) continue;

					const item = chunk[i];
					const translated = restoreDiscordTokens(rawTranslated, item.tokens);
					const entry = { translated, usedModel: model.shortId, targetLang };

					setCachedTranslation(item.cacheKey, entry);

					const result: TranslationResult = { ...entry, latencyMs, cached: false };

					translations.set(item.id, result);
					chunkMap.set(item.id, result);
				}

				if (chunkMap.size === 0) {
					lastError = `${model.shortId}: batch JSON missing expected keys`;
					continue;
				}

				lastUsedModel = model.shortId;
				recordBatchTranslationStat(model.shortId, latencyMs, chunkMap.size, 0);
				options?.onChunkTranslated?.(chunkMap);
				chunkDone = true;
				break;
			} catch (error) {
				if (error instanceof FatalApiError) {
					throw error;
				}

				if (isAbortError(error)) {
					setModelCooldown(model.shortId, TIMEOUT_COOLDOWN_MS);
					lastError = `${model.shortId}: timeout`;
					continue;
				}

				lastError = error instanceof Error ? error.message : String(error);
				networkFailures += 1;

				if (networkFailures >= 2) {
					throw new Error(`Network error: ${lastError}`);
				}
			}
		}

		if (!chunkDone) {
			throw new Error(`Batch translation failed. Last error: ${lastError}`);
		}
	}

	return { translations, usedModel: lastUsedModel };
}
