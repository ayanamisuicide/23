import { storage } from '@unbound-app/api';
import { messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { recordBatchTranslationStat, recordTranslationStat } from '~/lib/stats';
import {
	isAlreadyInTargetScript,
	protectDiscordTokens,
	restoreDiscordTokens,
} from '~/lib/text-guard';

export type ModelTier = 'ultra' | 'pro' | 'thinking' | 'flash' | 'lite' | 'nano' | 'other';

export type ModelInfo = {
	name: string;
	shortId: string;
	displayName: string;
	tier: ModelTier;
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
const BATCH_FAST_TIMEOUT_MS = 18_000;
const BATCH_NORMAL_TIMEOUT_MS = 35_000;
const BATCH_MAX_ITEMS = 20;
const BATCH_MAX_CHARS = 4500;
const MAX_TRANSLATION_CACHE = 120;
const SPEED_TEST_SAMPLE = 'Hello! Everything works smoothly and fast.';

const BLOCKED_VARIANT_TOKENS = [
	'image',
	'imagen',
	'tts',
	'audio',
	'live',
	'veo',
	'embedding',
	'robotics',
	'computer-use',
	'aqa',
	'hydrogen',
];

type AllowedSlot = {
	key: string;
	preferLatest?: boolean;
	match: (id: string) => boolean;
};

// Ordered strictly from strongest to weakest as requested.
const ALLOWED_MODEL_SLOTS: readonly AllowedSlot[] = [
	{
		key: '3.8-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-3\.8-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: 'flash-latest',
		preferLatest: true,
		match: (id) => id === 'gemini-flash-latest',
	},
	{
		key: '3.7-latest',
		preferLatest: true,
		match: (id) =>
			!id.includes('lite') &&
			!id.includes('pro') &&
			(/^gemini-3\.7-(?:flash-)?(?:latest|preview|exp)(?:-[\w-]+)?$/.test(id) ||
				id === 'gemini-3.7-flash'),
	},
	{
		key: 'flash-lite-latest',
		preferLatest: true,
		match: (id) => id === 'gemini-flash-lite-latest',
	},
	{
		key: '3.6-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-3\.6-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '3.5-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-3\.5-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '3.5-flash-lite',
		match: (id) =>
			/^gemini-3\.5-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '3.1-flash-lite',
		match: (id) =>
			/^gemini-3\.1-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '2.5-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-2\.5-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '2.5-flash-lite',
		match: (id) =>
			/^gemini-2\.5-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
];

const cooldownMap: Record<string, number> = {};
const translationCache = new Map<string, Omit<TranslationResult, 'latencyMs' | 'cached'>>();

export function getCacheSize(): number {
	return translationCache.size;
}

export function clearTranslationCache(): void {
	translationCache.clear();
}

function getCachedTranslation(
	key: string,
): Omit<TranslationResult, 'latencyMs' | 'cached'> | undefined {
	const hit = translationCache.get(key);

	if (!hit) return undefined;

	// Refresh LRU recency.
	translationCache.delete(key);
	translationCache.set(key, hit);

	return hit;
}

function setCachedTranslation(
	key: string,
	value: Omit<TranslationResult, 'latencyMs' | 'cached'>,
): void {
	if (translationCache.has(key)) {
		translationCache.delete(key);
	} else if (translationCache.size >= MAX_TRANSLATION_CACHE) {
		const oldestKey = translationCache.keys().next().value;

		if (oldestKey !== undefined) {
			translationCache.delete(oldestKey);
		}
	}

	translationCache.set(key, value);
}

function getBucket() {
	return storage.getBucket();
}

export function cleanApiKey(raw: string): string {
	return raw.trim().replace(/^["']+|["']+$/g, '');
}

export function getApiBase(): string {
	const custom = settings.apiBaseUrl.trim().replace(/\/+$/, '');

	return custom || DEFAULT_API_BASE;
}

export function getModelTier(shortId: string): ModelTier {
	const id = shortId.toLowerCase();

	if (id.includes('ultra')) return 'ultra';
	if (id.includes('pro')) return 'pro';
	if (id.includes('thinking')) return 'thinking';
	if (id.includes('flash-lite') || id.includes('flash-8b') || id.includes('-lite')) return 'lite';
	if (id.includes('flash')) return 'flash';
	if (id.includes('nano') || id.includes('mini')) return 'nano';

	return 'other';
}

function isCleanTextModel(shortId: string): boolean {
	const id = shortId.toLowerCase();

	return !BLOCKED_VARIANT_TOKENS.some((token) => id.includes(token));
}

function extractVersion(shortId: string): number | null {
	const match = shortId.toLowerCase().match(/gemini-(\d+)(?:\.(\d+))?/);

	if (!match) return null;

	return Number.parseFloat(`${match[1]}.${match[2] ?? '0'}`);
}

function extractSnapshotBonus(shortId: string): number {
	const id = shortId.toLowerCase();
	const monthYear = id.match(/-(\d{2})-(\d{4})$/);

	if (monthYear) {
		return (Number(monthYear[2]) * 100 + Number(monthYear[1])) / 1_000_000;
	}

	const monthDay = id.match(/-(\d{2})-(\d{2})$/);

	if (monthDay) {
		return (Number(monthDay[1]) * 100 + Number(monthDay[2])) / 100_000;
	}

	const rev = id.match(/-(\d{3})$/);

	if (rev) {
		return Number(rev[1]) / 10_000;
	}

	return 0;
}

function scoreCandidateInSlot(shortId: string, preferLatest = false): number {
	const id = shortId.toLowerCase();
	const isPreview = id.includes('preview');
	const isExp = id.includes('exp');
	const isLatest = id.includes('latest');
	const hasDateOrRev = /-(?:\d{2}-\d{2}|\d{2}-\d{4}|\d{4}|\d{3})$/.test(id);

	let score = 0;

	if (preferLatest && isLatest) score = 20;
	else if (!isPreview && !isExp && !hasDateOrRev && !isLatest) score = 15;
	else if (isLatest) score = 12;
	else if (!isPreview && !isExp) score = 10;
	else if (isPreview) score = 5;
	else score = 1;

	return score + extractSnapshotBonus(id);
}

export function rankModels(models: readonly Omit<ModelInfo, 'tier'>[]): ModelInfo[] {
	const clean = models.filter((model) => isCleanTextModel(model.shortId));
	const picked: ModelInfo[] = [];
	const usedIds = new Set<string>();

	for (const slot of ALLOWED_MODEL_SLOTS) {
		const candidates = clean.filter((model) => {
			const id = model.shortId.toLowerCase();

			return !usedIds.has(id) && slot.match(id);
		});

		if (!candidates.length) continue;

		candidates.sort((a, b) => {
			const diff =
				scoreCandidateInSlot(b.shortId, slot.preferLatest) -
				scoreCandidateInSlot(a.shortId, slot.preferLatest);

			if (Math.abs(diff) > 1e-9) return diff;

			return a.shortId.localeCompare(b.shortId);
		});

		const best = candidates[0];

		usedIds.add(best.shortId.toLowerCase());
		picked.push({
			...best,
			tier: getModelTier(best.shortId),
		});
	}

	return picked;
}

export function getModelCooldownSeconds(shortId: string): number {
	const until = cooldownMap[shortId];

	if (!until) return 0;

	const remainingMs = until - Date.now();

	if (remainingMs <= 0) {
		delete cooldownMap[shortId];

		return 0;
	}

	return Math.ceil(remainingMs / 1000);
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

type GoogleErrorBody = {
	error?: {
		code?: number;
		message?: string;
		status?: string;
		details?: { reason?: string }[];
	};
};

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

type RawModel = {
	name?: string;
	displayName?: string;
	supportedGenerationMethods?: string[];
};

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

function buildThinkingConfig(shortId: string): Record<string, unknown> | undefined {
	if (!settings.fastMode) return undefined;

	const id = shortId.toLowerCase();
	const version = extractVersion(id);

	if (id === 'gemini-flash-latest') return { thinkingLevel: 'LOW' };
	if (id === 'gemini-flash-lite-latest') return { thinkingLevel: 'MINIMAL' };
	if (version === null) return undefined;

	if (version >= 3) {
		return { thinkingLevel: id.includes('lite') ? 'MINIMAL' : 'LOW' };
	}

	if (version >= 2.5) {
		if (id.includes('pro')) return { thinkingBudget: 128 };
		if (id.includes('flash')) return { thinkingBudget: 0 };
	}

	return undefined;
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

	const seen = new Set<string>();
	const filtered = rawModels
		.filter((m) => {
			if (!m.supportedGenerationMethods?.includes('generateContent')) return false;

			return (m.name ?? '').toLowerCase().includes('gemini');
		})
		.map((m) => {
			const name = m.name ?? '';
			const shortId = name.replace(/^models\//, '');

			return {
				name,
				shortId,
				displayName: m.displayName || shortId,
			};
		})
		.filter((m) => {
			if (!m.shortId || seen.has(m.shortId)) return false;

			seen.add(m.shortId);

			return true;
		});

	const ranked = rankModels(filtered);

	if (options?.resetCooldowns) {
		for (const key of Object.keys(cooldownMap)) {
			delete cooldownMap[key];
		}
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
	const ready = enabled.filter(
		(model) => !cooldownMap[model.shortId] || cooldownMap[model.shortId] <= now,
	);

	if (!ready.length) {
		const earliest = [...enabled].sort(
			(a, b) => (cooldownMap[a.shortId] || 0) - (cooldownMap[b.shortId] || 0),
		)[0];

		delete cooldownMap[earliest.shortId];

		return [earliest];
	}

	return ready;
}

type GenerateContentOptions = {
	thinkingConfig?: Record<string, unknown>;
	responseMimeType?: string;
	timeoutMs?: number;
};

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

	const timeoutMs = options?.timeoutMs ?? (settings.fastMode ? REQUEST_TIMEOUT_MS : 30_000);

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

function resolveTargetLang(text: string, options?: TranslateOptions): string {
	const explicit = options?.targetLang?.trim();

	if (explicit) return explicit;

	const primary = settings.targetLang.trim() || 'Russian';

	if (!options?.disableTwoWay && settings.smartTwoWay) {
		const secondary = settings.secondaryLang.trim() || 'English';

		if (
			secondary.toLowerCase() !== primary.toLowerCase() &&
			isAlreadyInTargetScript(text, primary)
		) {
			return secondary;
		}
	}

	return primary;
}

function buildGlossaryRules(text: string): string {
	const raw = (settings.glossary ?? '').trim();

	if (!raw) return '';

	const textLower = text.toLowerCase();
	const entries = raw
		.split(/[\n;]+/)
		.map((line) => line.trim())
		.filter(Boolean);

	const rules: string[] = [];

	for (const entry of entries) {
		const mapMatch = entry.match(/^(.+?)\s*(?:=|->|=>)\s*(.+)$/);

		if (mapMatch) {
			const source = mapMatch[1].trim();
			const target = mapMatch[2].trim();

			if (source && target && textLower.includes(source.toLowerCase())) {
				rules.push(`- Translate "${source}" as "${target}"`);
			}
		} else if (textLower.includes(entry.toLowerCase())) {
			rules.push(`- Keep "${entry}" untranslated`);
		}

		if (rules.length >= 12) break;
	}

	return rules.length ? `\nGlossary rules:\n${rules.join('\n')}` : '';
}

export async function translateWithAutoQuota(
	text: string,
	options?: TranslateOptions,
): Promise<TranslationResult> {
	const apiKey = cleanApiKey(settings.apiKey);

	if (!apiKey) {
		throw new Error('Gemini API Key is not set in plugin settings.');
	}

	const protectedText = protectDiscordTokens(text);

	if (!protectedText.hasTranslatable) {
		throw new Error(messages.NOTHING_TO_TRANSLATE);
	}

	const targetLang = resolveTargetLang(text, options);
	const glossaryBlock = buildGlossaryRules(text);
	const contextLines = options?.contextLines?.length ? options.contextLines.slice(-3) : [];
	const contextBlock = contextLines.length
		? `\nPrevious chat messages (CONTEXT ONLY — DO NOT translate them, use only to understand slang/references):\n${contextLines.join('\n')}`
		: '';
	const cacheKey = `${targetLang}\0${settings.customPrompt}\0${glossaryBlock}\0${contextBlock}\0${text}`;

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
	const placeholderRule = protectedText.tokens.length
		? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.'
		: '';
	const contextRule = contextBlock
		? '\nReturn ONLY the translation of the Target Text below.'
		: '';
	const prompt = `${settings.customPrompt}${placeholderRule}${glossaryBlock}${contextBlock}${contextRule}\nTarget language: ${targetLang}\n\nTarget Text:\n${protectedText.masked}`;
	const pool = await getAvailableModelPool(apiKey);
	const startedAt = Date.now();

	let lastError = 'Translation failed';
	let networkFailures = 0;

	for (const model of pool) {
		try {
			const thinkingConfig = buildThinkingConfig(model.shortId);
			let res = await requestGenerateContent(apiBase, apiKey, model.shortId, prompt, {
				thinkingConfig,
			});

			if (res.status === 429 || res.status === 503) {
				const errBody = (await res.text()).toLowerCase();
				const isDaily = errBody.includes('perday') || errBody.includes('daily');

				cooldownMap[model.shortId] = Date.now() + (isDaily ? 30 * 60 * 1000 : 65 * 1000);
				lastError = `Quota exceeded for ${model.shortId} (${res.status})`;
				continue;
			}

			if (!res.ok) {
				let { detail, fatal } = await readApiError(res);

				if (res.status === 400 && thinkingConfig && isThinkingConfigError(detail)) {
					res = await requestGenerateContent(apiBase, apiKey, model.shortId, prompt);

					if (!res.ok) {
						({ detail, fatal } = await readApiError(res));
					}
				}

				if (!res.ok) {
					if (fatal) {
						throw new Error(detail);
					}

					cooldownMap[model.shortId] = Date.now() + 10 * 60 * 1000;
					lastError = `${model.shortId}: ${detail}`;
					continue;
				}
			}

			const data = (await res.json()) as {
				candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
			};
			const parts = data.candidates?.[0]?.content?.parts ?? [];
			const rawTranslated = parts
				.filter((part) => !part.thought)
				.map((part) => part.text ?? '')
				.join('')
				.trim();

			if (!rawTranslated) {
				lastError = `${model.shortId}: empty response`;
				continue;
			}

			const translated = restoreDiscordTokens(rawTranslated, protectedText.tokens);
			const latencyMs = Math.max(1, Date.now() - startedAt);
			const entry = { translated, usedModel: model.shortId, targetLang };

			setCachedTranslation(cacheKey, entry);

			if (!options?.skipStats) {
				recordTranslationStat(model.shortId, latencyMs, false);
			}

			return { ...entry, latencyMs, cached: false };
		} catch (error) {
			if (error instanceof Error && error.message.startsWith('HTTP ')) {
				throw error;
			}

			if (isAbortError(error)) {
				cooldownMap[model.shortId] = Date.now() + 60 * 1000;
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

function parseBatchJson(raw: string): Record<string, string> | null {
	let cleaned = raw.trim();

	if (cleaned.startsWith('```')) {
		cleaned = cleaned
			.replace(/^```(?:json)?\s*/i, '')
			.replace(/\s*```$/, '')
			.trim();
	}

	const tryParse = (candidate: string): unknown => {
		try {
			return JSON.parse(candidate);
		} catch {
			return null;
		}
	};

	let parsed = tryParse(cleaned);

	if (!parsed) {
		const firstBrace = cleaned.indexOf('{');
		const lastBrace = cleaned.lastIndexOf('}');

		if (firstBrace !== -1 && lastBrace > firstBrace) {
			parsed = tryParse(cleaned.slice(firstBrace, lastBrace + 1));
		}
	}

	if (!parsed) {
		const firstBracket = cleaned.indexOf('[');
		const lastBracket = cleaned.lastIndexOf(']');

		if (firstBracket !== -1 && lastBracket > firstBracket) {
			parsed = tryParse(cleaned.slice(firstBracket, lastBracket + 1));
		}
	}

	if (!parsed || typeof parsed !== 'object') return null;

	const mapped: Record<string, string> = {};

	if (Array.isArray(parsed)) {
		for (let i = 0; i < parsed.length; i++) {
			const val = parsed[i];

			if (typeof val === 'string' && val.trim()) {
				mapped[String(i)] = val.trim();
			}
		}
	} else {
		for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
			if (typeof val === 'string' && val.trim()) {
				mapped[key] = val.trim();
			}
		}
	}

	return Object.keys(mapped).length > 0 ? mapped : null;
}

type PreparedBatchItem = {
	id: string;
	text: string;
	cacheKey: string;
	masked: string;
	tokens: string[];
};

function chunkBatchItems(items: readonly PreparedBatchItem[]): PreparedBatchItem[][] {
	const chunks: PreparedBatchItem[][] = [];
	let current: PreparedBatchItem[] = [];
	let currentChars = 0;

	for (const item of items) {
		const itemChars = item.masked.length + 12;

		if (
			current.length > 0 &&
			(current.length >= BATCH_MAX_ITEMS || currentChars + itemChars > BATCH_MAX_CHARS)
		) {
			chunks.push(current);
			current = [];
			currentChars = 0;
		}

		current.push(item);
		currentChars += itemChars;
	}

	if (current.length) chunks.push(current);

	return chunks;
}

export async function translateBatchWithAutoQuota(
	items: readonly BatchInputItem[],
	options?: BatchTranslateOptions,
): Promise<BatchTranslationResult> {
	const apiKey = cleanApiKey(settings.apiKey);

	if (!apiKey) {
		throw new Error('Gemini API Key is not set in plugin settings.');
	}

	const targetLang = options?.targetLang?.trim() || settings.targetLang.trim() || 'Russian';
	const translations = new Map<string, TranslationResult>();
	const cachedChunk = new Map<string, TranslationResult>();
	const uncached: PreparedBatchItem[] = [];
	let cachedCount = 0;

	for (const item of items) {
		const protectedText = protectDiscordTokens(item.text);

		if (!protectedText.hasTranslatable) continue;

		const itemGlossary = buildGlossaryRules(item.text);
		const cacheKey = `${targetLang}\0${settings.customPrompt}\0${itemGlossary}\0\0${item.text}`;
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
		const payload: Record<string, string> = {};
		let hasPlaceholders = false;

		for (let i = 0; i < chunk.length; i++) {
			payload[String(i)] = chunk[i].masked;
			if (chunk[i].tokens.length) hasPlaceholders = true;
		}

		const glossaryBlock = buildGlossaryRules(chunk.map((item) => item.text).join('\n'));
		const placeholderRule = hasPlaceholders
			? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.'
			: '';
		const prompt = [
			settings.customPrompt,
			`Translate EVERY value in the JSON object below into ${targetLang}.`,
			'Messages are ordered chronologically; use neighboring messages as context for slang or short replies, but translate each key independently.',
			'Return ONLY a valid JSON object with the exact same numeric string keys ("0", "1", ...) mapped to the translated strings. No markdown or extra text.',
			placeholderRule.trim(),
			glossaryBlock.trim(),
			'',
			JSON.stringify(payload),
		]
			.filter(Boolean)
			.join('\n');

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
				const thinkingConfig = buildThinkingConfig(model.shortId);
				let res = await requestGenerateContent(apiBase, apiKey, model.shortId, prompt, {
					thinkingConfig,
					responseMimeType: 'application/json',
					timeoutMs,
				});

				if (res.status === 429 || res.status === 503) {
					const errBody = (await res.text()).toLowerCase();
					const isDaily = errBody.includes('perday') || errBody.includes('daily');

					cooldownMap[model.shortId] = Date.now() + (isDaily ? 30 * 60 * 1000 : 65 * 1000);
					lastError = `Quota exceeded for ${model.shortId} (${res.status})`;
					continue;
				}

				if (!res.ok) {
					let { detail, fatal } = await readApiError(res);

					if (res.status === 400 && isGenerationConfigFallbackError(detail)) {
						res = await requestGenerateContent(apiBase, apiKey, model.shortId, prompt, {
							timeoutMs,
						});

						if (!res.ok) {
							({ detail, fatal } = await readApiError(res));
						}
					}

					if (!res.ok) {
						if (fatal) {
							throw new Error(detail);
						}

						cooldownMap[model.shortId] = Date.now() + 10 * 60 * 1000;
						lastError = `${model.shortId}: ${detail}`;
						continue;
					}
				}

				const data = (await res.json()) as {
					candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
				};
				const parts = data.candidates?.[0]?.content?.parts ?? [];
				const rawText = parts
					.filter((part) => !part.thought)
					.map((part) => part.text ?? '')
					.join('')
					.trim();

				const parsed = rawText ? parseBatchJson(rawText) : null;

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

				if (chunkMap.size > 0) {
					lastUsedModel = model.shortId;
					recordBatchTranslationStat(model.shortId, latencyMs, chunkMap.size, 0);
					options?.onChunkTranslated?.(chunkMap);
				}

				chunkDone = true;
				break;
			} catch (error) {
				if (error instanceof Error && error.message.startsWith('HTTP ')) {
					throw error;
				}

				if (isAbortError(error)) {
					cooldownMap[model.shortId] = Date.now() + 60 * 1000;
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
