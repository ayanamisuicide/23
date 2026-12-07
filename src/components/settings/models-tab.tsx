import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { View } from 'react-native';

import {
	AnimatedProgressBar,
	BRAND_COLOR,
	CRITICAL_COLOR,
	LiveStatusDot,
	POSITIVE_COLOR,
	WARNING_COLOR,
} from '~/components/motion';
import { tierLabel, type SettingsIcons } from '~/components/settings/constants';
import {
	applyPreferredModel,
	getMinModelCooldownSeconds,
	type ModelInfo,
	type ScanProgress,
	type TranslationResult,
} from '~/lib/gemini';
import { formatUsageBadge, type DailyUsageSnapshot } from '~/lib/quota';

type ModelsTabProps = {
	models: readonly ModelInfo[];
	preferredModel: string;
	keyFingerprints: readonly string[];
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
	animationsEnabled: boolean;
	icons: SettingsIcons;
	onManualSync: () => void;
	onScanModels: () => void;
	onResetCooldowns: () => void;
	onOpenAiStudio: () => void;
	onSpeedTest: () => void;
	onClearCache: () => void;
	onSelectPreferredModel: (shortId: string) => void;
	onToggleModel: (shortId: string, enabled: boolean) => void;
	onEnableAll: () => void;
	onEnableTopThree: () => void;
	onDisableAll: () => void;
};

function shortChipName(shortId: string): string {
	return shortId.replace(/^gemini-/, '').replace(/-latest$/, '★');
}

