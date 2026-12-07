import { storage } from '@unbound-app/api';

const STATS_KEY = '_translationStats';

type StoredStats = {
	total: number;
	cacheHits: number;
	apiCount: number;
	totalLatencyMs: number;
	models: Record<string, number>;
};

export type TranslationStats = StoredStats & {
	avgLatencyMs: number;
	topModel: { name: string; count: number } | null;
};

const EMPTY_STATS: StoredStats = {
	total: 0,
	cacheHits: 0,
	apiCount: 0,
	totalLatencyMs: 0,
	models: {},
};

let cachedRawStats: string | undefined;
let cachedParsedStats: StoredStats | undefined;

function cloneStats(stats: StoredStats): StoredStats {
	return {
		...stats,
		models: { ...stats.models },
	};
}

function readRawStats(): StoredStats {
	const raw = storage.getBucket().get<string>(STATS_KEY, '');

	if (!raw) {
		cachedRawStats = '';
		cachedParsedStats = undefined;
		return cloneStats(EMPTY_STATS);
	}

	if (raw === cachedRawStats && cachedParsedStats) {
		return cloneStats(cachedParsedStats);
	}

	try {
		const parsed = JSON.parse(raw) as Partial<StoredStats>;
		const normalized: StoredStats = {
			total: typeof parsed.total === 'number' ? parsed.total : 0,
			cacheHits: typeof parsed.cacheHits === 'number' ? parsed.cacheHits : 0,
			apiCount: typeof parsed.apiCount === 'number' ? parsed.apiCount : 0,
			totalLatencyMs: typeof parsed.totalLatencyMs === 'number' ? parsed.totalLatencyMs : 0,
			models:
				parsed.models && typeof parsed.models === 'object' ? { ...parsed.models } : {},
		};

		cachedRawStats = raw;
		cachedParsedStats = normalized;

		return cloneStats(normalized);
	} catch {
		return cloneStats(EMPTY_STATS);
	}
}

function saveRawStats(stats: StoredStats): void {
	const serialized = JSON.stringify(stats);

	storage.getBucket().set(STATS_KEY, serialized);
	cachedRawStats = serialized;
	cachedParsedStats = cloneStats(stats);
}

export function getTranslationStats(): TranslationStats {
	const raw = readRawStats();
	const avgLatencyMs = raw.apiCount > 0 ? Math.round(raw.totalLatencyMs / raw.apiCount) : 0;

	let topModel: { name: string; count: number } | null = null;

	for (const [name, count] of Object.entries(raw.models)) {
		if (!topModel || count > topModel.count) {
			topModel = { name, count };
		}
	}

	return {
		...raw,
		avgLatencyMs,
		topModel,
	};
}

export function recordTranslationStat(
	usedModel: string,
	latencyMs: number,
	cached: boolean,
): void {
	try {
		const stats = readRawStats();

		stats.total += 1;

		if (cached) {
			stats.cacheHits += 1;
		} else {
			stats.apiCount += 1;
			stats.totalLatencyMs += Math.max(0, latencyMs);
			stats.models[usedModel] = (stats.models[usedModel] ?? 0) + 1;
		}

		saveRawStats(stats);
	} catch {
		// Never fail translation if stats persistence errors.
	}
}

export function recordBatchTranslationStat(
	usedModel: string,
	latencyMs: number,
	translatedCount: number,
	cachedCount: number,
): void {
	if (translatedCount <= 0 && cachedCount <= 0) return;

	try {
		const stats = readRawStats();

		stats.total += Math.max(0, translatedCount) + Math.max(0, cachedCount);
		stats.cacheHits += Math.max(0, cachedCount);

		if (translatedCount > 0 && usedModel) {
			stats.apiCount += 1;
			stats.totalLatencyMs += Math.max(0, latencyMs);
			stats.models[usedModel] = (stats.models[usedModel] ?? 0) + 1;
		}

		saveRawStats(stats);
	} catch {
		// Never fail translation if stats persistence errors.
	}
}

export function resetTranslationStats(): void {
	saveRawStats({ ...EMPTY_STATS, models: {} });
}
