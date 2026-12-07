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
	collectBatchMatches,
	parseBatchJson,
	type PreparedBatchItem,
	type TranslationDirection,
} from '~/lib/gemini-prompt';
import {
	clearDailyExhausted,
	clearNoQuotaModels,
	extractRetryAfterMs,
	getDailyUsageSnapshot,
	getMsUntilPacificMidnight,
	getPersistedNoQuotaModels,
	markModelDailyExhausted,
	persistModelOutcome,
	recordModelSuccess,
} from '~/lib/quota';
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
	replyContext?: string;
	mode?: TranslationDirection;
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

export type ModelProbeStatus = 'ok' | 'no_quota' | 'rate_limited' | 'error';

export type ModelProbeResult = {
	status: ModelProbeStatus;
	message: string;
};

export type ScanProgress = {
	done: number;
	total: number;
	ok: number;
};

export const DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MODELS_KEY = '_cachedModels';
const MODELS_UPDATED_KEY = '_cachedModelsAt';
const MAX_MODEL_PAGES = 10;
const REQUEST_TIMEOUT_MS = 10_000;
const NORMAL_TIMEOUT_MS = 30_000;
const BATCH_FAST_TIMEOUT_MS = 18_000;
const BATCH_NORMAL_TIMEOUT_MS = 35_000;
const SPEED_TEST_SAMPLE = 'Hello! Everything works smoothly and fast.';

const RATE_LIMIT_COOLDOWN_MS = 65 * 1000;
const OVERLOADED_COOLDOWN_MS = 60 * 1000;
const ERROR_COOLDOWN_MS = 10 * 60 * 1000;
const TIMEOUT_COOLDOWN_MS = 60 * 1000;
const SCAN_CONCURRENCY = 2;

type ThinkingPreference = 'budget0' | 'levelMinimal' | 'none';
const thinkingPrefCache = new Map<string, ThinkingPreference>();
let inFlightModelRefresh: Promise<ModelInfo[]> | null = null;

function resolveThinkingConfigForModel(shortId: string): Record<string, unknown> | undefined {
	if (!settings.fastMode) return undefined;

	const pref = thinkingPrefCache.get(shortId);

	if (pref === 'none') return undefined;
	if (pref === 'budget0') return { thinkingBudget: 0 };
	if (pref === 'levelMinimal') return { thinkingLevel: 'MINIMAL' };

	return buildThinkingConfig(shortId, true);
}

function getAlternativeThinkingConfig(
	shortId: string,
	current: Record<string, unknown> | undefined,
): { pref: ThinkingPreference; config?: Record<string, unknown> } | null {
	if (!current) return null;

	if ('thinkingBudget' in current) {
		return { pref: 'levelMinimal', config: { thinkingLevel: 'MINIMAL' } };
	}

	if ('thinkingLevel' in current) {
		return { pref: 'budget0', config: { thinkingBudget: 0 } };
	}

	return { pref: 'none' };
}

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
		details?: { reason?: string; retryDelay?: string }[];
	};
};

type GenerateContentResponse = {
	candidates?: {
		finishReason?: string;
		content?: { parts?: { text?: string; thought?: boolean }[] };
	}[];
	promptFeedback?: {
		blockReason?: string;
	};
};

const SAFETY_BLOCK_REASONS = new Set([
	'SAFETY',
	'PROHIBITED_CONTENT',
	'BLOCKLIST',
	'SPII',
	'RECITATION',
]);

function extractSafetyBlockReason(data: GenerateContentResponse): string | null {
	const promptBlock = data.promptFeedback?.blockReason;

	if (promptBlock && promptBlock !== 'BLOCK_REASON_UNSPECIFIED') {
		return promptBlock;
	}

	const finishReason = data.candidates?.[0]?.finishReason;

	if (finishReason && SAFETY_BLOCK_REASONS.has(finishReason)) {
		return finishReason;
	}

	return null;
}

export function pickActiveTopModel(
	models: readonly ModelInfo[],
	disabledSet: ReadonlySet<string>,
	noQuotaSet: ReadonlySet<string>,
	dailyExhausted: ReadonlySet<string>,
	now = Date.now(),
): ModelInfo | undefined {
	const active = models.filter(
		(model) => !disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId),
	);

	if (!active.length) return undefined;

	const ready = active.find(
		(model) => !dailyExhausted.has(model.shortId) && !isModelOnCooldown(model.shortId, now),
	);

	if (ready) return ready;

	return [...active].sort(
		(a, b) => getModelCooldownUntil(a.shortId) - getModelCooldownUntil(b.shortId),
	)[0];
}

type GenerateContentOptions = {
	thinkingConfig?: Record<string, unknown>;
	responseMimeType?: string;
	timeoutMs?: number;
};

type ModelCallResult = { ok: true; text: string } | { ok: false; error: string };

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

