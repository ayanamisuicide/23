import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatInlinePending, formatInlineTranslation } from '../src/lib/inline-format.ts';

describe('inline-format', () => {
	it('renders animated pending frames cleanly without duplicating prefixes or dots', () => {
		assert.equal(
			formatInlinePending('Hello', '⏳ Перевожу...', 0),
			'Hello\n-# *✦ Перевожу.*',
		);
		assert.equal(
			formatInlinePending('Hello', '⏳ Перевожу...', 1),
			'Hello\n-# *✧ Перевожу..*',
		);
		assert.equal(
			formatInlinePending('Hello', '⏳ Перевожу...', 2),
			'Hello\n-# *✦ Перевожу...*',
		);
	});

	it('renders plain below-original translations in italic subtext with model tag, latency, and cache badge', () => {
		assert.equal(
			formatInlineTranslation({
				original: 'Hello world',
				translated: 'Привет мир',
				usedModel: 'gemini-flash-latest',
				targetLang: 'Russian',
				inlineStyle: 'below',
				showModelTag: true,
			}),
			'Hello world\n-# *Привет мир* ✦ gemini-flash-latest → Russian',
		);

		assert.equal(
			formatInlineTranslation({
				original: 'Hello world',
				translated: 'Привет мир',
				usedModel: 'gemini-flash-latest',
				targetLang: 'Russian',
				inlineStyle: 'below',
				showModelTag: true,
				latencyMs: 640,
			}),
			'Hello world\n-# *Привет мир* ✦ gemini-flash-latest → Russian • 0.6s',
		);

		assert.equal(
			formatInlineTranslation({
				original: 'Hello world',
				translated: 'Привет мир',
				usedModel: 'gemini-flash-latest',
				targetLang: 'Russian',
				inlineStyle: 'below',
				showModelTag: true,
				cached: true,
			}),
			'Hello world\n-# *Привет мир* ✦ gemini-flash-latest → Russian • ⚡',
		);
	});

	it('avoids breaking asterisks, inline code, and quotes in below-original mode', () => {
		const out = formatInlineTranslation({
			original: 'This is **important** check `foo`',
			translated: 'Это **важно** проверь `foo`\n> цитата',
			usedModel: 'gemini-2.5-flash',
			targetLang: 'Russian',
			inlineStyle: 'below',
			showModelTag: false,
		});

		assert.equal(
			out,
			'This is **important** check `foo`\n-# Это **важно** проверь `foo`\n-# > цитата',
		);
	});

	it('preserves fenced code blocks verbatim and places model tag on a separate subtext line', () => {
		const out = formatInlineTranslation({
			original: 'Look:\n```js\nconst a = 1;\n```',
			translated: 'Смотри:\n```js\n  const a = 1;\n```',
			usedModel: 'gemini-flash-latest',
			targetLang: 'Russian',
			inlineStyle: 'below',
			showModelTag: true,
		});

		assert.equal(
			out,
			'Look:\n```js\nconst a = 1;\n```\n-# *Смотри:*\n```js\n  const a = 1;\n```\n-# ✦ gemini-flash-latest → Russian',
		);
	});

	it('supports replace mode with and without model tag', () => {
		assert.equal(
			formatInlineTranslation({
				original: 'Hello',
				translated: 'Привет',
				usedModel: 'gemini-flash-latest',
				targetLang: 'Russian',
				inlineStyle: 'replace',
				showModelTag: true,
			}),
			'Привет\n-# ✦ gemini-flash-latest → Russian',
		);

		assert.equal(
			formatInlineTranslation({
				original: 'Hello',
				translated: 'Привет',
				usedModel: 'gemini-flash-latest',
				targetLang: 'Russian',
				inlineStyle: 'replace',
				showModelTag: false,
			}),
			'Привет',
		);
	});
});
