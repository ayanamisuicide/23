export const MAX_TRANSLATION_CACHE = 120;

export type CachedTranslationEntry = {
	translated: string;
	usedModel: string;
	targetLang: string;
};

const cooldownMap: Record<string, number> = {};
const translationCache = new Map<string, CachedTranslationEntry>();

export function getCacheSize(): number {
	return translationCache.size;
}

export function clearTranslationCache(): void {
	translationCache.clear();
}

export function getCachedTranslation(key: string): CachedTranslationEntry | undefined {
	const hit = translationCache.get(key);

	if (!hit) return undefined;

	// Refresh LRU recency.
	translationCache.delete(key);
	translationCache.set(key, hit);

	return hit;
}

export function setCachedTranslation(
	key: string,
	value: CachedTranslationEntry,
	maxEntries = MAX_TRANSLATION_CACHE,
): void {
	if (translationCache.has(key)) {
		translationCache.delete(key);
	} else if (translationCache.size >= maxEntries) {
		const oldestKey = translationCache.keys().next().value;

		if (oldestKey !== undefined) {
			translationCache.delete(oldestKey);
		}
	}

	translationCache.set(key, value);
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

export function resetAllCooldowns(): void {
	for (const key of Object.keys(cooldownMap)) {
		delete cooldownMap[key];
	}
}