export function resetTemporaryCooldowns(rawApiKey: string): void {
	const apiKey = cleanApiKey(rawApiKey);

	resetAllCooldowns();
	if (apiKey) {
		clearDailyExhausted(apiKey);
	}
}

type ParsedApiError = {
	detail: string;
	rawMessage: string;
	fatal: boolean;
	isNoQuota: boolean;
	isDailyLimit: boolean;
	isOverloaded: boolean;
	retryAfterMs?: number;
};

async function readApiError(res: Response): Promise<ParsedApiError> {
	const raw = (await res.text()).trim();
	let message = '';
	let status = '';
	let reason = '';
	let details: { reason?: string; retryDelay?: string }[] | undefined;

	if (raw) {
		try {
			const parsed = JSON.parse(raw) as GoogleErrorBody;

			message = parsed.error?.message?.trim() ?? '';
			status = parsed.error?.status?.trim() ?? '';
			details = parsed.error?.details;
			reason = details?.find((d) => typeof d.reason === 'string')?.reason ?? '';
		} catch {
			message = raw.slice(0, 140);
		}
	}

	const tag = reason || status;
	const prefix = tag ? `HTTP ${res.status} ${tag}` : `HTTP ${res.status}`;
	const detail = message ? `${prefix}: ${message}` : prefix;
	const lowered = detail.toLowerCase();
	const retryAfterMs = extractRetryAfterMs(details, message);

	const isNoQuota =
		(res.status === 429 || status === 'RESOURCE_EXHAUSTED') && /\blimit:\s*0\b/i.test(message);

	const isDailyLimit =
		!isNoQuota &&
		(res.status === 429 || status === 'RESOURCE_EXHAUSTED') &&
		(/per\s*day|requests_per_day|perday|daily/i.test(message) ||
			(retryAfterMs !== undefined && retryAfterMs >= 30 * 60 * 1000));

	const isOverloaded =
		res.status === 502 ||
		res.status === 503 ||
		res.status === 504 ||
		status === 'UNAVAILABLE' ||
		/high demand|overloaded|temporarily unavailable/i.test(message);

	const fatal =
		res.status === 401 ||
		res.status === 403 ||
		lowered.includes('api_key_invalid') ||
		lowered.includes('api key not valid') ||
		lowered.includes('user location is not supported') ||
		lowered.includes('permission_denied');

	return {
		detail,
		rawMessage: message,
		fatal,
		isNoQuota,
		isDailyLimit,
		isOverloaded,
		retryAfterMs,
	};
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
			? `pageSize=200&pageToken=${encodeURIComponent(pageToken)}`
			: 'pageSize=200';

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
		clearDailyExhausted(apiKey);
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
	} else if (settings.autoRefreshModels && stale && !inFlightModelRefresh) {
		inFlightModelRefresh = fetchAndFilterModels(apiKey)
			.catch(() => [])
			.finally(() => {
				inFlightModelRefresh = null;
			});
	}

	if (!pool.length) {
		throw new Error('No suitable Gemini models left after filtering.');
	}

	const disabledSet = new Set(settings.disabledModels ?? []);
	const noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
	const dailyExhausted = getDailyUsageSnapshot(apiKey).exhausted;

	// Hydrate daily exhausted cooldowns until Pacific midnight if not already set.
	if (dailyExhausted.size > 0) {
		const untilMidnightMs = getMsUntilPacificMidnight();

		for (const id of dailyExhausted) {
			if (!isModelOnCooldown(id)) {
				setModelCooldown(id, untilMidnightMs);
			}
		}
	}

	// Keep strict speed/quality rank order (Flash-latest > Flash > Flash-Lite > Pro > Gemma)
	// while excluding disabled and confirmed zero-quota models.
	const enabled = pool.filter(
		(model) => !disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId),
	);

	if (!enabled.length) {
		const anyNotDisabled = pool.some((model) => !disabledSet.has(model.shortId));

		if (!anyNotDisabled) {
			throw new Error(messages.ALL_MODELS_DISABLED);
		}

		throw new Error(messages.ALL_MODELS_NO_QUOTA);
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
	const generationConfig: Record<string, unknown> = { temperature: 0.2 };

	if (options?.thinkingConfig) {
		generationConfig.thinkingConfig = options.thinkingConfig;
	}

	if (options?.responseMimeType) {
		generationConfig.responseMimeType = options.responseMimeType;
	}

	const timeoutMs = options?.timeoutMs ?? (settings.fastMode ? REQUEST_TIMEOUT_MS : NORMAL_TIMEOUT_MS);

	return fetchWithTimeout(
		`${apiBase}/models/${encodeURIComponent(shortId)}:generateContent`,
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

function applyQuotaErrorState(apiKey: string, shortId: string, err: ParsedApiError): void {
	if (err.isNoQuota) {
		persistModelOutcome(apiKey, shortId, 'no_quota');
		return;
	}

	if (err.isDailyLimit) {
		markModelDailyExhausted(apiKey, shortId);
		setModelCooldown(shortId, err.retryAfterMs ?? getMsUntilPacificMidnight());
		return;
	}

	if (err.isOverloaded) {
		setModelCooldown(shortId, Math.max(45_000, err.retryAfterMs ?? OVERLOADED_COOLDOWN_MS));
		return;
	}

	setModelCooldown(shortId, Math.max(15_000, err.retryAfterMs ?? RATE_LIMIT_COOLDOWN_MS));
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
	const thinkingConfig = resolveThinkingConfigForModel(shortId);

	let res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
		thinkingConfig,
		responseMimeType,
		timeoutMs,
	});

	if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
		const err = await readApiError(res);

		applyQuotaErrorState(apiKey, shortId, err);

		return { ok: false, error: `${shortId}: ${err.detail}` };
	}

	if (!res.ok) {
		let err = await readApiError(res);

		// If thinkingConfig format (thinkingBudget vs thinkingLevel) was rejected, switch to the
		// opposite fast format first and cache it so we never fall back to slow default thinking.
		if (res.status === 400 && thinkingConfig && isThinkingConfigError(err.detail)) {
			const alt = getAlternativeThinkingConfig(shortId, thinkingConfig);

			if (alt?.config) {
				res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
					thinkingConfig: alt.config,
					responseMimeType,
					timeoutMs,
				});

				if (res.ok) {
					thinkingPrefCache.set(shortId, alt.pref);
				} else if (
					res.status === 429 ||
					res.status === 502 ||
					res.status === 503 ||
					res.status === 504
				) {
					const retryErr = await readApiError(res);

					applyQuotaErrorState(apiKey, shortId, retryErr);

					return { ok: false, error: `${shortId}: ${retryErr.detail}` };
				} else {
					err = await readApiError(res);
				}
			}
		}

		const shouldRetryPlain =
			!res.ok &&
			res.status === 400 &&
			(responseMimeType
				? isGenerationConfigFallbackError(err.detail)
				: Boolean(thinkingConfig) && isThinkingConfigError(err.detail));

		if (shouldRetryPlain) {
			if (thinkingConfig && isThinkingConfigError(err.detail)) {
				thinkingPrefCache.set(shortId, 'none');
			}

			res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, { timeoutMs });

			if (
				res.status === 429 ||
				res.status === 502 ||
				res.status === 503 ||
				res.status === 504
			) {
				const retryErr = await readApiError(res);

				applyQuotaErrorState(apiKey, shortId, retryErr);

				return { ok: false, error: `${shortId}: ${retryErr.detail}` };
			}

			if (!res.ok) {
				err = await readApiError(res);
			}
		}

		if (!res.ok) {
			if (err.fatal) {
				throw new FatalApiError(err.detail);
			}

			setModelCooldown(shortId, ERROR_COOLDOWN_MS);

			return { ok: false, error: `${shortId}: ${err.detail}` };
		}
	}

	const data = (await res.json()) as GenerateContentResponse;
	const text = extractResponseText(data);

	if (!text) {
		const blockReason = extractSafetyBlockReason(data);

		if (blockReason) {
			throw new FatalApiError(`Blocked by Gemini safety filter (${blockReason})`);
		}

		const finishReason = data.candidates?.[0]?.finishReason;

		return {
			ok: false,
			error: finishReason
				? `${shortId}: empty response (${finishReason})`
				: `${shortId}: empty response`,
		};
	}

	recordModelSuccess(apiKey, shortId);

	return { ok: true, text };
}

