import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
	CACHE_ENTRY_TTL_MS,
	clearModelCooldown,
	clearTranslationCache,
	compactCacheKey,
	exportTranslationCache,
	getCachedTranslation,
	getCacheSize,
	getMinModelCooldownSeconds,
	getModelCooldownSeconds,
	hydrateTranslationCache,
	isModelOnCooldown,
	makeScopedCooldownKey,
	resetAllCooldowns,
	setCachedTranslation,
	setModelCooldown,
} from '../src/lib/gemini-cache.ts';

describe('gemini-cache', () => {
	beforeEach(() => {
		clearTranslationCache();
		resetAllCooldowns();
	});

	it('maintains LRU eviction order and refreshes recency on read', () => {
		setCachedTranslation('k1', { translated: 'a', usedModel: 'm', targetLang: 'Ru' }, 2);
		setCachedTranslation('k2', { translated: 'b', usedModel: 'm', targetLang: 'Ru' }, 2);

		// Touch k1 so k2 becomes the oldest entry.
		assert.equal(getCachedTranslation('k1')?.translated, 'a');

		setCachedTranslation('k3', { translated: 'c', usedModel: 'm', targetLang: 'Ru' }, 2);

		assert.equal(getCacheSize(), 2);
		assert.equal(getCachedTranslation('k2'), undefined);
		assert.equal(getCachedTranslation('k1')?.translated, 'a');
		assert.equal(getCachedTranslation('k3')?.translated, 'c');
	});

	it('compacts long keys, persists and hydrates entries, and expires stale entries by TTL', () => {
		const base = 10_000_000;
		const longKey = `Russian\0prompt\0${'context '.repeat(40)}\0hello world`;

		assert.ok(compactCacheKey(longKey).startsWith('h:'));
		assert.ok(compactCacheKey(longKey).length < 64);

		setCachedTranslation(
			longKey,
			{ translated: 'привет мир', usedModel: 'gemini-flash-latest', targetLang: 'Russian' },
			300,
			base,
		);
		setCachedTranslation(
			'stale-key',
			{ translated: 'старое', usedModel: 'gemini-flash-latest', targetLang: 'Russian' },
			300,
			base - CACHE_ENTRY_TTL_MS - 1000,
		);

		const serialized = exportTranslationCache(200, base);

		clearTranslationCache();
		assert.equal(getCacheSize(), 0);

		const loaded = hydrateTranslationCache(serialized, base + 1000);

		assert.equal(loaded, 1);
		assert.equal(getCachedTranslation(longKey, base + 1000)?.translated, 'привет мир');
		assert.equal(getCachedTranslation('stale-key', base + 1000), undefined);
		assert.equal(
			getCachedTranslation(longKey, base + CACHE_ENTRY_TTL_MS + 10_000),
			undefined,
		);
	});

	it('tracks, expires, and clears single-key and multi-key scoped model cooldowns cleanly', () => {
		const base = 1_000_000;

		setModelCooldown('gemini-2.5-flash', 65_000, base);

		assert.equal(isModelOnCooldown('gemini-2.5-flash', base + 10_000), true);
		assert.equal(getModelCooldownSeconds('gemini-2.5-flash', base + 10_000), 55);
		assert.equal(isModelOnCooldown('gemini-2.5-flash', base + 65_000), false);
		assert.equal(getModelCooldownSeconds('gemini-2.5-flash', base + 65_000), 0);

		setModelCooldown('gemini-2.5-flash-lite', 30_000, base);
		clearModelCooldown('gemini-2.5-flash-lite');
		assert.equal(isModelOnCooldown('gemini-2.5-flash-lite', base + 1_000), false);

		// Multi-key scoped cooldowns: key1 cooled down, key2 ready -> min cooldown is 0.
		const k1 = makeScopedCooldownKey('gemini-flash-latest', 'fp1');
		const k2 = makeScopedCooldownKey('gemini-flash-latest', 'fp2');

		setModelCooldown(k1, 60_000, base);
		assert.equal(getMinModelCooldownSeconds('gemini-flash-latest', ['fp1', 'fp2'], base), 0);

		setModelCooldown(k2, 20_000, base);
		assert.equal(getMinModelCooldownSeconds('gemini-flash-latest', ['fp1', 'fp2'], base), 20);
	});
});
