import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
	hasTranslatableText,
	isAlreadyInTargetScript,
	protectDiscordTokens,
	restoreDiscordTokens,
} from '../src/lib/text-guard.ts';

describe('text-guard', () => {
	it('masks and restores Discord tokens, code blocks, emojis, mentions, and URLs', () => {
		const input =
			'Hey <@!123456789012345678> check `const price = "$&"` and https://example.com/$1 <:pepe:123456789012345678> ```js\nconsole.log("$1");\n```';
		const protectedText = protectDiscordTokens(input);

		assert.equal(protectedText.hasTranslatable, true);
		assert.equal(protectedText.tokens.length, 5);
		assert.equal(
			protectedText.masked,
			'Hey [[T0]] check [[T1]] and [[T2]] [[T3]] [[T4]]',
		);

		const translated = 'Привет [[T0]] проверь [[T1]] и [[T2]] [[T3]] [[T4]]';
		const restored = restoreDiscordTokens(translated, protectedText.tokens);

		assert.equal(
			restored,
			'Привет <@!123456789012345678> проверь `const price = "$&"` и https://example.com/$1 <:pepe:123456789012345678> ```js\nconsole.log("$1");\n```',
		);
	});

	it('tolerates whitespace and lowercase inside placeholders during restoration', () => {
		const restored = restoreDiscordTokens('Смотри [[ t0 ]] и [[T1]]', [
			'https://example.com',
			'<#987654321098765432>',
		]);

		assert.equal(restored, 'Смотри https://example.com и <#987654321098765432>');
	});

	it('leaves out-of-range placeholders untouched', () => {
		const restored = restoreDiscordTokens('Keep [[T0]] and [[T9]]', ['<@123456789012345678>']);

		assert.equal(restored, 'Keep <@123456789012345678> and [[T9]]');
	});

	it('detects messages with no translatable text', () => {
		assert.equal(hasTranslatableText('https://discord.gg/abc <@123456789012345678>'), false);
		assert.equal(hasTranslatableText('<a:dance:123456789012345678> 12345 !!!'), false);
		assert.equal(hasTranslatableText('```ts\nconst x = 1;\n```'), false);
		assert.equal(hasTranslatableText('Hello world!'), true);
	});

	it('conservatively detects target scripts', () => {
		assert.equal(isAlreadyInTargetScript('Привет, как дела сегодня?', 'Russian'), true);
		assert.equal(isAlreadyInTargetScript('Hello, how are you doing today?', 'Russian'), false);
		assert.equal(isAlreadyInTargetScript('Привіт, як твої справи?', 'Ukrainian'), true);
		assert.equal(isAlreadyInTargetScript('Що ти зараз робиш?', 'Ukrainian'), true);
		assert.equal(isAlreadyInTargetScript('こんにちは世界です', 'Japanese'), true);
		assert.equal(isAlreadyInTargetScript('こんにちは世界です', '日本語'), true);
		assert.equal(isAlreadyInTargetScript('안녕하세요 반갑습니다', 'Korean'), true);
		assert.equal(isAlreadyInTargetScript('안녕하세요 반갑습니다', '한국어'), true);
		assert.equal(isAlreadyInTargetScript('This is what I know about that', 'English'), true);
		assert.equal(isAlreadyInTargetScript('ok', 'Russian'), false);
	});

	it('distinguishes Russian from Ukrainian, Bulgarian, Serbian, and Belarusian Cyrillic', () => {
		assert.equal(isAlreadyInTargetScript('Привіт, як твої справи?', 'Russian'), false);
		assert.equal(isAlreadyInTargetScript('Що ти зараз робиш?', 'Russian'), false);
		assert.equal(isAlreadyInTargetScript('Това е тест, няма проблем', 'Russian'), false);
		assert.equal(isAlreadyInTargetScript('Шта радиш, нисам видео ово', 'Russian'), false);
		assert.equal(isAlreadyInTargetScript('Прывітанне, як справы ў цябе?', 'Russian'), false);

		assert.equal(isAlreadyInTargetScript('Привет, как дела сегодня?', 'Ukrainian'), false);
		assert.equal(isAlreadyInTargetScript('Это очень простой текст', 'Ukrainian'), false);
		assert.equal(isAlreadyInTargetScript('Това е тест, няма проблем', 'Ukrainian'), false);
		assert.equal(isAlreadyInTargetScript('Шта радиш, нисам видео ово', 'Ukrainian'), false);
	});

	it('preserves balanced parentheses inside URLs without breaking markdown links', () => {
		const input =
			'Check [Rust](https://en.wikipedia.org/wiki/Rust_(programming_language)) right now';
		const protectedText = protectDiscordTokens(input);

		assert.deepEqual(protectedText.tokens, [
			'https://en.wikipedia.org/wiki/Rust_(programming_language)',
		]);
		assert.equal(protectedText.masked, 'Check [Rust]([[T0]]) right now');
		assert.equal(
			restoreDiscordTokens('Проверь [Rust]([[T0]]) сейчас', protectedText.tokens),
			'Проверь [Rust](https://en.wikipedia.org/wiki/Rust_(programming_language)) сейчас',
		);
	});

	it('detects Chinese and major European languages conservatively without English false positives', () => {
		assert.equal(isAlreadyInTargetScript('今天天气真不错，我们去吃饭吧', 'Chinese'), true);
		assert.equal(isAlreadyInTargetScript('こんにちは世界です', 'Chinese'), false);

		assert.equal(isAlreadyInTargetScript('Ich kann heute nicht kommen, danke!', 'German'), true);
		assert.equal(isAlreadyInTargetScript('This is a normal English sentence', 'German'), false);

		assert.equal(isAlreadyInTargetScript('Hola, gracias por todo, estoy muy bien', 'Spanish'), true);
		assert.equal(isAlreadyInTargetScript('This is a normal English sentence', 'Spanish'), false);

		assert.equal(isAlreadyInTargetScript("Bonjour, merci beaucoup, c'est très bien", 'French'), true);
		assert.equal(isAlreadyInTargetScript('This is a normal English sentence', 'French'), false);

		assert.equal(isAlreadyInTargetScript('Merhaba, bugün çok güzel bir gün', 'Turkish'), true);
		assert.equal(isAlreadyInTargetScript('This is a normal English sentence', 'Turkish'), false);

		assert.equal(isAlreadyInTargetScript('Cześć, bardzo dziękuję, wszystko jest ok', 'Polish'), true);
		assert.equal(isAlreadyInTargetScript('This is a normal English sentence', 'Polish'), false);
	});
});
