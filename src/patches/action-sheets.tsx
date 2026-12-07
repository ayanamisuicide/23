import { assets, flux, metro, patcher, toasts } from '@unbound-app/api';
import { BottomSheets } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { openOutgoingSheet } from '~/components/outgoing-sheet';
import { openTranslateSheet } from '~/components/translate-sheet';
import {
	isChannelAutoTranslated,
	toggleChannelAutoTranslate,
	translateChannelHistory,
} from '~/lib/auto-translate';
import { getRecentDialogueContext } from '~/lib/context';
import { getConfiguredApiKeys, translateWithAutoQuota } from '~/lib/gemini';
import { hapticError, hapticLight, hapticSuccess } from '~/lib/haptics';
import {
	clearInlinePending,
	getTranslation,
	hideInline,
	isInlineAvailable,
	isShownInline,
	showInline,
	showInlinePending,
} from '~/lib/inline';
import { extractMessageText, type TranslatableMessage } from '~/lib/message-extract';
import {
	applyMessageEdit,
	isChannelOutgoingTranslated,
	toggleChannelOutgoingTranslate,
	translateAndEditMessage,
} from '~/lib/outgoing';
import {
	findElement,
	isActionSheetRowGroup,
	patchLazySheets,
	type ActionSheetHost,
} from '~/lib/sheet-helpers';

type SheetProps = {
	message?: TranslatableMessage;
};

async function runTranslation(message: TranslatableMessage) {
	const extracted = extractMessageText(message);

	if (!extracted.text) {
		toasts.show({ title: messages.NOTHING_TO_TRANSLATE });

		return;
	}

	const dialogue = getRecentDialogueContext(message.channel_id, message.id);

	// Embed-only announcements are multi-line and read much better in the sheet unless user chose toast.
	if (settings.display === 'sheet' || (extracted.isEmbedOnly && settings.display !== 'toast')) {
		openTranslateSheet(extracted.text, dialogue.lines, dialogue.replyLine);

		return;
	}

	const canInline = Boolean(
		!extracted.isEmbedOnly &&
			settings.display === 'inline' &&
			message.id &&
			message.channel_id &&
			isInlineAvailable(),
	);

	if (canInline && message.id && message.channel_id) {
		showInlinePending(
			message.channel_id,
			message.id,
			message.content ?? extracted.text,
			messages.INLINE_TRANSLATING,
		);
	} else {
		toasts.show({ title: messages.TRANSLATING });
	}

	try {
		const result = await translateWithAutoQuota(extracted.text, {
			contextLines: dialogue.lines,
			replyContext: dialogue.replyLine,
			mode: 'incoming',
		});

		if (settings.display === 'toast' || settings.autoCopy || !canInline) {
			await metro.common.Clipboard.setString(result.translated);
		}

		if (canInline && message.id && message.channel_id && isInlineAvailable()) {
			showInline(message.channel_id, message.id, message.content ?? extracted.text, result);
			hapticSuccess();

			if (settings.autoCopy) {
				toasts.show({ title: messages.COPIED });
			}

			return;
		}

		hapticSuccess();
		toasts.show({
			title: format('TRANSLATED_TITLE', { model: result.usedModel }),
			content: result.translated,
		});
	} catch (error) {
		if (canInline && message.id) {
			clearInlinePending(message.id);
		}

		hapticError();
		toasts.show({
			title: messages.TRANSLATE_ERROR,
			content: error instanceof Error ? error.message : String(error),
		});
	}
}

let cleanupActionSheets: (() => void) | undefined;

export function unpatchActionSheets(): void {
	cleanupActionSheets?.();
	cleanupActionSheets = undefined;
}

