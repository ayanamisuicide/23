import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { extractEmbedText, extractMessageText } from '../src/lib/message-extract.ts';
import { toMessageArray } from '../src/lib/message-store.ts';

describe('message-extract & message-store', () => {
	it('prefers message content over embed text when content is translatable', () => {
		const res = extractMessageText({
			content: 'Hello there',
			embeds: [{ title: 'Embed Title', description: 'Embed Desc' }],
		});

		assert.deepEqual(res, { text: 'Hello there', isEmbedOnly: false });
	});

	it('falls back to embed text when message content is empty or only links', () => {
		const res = extractMessageText({
			content: 'https://example.com',
			embeds: [
				{
					rawTitle: 'Patch Notes',
					rawDescription: 'Fixed bugs',
					fields: [{ name: 'Speed', value: '2x faster' }],
				},
			],
		});

		assert.equal(res.isEmbedOnly, true);
		assert.equal(res.text, 'Patch Notes\nFixed bugs\nSpeed: 2x faster');
	});

	it('uses footer only when embed has no title, description, or fields', () => {
		assert.equal(
			extractEmbedText([{ footer: { text: 'Footer only' } }]),
			'Footer only',
		);
		assert.equal(
			extractEmbedText([{ title: 'Title', footer: { text: 'Ignored footer' } }]),
			'Title',
		);
	});

	it('extracts text and embeds from forwarded messageSnapshots and message_snapshots', () => {
		const camel = extractMessageText({
			content: '',
			messageSnapshots: [{ message: { content: 'Forwarded hello world' } }],
		});

		assert.deepEqual(camel, { text: 'Forwarded hello world', isEmbedOnly: true });

		const snake = extractMessageText({
			content: '',
			message_snapshots: [
				{
					message: {
						content: '',
						embeds: [{ title: 'Announcement', description: 'Server maintenance soon' }],
					},
				},
			],
		});

		assert.deepEqual(snake, {
			text: 'Announcement\nServer maintenance soon',
			isEmbedOnly: true,
		});
	});

	it('normalizes array, _array, and toArray message collections', () => {
		const a = [{ id: '1' }, { id: '2' }];

		assert.deepEqual(toMessageArray(a), a);
		assert.deepEqual(toMessageArray({ _array: a }), a);
		assert.deepEqual(toMessageArray({ toArray: () => a }), a);
		assert.deepEqual(toMessageArray(undefined), []);
	});
});
