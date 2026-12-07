import { toasts, ui } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { useState } from 'react';

import { fetchAndFilterModels, getCachedModels, type ModelInfo } from '~/lib/gemini';

export function SettingsPanel() {
	const apiKey = useSetting('apiKey');
	const targetLang = useSetting('targetLang');
	const display = useSetting('display');
	const excludedKeywords = useSetting('excludedKeywords');
	const autoRefreshModels = useSetting('autoRefreshModels');
	const customPrompt = useSetting('customPrompt');

	const [models, setModels] = useState<ModelInfo[]>(() => getCachedModels());
	const [syncing, setSyncing] = useState(false);

	async function handleManualSync() {
		const key = settings.apiKey.trim();

		if (!key) {
			toasts.show({ title: messages.SYNC_NO_KEY });

			return;
		}

		setSyncing(true);
		toasts.show({ title: messages.SYNC_MODELS_LOADING });

		try {
			const fresh = await fetchAndFilterModels(key);

			setModels(fresh);
			toasts.show({ title: format('SYNC_MODELS_DONE', { count: fresh.length }) });
		} catch (error) {
			toasts.show({
				title: messages.TRANSLATE_ERROR,
				content: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSyncing(false);
		}
	}

	const poolSubtitle = models.length
		? format('SYNC_MODELS_POOL', {
				count: models.length,
				models: models.map((m) => m.shortId).join(', '),
			})
		: messages.SYNC_MODELS_EMPTY;

	return (
		<ui.Page>
			<ui.Section title={messages.SECTION_AUTH}>
				<ui.SecretRow
					label={messages.API_KEY}
					placeholder={messages.API_KEY_PLACEHOLDER}
					value={apiKey}
					onChange={(value) => (settings.apiKey = value)}
				/>
				<ui.InputRow
					label={messages.TARGET_LANG}
					placeholder={messages.TARGET_LANG_PLACEHOLDER}
					value={targetLang}
					onChange={(value) => (settings.targetLang = value)}
				/>
			</ui.Section>

			<ui.RadioRow
				title={messages.SECTION_DISPLAY}
				value={display}
				options={[
					{
						value: 'inline',
						label: messages.DISPLAY_INLINE,
						subLabel: messages.DISPLAY_INLINE_SUB,
					},
					{
						value: 'sheet',
						label: messages.DISPLAY_SHEET,
						subLabel: messages.DISPLAY_SHEET_SUB,
					},
					{
						value: 'toast',
						label: messages.DISPLAY_TOAST,
						subLabel: messages.DISPLAY_TOAST_SUB,
					},
				]}
				onChange={(value) => (settings.display = value as typeof display)}
			/>

			<ui.Section title={messages.SECTION_MODELS}>
				<ui.InputRow
					label={messages.EXCLUDED_KEYWORDS}
					placeholder={messages.EXCLUDED_PLACEHOLDER}
					value={excludedKeywords}
					onChange={(value) => (settings.excludedKeywords = value)}
				/>
				<ui.SwitchRow
					label={messages.AUTO_REFRESH}
					subLabel={messages.AUTO_REFRESH_SUB}
					value={autoRefreshModels}
					onValueChange={(value) => (settings.autoRefreshModels = value)}
				/>
				<ui.Row
					label={messages.SYNC_MODELS}
					subLabel={poolSubtitle}
					disabled={syncing}
					onPress={() => void handleManualSync()}
				/>
			</ui.Section>

			<ui.Section title={messages.SECTION_PROMPT}>
				<ui.MultilineRow
					label={messages.CUSTOM_PROMPT}
					value={customPrompt}
					onChange={(value) => (settings.customPrompt = value)}
				/>
			</ui.Section>
		</ui.Page>
	);
}
