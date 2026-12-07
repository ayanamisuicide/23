import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';

import { tierLabel, type SettingsIcons } from '~/components/settings/constants';
import {
	getModelCooldownSeconds,
	type ModelInfo,
	type TranslationResult,
} from '~/lib/gemini';

type ModelsTabProps = {
	models: readonly ModelInfo[];
	disabledSet: ReadonlySet<string>;
	enabledCount: number;
	syncing: boolean;
	testing: boolean;
	speedResult: TranslationResult | null;
	cacheCount: number;
	icons: SettingsIcons;
	onManualSync: () => void;
	onSpeedTest: () => void;
	onClearCache: () => void;
	onToggleModel: (shortId: string, enabled: boolean) => void;
	onEnableAll: () => void;
	onEnableTopThree: () => void;
	onDisableAll: () => void;
};

export function ModelsTab({
	models,
	disabledSet,
	enabledCount,
	syncing,
	testing,
	speedResult,
	cacheCount,
	icons,
	onManualSync,
	onSpeedTest,
	onClearCache,
	onToggleModel,
	onEnableAll,
	onEnableTopThree,
	onDisableAll,
}: ModelsTabProps) {
	const autoRefreshModels = useSetting('autoRefreshModels');
	const fastMode = useSetting('fastMode');

	const syncSubtitle = models.length
		? format('SYNC_MODELS_SUMMARY', { enabled: enabledCount, total: models.length })
		: messages.SYNC_MODELS_EMPTY;

	const speedSubLabel = speedResult
		? format('SPEED_TEST_TOAST', {
				model: speedResult.usedModel,
				ms: speedResult.latencyMs,
				text: speedResult.translated,
			})
		: messages.SPEED_TEST_SUB;

	const modelListTitle = models.length
		? format('SECTION_MODEL_LIST', { enabled: enabledCount, total: models.length })
		: messages.SECTION_MODEL_LIST_EMPTY;

	return (
		<Discord.Stack spacing={16}>
			<ui.Section title={messages.SECTION_MODELS}>
				<ui.SwitchRow
					icon={icons.sparkles}
					label={messages.FAST_MODE}
					subLabel={messages.FAST_MODE_SUB}
					value={fastMode}
					onValueChange={(value) => (settings.fastMode = value)}
				/>
				<ui.SwitchRow
					icon={icons.clock}
					label={messages.AUTO_REFRESH}
					subLabel={messages.AUTO_REFRESH_SUB}
					value={autoRefreshModels}
					onValueChange={(value) => (settings.autoRefreshModels = value)}
				/>
				<ui.Row
					icon={icons.refresh}
					label={messages.SYNC_MODELS}
					subLabel={syncSubtitle}
					disabled={syncing}
					onPress={onManualSync}
				/>
				<ui.Row
					icon={icons.wand}
					label={messages.SPEED_TEST}
					subLabel={speedSubLabel}
					trailing={
						speedResult ? (
							<Discord.Badge
								type={{ text: `${speedResult.latencyMs}ms` }}
								variant='primary'
							/>
						) : undefined
					}
					disabled={testing}
					onPress={onSpeedTest}
				/>
				<ui.Row
					icon={icons.trash}
					label={messages.CLEAR_CACHE}
					subLabel={format('CLEAR_CACHE_SUB', { count: cacheCount })}
					disabled={cacheCount === 0}
					onPress={onClearCache}
				/>
			</ui.Section>

			{models.length > 0 ? (
				<Discord.Stack direction='horizontal' spacing={8}>
					<Discord.Button
						variant='secondary'
						size='sm'
						text={messages.MODELS_QUICK_ALL}
						onPress={onEnableAll}
						style={{ flex: 1 }}
					/>
					<Discord.Button
						variant='secondary'
						size='sm'
						text={messages.MODELS_QUICK_TOP3}
						onPress={onEnableTopThree}
						style={{ flex: 1 }}
					/>
					<Discord.Button
						variant='secondary'
						size='sm'
						text={messages.MODELS_QUICK_NONE}
						onPress={onDisableAll}
						style={{ flex: 1 }}
					/>
				</Discord.Stack>
			) : null}

			<ui.Section title={modelListTitle}>
				{models.length === 0 ? (
					<ui.Row
						icon={icons.refresh}
						label={messages.MODEL_LIST_EMPTY_TITLE}
						subLabel={messages.MODEL_LIST_EMPTY_SUB}
						disabled={syncing}
						onPress={onManualSync}
					/>
				) : (
					models.map((model, index) => {
						const cooldownSec = getModelCooldownSeconds(model.shortId);
						const details = [
							model.shortId,
							tierLabel(model.tier),
							cooldownSec > 0
								? format('MODEL_COOLDOWN', { sec: cooldownSec })
								: null,
						]
							.filter(Boolean)
							.join(' • ');

						return (
							<ui.SwitchRow
								key={model.shortId}
								icon={model.tier === 'lite' ? icons.wand : icons.sparkles}
								label={`#${index + 1} · ${model.displayName}`}
								subLabel={details}
								value={!disabledSet.has(model.shortId)}
								onValueChange={(enabled) => onToggleModel(model.shortId, enabled)}
							/>
						);
					})
				)}
			</ui.Section>
		</Discord.Stack>
	);
}
