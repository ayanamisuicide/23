import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseOutgoingMessage } from '../src/lib/outgoing-parser.ts';

describe('outgoing-parser', () => {
	it('passes through empty, whitespace, and slash commands', () => {
		const opts = { channelEnabled: true, prefixEnabled: true, outgoingLang: 'English' };

		assert.deepEqual(parseOutgoingMessage('', opts), { action: 'passthrough', text: '' });
		assert.deepEqual(parseOutgoingMessage('   ', opts), { action: 'passthrough', text: '   ' });
		assert.deepEqual(parseOutgoingMessage('/giphy cat', opts), {
			action: 'passthrough',
			text: '/giphy cat',
		});
	});

	it('triggers one-off translation via language prefixes even when channel is off', () => {
		const opts = { channelEnabled: false, prefixEnabled: true, outgoingLang: 'English' };

		assert.deepEqual(parseOutgoingMessage('!en привет как дела', opts), {
			action: 'translate',
			text: 'привет как дела',
			targetLang: 'English',
			forced: true,
		});
		assert.deepEqual(parseOutgoingMessage('!jp доброе утро\nкак спалось', opts), {
			action: 'translate',
			text: 'доброе утро\nкак спалось',
			targetLang: 'Japanese',
			forced: true,
		});
		assert.deepEqual(parseOutgoingMessage('!tr тест', { ...opts, outgoingLang: 'German' }), {
			action: 'translate',
			text: 'тест',
			targetLang: 'German',
			forced: true,
		});
	});

	it('strips !raw and ! bypass prefixes when channel auto-outgoing is enabled', () => {
		const opts = { channelEnabled: true, prefixEnabled: true, outgoingLang: 'English' };

		assert.deepEqual(parseOutgoingMessage('!raw оставь на русском', opts), {
			action: 'raw',
			text: 'оставь на русском',
		});
		assert.deepEqual(parseOutgoingMessage('! оставь так', opts), {
			action: 'raw',
			text: 'оставь так',
		});
	});

	it('does not treat !raw as bypass when channel auto-outgoing is disabled', () => {
		const opts = { channelEnabled: false, prefixEnabled: true, outgoingLang: 'English' };

		assert.deepEqual(parseOutgoingMessage('!raw hello', opts), {
			action: 'passthrough',
			text: '!raw hello',
		});
	});

	it('ignores unknown prefixes and respects prefixEnabled=false', () => {
		assert.deepEqual(
			parseOutgoingMessage('!xyz привет', {
				channelEnabled: false,
				prefixEnabled: true,
				outgoingLang: 'English',
			}),
			{ action: 'passthrough', text: '!xyz привет' },
		);

		assert.deepEqual(
			parseOutgoingMessage('!en привет', {
				channelEnabled: false,
				prefixEnabled: false,
				outgoingLang: 'English',
			}),
			{ action: 'passthrough', text: '!en привет' },
		);
	});

	it('translates non-target-script messages when channel is enabled and skips target-script or non-text messages', () => {
		const opts = { channelEnabled: true, prefixEnabled: true, outgoingLang: 'English' };

		assert.deepEqual(parseOutgoingMessage('погнали в катку <@123456>', opts), {
			action: 'translate',
			text: 'погнали в катку <@123456>',
			targetLang: 'English',
			forced: false,
		});

		assert.deepEqual(parseOutgoingMessage('I think this is fine and it works', opts), {
			action: 'passthrough',
			text: 'I think this is fine and it works',
		});

		assert.deepEqual(parseOutgoingMessage('https://example.com <:pepe:123456789012345678>', opts), {
			action: 'passthrough',
			text: 'https://example.com <:pepe:123456789012345678>',
		});

		assert.deepEqual(parseOutgoingMessage('!en https://example.com', opts), {
			action: 'raw',
			text: 'https://example.com',
		});
	});
});
