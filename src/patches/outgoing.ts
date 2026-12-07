import { metro, patcher, toasts } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { ToastSparkleIcon } from '~/components/motion';
import { openOutgoingSheet } from '~/components/outgoing-sheet';
import { getLatestDialogueContext } from '~/lib/context';
import { getConfiguredApiKeys } from '~/lib/gemini';
import { hapticError, hapticSuccess } from '~/lib/haptics';
import {
	getDiscordMaxMessageLength,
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
	editMessage?: (
		channelId: string,
		messageId: string,
		message: Record<string, unknown>,
		...rest: unknown[]
	) => unknown;
};

let cleanupOutgoingPatch: (() => void) | undefined;
let cleanupOutgoingEditPatch: (() => void) | undefined;
const channelSendQueues = new Map<string, Promise<unknown>>();
const activeOutgoingTimers = new Set<ReturnType<typeof setInterval>>();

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
	cleanupOutgoingEditPatch?.();
	cleanupOutgoingEditPatch = undefined;
	channelSendQueues.clear();

	for (const timer of activeOutgoingTimers) {
		clearInterval(timer);
	}

	activeOutgoingTimers.clear();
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

			if (!getConfiguredApiKeys().length) {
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
				const dialoguePreview = getLatestDialogueContext(channelId, { replyToMessageId });
				const contextSubtitle =
					dialoguePreview.lines.length > 0 && dialoguePreview.replyLine
						? format('OUTGOING_TOAST_CONTEXT_REPLY', {
								count: dialoguePreview.lines.length,
							})
						: dialoguePreview.lines.length > 0
							? format('OUTGOING_TOAST_CONTEXT', {
									count: dialoguePreview.lines.length,
								})
							: dialoguePreview.replyLine
								? messages.OUTGOING_TOAST_REPLY_ONLY
								: undefined;

				let progress = 0.14;
				const toast = toasts.show({
					id: `gemini-outgoing-${channelId}`,
					icon: settings.animationsEnabled === false ? 'LanguageIcon' : ToastSparkleIcon,
					title: format('OUTGOING_TRANSLATING_TO', { lang: parsed.targetLang }),
					content: contextSubtitle,
					progress,
				});

				const progressTimer = setInterval(() => {
					if (progress < 0.88) {
						progress = Math.min(0.88, progress + 0.09);
						toast.update({ progress });
					}
				}, 260);

				activeOutgoingTimers.add(progressTimer);

				const stopTimer = () => {
					clearInterval(progressTimer);
					activeOutgoingTimers.delete(progressTimer);
				};

				try {
					const result = await translateOutgoingText(
						channelId,
						parsed.text,
						parsed.targetLang,
						{ replyToMessageId, dialogue: dialoguePreview },
					);

					stopTimer();

					const maxLen = getDiscordMaxMessageLength();

					if (result.translated.length > maxLen) {
						hapticError();
						toast.update({
							title: format('OUTGOING_OVER_LIMIT_TOAST', { max: maxLen }),
							content: undefined,
							progress: undefined,
							duration: 3200,
						});
						openOutgoingSheet({
							channelId,
							replyToMessageId,
							originalText: parsed.text,
							initialTargetLang: parsed.targetLang,
							initialResult: result,
							onConfirmSend: (translatedText) => {
								void sendWithContent(translatedText);
							},
							onSendOriginal: () => {
								void sendWithContent(parsed.text);
							},
						});

						return undefined;
					}

					hapticSuccess();
					toast.update({
						title: result.cached
							? format('OUTGOING_SENT_CACHED', { model: result.usedModel })
							: format('OUTGOING_SENT_TIMED', {
									model: result.usedModel,
									sec: (result.latencyMs / 1000).toFixed(1),
								}),
						content: undefined,
						progress: undefined,
						duration: 1400,
					});

					return await sendWithContent(result.translated);
				} catch (error: unknown) {
					stopTimer();
					hapticError();
					void metro.common.Clipboard.setString(parsed.text);
					toast.update({
						title: messages.TRANSLATE_ERROR,
						content: `${messages.OUTGOING_COPIED_BACKUP}: ${
							error instanceof Error ? error.message : String(error)
						}`,
						progress: undefined,
						duration: 6000,
						buttons: [
							{
								content: messages.OUTGOING_SEND_ORIGINAL,
								variant: 'secondary',
								onPress: () => {
									toast.close();
									void sendWithContent(parsed.text);
								},
							},
						],
					});
				}
			});
		},
	);

	if (typeof actions.editMessage === 'function') {
		cleanupOutgoingEditPatch = patcher.instead(
			actions as Required<SendActionsHost>,
			'editMessage',
			({ args, this: self, original }) => {
				const callOriginal = (nextArgs: Parameters<Required<SendActionsHost>['editMessage']>) =>
					runWithOutgoingSendBypass(() => original.apply(self, nextArgs));

				if (isBypassingOutgoingSend()) {
					return callOriginal(args);
				}

				const [channelId, messageId, message, ...rest] = args as [
					string | undefined,
					string | undefined,
					Record<string, unknown> | undefined,
					...unknown[],
				];

				if (!channelId || !messageId || !message || typeof message.content !== 'string') {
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
					return callOriginal([
						channelId,
						messageId,
						{ ...message, content: parsed.text },
						...rest,
					]);
				}

				const editWithContent = (content: string) =>
					callOriginal([channelId, messageId, { ...message, content }, ...rest]);

				if (!getConfiguredApiKeys().length) {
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
						messageId,
						mode: 'edit',
						originalText: parsed.text,
						initialTargetLang: parsed.targetLang,
						onConfirmSend: (translatedText) => {
							void editWithContent(translatedText);
						},
						onSendOriginal: () => {
							void editWithContent(parsed.text);
						},
					});

					return Promise.resolve();
				}

				return enqueueChannelSend(channelId, async () => {
					const toast = toasts.show({
						id: `gemini-outgoing-edit-${channelId}`,
						icon: settings.animationsEnabled === false ? 'LanguageIcon' : ToastSparkleIcon,
						title: format('OUTGOING_TRANSLATING_TO', { lang: parsed.targetLang }),
					});

					try {
						const result = await translateOutgoingText(
							channelId,
							parsed.text,
							parsed.targetLang,
							{ messageId },
						);

						const maxLen = getDiscordMaxMessageLength();

						if (result.translated.length > maxLen) {
							hapticError();
							toast.update({
								title: format('OUTGOING_OVER_LIMIT_TOAST', { max: maxLen }),
								duration: 3200,
							});
							openOutgoingSheet({
								channelId,
								messageId,
								mode: 'edit',
								originalText: parsed.text,
								initialTargetLang: parsed.targetLang,
								initialResult: result,
								onConfirmSend: (translatedText) => {
									void editWithContent(translatedText);
								},
								onSendOriginal: () => {
									void editWithContent(parsed.text);
								},
							});

							return undefined;
						}

						hapticSuccess();
						toast.update({
							title: format('OUTGOING_EDITED', { model: result.usedModel }),
							duration: 1400,
						});

						return await editWithContent(result.translated);
					} catch (error: unknown) {
						hapticError();
						void metro.common.Clipboard.setString(parsed.text);
						toast.update({
							title: messages.TRANSLATE_ERROR,
							content: `${messages.OUTGOING_COPIED_BACKUP}: ${
								error instanceof Error ? error.message : String(error)
							}`,
							duration: 6000,
							buttons: [
								{
									content: messages.OUTGOING_SEND_ORIGINAL,
									variant: 'secondary',
									onPress: () => {
										toast.close();
										void editWithContent(parsed.text);
									},
								},
							],
						});
					}
				});
			},
		);
	}
}
