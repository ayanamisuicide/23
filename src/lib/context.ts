import { flux } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import {
	buildDialogueContext,
	DEFAULT_CONTEXT_MESSAGES,
	parseTimestampMs,
	type ContextMessageLike,
	type DialogueContext,
} from '~/lib/context-format';
import { asReadonlyMessageList, type MessageCollection } from '~/lib/message-store';

type MessageStoreLike = {
	getMessages?: (channelId: string) => MessageCollection<ContextMessageLike> | undefined;
	getMessage?: (channelId: string, messageId: string) => ContextMessageLike | undefined;
};

type PendingReplyStoreLike = {
	getPendingReply?: (channelId: string) => { message?: ContextMessageLike } | undefined;
};

function getCurrentUserId(): string | undefined {
	try {
		return flux.getStore('User').getCurrentUser()?.id;
	} catch {
		return undefined;
	}
}

function getMessageStore(): MessageStoreLike | undefined {
	try {
		return flux.getStore('Message') as unknown as MessageStoreLike | undefined;
	} catch {
		return undefined;
	}
}

function getPendingReplyMessage(channelId: string): ContextMessageLike | undefined {
	try {
		const store = (flux.getStore as (name: string) => PendingReplyStoreLike | undefined)(
			'PendingReply',
		);

		return store?.getPendingReply?.(channelId)?.message;
	} catch {
		return undefined;
	}
}

function resolveReplyMessage(
	store: MessageStoreLike | undefined,
	list: readonly ContextMessageLike[],
	channelId: string,
	target?: ContextMessageLike,
	explicitReplyId?: string,
): ContextMessageLike | undefined {
	if (target?.referenced_message) {
		return target.referenced_message;
	}

	const replyId = explicitReplyId || target?.messageReference?.message_id;

	if (replyId) {
		const fromList = list.find((item) => item?.id === replyId);

		if (fromList) return fromList;

		const fromStore = store?.getMessage?.(channelId, replyId);

		if (fromStore) return fromStore;
	}

	if (!target) {
		return getPendingReplyMessage(channelId);
	}

	return undefined;
}

export function getRecentDialogueContext(
	channelId?: string,
	messageId?: string,
	options?: {
		maxMessages?: number;
		replyToMessageId?: string;
	},
): DialogueContext {
	if (!settings.contextEnabled || !channelId || !messageId) return { lines: [] };

	try {
		const store = getMessageStore();
		const list = asReadonlyMessageList(store?.getMessages?.(channelId));

		if (!list.length) return { lines: [] };

		let index = -1;

		for (let i = list.length - 1; i >= 0; i--) {
			if (list[i]?.id === messageId) {
				index = i;
				break;
			}
		}

		if (index < 0) return { lines: [] };

		const target = list[index];
		const targetTimestampMs = parseTimestampMs(target?.timestamp);
		const replyMessage = resolveReplyMessage(
			store,
			list,
			channelId,
			target,
			options?.replyToMessageId,
		);

		return buildDialogueContext({
			messages: list,
			startIndex: index - 1,
			targetTimestampMs,
			maxMessages: options?.maxMessages ?? DEFAULT_CONTEXT_MESSAGES,
			currentUserId: getCurrentUserId(),
			replyMessage,
		});
	} catch {
		return { lines: [] };
	}
}

export function getLatestDialogueContext(
	channelId?: string,
	options?: {
		maxMessages?: number;
		replyToMessageId?: string;
	},
): DialogueContext {
	if (!settings.contextEnabled || !channelId) return { lines: [] };

	try {
		const store = getMessageStore();
		const list = asReadonlyMessageList(store?.getMessages?.(channelId));
		const replyMessage = resolveReplyMessage(
			store,
			list,
			channelId,
			undefined,
			options?.replyToMessageId,
		);

		if (!list.length && !replyMessage) return { lines: [] };

		return buildDialogueContext({
			messages: list,
			startIndex: list.length - 1,
			targetTimestampMs: Date.now(),
			maxMessages: options?.maxMessages ?? DEFAULT_CONTEXT_MESSAGES,
			currentUserId: getCurrentUserId(),
			replyMessage,
		});
	} catch {
		return { lines: [] };
	}
}

export function getRecentContext(
	channelId?: string,
	messageId?: string,
	maxMessages = DEFAULT_CONTEXT_MESSAGES,
): string[] {
	return getRecentDialogueContext(channelId, messageId, { maxMessages }).lines;
}

export function getLatestChannelContext(
	channelId?: string,
	maxMessages = DEFAULT_CONTEXT_MESSAGES,
): string[] {
	return getLatestDialogueContext(channelId, { maxMessages }).lines;
}
