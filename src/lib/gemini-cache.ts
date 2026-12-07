export const MAX_TRANSLATION_CACHE = 300;
export const CACHE_ENTRY_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const MAX_PERSISTED_ENTRIES = 240;
const MAX_PERSISTED_VALUE_CHARS = 1800;
const MAX_PERSISTED_BYTES = 140_000;

export type CachedTranslationEntry = {
	translated: string;
	usedModel: string;
	targetLang: string;
	savedAt?: number;
};

type PersistedCachePayload = {
	v: 1;
	entries: [string, CachedTranslationEntry][];
};

const cooldownMap: Record<string, number> = {};
const translationCache = new Map<string, CachedTranslationEntry>();

function hashString32(input: string, seed: number): string {
	let hash = seed >>> 0;

	for (let i = 0; i < input.length; i++) {
		hash ^= input.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}

	return (hash >>> 0).toString(36);
}

export function compactCacheKey(key: string): string {
	if (key.length <= 64) return key;

	const h1 = hashString32(key, 2166136261);
	const h2 = hashString32(key, 0x9e3779b9);
	const h3 = hashString32(key.slice(-128), 0x85ebca6b);

	return `h:${key.length}:${h1}:${h2}:${h3}`;
}

export function getCacheSize(): number {
	return translationCache.size;
}

export function clearTranslationCache(): void {
	translationCache.clear();
}

export function getCachedTranslation(
	key: string,
	now = Date.now(),
): CachedTranslationEntry | undefined {
	const storageKey = compactCacheKey(key);
	const hit = translationCache.get(storageKey);

	if (!hit) return undefined;

	if (hit.savedAt !== undefined && now - hit.savedAt > CACHE_ENTRY_TTL_MS) {
		translationCache.delete(storageKey);
		return undefined;
	}

	// Refresh LRU recency.
	translationCache.delete(storageKey);
	translationCache.set(storageKey, hit);

	return hit;
}

export function setCachedTranslation(
	key: string,
	value: CachedTranslationEntry,
	maxEntries = MAX_TRANSLATION_CACHE,
	now = Date.now(),
): void {
	const storageKey = compactCacheKey(key);
	const entry: CachedTranslationEntry = {
		translated: value.translated,
		usedModel: value.usedModel,
		targetLang: value.targetLang,
		savedAt: value.savedAt ?? now,
	};

	if (translationCache.has(storageKey)) {
		translationCache.delete(storageKey);
	} else if (translationCache.size >= maxEntries) {
		const oldestKey = translationCache.keys().next().value;

		if (oldestKey !== undefined) {
			translationCache.delete(oldestKey);
		}
	}

	translationCache.set(storageKey, entry);
}

export function exportTranslationCache(
	maxItems = MAX_PERSISTED_ENTRIES,
	now = Date.now(),
): string {
	const all = [...translationCache.entries()];
	const kept: [string, CachedTranslationEntry][] = [];
	let totalChars = 32;

	// Iterate from newest to oldest so we persist the most recently used entries within budget.
	for (let i = all.length - 1; i >= 0 && kept.length < maxItems; i--) {
		const [key, entry] = all[i];

		if (entry.savedAt !== undefined && now - entry.savedAt > CACHE_ENTRY_TTL_MS) {
			continue;
		}

		if (entry.translated.length > MAX_PERSISTED_VALUE_CHARS) {
			continue;
		}

		const approxSize = key.length + entry.translated.length + entry.usedModel.length + 64;

		if (totalChars + approxSize > MAX_PERSISTED_BYTES) {
			break;
		}

		totalChars += approxSize;
		kept.push([key, entry]);
	}

	// Preserve oldest -> newest LRU order in the persisted array.
	kept.reverse();

	const payload: PersistedCachePayload = { v: 1, entries: kept };

	return JSON.stringify(payload);
}

export function hydrateTranslationCache(
	raw: string,
	now = Date.now(),
	maxEntries = MAX_TRANSLATION_CACHE,
): number {
	if (!raw) return 0;

	try {
		const parsed = JSON.parse(raw) as Partial<PersistedCachePayload>;

		if (!Array.isArray(parsed.entries)) return 0;

		let loaded = 0;

		for (const item of parsed.entries) {
			if (!Array.isArray(item) || item.length !== 2) continue;

			const [key, entry] = item;

			if (
				typeof key !== 'string' ||
				!key ||
				!entry ||
				typeof entry !== 'object' ||
				typeof entry.translated !== 'string' ||
				typeof entry.usedModel !== 'string' ||
				typeof entry.targetLang !== 'string'
			) {
				continue;
			}

			const savedAt = typeof entry.savedAt === 'number' ? entry.savedAt : now;

			if (now - savedAt > CACHE_ENTRY_TTL_MS) continue;

			if (!translationCache.has(key)) {
				if (translationCache.size >= maxEntries) {
					const oldestKey = translationCache.keys().next().value;

					if (oldestKey !== undefined) {
						translationCache.delete(oldestKey);
					}
				}

				translationCache.set(key, {
					translated: entry.translated,
					usedModel: entry.usedModel,
					targetLang: entry.targetLang,
					savedAt,
				});
				loaded += 1;
			}
		}

		return loaded;
	} catch {
		return 0;
	}
}

export function makeScopedCooldownKey(shortId: string, keyFingerprint?: string): string {
	return keyFingerprint ? `${keyFingerprint}:${shortId}` : shortId;
}

export function getModelCooldownSeconds(shortId: string, now = Date.now()): number {
	const until = cooldownMap[shortId];

	if (!until) return 0;

	const remainingMs = until - now;

	if (remainingMs <= 0) {
		delete cooldownMap[shortId];

		return 0;
	}

	return Math.ceil(remainingMs / 1000);
}

export function getModelCooldownUntil(shortId: string): number {
	return cooldownMap[shortId] ?? 0;
}

export function isModelOnCooldown(shortId: string, now = Date.now()): boolean {
	const until = cooldownMap[shortId];

	if (!until) return false;

	if (until <= now) {
		delete cooldownMap[shortId];

		return false;
	}

	return true;
}

export function setModelCooldown(shortId: string, durationMs: number, now = Date.now()): void {
	cooldownMap[shortId] = now + durationMs;
}

export function clearModelCooldown(shortId: string): void {
	delete cooldownMap[shortId];
}

export function getMinModelCooldownSeconds(
	shortId: string,
	keyFingerprints?: readonly string[],
	now = Date.now(),
): number {
	if (!keyFingerprints || keyFingerprints.length === 0) {
		return getModelCooldownSeconds(shortId, now);
	}

	let minSec = Number.POSITIVE_INFINITY;

	for (const fp of keyFingerprints) {
		const sec = getModelCooldownSeconds(makeScopedCooldownKey(shortId, fp), now);

		if (sec === 0) return 0;
		if (sec < minSec) minSec = sec;
	}

	return Number.isFinite(minSec) ? minSec : 0;
}

export function getMinModelCooldownUntil(
	shortId: string,
	keyFingerprints?: readonly string[],
): number {
	if (!keyFingerprints || keyFingerprints.length === 0) {
		return getModelCooldownUntil(shortId);
	}

	let minUntil = Number.POSITIVE_INFINITY;

	for (const fp of keyFingerprints) {
		const until = getModelCooldownUntil(makeScopedCooldownKey(shortId, fp));

		if (until === 0) return 0;
		if (until < minUntil) minUntil = until;
	}

	return Number.isFinite(minUntil) ? minUntil : 0;
}

export function resetAllCooldowns(): void {
	for (const key of Object.keys(cooldownMap)) {
		delete cooldownMap[key];
	}
}
