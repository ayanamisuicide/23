import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';

import { tierLabel, type SettingsIcons } from '~/components/settings/constants';
import {
	getModelCooldownSeconds,
	type ModelInfo,
	type ScanProgress,
	type TranslationResult,
} from '~/lib/gemini';
import { formatUsageBadge, type DailyUsageSnapshot } from '~/lib/quota';

type ModelsTabProps = {
	models: readonly ModelInfo[];
	disabledSet: ReadonlySet<string>;
	workingSet: ReadonlySet<string>;
	noQuotaSet: ReadonlySet<string>;
	dailyUsage: DailyUsageSnapshot;
	resetInLabel: string;
	enabledCount: number;
	syncing: boolean;
	scanning: boolean;
	scanProgress: ScanProgress | null;
	testing: boolean;
	speedResult: TranslationResult | null;
	cacheCount: number;
	icons: SettingsIcons;
	onManualSync: () => void;
	onScanModels: () => void;
	onResetCooldowns: () => void;
	onOpenAiStudio: () => void;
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
	workingSet,
	noQuotaSet,
	dailyUsage,
	resetInLabel,
	enabledCount,
	syncing,
	scanning,
	scanProgress,
	testing,
	speedResult,
	cacheCount,
	icons,
	onManualSync,
	onScanModels,
	onResetCooldowns,
	onOpenAiStudio,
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

	const scanSubLabel =
		scanning && scanProgress
			? format('SCAN_PROGRESS', {
					done: scanProgress.done,
					total: scanProgress.total,
					ok: scanProgress.ok,
				})
			: workingSet.size > 0
				? format('SCAN_FOUND_SUMMARY', {
						working: workingSet.size,
						noQuota: noQuotaSet.size,
					})
				: messages.SCAN_WORKING_SUB;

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
					icon={icons.sparkles}
					label={scanning ? messages.SCAN_STOP_BTN : messages.SCAN_WORKING_BTN}
					subLabel={scanSubLabel}
					disabled={syncing}
					onPress={onScanModels}
				/>
				<ui.Row
					icon={icons.refresh}
					label={messages.RESET_COOLDOWNS}
					subLabel={format('QUOTA_TODAY_SUMMARY', {
						used: dailyUsage.totalToday,
						reset: resetInLabel,
					})}
					disabled={scanning}
					onPress={onResetCooldowns}
				/>
				<ui.Row
					icon={icons.refresh}
					label={messages.SYNC_MODELS}
					subLabel={syncSubtitle}
					disabled={syncing || scanning}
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
					icon={icons.language}
					label={messages.OPEN_AI_STUDIO}
					subLabel={messages.OPEN_AI_STUDIO_SUB}
					onPress={onOpenAiStudio}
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
						const isNoQuota = noQuotaSet.has(model.shortId);
						const isDaily = dailyUsage.exhausted.has(model.shortId);
						const isVerified = workingSet.has(model.shortId);
						const used = dailyUsage.counts[model.shortId] ?? 0;
						const usageBadge = formatUsageBadge(
							model.shortId,
							used,
							messages.USAGE_TODAY_UNIT,
						);

						let statusTag: string | null = null;

						if (isNoQuota) {
							statusTag = messages.MODEL_STATUS_NO_QUOTA;
						} else if (isDaily) {
							statusTag = messages.MODEL_STATUS_DAILY_LIMIT;
						} else if (cooldownSec > 0) {
							statusTag = format('MODEL_COOLDOWN', { sec: cooldownSec });
						} else if (isVerified) {
							statusTag = messages.MODEL_STATUS_OK;
						}

						const details = [
							model.shortId,
							tierLabel(model.tier),
							statusTag,
							usageBadge || null,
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
