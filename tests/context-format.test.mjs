import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildDialogueContext } from '../src/lib/context-format.ts';

describe('context-format', () => {
	it('collects up to 7 recent messages in chronological order and tags own messages as You', () => {
		const baseTs = Date.UTC(2026, 11, 7, 19, 0, 0);
		const messages = [
			{ id: '1', content: 'oldest skipped', timestamp: baseTs - 9 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '2', content: 'msg 1', timestamp: baseTs - 8 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '3', content: 'msg 2', timestamp: baseTs - 7 * 60_000, author: { id: 'me', globalName: 'Ayanami' } },
			{ id: '4', content: 'https://example.com', timestamp: baseTs - 6 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '5', content: 'msg 3', timestamp: baseTs - 5 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '6', content: 'msg 4', timestamp: baseTs - 4 * 60_000, author: { id: 'me', globalName: 'Ayanami' } },
			{ id: '7', content: 'msg 5', timestamp: baseTs - 3 * 60_000, author: { id: 'u3', username: 'sam' } },
			{ id: '8', content: 'msg 6', timestamp: baseTs - 2 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '9', content: 'msg 7', timestamp: baseTs - 1 * 60_000, author: { id: 'me', globalName: 'Ayanami' } },
		];

		const ctx = buildDialogueContext({
			messages,
			startIndex: messages.length - 1,
			targetTimestampMs: baseTs,
			currentUserId: 'me',
		});

		assert.deepEqual(ctx.lines, [
			'Alex: msg 1',
			'You: msg 2',
			'Alex: msg 3',
			'You: msg 4',
			'sam: msg 5',
			'Alex: msg 6',
			'You: msg 7',
		]);
		assert.equal(ctx.replyLine, undefined);
	});

	it('stops collecting messages older than 60 minutes while preserving explicit reply context', () => {
		const now = Date.UTC(2026, 11, 7, 19, 0, 0);
		const messages = [
			{ id: '1', content: 'from 2 hours ago', timestamp: now - 120 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '2', content: 'from 20 minutes ago', timestamp: now - 20 * 60_000, author: { id: 'u2', globalName: 'Alex' } },
			{ id: '3', content: 'from 5 minutes ago', timestamp: now - 5 * 60_000, author: { id: 'me', globalName: 'Ayanami' } },
		];

		const ctx = buildDialogueContext({
			messages,
			startIndex: messages.length - 1,
			targetTimestampMs: now,
			currentUserId: 'me',
			replyMessage: messages[0],
		});

		assert.deepEqual(ctx.lines, ['Alex: from 20 minutes ago', 'You: from 5 minutes ago']);
		assert.equal(ctx.replyLine, 'Alex: from 2 hours ago');
	});
});
