import {
	extractMessageText,
	type MessageEmbed,
	type MessageSnapshot,
} from '~/lib/message-extract';

export type ContextMessageLike = {
	id?: string;
	content?: string;
	embeds?: MessageEmbed[];
	messageSnapshots?: MessageSnapshot[];
	message_snapshots?: MessageSnapshot[];
	timestamp?: unknown;
	author?: {
		id?: string;
		globalName?: string | null;
		username?: string;
	};
	referenced_message?: ContextMessageLike | null;
	messageReference?: {
		message_id?: string;
	} | null;
};

export type DialogueContext = {
	lines: string[];
	replyLine?: string;
};

export const DEFAULT_CONTEXT_MESSAGES = 7;
export const MAX_CONTEXT_LOOKBACK = 16;
export const MAX_CONTEXT_LINE_CHARS = 240;
export const MAX_CONTEXT_AGE_MS = 60 * 60 * 1000;

export function parseTimestampMs(raw: unknown): number | null {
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

function formatSpeaker(
	author: ContextMessageLike['author'],
	currentUserId?: string,
): string {
	const displayName = author?.globalName || author?.username || 'User';

	if (currentUserId && author?.id && author.id === currentUserId) {
		return 'You';
	}

	return displayName;
}

export function formatContextLine(
	item: ContextMessageLike,
	currentUserId?: string,
	maxChars = MAX_CONTEXT_LINE_CHARS,
): string | null {
	const { text } = extractMessageText(item);

	if (!text) return null;

	const compact = text.replace(/\s+/g, ' ').trim();

	if (!compact) return null;

	const clipped = compact.length > maxChars ? `${compact.slice(0, maxChars)}…` : compact;
	const speaker = formatSpeaker(item.author, currentUserId);

	return `${speaker}: ${clipped}`;
}

export function buildDialogueContext(params: {
	messages: readonly ContextMessageLike[];
	startIndex: number;
	targetTimestampMs: number | null;
	maxMessages?: number;
	currentUserId?: string;
	replyMessage?: ContextMessageLike | null;
}): DialogueContext {
	const {
		messages,
		startIndex,
		targetTimestampMs,
		maxMessages = DEFAULT_CONTEXT_MESSAGES,
		currentUserId,
		replyMessage,
	} = params;
	const lines: string[] = [];

	const lowerBound = Math.max(0, startIndex - MAX_CONTEXT_LOOKBACK + 1);

	for (let i = startIndex; i >= lowerBound; i--) {
		const item = messages[i];

		if (!item) continue;

		if (targetTimestampMs !== null) {
			const itemTs = parseTimestampMs(item.timestamp);

			if (itemTs !== null && targetTimestampMs - itemTs > MAX_CONTEXT_AGE_MS) {
				break;
			}
		}

		const line = formatContextLine(item, currentUserId);

		if (!line) continue;

		lines.unshift(line);

		if (lines.length >= maxMessages) break;
	}

	const replyLine = replyMessage
		? (formatContextLine(replyMessage, currentUserId) ?? undefined)
		: undefined;

	return { lines, replyLine };
}
