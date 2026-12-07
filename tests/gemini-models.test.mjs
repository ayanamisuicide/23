import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
	buildThinkingConfig,
	cleanApiKey,
	extractVersion,
	filterRawGeminiModels,
	getModelTier,
	rankModels,
} from '../src/lib/gemini-models.ts';

describe('gemini-models', () => {
	it('cleans surrounding whitespace and quotes from API keys', () => {
		assert.equal(cleanApiKey('  "AIzaSyTestKey123"  '), 'AIzaSyTestKey123');
		assert.equal(cleanApiKey("'AIzaSyTestKey123'"), 'AIzaSyTestKey123');
	});

	it('classifies model tiers consistently', () => {
		assert.equal(getModelTier('gemini-2.5-flash-lite'), 'lite');
		assert.equal(getModelTier('gemini-2.5-flash'), 'flash');
		assert.equal(getModelTier('gemini-2.5-pro'), 'pro');
		assert.equal(getModelTier('gemini-ultra'), 'ultra');
		assert.equal(getModelTier('gemini-2.0-flash-thinking'), 'thinking');
		assert.equal(getModelTier('gemini-nano'), 'nano');
		assert.equal(getModelTier('gemini-2.5-mini'), 'nano');
		assert.equal(getModelTier('gemini-custom'), 'other');
	});

	it('extracts numeric version from Gemini model IDs', () => {
		assert.equal(extractVersion('gemini-2.5-flash'), 2.5);
		assert.equal(extractVersion('gemini-3.5-flash-lite'), 3.5);
		assert.equal(extractVersion('gemini-flash-latest'), null);
	});

	it('ranks allowed models strictly from strongest slot to weakest and filters non-text variants', () => {
		const raw = [
			{
				name: 'models/gemini-2.5-flash-lite',
				displayName: 'Gemini 2.5 Flash-Lite',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.5-flash-image-preview',
				displayName: 'Image model',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.5-flash-preview-05-20',
				displayName: 'Gemini 2.5 Flash Preview',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.5-flash',
				displayName: 'Gemini 2.5 Flash',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-flash-latest',
				displayName: 'Gemini Flash Latest',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/embedding-001',
				displayName: 'Embedding',
				supportedGenerationMethods: ['embedContent'],
			},
		];

		const ranked = filterRawGeminiModels(raw);

		assert.deepEqual(
			ranked.map((m) => m.shortId),
			['gemini-flash-latest', 'gemini-2.5-flash', 'gemini-2.5-flash-lite'],
		);
		assert.deepEqual(
			ranked.map((m) => m.tier),
			['flash', 'flash', 'lite'],
		);
	});

	it('picks stable release over preview inside the same slot', () => {
		const ranked = rankModels([
			{ name: 'models/gemini-2.5-flash-preview-05-20', shortId: 'gemini-2.5-flash-preview-05-20', displayName: 'Preview' },
			{ name: 'models/gemini-2.5-flash', shortId: 'gemini-2.5-flash', displayName: 'Stable' },
		]);

		assert.equal(ranked.length, 1);
		assert.equal(ranked[0].shortId, 'gemini-2.5-flash');
	});

	it('builds fast-mode thinking config appropriately per version', () => {
		assert.equal(buildThinkingConfig('gemini-2.5-flash', false), undefined);
		assert.deepEqual(buildThinkingConfig('gemini-2.5-flash', true), { thinkingBudget: 0 });
		assert.deepEqual(buildThinkingConfig('gemini-2.5-pro', true), { thinkingBudget: 128 });
		assert.deepEqual(buildThinkingConfig('gemini-3.5-flash', true), { thinkingLevel: 'LOW' });
		assert.deepEqual(buildThinkingConfig('gemini-3.5-flash-lite', true), {
			thinkingLevel: 'MINIMAL',
		});
		assert.deepEqual(buildThinkingConfig('gemini-flash-latest', true), {
			thinkingLevel: 'LOW',
		});
		assert.deepEqual(buildThinkingConfig('gemini-flash-lite-latest', true), {
			thinkingLevel: 'MINIMAL',
		});
	});
});
