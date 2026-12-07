import { flux, metro, toasts } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { getLatestDialogueContext, getRecentDialogueContext } from '~/lib/context';
import type { DialogueContext } from '~/lib/context-format';
import {
	getConfiguredApiKeys,
	translateWithAutoQuota,
	type TranslationResult,
} from '~/lib/gemini';

export const DISCORD_MAX_MESSAGE_LENGTH = 2000;
export const DISCORD_NITRO_MESSAGE_LENGTH = 4000;

export function getDiscordMaxMessageLength(): number {
	try {
		const user = flux.getStore('User').getCurrentUser();

		return user?.premiumType === 2 ? DISCORD_NITRO_MESSAGE_LENGTH : DISCORD_MAX_MESSAGE_LENGTH;
	} catch {
		return DISCORD_MAX_MESSAGE_LENGTH;
	}
}

export type MessageActionsModule = {
	sendMessage?: (channelId: string, message: Record<string, unknown>, ...rest: unknown[]) => unknown;
	editMessage?: (
		channelId: string,
		messageId: string,
		message: { content: string },
	) => Promise<unknown> | unknown;
};

let cachedMessageActions: MessageActionsModule | undefined;
let bypassSendDepth = 0;

export function isBypassingOutgoingSend(): boolean {
	return bypassSendDepth > 0;
}

export function runWithOutgoingSendBypass<T>(fn: () => T): T {
	bypassSendDepth += 1;

	try {
		return fn();
	} finally {
		bypassSendDepth -= 1;
	}
}

export function getMessageActions(): MessageActionsModule | undefined {
	if (cachedMessageActions?.sendMessage) return cachedMessageActions;

	const apiMessages = metro.api.Messages as MessageActionsModule | undefined;

	if (apiMessages && typeof apiMessages.sendMessage === 'function') {
		cachedMessageActions = apiMessages;
		return cachedMessageActions;
	}

	const found = metro.findByProps('sendMessage', 'editMessage', {
		lazy: false,
	}) as MessageActionsModule | null | undefined;

	if (found && typeof found.sendMessage === 'function') {
		cachedMessageActions = found;
		return cachedMessageActions;
	}

	return undefined;
}

export function sendRawChannelMessage(channelId: string, content: string): boolean {
	const actions = getMessageActions();

	if (!actions?.sendMessage) return false;

	runWithOutgoingSendBypass(() => {
		void actions.sendMessage?.(channelId, {
			content,
			tts: false,
			invalidEmojis: [],
			validNonShortcutEmojis: [],
		});
	});

	return true;
}

export function isChannelOutgoingTranslated(channelId: string): boolean {
	return (settings.outgoingChannels ?? []).includes(channelId);
}

export function toggleChannelOutgoingTranslate(channelId: string): boolean {
	const next = new Set(settings.outgoingChannels ?? []);
	let enabled: boolean;

	if (next.has(channelId)) {
		next.delete(channelId);
		enabled = false;
	} else {
		next.add(channelId);
		enabled = true;
	}

	settings.outgoingChannels = [...next];
	return enabled;
}

export function disableAllOutgoingChannels(): void {
	settings.outgoingChannels = [];
}

export async function translateOutgoingText(
	channelId: string,
	text: string,
	targetLang: string,
	options?: {
		messageId?: string;
		replyToMessageId?: string;
		dialogue?: DialogueContext;
		bypassCache?: boolean;
		customPromptOverride?: string;
		signal?: AbortSignal;
	},
): Promise<TranslationResult> {
	const dialogue =
		options?.dialogue ??
		(options?.messageId
			? getRecentDialogueContext(channelId, options.messageId, {
					replyToMessageId: options.replyToMessageId,
				})
			: getLatestDialogueContext(channelId, {
					replyToMessageId: options?.replyToMessageId,
				}));

	return translateWithAutoQuota(text, {
		targetLang: targetLang.trim() || (settings.outgoingLang ?? '').trim() || 'English',
		disableTwoWay: true,
		contextLines: dialogue.lines,
		replyContext: dialogue.replyLine,
		mode: 'outgoing',
		bypassCache: options?.bypassCache,
		customPromptOverride: options?.customPromptOverride,
		signal: options?.signal,
	});
}

export async function applyMessageEdit(
	channelId: string,
	messageId: string,
	nextContent: string,
	usedModel?: string,
): Promise<void> {
	const actions = getMessageActions();

	if (!actions?.editMessage) {
		toasts.show({
			title: messages.TRANSLATE_ERROR,
			content: messages.OUTGOING_EDIT_UNAVAILABLE,
		});
		return;
	}

	try {
		await runWithOutgoingSendBypass(() =>
			actions.editMessage?.(channelId, messageId, { content: nextContent }),
		);
		toasts.show({
			title: usedModel
				? format('OUTGOING_EDITED', { model: usedModel })
				: messages.OUTGOING_EDITED_SIMPLE,
		});
	} catch (error) {
		toasts.show({
			title: messages.TRANSLATE_ERROR,
			content: error instanceof Error ? error.message : String(error),
		});
	}
}

export async function translateAndEditMessage(
	channelId: string,
	messageId: string,
	originalText: string,
	targetLang?: string,
): Promise<void> {
	if (!getConfiguredApiKeys().length) {
		toasts.show({ title: messages.SYNC_NO_KEY });
		return;
	}

	const actions = getMessageActions();

	if (!actions?.editMessage) {
		toasts.show({
			title: messages.TRANSLATE_ERROR,
			content: messages.OUTGOING_EDIT_UNAVAILABLE,
		});
		return;
	}

	const resolvedLang = targetLang?.trim() || (settings.outgoingLang ?? '').trim() || 'English';

	toasts.show({ title: messages.OUTGOING_EDITING });

	try {
		const result = await translateOutgoingText(channelId, originalText, resolvedLang, {
			messageId,
		});

		await applyMessageEdit(channelId, messageId, result.translated, result.usedModel);
	} catch (error) {
		toasts.show({
			title: messages.TRANSLATE_ERROR,
			content: error instanceof Error ? error.message : String(error),
		});
	}
}
