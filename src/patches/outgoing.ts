import { metro, patcher, toasts } from '@unbound-app/api';
import { messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { openOutgoingSheet } from '~/components/outgoing-sheet';
import { cleanApiKey } from '~/lib/gemini';
import {
	getMessageActions,
	isChannelOutgoingTranslated,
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
let bypassingSend = 0;

export function unpatchOutgoingMessages(): void {
	cleanupOutgoingPatch?.();
	cleanupOutgoingPatch = undefined;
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
			const callOriginal = (nextArgs: Parameters<SendActionsHost['sendMessage']>) => {
				bypassingSend += 1;

				try {
					return original.apply(self, nextArgs);
				} finally {
					bypassingSend -= 1;
				}
			};

		if (bypassingSend > 0) {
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

		const toast = toasts.show({ title: messages.OUTGOING_TRANSLATING });

		return translateOutgoingText(channelId, parsed.text, parsed.targetLang)
			.then((result) => {
				toast.close();
				return sendWithContent(result.translated);
			})
			.catch((error: unknown) => {
				void metro.common.Clipboard.setString(parsed.text);
				toast.update({
					title: messages.TRANSLATE_ERROR,
					content: `${messages.OUTGOING_COPIED_BACKUP}: ${
						error instanceof Error ? error.message : String(error)
					}`,
					duration: 4500,
				});
			});
	});
}