function buildProbeGenerationConfig(
	thinkingConfig?: Record<string, unknown>,
): Record<string, unknown> {
	if (!thinkingConfig) {
		return { maxOutputTokens: 16, temperature: 0 };
	}

	const budget =
		typeof thinkingConfig.thinkingBudget === 'number' ? thinkingConfig.thinkingBudget : 0;
	const maxOutputTokens =
		budget > 0 ? budget + 16 : 'thinkingLevel' in thinkingConfig ? 64 : 16;

	return {
		maxOutputTokens,
		temperature: 0,
		thinkingConfig,
	};
}

export async function testModel(rawApiKey: string, shortId: string): Promise<ModelProbeResult> {
	const apiKey = cleanApiKey(rawApiKey);
	const apiBase = getApiBase();
	const endpoint = `${apiBase}/models/${encodeURIComponent(shortId)}:generateContent`;
	const sendProbe = (thinkingConfig?: Record<string, unknown>) =>
		fetchWithTimeout(
			endpoint,
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'x-goog-api-key': apiKey,
				},
				body: JSON.stringify({
					contents: [{ parts: [{ text: 'OK' }] }],
					generationConfig: buildProbeGenerationConfig(thinkingConfig),
				}),
			},
			12_000,
		);

	try {
		const thinkingConfig = resolveThinkingConfigForModel(shortId);
		let res = await sendProbe(thinkingConfig);
		let err: ParsedApiError | undefined;

		if (!res.ok && res.status === 400 && thinkingConfig) {
			err = await readApiError(res);

			if (isThinkingConfigError(err.detail)) {
				const alt = getAlternativeThinkingConfig(shortId, thinkingConfig);

				if (alt?.config) {
					res = await sendProbe(alt.config);
					err = undefined;

					if (res.ok) {
						thinkingPrefCache.set(shortId, alt.pref);
					} else if (res.status === 400) {
						err = await readApiError(res);
					}
				}

				if (!res.ok && res.status === 400 && err && isThinkingConfigError(err.detail)) {
					thinkingPrefCache.set(shortId, 'none');
					res = await sendProbe(undefined);
					err = undefined;
				}
			}
		}

		if (res.ok) {
			clearModelCooldown(shortId);
			recordModelSuccess(apiKey, shortId);

			return { status: 'ok', message: 'OK' };
		}

		const finalErr = err ?? (await readApiError(res));

		if (finalErr.isNoQuota) {
			persistModelOutcome(apiKey, shortId, 'no_quota');

			return { status: 'no_quota', message: finalErr.detail };
		}

		if (res.status === 429 || finalErr.isOverloaded) {
			applyQuotaErrorState(apiKey, shortId, finalErr);

			return { status: 'rate_limited', message: finalErr.detail };
		}

		setModelCooldown(shortId, ERROR_COOLDOWN_MS);

		return { status: 'error', message: finalErr.detail };
	} catch (error) {
		return {
			status: 'error',
			message: error instanceof Error ? error.message : String(error),
		};
	}
}