export function ModelsTab({
	models,
	preferredModel,
	keyFingerprints,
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
	animationsEnabled,
	icons,
	onManualSync,
	onScanModels,
	onResetCooldowns,
	onOpenAiStudio,
	onSpeedTest,
	onClearCache,
	onSelectPreferredModel,
	onToggleModel,
	onEnableAll,
	onEnableTopThree,
	onDisableAll,
}: ModelsTabProps) {
	const autoRefreshModels = useSetting('autoRefreshModels');
	const fastMode = useSetting('fastMode');

	const orderedModels = applyPreferredModel(models, preferredModel);
	const pinCandidates = orderedModels.filter((m) => !noQuotaSet.has(m.shortId)).slice(0, 8);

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

	const speedGaugeColor = speedResult
		? speedResult.latencyMs < 1000
			? POSITIVE_COLOR
			: speedResult.latencyMs < 2500
				? WARNING_COLOR
				: CRITICAL_COLOR
		: BRAND_COLOR;
	const speedGaugeFill = speedResult
		? Math.max(0.15, Math.min(1, 1 - speedResult.latencyMs / 4000))
		: 0;
	const scanRatio =
		scanning && scanProgress && scanProgress.total > 0
			? scanProgress.done / scanProgress.total
			: models.length > 0 && workingSet.size + noQuotaSet.size > 0
				? workingSet.size / Math.max(1, workingSet.size + noQuotaSet.size)
				: 0;

	return (
		<Discord.Stack spacing={16}>
			{scanning && scanProgress ? (
				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={16}
					style={{ padding: 14 }}
				>
					<Discord.Stack spacing={10}>
						<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
							<LiveStatusDot
								color={BRAND_COLOR}
								pulse
								size={8}
								animated={animationsEnabled}
							/>
							<Discord.Text
								variant='text-sm/semibold'
								color='mobile-text-heading-primary'
								style={{ flex: 1 }}
							>
								{format('SCAN_PROGRESS', {
									done: scanProgress.done,
									total: scanProgress.total,
									ok: scanProgress.ok,
								})}
							</Discord.Text>
							<Discord.Badge
								type={{ text: `${Math.round(scanRatio * 100)}%` }}
								variant='primary'
							/>
						</View>

						<AnimatedProgressBar
							progress={scanRatio}
							color={BRAND_COLOR}
							height={7}
							animated={animationsEnabled}
						/>
					</Discord.Stack>
				</Discord.Card>
			) : workingSet.size > 0 || noQuotaSet.size > 0 ? (
				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={16}
					style={{ padding: 12 }}
				>
					<Discord.Stack spacing={8}>
						<Discord.Stack
							direction='horizontal'
							align='center'
							justify='space-between'
							spacing={8}
						>
							<Discord.Text variant='text-xs/semibold' color='text-muted'>
								{format('SCAN_FOUND_SUMMARY', {
									working: workingSet.size,
									noQuota: noQuotaSet.size,
								})}
							</Discord.Text>
							<Discord.Badge
								type={{ text: `${workingSet.size} ✓` }}
								variant='primary'
							/>
						</Discord.Stack>
						<AnimatedProgressBar
							progress={scanRatio}
							color={POSITIVE_COLOR}
							height={5}
							animated={animationsEnabled}
						/>
					</Discord.Stack>
				</Discord.Card>
			) : null}

			{speedResult ? (
				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={16}
					style={{ padding: 14 }}
				>
					<Discord.Stack spacing={8}>
						<Discord.Stack
							direction='horizontal'
							align='center'
							justify='space-between'
							spacing={8}
						>
							<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
								<LiveStatusDot
									color={speedGaugeColor}
									pulse={false}
									size={8}
									animated={animationsEnabled}
								/>
								<Discord.Text
									variant='text-sm/bold'
									color='mobile-text-heading-primary'
									numberOfLines={1}
									style={{ flex: 1 }}
								>
									{speedResult.usedModel}
								</Discord.Text>
							</View>
							<Discord.Badge
								type={{ text: `${speedResult.latencyMs} ms` }}
								variant='primary'
							/>
						</Discord.Stack>
						<AnimatedProgressBar
							progress={speedGaugeFill}
							color={speedGaugeColor}
							height={6}
							animated={animationsEnabled}
						/>
						<Discord.Text variant='text-xs/normal' color='text-muted' numberOfLines={2}>
							{speedResult.translated}
						</Discord.Text>
					</Discord.Stack>
				</Discord.Card>
			) : null}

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

			{pinCandidates.length > 0 ? (
				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={16}
					style={{ padding: 14 }}
				>
					<Discord.Text variant='text-sm/semibold' color='text-muted'>
						{messages.PINNED_MODEL_TITLE}
					</Discord.Text>
					<Discord.Text
						variant='text-xs/normal'
						color='text-muted'
						style={{ marginTop: 2, marginBottom: 10 }}
					>
						{messages.PINNED_MODEL_SUB}
					</Discord.Text>
					<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
						<Discord.Button
							key='__auto_pin'
							variant={!preferredModel ? 'primary' : 'secondary'}
							size='sm'
							text={messages.PINNED_MODEL_AUTO}
							onPress={() => onSelectPreferredModel('')}
						/>
						{pinCandidates.map((model) => {
							const isPinned = preferredModel === model.shortId;

							return (
								<Discord.Button
									key={`pin_${model.shortId}`}
									variant={isPinned ? 'primary' : 'secondary'}
									size='sm'
									text={`${isPinned ? '★ ' : ''}${shortChipName(model.shortId)}`}
									onPress={() =>
										onSelectPreferredModel(isPinned ? '' : model.shortId)
									}
								/>
							);
						})}
					</View>
				</Discord.Card>
			) : null}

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
				{orderedModels.length === 0 ? (
					<ui.Row
						icon={icons.refresh}
						label={messages.MODEL_LIST_EMPTY_TITLE}
						subLabel={messages.MODEL_LIST_EMPTY_SUB}
						disabled={syncing}
						onPress={onManualSync}
					/>
				) : (
					orderedModels.map((model, index) => {
						const cooldownSec = getMinModelCooldownSeconds(
							model.shortId,
							keyFingerprints,
						);
						const isPinned = preferredModel === model.shortId;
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
								label={`${isPinned ? '★ ' : ''}#${index + 1} · ${model.displayName}`}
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
