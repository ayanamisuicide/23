import { assets, metro, patcher, toasts } from '@unbound-app/api';
import { BottomSheets } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { openTranslateSheet } from '~/components/translate-sheet';
import { translateWithAutoQuota } from '~/lib/gemini';
import { hideInline, isInlineAvailable, isShownInline, showInline } from '~/lib/inline';
import {
	findElement,
	isActionSheetRowGroup,
	patchLazySheets,
	type ActionSheetHost,
} from '~/lib/sheet-helpers';

type TranslatableMessage = {
	id?: string;
	channel_id?: string;
	content: string;
};

type SheetProps = {
	message?: TranslatableMessage;
};

async function runTranslation(message: TranslatableMessage) {
	if (settings.display === 'sheet') {
		openTranslateSheet(message.content);

		return;
	}

	toasts.show({ title: messages.TRANSLATING });

	try {
		const result = await translateWithAutoQuota(message.content);

		await metro.common.Clipboard.setString(result.translated);

		if (
			settings.display === 'inline' &&
			message.id &&
			message.channel_id &&
			isInlineAvailable()
		) {
			showInline(message.channel_id, message.id, message.content, result);
		}

		toasts.show({
			title: format('TRANSLATED_TITLE', { model: result.usedModel }),
			content: result.translated,
		});
	} catch (error) {
		toasts.show({
			title: messages.TRANSLATE_ERROR,
			content: error instanceof Error ? error.message : String(error),
		});
	}
}

export function patchActionSheets(): void {
	const { ActionSheets } = metro.api;

	if (!ActionSheets) {
		logger.warn('Gemini Translate skipped: ActionSheets module not found.');

		return;
	}

	let currentMessage: TranslatableMessage | undefined;
	let currentSheetKey: string | undefined;

	function addTranslateRow(result: unknown) {
		const rows = findElement(result, isActionSheetRowGroup)?.props?.children;

		if (!currentMessage?.content?.trim() || !Array.isArray(rows)) return result;
		if (rows.some((row) => row?.key === 'gemini-translate-row')) return result;

		const ActionSheetRow = BottomSheets.ActionSheetRow;
		const target = currentMessage;
		const translated = Boolean(target.id && isShownInline(target.id));
		const icon = assets.getIdByName('LanguageIcon');

		function onPress() {
			if (currentSheetKey) ActionSheets.hideActionSheet(currentSheetKey);

			if (translated && target.id) {
				hideInline(target.id);
			} else {
				void runTranslation(target);
			}
		}

		rows.splice(
			1,
			0,
			<ActionSheetRow
				key='gemini-translate-row'
				label={translated ? messages.SHOW_ORIGINAL : messages.TRANSLATE}
				icon={icon ? <ActionSheetRow.Icon source={icon} /> : undefined}
				onPress={onPress}
			/>,
		);

		return result;
	}

	patchLazySheets<SheetProps>(
		patcher,
		ActionSheets as unknown as ActionSheetHost<SheetProps>,
		(key, props) => {
			if (!key.endsWith('MessageLongPressActionSheet')) return;

			if (props.message) currentMessage = props.message;
			currentSheetKey = key;

			return addTranslateRow;
		},
	);
}
