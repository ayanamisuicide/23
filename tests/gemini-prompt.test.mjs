import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
	buildBatchTranslationPrompt,
	buildGlossaryRules,
	buildSingleTranslationPrompt,
	chunkBatchItems,
	collectBatchMatches,
	parseBatchJson,
} from '../src/lib/gemini-prompt.ts';

describe('gemini-prompt', () => {
	it('builds glossary rules only for terms present in the text', () => {
		const glossary = 'Unbound\nbuff = бафф\nnerf -> нерф\nunusedTerm';
		const rules = buildGlossaryRules(glossary, 'Unbound got a huge buff today');

		assert.match(rules, /Keep "Unbound" untranslated/);
		assert.match(rules, /Translate "buff" as "бафф"/);
		assert.doesNotMatch(rules, /nerf/);
		assert.doesNotMatch(rules, /unusedTerm/);
	});

	it('parses clean JSON, markdown-fenced JSON, prose-wrapped JSON, and arrays', () => {
		assert.deepEqual(parseBatchJson('{"0": "Привет", "1": "Мир"}'), {
			0: 'Привет',
			1: 'Мир',
		});

		assert.deepEqual(parseBatchJson('```json\n{"0": "Тест"}\n```'), {
			0: 'Тест',
		});

		assert.deepEqual(parseBatchJson('Sure! Here you go:\n{"0": "Ок", "1": "Да"}\nDone.'), {
			0: 'Ок',
			1: 'Да',
		});

		assert.deepEqual(parseBatchJson('["Один", "Два"]'), {
			0: 'Один',
			1: 'Два',
		});

		assert.equal(parseBatchJson('not json at all'), null);
		assert.equal(parseBatchJson('{"0": "   "}'), null);
	});

	it('chunks batch items by max item count and max character budget', () => {
		const items = Array.from({ length: 5 }, (_, idx) => ({
			id: String(idx),
			text: 'a'.repeat(40),
			cacheKey: `k${idx}`,
			masked: 'a'.repeat(40),
			tokens: [],
		}));

		const byCount = chunkBatchItems(items, 2, 10_000);
		assert.deepEqual(
			byCount.map((c) => c.length),
			[2, 2, 1],
		);

		const byChars = chunkBatchItems(items, 20, 110);
		assert.deepEqual(
			byChars.map((c) => c.length),
			[2, 2, 1],
		);
	});

	it('builds single and batch prompts including placeholders and context when provided', () => {
		const single = buildSingleTranslationPrompt({
			customPrompt: 'Translate.',
			targetLang: 'Russian',
			masked: 'Hello [[T0]]',
			hasPlaceholders: true,
			glossaryBlock: '\nGlossary rules:\n- Keep "Unbound" untranslated',
			contextLines: ['Alice: hi', 'Bob: yo'],
		});

		assert.match(single.prompt, /\[\[T0\]\]/);
		assert.match(single.prompt, /CONTEXT ONLY/);
		assert.match(single.prompt, /Alice: hi/);
		assert.match(single.prompt, /Target language: Russian/);

		const batch = buildBatchTranslationPrompt({
			customPrompt: 'Translate.',
			targetLang: 'Russian',
			rawGlossary: 'buff = бафф',
			chunk: [
				{
					id: 'm1',
					text: 'huge buff [[T0]]',
					cacheKey: 'k1',
					masked: 'huge buff [[T0]]',
					tokens: ['<@1>'],
				},
			],
		});

		assert.match(batch, /Translate EVERY value in the JSON object below into Russian/);
		assert.match(batch, /Translate "buff" as "бафф"/);
		assert.match(batch, /\[\[T0\]\]/);
	});

	it('separates matched and missing items from partial batch JSON responses', () => {
		const chunk = [
			{ id: 'm0', text: 'one', cacheKey: 'k0', masked: 'one', tokens: [] },
			{ id: 'm1', text: 'two', cacheKey: 'k1', masked: 'two', tokens: [] },
			{ id: 'm2', text: 'three', cacheKey: 'k2', masked: 'three', tokens: [] },
		];

		const { matched, missing } = collectBatchMatches(chunk, {
			0: 'один',
			2: 'три',
		});

		assert.deepEqual(
			matched.map((entry) => [entry.item.id, entry.rawTranslated]),
			[
				['m0', 'один'],
				['m2', 'три'],
			],
		);
		assert.deepEqual(
			missing.map((item) => item.id),
			['m1'],
		);
	});

	it('keeps up to 7 dialogue context lines and includes direct reply context in outgoing mode', () => {
		const lines = Array.from({ length: 8 }, (_, idx) => `User${idx}: message ${idx}`);
		const outgoing = buildSingleTranslationPrompt({
			customPrompt: 'Translate.',
			targetLang: 'English',
			masked: 'да, щас скину',
			hasPlaceholders: false,
			glossaryBlock: '',
			contextLines: lines,
			replyContext: 'Alex: can you send the build?',
			mode: 'outgoing',
		});

		assert.doesNotMatch(outgoing.prompt, /User0: message 0/);
		assert.match(outgoing.prompt, /User1: message 1/);
		assert.match(outgoing.prompt, /User7: message 7/);
		assert.match(outgoing.prompt, /Direct message being replied to/);
		assert.match(outgoing.prompt, /Alex: can you send the build\?/);
		assert.match(outgoing.prompt, /NEXT outgoing reply/);

		const incoming = buildSingleTranslationPrompt({
			customPrompt: 'Translate.',
			targetLang: 'English',
			masked: 'да, щас скину',
			hasPlaceholders: false,
			glossaryBlock: '',
			contextLines: lines,
			replyContext: 'Alex: can you send the build?',
			mode: 'incoming',
		});

		assert.notEqual(outgoing.contextBlock, incoming.contextBlock);
	});
});
