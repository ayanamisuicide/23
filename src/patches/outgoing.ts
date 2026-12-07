import { metro, patcher, toasts } from '@unbound-app/api';
import { messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { openOutgoingSheet } from '~/components/outgoing-sheet';
import { cleanApiKey } from '~/lib/gemini';
import {
	getMessageActions,
	isBypassingOutgoingSend,
	isChannelOutgoingTranslated,
	runWithOutgoingSendBypass,
	translateOutgoingText,
} from '~/lib/outgoing';
import { parseOutgoingMessage } from '~/lib/outgoing-parser';

type SendActionsHost = {
	sendMessage: (
		channelId: string,
		message: Record<string, unknown>,
		...rest: unknown[]
	) => unknown;
};

let cleanupOutgoingPatch: (() => void) | undefined;
const channelSendQueues = new Map<string, Promise<unknown>>();

function extractReplyMessageId(rest: readonly unknown[]): string | undefined {
	for (const arg of rest) {
		if (!arg || typeof arg !== 'object') continue;

		const record = arg as {
			messageReference?: { message_id?: unknown };
			replyOptions?: { messageReference?: { message_id?: unknown } };
		};
		const direct = record.messageReference?.message_id;

		if (typeof direct === 'string' && direct) return direct;

		const nested = record.replyOptions?.messageReference?.message_id;

		if (typeof nested === 'string' && nested) return nested;
	}

	return undefined;
}

function enqueueChannelSend<T>(channelId: string, task: () => Promise<T>): Promise<T> {
	const previous = channelSendQueues.get(channelId) ?? Promise.resolve();
	const next = previous.catch(() => undefined).then(task);
	const settled = next.then(
		() => undefined,
		() => undefined,
	);

	channelSendQueues.set(channelId, settled);

	void settled.finally(() => {
		if (channelSendQueues.get(channelId) === settled) {
			channelSendQueues.delete(channelId);
		}
	});

	return next;
}

export function unpatchOutgoingMessages(): void {
	cleanupOutgoingPatch?.();
	cleanupOutgoingPatch = undefined;
	channelSendQueues.clear();
}

export function patchOutgoingMessages(): void {
	unpatchOutgoingMessages();

	const actions = getMessageActions();

	if (!actions || typeof actions.sendMessage !== 'function') {
		logger.warn('Outgoing translation skipped: MessageActions.sendMessage not found.');
		return;
	}

	cleanupOutgoingPatch = patcher.instead(
		actions as SendActionsHost,
		'sendMessage',
		({ args, this: self, original }) => {
			const callOriginal = (nextArgs: Parameters<SendActionsHost['sendMessage']>) =>
				runWithOutgoingSendBypass(() => original.apply(self, nextArgs));

			if (isBypassingOutgoingSend()) {
				return callOriginal(args);
			}

		const [channelId, message, ...rest] = args as [
			string | undefined,
			Record<string, unknown> | undefined,
			...unknown[],
		];

		if (!channelId || !message || typeof message.content !== 'string') {
			return callOriginal(args);
		}

		const parsed = parseOutgoingMessage(message.content, {
			channelEnabled: isChannelOutgoingTranslated(channelId),
			prefixEnabled: settings.outgoingPrefixEnabled ?? true,
			outgoingLang: settings.outgoingLang ?? 'English',
		});

		if (parsed.action === 'passthrough') {
			return callOriginal(args);
		}

		if (parsed.action === 'raw') {
			return callOriginal([channelId, { ...message, content: parsed.text }, ...rest]);
		}

		const sendWithContent = (content: string) =>
			callOriginal([channelId, { ...message, content }, ...rest]);
		const replyToMessageId = extractReplyMessageId(rest);

		if (!cleanApiKey(settings.apiKey ?? '')) {
			void metro.common.Clipboard.setString(parsed.text);
			toasts.show({
				title: messages.SYNC_NO_KEY,
				content: messages.OUTGOING_COPIED_BACKUP,
			});

			return Promise.resolve();
		}

		if (settings.outgoingConfirm) {
			openOutgoingSheet({
				channelId,
				replyToMessageId,
				originalText: parsed.text,
				initialTargetLang: parsed.targetLang,
				onConfirmSend: (translatedText) => {
					void sendWithContent(translatedText);
				},
				onSendOriginal: () => {
					void sendWithContent(parsed.text);
				},
			});

			return Promise.resolve();
		}

		// Serialize outgoing sends per channel so back-to-back messages stay in order
		// and each message sees the just-sent previous one in dialogue context.
		return enqueueChannelSend(channelId, async () => {
			const toast = toasts.show({ title: messages.OUTGOING_TRANSLATING });

			try {
				const result = await translateOutgoingText(
					channelId,
					parsed.text,
					parsed.targetLang,
					{ replyToMessageId },
				);

				toast.close();

				return await sendWithContent(result.translated);
			} catch (error: unknown) {
				void metro.common.Clipboard.setString(parsed.text);
				toast.update({
					title: messages.TRANSLATE_ERROR,
					content: `${messages.OUTGOING_COPIED_BACKUP}: ${
						error instanceof Error ? error.message : String(error)
					}`,
					duration: 4500,
				});
			}
		});
	});
}
