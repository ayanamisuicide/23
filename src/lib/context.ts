import { flux } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import { extractMessageText, type MessageEmbed } from '~/lib/message-extract';

type RawStoredMessage = {
	id?: string;
	content?: string;
	embeds?: MessageEmbed[];
	timestamp?: unknown;
	author?: {
		globalName?: string | null;
		username?: string;
	};
};

type MessageCollection =
	| RawStoredMessage[]
	| {
			_array?: RawStoredMessage[];
			toArray?: () => RawStoredMessage[];
	  };

type MessageStoreLike = {
	getMessages?: (channelId: string) => MessageCollection | undefined;
};

const MAX_CONTEXT_LOOKBACK = 6;
const MAX_LINE_CHARS = 180;
const MAX_AGE_MS = 15 * 60 * 1000;

function toMessageArray(collection: MessageCollection | undefined): RawStoredMessage[] {
	if (!collection) return [];
	if (Array.isArray(collection)) return collection;
	if (Array.isArray(collection._array)) return collection._array;
	if (typeof collection.toArray === 'function') {
		const arr = collection.toArray();

		return Array.isArray(arr) ? arr : [];
	}

	return [];
}

function parseTimestampMs(raw: unknown): number | null {
	if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
	if (typeof raw === 'string') {
		const ms = Date.parse(raw);

		return Number.isNaN(ms) ? null : ms;
	}

	if (typeof raw === 'object' && raw !== null && 'valueOf' in raw) {
		const val = Number((raw as { valueOf: () => unknown }).valueOf());

		return Number.isFinite(val) ? val : null;
	}

	return null;
}

export function getRecentContext(
	channelId?: string,
	messageId?: string,
	maxMessages = 3,
): string[] {
	if (!settings.contextEnabled || !channelId || !messageId) return [];

	try {
		const store = flux.getStore('Message') as unknown as MessageStoreLike | undefined;
		const list = toMessageArray(store?.getMessages?.(channelId));

		if (!list.length) return [];

		const index = list.findIndex((item) => item?.id === messageId);

		if (index <= 0) return [];

		const targetTs = parseTimestampMs(list[index]?.timestamp);
		const lines: string[] = [];

		for (let i = index - 1; i >= Math.max(0, index - MAX_CONTEXT_LOOKBACK); i--) {
			const item = list[i];

			if (!item) continue;

			if (targetTs !== null) {
				const itemTs = parseTimestampMs(item.timestamp);

				if (itemTs !== null && targetTs - itemTs > MAX_AGE_MS) break;
			}

			const { text } = extractMessageText(item);

			if (!text) continue;

			const compact = text.replace(/\s+/g, ' ').trim();
			const clipped =
				compact.length > MAX_LINE_CHARS ? `${compact.slice(0, MAX_LINE_CHARS)}…` : compact;
			const author = item.author?.globalName || item.author?.username || 'User';

			lines.unshift(`${author}: ${clipped}`);

			if (lines.length >= maxMessages) break;
		}

		return lines;
	} catch {
		return [];
	}
}