export async function scanWorkingModels(
	rawApiKey: string,
	models: readonly ModelInfo[],
	onProgress?: (progress: ScanProgress) => void,
	isCancelled?: () => boolean,
): Promise<ScanProgress> {
	const apiKey = cleanApiKey(rawApiKey);

	if (!apiKey || !models.length) {
		return { done: 0, total: 0, ok: 0 };
	}

	clearNoQuotaModels(apiKey);
	resetAllCooldowns();
	clearDailyExhausted(apiKey);

	let nextIndex = 0;
	let done = 0;
	let ok = 0;
	const total = models.length;

	onProgress?.({ done: 0, total, ok: 0 });

	const worker = async () => {
		while (nextIndex < total && !isCancelled?.()) {
			const target = models[nextIndex++];
			const res = await testModel(apiKey, target.shortId);

			if (isCancelled?.()) return;

			if (res.status === 'ok') ok += 1;
			done += 1;
			onProgress?.({ done, total, ok });
		}
	};

	const workers = Math.min(SCAN_CONCURRENCY, total);

	await Promise.all(Array.from({ length: workers }, () => worker()));

	return { done, total, ok };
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
		replyContext: options?.replyContext,
		mode: options?.mode,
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
	const pendingChunks: { items: PreparedBatchItem[]; isRetry: boolean }[] = chunkBatchItems(
		uncached,
	).map((items) => ({ items, isRetry: false }));
	let lastUsedModel: string | undefined;

	while (pendingChunks.length > 0) {
		const current = pendingChunks.shift();

		if (!current) break;

		const { items: chunk, isRetry } = current;
		const prompt = buildBatchTranslationPrompt({
			customPrompt,
			targetLang,
			chunk,
			rawGlossary,
		});

		let pool: ModelInfo[];

		try {
			pool = await getAvailableModelPool(apiKey);
		} catch (error) {
			if (isRetry && translations.size > 0 && !(error instanceof FatalApiError)) {
				logger.warn(
					`Partial batch retry skipped ${chunk.length} item(s): ${
						error instanceof Error ? error.message : String(error)
					}`,
				);
				continue;
			}

			throw error;
		}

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
				const { matched, missing } = collectBatchMatches(chunk, parsed);
				const chunkMap = new Map<string, TranslationResult>();

				for (const { item, rawTranslated } of matched) {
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

				if (!isRetry && missing.length > 0) {
					pendingChunks.unshift({ items: missing, isRetry: true });
				}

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
					if (isRetry && translations.size > 0) {
						break;
					}

					throw new Error(`Network error: ${lastError}`);
				}
			}
		}

		if (!chunkDone) {
			if (isRetry && translations.size > 0) {
				logger.warn(`Partial batch retry skipped ${chunk.length} item(s): ${lastError}`);
				continue;
			}

			throw new Error(`Batch translation failed. Last error: ${lastError}`);
		}
	}

	return { translations, usedModel: lastUsedModel };
}
