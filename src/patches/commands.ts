import { toasts } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { openOutgoingSheet } from '~/components/outgoing-sheet';
import { QUICK_LANGUAGES } from '~/components/settings/constants';
import {
	isChannelAutoTranslated,
	toggleChannelAutoTranslate,
	translateChannelHistory,
} from '~/lib/auto-translate';
import { cleanApiKey, getCachedModels, pickActiveTopModel } from '~/lib/gemini';
import {
	isChannelOutgoingTranslated,
	sendRawChannelMessage,
	toggleChannelOutgoingTranslate,
	translateOutgoingText,
} from '~/lib/outgoing';
import {
	formatDurationMs,
	getDailyUsageSnapshot,
	getMsUntilPacificMidnight,
	getPersistedNoQuotaModels,
} from '~/lib/quota';

let cleanupCommands: (() => void) | undefined;

function autocompleteLanguage(query: string): { label: string; value: string }[] {
	const q = query.trim().toLowerCase();
	const list: { label: string; value: string }[] = QUICK_LANGUAGES.filter(
		(lang) =>
			!q ||
			lang.value.toLowerCase().includes(q) ||
			lang.label.toLowerCase().includes(q),
	).map((lang) => ({
		label: `${lang.label} (${lang.value})`,
		value: lang.value,
	}));

	if (query.trim() && !list.some((item) => item.value.toLowerCase() === q)) {
		list.unshift({ label: query.trim(), value: query.trim() });
	}

	return list;
}

export function unregisterCommands(): void {
	cleanupCommands?.();
	cleanupCommands = undefined;
}

export function registerCommands(): void {
	unregisterCommands();

	if (typeof commands?.register !== 'function' || !commands?.option) {
		logger.warn('Gemini Translate slash commands skipped: commands API unavailable.');
		return;
	}

	const { option } = commands;

	cleanupCommands = commands.register({
		tr: {
			description: 'CMD_TR_DESC',
			options: {
				text: option.string({
					description: 'CMD_TR_TEXT_DESC',
					required: true,
				}),
				lang: option.string({
					description: 'CMD_TR_LANG_DESC',
					autocomplete: (query) => autocompleteLanguage(query),
				}),
				send: option.boolean({
					description: 'CMD_TR_SEND_DESC',
				}),
			},
			async execute({ text, lang, send }, context) {
				const trimmed = text.trim();

				if (!trimmed) {
					return { ephemeral: true, content: messages.NOTHING_TO_TRANSLATE };
				}

				if (!cleanApiKey(settings.apiKey ?? '')) {
					return { ephemeral: true, content: messages.SYNC_NO_KEY };
				}

				const targetLang =
					lang?.trim() || (settings.outgoingLang ?? '').trim() || 'English';

				if (send) {
					const toast = toasts.show({ title: messages.OUTGOING_TRANSLATING });

					try {
						const result = await translateOutgoingText(
							context.channel.id,
							trimmed,
							targetLang,
						);

						toast.close();

						if (!sendRawChannelMessage(context.channel.id, result.translated)) {
							return { content: result.translated };
						}

						return undefined;
					} catch (error) {
						toast.close();

						return {
							ephemeral: true,
							content: `${messages.TRANSLATE_ERROR}: ${
								error instanceof Error ? error.message : String(error)
							}`,
						};
					}
				}

				openOutgoingSheet({
					channelId: context.channel.id,
					originalText: trimmed,
					initialTargetLang: targetLang,
					onConfirmSend: (translatedText) => {
						sendRawChannelMessage(context.channel.id, translatedText);
					},
					onSendOriginal: () => {
						sendRawChannelMessage(context.channel.id, trimmed);
					},
				});

				return undefined;
			},
		},
		gt: {
			description: 'CMD_GT_DESC',
			subcommands: {
				out: {
					description: 'CMD_GT_OUT_DESC',
					execute(_args, context) {
						const enabled = toggleChannelOutgoingTranslate(context.channel.id);

						return {
							ephemeral: true,
							content: enabled
								? messages.OUTGOING_ON_TOAST
								: messages.OUTGOING_OFF_TOAST,
						};
					},
				},
				auto: {
					description: 'CMD_GT_AUTO_DESC',
					execute(_args, context) {
						const enabled = toggleChannelAutoTranslate(context.channel.id);

						if (enabled && settings.autoTranslateHistory) {
							translateChannelHistory(context.channel.id);
						}

						return {
							ephemeral: true,
							content: enabled
								? messages.AUTO_TRANSLATE_ON_TOAST
								: messages.AUTO_TRANSLATE_OFF_TOAST,
						};
					},
				},
				confirm: {
					description: 'CMD_GT_CONFIRM_DESC',
					execute() {
						const next = !settings.outgoingConfirm;

						settings.outgoingConfirm = next;

						return {
							ephemeral: true,
							content: next
								? messages.CMD_CONFIRM_ON
								: messages.CMD_CONFIRM_OFF,
						};
					},
				},
				lang: {
					description: 'CMD_GT_LANG_DESC',
					options: {
						language: option.string({
							description: 'CMD_GT_LANG_OPT_DESC',
							required: true,
							autocomplete: (query) => autocompleteLanguage(query),
						}),
					},
					execute({ language }) {
						const cleaned = language.trim();

						if (!cleaned) {
							return { ephemeral: true, content: messages.OUTGOING_LANG_PLACEHOLDER };
						}

						settings.outgoingLang = cleaned;

						return {
							ephemeral: true,
							content: format('CMD_LANG_UPDATED', { lang: cleaned }),
						};
					},
				},
				status: {
					description: 'CMD_GT_STATUS_DESC',
					execute(_args, context) {
						const apiKey = cleanApiKey(settings.apiKey ?? '');
						const outOn = isChannelOutgoingTranslated(context.channel.id);
						const autoOn = isChannelAutoTranslated(context.channel.id);
						const confirmOn = Boolean(settings.outgoingConfirm);
						const outLang = (settings.outgoingLang ?? '').trim() || 'English';
						const inLang = (settings.targetLang ?? '').trim() || 'Russian';
						const models = getCachedModels();
						const disabledSet = new Set(settings.disabledModels ?? []);
						const noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
						const usage = getDailyUsageSnapshot(apiKey);
						const topModel = pickActiveTopModel(
							models,
							disabledSet,
							noQuotaSet,
							usage.exhausted,
						);
						const resetIn = formatDurationMs(getMsUntilPacificMidnight());

						return {
							ephemeral: true,
							embeds: [
								{
									title: 'Gemini Translate',
									color: 0x5865f2,
									fields: [
										{
											name: messages.CMD_STATUS_OUTGOING,
											value: `${outOn ? 'ON' : 'OFF'} (${outLang})`,
											inline: true,
										},
										{
											name: messages.CMD_STATUS_AUTO,
											value: `${autoOn ? 'ON' : 'OFF'} (${inLang})`,
											inline: true,
										},
										{
											name: messages.CMD_STATUS_CONFIRM,
											value: confirmOn ? 'ON' : 'OFF',
											inline: true,
										},
										{
											name: messages.CMD_STATUS_MODEL,
											value: topModel?.shortId ?? '—',
											inline: true,
										},
										{
											name: messages.CMD_STATUS_QUOTA,
											value: format('CMD_STATUS_QUOTA_VAL', {
												used: usage.totalToday,
												reset: resetIn,
											}),
											inline: true,
										},
									],
								},
							],
						};
					},
				},
			},
		},
	});
}
