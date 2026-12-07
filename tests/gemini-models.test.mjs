import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
	applyPreferredModel,
	buildThinkingConfig,
	cleanApiKey,
	extractVersion,
	filterRawGeminiModels,
	getModelTier,
	parseApiKeys,
	rankModels,
} from '../src/lib/gemini-models.ts';

describe('gemini-models', () => {
	it('cleans surrounding whitespace and quotes from API keys', () => {
		assert.equal(cleanApiKey('  "AIzaSyTestKey123"  '), 'AIzaSyTestKey123');
		assert.equal(cleanApiKey("'AIzaSyTestKey123'"), 'AIzaSyTestKey123');
	});

	it('classifies model tiers consistently including gemma', () => {
		assert.equal(getModelTier('gemini-2.5-flash-lite'), 'lite');
		assert.equal(getModelTier('gemini-2.5-flash'), 'flash');
		assert.equal(getModelTier('gemini-2.5-pro'), 'pro');
		assert.equal(getModelTier('gemini-ultra'), 'ultra');
		assert.equal(getModelTier('gemini-2.0-flash-thinking'), 'thinking');
		assert.equal(getModelTier('gemma-3-27b-it'), 'gemma');
		assert.equal(getModelTier('gemini-nano'), 'nano');
		assert.equal(getModelTier('gemini-2.5-mini'), 'nano');
		assert.equal(getModelTier('gemini-custom'), 'other');
	});

	it('extracts numeric version from Gemini and Gemma model IDs', () => {
		assert.equal(extractVersion('gemini-2.5-flash'), 2.5);
		assert.equal(extractVersion('gemini-3.5-flash-lite'), 3.5);
		assert.equal(extractVersion('gemma-3-27b-it'), 3);
		assert.equal(extractVersion('gemini-flash-latest'), null);
	});

	it('prioritizes fast Flash-latest & Flash > Flash-Lite > Pro > Gemma and excludes non-text/thinking variants', () => {
		const raw = [
			{
				name: 'models/gemma-3-27b-it',
				displayName: 'Gemma 3 27B',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.5-flash-lite',
				displayName: 'Gemini 2.5 Flash-Lite',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-flash-lite-latest',
				displayName: 'Gemini Flash-Lite Latest',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.5-flash-image-preview',
				displayName: 'Image model',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.0-flash-thinking-exp-01-21',
				displayName: 'Slow thinking exp',
				supportedGenerationMethods: ['generateContent'],
			},
			{
				name: 'models/gemini-2.5-pro',
				displayName: 'Gemini 2.5 Pro',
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
			[
				'gemini-flash-latest',
				'gemini-2.5-flash',
				'gemini-flash-lite-latest',
				'gemini-2.5-flash-lite',
				'gemini-2.5-pro',
				'gemma-3-27b-it',
			],
		);
		assert.deepEqual(
			ranked.map((m) => m.tier),
			['flash', 'flash', 'lite', 'lite', 'pro', 'gemma'],
		);
	});

	it('prunes noisy dated preview snapshots when stable release exists', () => {
		const ranked = rankModels([
			{
				name: 'models/gemini-2.5-flash-preview-05-20',
				shortId: 'gemini-2.5-flash-preview-05-20',
				displayName: 'Preview',
			},
			{
				name: 'models/gemini-2.5-flash',
				shortId: 'gemini-2.5-flash',
				displayName: 'Stable',
			},
		]);

		assert.equal(ranked.length, 1);
		assert.equal(ranked[0].shortId, 'gemini-2.5-flash');
	});

	it('builds fast-mode thinking config appropriately per version', () => {
		assert.equal(buildThinkingConfig('gemini-2.5-flash', false), undefined);
		assert.equal(buildThinkingConfig('gemma-3-27b-it', true), undefined);
		assert.deepEqual(buildThinkingConfig('gemini-2.5-flash', true), { thinkingBudget: 0 });
		assert.deepEqual(buildThinkingConfig('gemini-2.5-pro', true), { thinkingBudget: 128 });
		assert.deepEqual(buildThinkingConfig('gemini-3.5-flash', true), {
			thinkingLevel: 'MINIMAL',
		});
		assert.deepEqual(buildThinkingConfig('gemini-3.5-flash-lite', true), {
			thinkingLevel: 'MINIMAL',
		});
		assert.deepEqual(buildThinkingConfig('gemini-flash-latest', true), {
			thinkingBudget: 0,
		});
		assert.deepEqual(buildThinkingConfig('gemini-flash-lite-latest', true), {
			thinkingBudget: 0,
		});
	});

	it('parses, cleans, and deduplicates multiple API keys from primary and extra fields', () => {
		assert.deepEqual(
			parseApiKeys(' "AIzaKey1" ', 'AIzaKey2,\n"AIzaKey1"; AIzaKey3\r\n  '),
			['AIzaKey1', 'AIzaKey2', 'AIzaKey3'],
		);
		assert.deepEqual(parseApiKeys('', 'AIzaBackup1\nAIzaBackup2'), [
			'AIzaBackup1',
			'AIzaBackup2',
		]);
		assert.deepEqual(parseApiKeys('   ', ''), []);
	});

	it('promotes pinned preferredModel to index 0 while preserving fallback order', () => {
		const models = rankModels([
			{ name: 'models/gemini-flash-latest', shortId: 'gemini-flash-latest', displayName: 'FL' },
			{ name: 'models/gemini-2.5-flash', shortId: 'gemini-2.5-flash', displayName: '2.5F' },
			{ name: 'models/gemma-3-27b-it', shortId: 'gemma-3-27b-it', displayName: 'Gemma' },
		]);

		assert.deepEqual(
			applyPreferredModel(models, 'gemma-3-27b-it').map((m) => m.shortId),
			['gemma-3-27b-it', 'gemini-flash-latest', 'gemini-2.5-flash'],
		);
		assert.deepEqual(
			applyPreferredModel(models, 'models/gemini-2.5-flash').map((m) => m.shortId),
			['gemini-2.5-flash', 'gemini-flash-latest', 'gemma-3-27b-it'],
		);
		assert.deepEqual(
			applyPreferredModel(models, '').map((m) => m.shortId),
			['gemini-flash-latest', 'gemini-2.5-flash', 'gemma-3-27b-it'],
		);
	});
});
