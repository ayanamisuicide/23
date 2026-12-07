import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';

import {
	clearModelCooldown,
	clearTranslationCache,
	getCachedTranslation,
	getCacheSize,
	getModelCooldownSeconds,
	isModelOnCooldown,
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

	it('tracks, expires, and clears model cooldowns cleanly', () => {
		const base = 1_000_000;

		setModelCooldown('gemini-2.5-flash', 65_000, base);

		assert.equal(isModelOnCooldown('gemini-2.5-flash', base + 10_000), true);
		assert.equal(getModelCooldownSeconds('gemini-2.5-flash', base + 10_000), 55);
		assert.equal(isModelOnCooldown('gemini-2.5-flash', base + 65_000), false);
		assert.equal(getModelCooldownSeconds('gemini-2.5-flash', base + 65_000), 0);

		setModelCooldown('gemini-2.5-flash-lite', 30_000, base);
		clearModelCooldown('gemini-2.5-flash-lite');
		assert.equal(isModelOnCooldown('gemini-2.5-flash-lite', base + 1_000), false);
	});
});