export function patchActionSheets(): void {
	unpatchActionSheets();

	const { ActionSheets } = metro.api;

	if (!ActionSheets) {
		logger.warn('Gemini Translate skipped: ActionSheets module not found.');

		return;
	}

	let currentMessage: TranslatableMessage | undefined;
	let currentSheetKey: string | undefined;

	function addTranslateRow(result: unknown) {
		const rows = findElement(result, isActionSheetRowGroup)?.props?.children;

		if (!currentMessage || !Array.isArray(rows)) return result;

		if (
			rows.some(
				(row) =>
					row?.key === 'gemini-translate-row' ||
					row?.key === 'gemini-open-sheet-row' ||
					row?.key === 'gemini-translate-edit-row' ||
					row?.key === 'gemini-auto-translate-row' ||
					row?.key === 'gemini-outgoing-chat-row',
			)
		) {
			return result;
		}

		const ActionSheetRow = BottomSheets?.ActionSheetRow;

		if (!ActionSheetRow) return result;
		const target = currentMessage;
		const sheetKey = currentSheetKey;
		const extracted = extractMessageText(target);
		const translated = Boolean(target.id && isShownInline(target.id));
		const autoEnabled = Boolean(target.channel_id && isChannelAutoTranslated(target.channel_id));
		const outgoingEnabled = Boolean(
			target.channel_id && isChannelOutgoingTranslated(target.channel_id),
		);
		const currentUserId = (() => {
			try {
				return flux.getStore('User').getCurrentUser()?.id;
			} catch {
				return undefined;
			}
		})();
		const isOwnMessage = Boolean(
			currentUserId && target.author?.id && target.author.id === currentUserId,
		);
		const languageIcon = assets.getIdByName('LanguageIcon');
		const sparklesIcon = assets.getIdByName('SparklesIcon');
		const pencilIcon = assets.getIdByName('PencilIcon');

		const inserted = [];

		if (extracted.text) {
			const label = translated
				? messages.SHOW_ORIGINAL
				: extracted.isEmbedOnly
					? messages.TRANSLATE_EMBED
					: messages.TRANSLATE;

			inserted.push(
				<ActionSheetRow
					key='gemini-translate-row'
					label={label}
					icon={languageIcon ? <ActionSheetRow.Icon source={languageIcon} /> : undefined}
					onPress={() => {
						if (sheetKey) ActionSheets.hideActionSheet(sheetKey);

						if (translated && target.id) {
							hideInline(target.id);
						} else {
							void runTranslation(target);
						}
					}}
				/>,
			);

			if (translated) {
				inserted.push(
					<ActionSheetRow
						key='gemini-open-sheet-row'
						label={messages.OPEN_IN_SHEET}
						icon={sparklesIcon ? <ActionSheetRow.Icon source={sparklesIcon} /> : undefined}
						onPress={() => {
							if (sheetKey) ActionSheets.hideActionSheet(sheetKey);

							const dialogue = getRecentDialogueContext(target.channel_id, target.id);
							const existing = target.id ? getTranslation(target.id) : undefined;
							const initialResult =
								existing && !existing.pending ? existing.result : undefined;

							openTranslateSheet(
								extracted.text,
								dialogue.lines,
								dialogue.replyLine,
								initialResult,
							);
						}}
					/>,
				);
			}
		}

		if (
			isOwnMessage &&
			target.id &&
			target.channel_id &&
			extracted.text &&
			!extracted.isEmbedOnly
		) {
			const channelId = target.channel_id;
			const messageId = target.id;
			const originalText = target.content ?? extracted.text;

			inserted.push(
				<ActionSheetRow
					key='gemini-translate-edit-row'
					label={messages.OUTGOING_TRANSLATE_EDIT}
					icon={pencilIcon ? <ActionSheetRow.Icon source={pencilIcon} /> : undefined}
					onPress={() => {
						if (sheetKey) ActionSheets.hideActionSheet(sheetKey);

						if (settings.outgoingConfirm) {
							if (!getConfiguredApiKeys().length) {
								toasts.show({ title: messages.SYNC_NO_KEY });
								return;
							}

							const targetLang =
								(settings.outgoingLang ?? '').trim() || 'English';

							openOutgoingSheet({
								channelId,
								messageId,
								mode: 'edit',
								originalText,
								initialTargetLang: targetLang,
								onConfirmSend: (finalText) => {
									void applyMessageEdit(channelId, messageId, finalText);
								},
							});
						} else {
							void translateAndEditMessage(channelId, messageId, originalText);
						}
					}}
				/>,
			);
		}

		if (target.channel_id) {
			const channelId = target.channel_id;

			inserted.push(
				<ActionSheetRow
					key='gemini-auto-translate-row'
					label={
						autoEnabled
							? messages.AUTO_TRANSLATE_DISABLE_CHAT
							: messages.AUTO_TRANSLATE_ENABLE_CHAT
					}
					icon={sparklesIcon ? <ActionSheetRow.Icon source={sparklesIcon} /> : undefined}
					onPress={() => {
						if (sheetKey) ActionSheets.hideActionSheet(sheetKey);

						hapticLight();
						const nowEnabled = toggleChannelAutoTranslate(channelId);
						const queuedCount =
							nowEnabled && settings.autoTranslateHistory
								? translateChannelHistory(channelId)
								: 0;

						if (!nowEnabled || queuedCount === 0) {
							toasts.show({
								title: nowEnabled
									? messages.AUTO_TRANSLATE_ON_TOAST
									: messages.AUTO_TRANSLATE_OFF_TOAST,
							});
						}
					}}
				/>,
				<ActionSheetRow
					key='gemini-outgoing-chat-row'
					label={
						outgoingEnabled
							? messages.OUTGOING_DISABLE_CHAT
							: messages.OUTGOING_ENABLE_CHAT
					}
					icon={languageIcon ? <ActionSheetRow.Icon source={languageIcon} /> : undefined}
					onPress={() => {
						if (sheetKey) ActionSheets.hideActionSheet(sheetKey);

						hapticLight();
						const nowEnabled = toggleChannelOutgoingTranslate(channelId);

						toasts.show({
							title: nowEnabled
								? messages.OUTGOING_ON_TOAST
								: messages.OUTGOING_OFF_TOAST,
						});
					}}
				/>,
			);
		}

		if (inserted.length) {
			rows.splice(1, 0, ...inserted);
		}

		return result;
	}

	const unpatchLazy = patchLazySheets<SheetProps>(
		patcher,
		ActionSheets as unknown as ActionSheetHost<SheetProps>,
		(key, props) => {
			if (!key.endsWith('MessageLongPressActionSheet')) return;

			currentMessage = props.message;
			currentSheetKey = key;

			return addTranslateRow;
		},
	);

	cleanupActionSheets = () => {
		currentMessage = undefined;
		currentSheetKey = undefined;
		unpatchLazy();
	};
}
