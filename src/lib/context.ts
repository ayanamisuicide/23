import { flux } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import { extractMessageText, type MessageEmbed } from '~/lib/message-extract';
import { toMessageArray, type MessageCollection } from '~/lib/message-store';

type RawStoredMessage = {
	id?: string;
	content?: string;
	embeds?: MessageEmbed[];
	timestamp?: unknown;
	author?: {
		id?: string;
		globalName?: string | null;
		username?: string;
	};
};

type MessageStoreLike = {
	getMessages?: (channelId: string) => MessageCollection<RawStoredMessage> | undefined;
};

const MAX_CONTEXT_LOOKBACK = 6;
const MAX_LINE_CHARS = 180;
const MAX_AGE_MS = 15 * 60 * 1000;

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

function collectContextLines(
	list: readonly RawStoredMessage[],
	startIndex: number,
	targetTs: number | null,
	maxMessages: number,
): string[] {
	const lines: string[] = [];

	for (let i = startIndex; i >= Math.max(0, startIndex - MAX_CONTEXT_LOOKBACK + 1); i--) {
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

		return collectContextLines(list, index - 1, targetTs, maxMessages);
	} catch {
		return [];
	}
}

export function getLatestChannelContext(channelId?: string, maxMessages = 3): string[] {
	if (!settings.contextEnabled || !channelId) return [];

	try {
		const store = flux.getStore('Message') as unknown as MessageStoreLike | undefined;
		const list = toMessageArray(store?.getMessages?.(channelId));

		if (!list.length) return [];

		return collectContextLines(list, list.length - 1, Date.now(), maxMessages);
	} catch {
		return [];
	}
}
