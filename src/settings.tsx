import { toasts, ui } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { useState } from 'react';

import {
	cleanApiKey,
	fetchAndFilterModels,
	getCachedModels,
	getModelCooldownSeconds,
	type ModelInfo,
	type ModelTier,
} from '~/lib/gemini';

function tierLabel(tier: ModelTier): string {
	switch (tier) {
		case 'ultra':
			return messages.TIER_ULTRA;
		case 'pro':
			return messages.TIER_PRO;
		case 'thinking':
			return messages.TIER_THINKING;
		case 'flash':
			return messages.TIER_FLASH;
		case 'lite':
			return messages.TIER_LITE;
		case 'nano':
			return messages.TIER_NANO;
		default:
			return messages.TIER_OTHER;
	}
}

export function SettingsPanel() {
	const apiKey = useSetting('apiKey');
	const apiBaseUrl = useSetting('apiBaseUrl');
	const targetLang = useSetting('targetLang');
	const display = useSetting('display');
	const excludedKeywords = useSetting('excludedKeywords');
	const disabledModels = useSetting('disabledModels');
	const autoRefreshModels = useSetting('autoRefreshModels');
	const fastMode = useSetting('fastMode');
	const customPrompt = useSetting('customPrompt');

	const [models, setModels] = useState<ModelInfo[]>(() => getCachedModels());
	const [syncing, setSyncing] = useState(false);

	const disabledSet = new Set(disabledModels);
	const enabledCount = models.filter((model) => !disabledSet.has(model.shortId)).length;

	async function handleManualSync() {
		const key = cleanApiKey(settings.apiKey);

		if (!key) {
			toasts.show({ title: messages.SYNC_NO_KEY });

			return;
		}

		setSyncing(true);
		toasts.show({ title: messages.SYNC_MODELS_LOADING });

		try {
			const fresh = await fetchAndFilterModels(key, { resetCooldowns: true });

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

	function toggleModel(shortId: string, enabled: boolean) {
		const next = new Set(settings.disabledModels);

		if (enabled) next.delete(shortId);
		else next.add(shortId);

		settings.disabledModels = [...next];
	}

	function enableAllModels() {
		settings.disabledModels = [];
	}

	function enableTopThreeModels() {
		settings.disabledModels = models.slice(3).map((model) => model.shortId);
	}

	function disableAllModels() {
		settings.disabledModels = models.map((model) => model.shortId);
	}

	const syncSubtitle = models.length
		? format('SYNC_MODELS_SUMMARY', { enabled: enabledCount, total: models.length })
		: messages.SYNC_MODELS_EMPTY;

	const modelListTitle = models.length
		? format('SECTION_MODEL_LIST', { enabled: enabledCount, total: models.length })
		: messages.SECTION_MODEL_LIST_EMPTY;

	return (
		<ui.Page>
			<ui.Section title={messages.SECTION_AUTH}>
				<ui.SecretRow
					label={messages.API_KEY}
					placeholder={messages.API_KEY_PLACEHOLDER}
					value={apiKey}
					onChange={(value) => (settings.apiKey = value)}
				/>
				<ui.UrlRow
					label={messages.API_BASE_URL}
					subLabel={messages.API_BASE_URL_SUB}
					placeholder={messages.API_BASE_URL_PLACEHOLDER}
					value={apiBaseUrl}
					onChange={(value) => (settings.apiBaseUrl = value as typeof apiBaseUrl)}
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
				<ui.Row
					label={messages.SYNC_MODELS}
					subLabel={syncSubtitle}
					disabled={syncing}
					onPress={() => void handleManualSync()}
				/>
				<ui.SwitchRow
					label={messages.FAST_MODE}
					subLabel={messages.FAST_MODE_SUB}
					value={fastMode}
					onValueChange={(value) => (settings.fastMode = value)}
				/>
				<ui.SwitchRow
					label={messages.AUTO_REFRESH}
					subLabel={messages.AUTO_REFRESH_SUB}
					value={autoRefreshModels}
					onValueChange={(value) => (settings.autoRefreshModels = value)}
				/>
				<ui.InputRow
					label={messages.EXCLUDED_KEYWORDS}
					placeholder={messages.EXCLUDED_PLACEHOLDER}
					value={excludedKeywords}
					onChange={(value) => (settings.excludedKeywords = value)}
				/>
			</ui.Section>

			<ui.Section title={modelListTitle}>
				{models.length === 0 ? (
					<ui.Row
						label={messages.MODEL_LIST_EMPTY_TITLE}
						subLabel={messages.MODEL_LIST_EMPTY_SUB}
						disabled={syncing}
						onPress={() => void handleManualSync()}
					/>
				) : (
					[
						<ui.Row
							key='__enable_all'
							label={messages.MODELS_ENABLE_ALL}
							onPress={enableAllModels}
						/>,
						<ui.Row
							key='__enable_top'
							label={messages.MODELS_ENABLE_TOP}
							onPress={enableTopThreeModels}
						/>,
						<ui.Row
							key='__disable_all'
							label={messages.MODELS_DISABLE_ALL}
							onPress={disableAllModels}
						/>,
						...models.map((model, index) => {
							const cooldownSec = getModelCooldownSeconds(model.shortId);
							const details = [
								model.shortId,
								tierLabel(model.tier),
								cooldownSec > 0 ? format('MODEL_COOLDOWN', { sec: cooldownSec }) : null,
							]
								.filter(Boolean)
								.join(' • ');

							return (
								<ui.SwitchRow
									key={model.shortId}
									label={`#${index + 1} · ${model.displayName}`}
									subLabel={details}
									value={!disabledSet.has(model.shortId)}
									onValueChange={(enabled) => toggleModel(model.shortId, enabled)}
								/>
							);
						}),
					]
				)}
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
