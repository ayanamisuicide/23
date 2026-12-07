import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { View } from 'react-native';

import {
	AnimatedProgressBar,
	POSITIVE_COLOR,
	SURFACE_BORDER,
	SURFACE_TINT,
} from '~/components/motion';
import {
	PROMPT_PRESETS,
	promptPresetLabel,
	type SettingsIcons,
} from '~/components/settings/constants';
import type { TranslationStats } from '~/lib/stats';
import type { UpdateInfo } from '~/lib/updater';

type MoreTabProps = {
	stats: TranslationStats;
	updateInfo: UpdateInfo | null;
	currentVersion: string;
	updating: boolean;
	animationsEnabled: boolean;
	icons: SettingsIcons;
	onResetStats: () => void;
	onUpdatePress: () => void;
};

export function MoreTab({
	stats,
	updateInfo,
	currentVersion,
	updating,
	animationsEnabled,
	icons,
	onResetStats,
	onUpdatePress,
}: MoreTabProps) {
	const glossary = useSetting('glossary');
	const autoUpdate = useSetting('autoUpdate');
	const customPrompt = useSetting('customPrompt');

	const updateSubLabel = updateInfo
		? updateInfo.hasUpdate
			? format('UPDATE_STATUS_AVAILABLE', { version: updateInfo.remoteVersion })
			: format('UPDATE_STATUS_LATEST', { version: updateInfo.currentVersion })
		: format('UPDATE_STATUS_IDLE', { version: currentVersion });

	const avgSpeedDisplay =
		stats.avgLatencyMs > 0 ? `${(stats.avgLatencyMs / 1000).toFixed(1)}s` : '—';
	const cacheRate = stats.total > 0 ? stats.cacheHits / stats.total : 0;
	const cachePercent = Math.round(cacheRate * 100);

	return (
		<Discord.Stack spacing={20}>
			<Discord.Card variant='secondary' border='subtle' radius={16} style={{ padding: 14 }}>
				<Discord.Stack spacing={12}>
					<Discord.Text variant='text-sm/semibold' color='text-muted'>
						{messages.SECTION_STATS}
					</Discord.Text>

					<Discord.Stack direction='horizontal' spacing={8}>
						<View
							style={{
								flex: 1,
								alignItems: 'center',
								paddingVertical: 10,
								paddingHorizontal: 6,
								borderRadius: 12,
								backgroundColor: SURFACE_TINT,
								borderWidth: 1,
								borderColor: SURFACE_BORDER,
							}}
						>
							<Discord.Text
								variant='heading-lg/bold'
								color='mobile-text-heading-primary'
							>
								{stats.total}
							</Discord.Text>
							<Discord.Text variant='text-xs/normal' color='text-muted'>
								{messages.STATS_TOTAL}
							</Discord.Text>
						</View>

						<View
							style={{
								flex: 1,
								alignItems: 'center',
								paddingVertical: 10,
								paddingHorizontal: 6,
								borderRadius: 12,
								backgroundColor: SURFACE_TINT,
								borderWidth: 1,
								borderColor: SURFACE_BORDER,
							}}
						>
							<Discord.Text variant='heading-lg/bold' color='text-feedback-positive'>
								{stats.cacheHits}
							</Discord.Text>
							<Discord.Text variant='text-xs/normal' color='text-muted'>
								{messages.STATS_CACHED}
							</Discord.Text>
						</View>

						<View
							style={{
								flex: 1,
								alignItems: 'center',
								paddingVertical: 10,
								paddingHorizontal: 6,
								borderRadius: 12,
								backgroundColor: SURFACE_TINT,
								borderWidth: 1,
								borderColor: SURFACE_BORDER,
							}}
						>
							<Discord.Text variant='heading-lg/bold' color='text-brand'>
								{avgSpeedDisplay}
							</Discord.Text>
							<Discord.Text variant='text-xs/normal' color='text-muted'>
								{messages.STATS_AVG_SPEED}
							</Discord.Text>
						</View>
					</Discord.Stack>

					{stats.total > 0 ? (
						<Discord.Stack spacing={6}>
							<Discord.Stack
								direction='horizontal'
								align='center'
								justify='space-between'
								spacing={8}
							>
								<Discord.Text variant='text-xs/normal' color='text-muted'>
									{messages.STATS_CACHE_EFFICIENCY}
								</Discord.Text>
								<Discord.Text variant='text-xs/bold' color='text-feedback-positive'>
									{`${cachePercent}%`}
								</Discord.Text>
							</Discord.Stack>
							<AnimatedProgressBar
								progress={cacheRate}
								color={POSITIVE_COLOR}
								height={6}
								animated={animationsEnabled}
							/>
						</Discord.Stack>
					) : null}

					<Discord.Stack
						direction='horizontal'
						align='center'
						justify='space-between'
						spacing={8}
					>
						<Discord.Text
							variant='text-xs/normal'
							color='text-muted'
							style={{ flex: 1 }}
						>
							{stats.topModel
								? format('STATS_TOP_MODEL', {
										model: stats.topModel.name,
										count: stats.topModel.count,
									})
								: messages.STATS_EMPTY}
						</Discord.Text>
						<Discord.Button
							variant='secondary'
							size='sm'
							text={messages.STATS_RESET}
							disabled={stats.total === 0}
							onPress={onResetStats}
						/>
					</Discord.Stack>
				</Discord.Stack>
			</Discord.Card>

			<ui.Section title={messages.SECTION_GLOSSARY}>
				<ui.MultilineRow
					label={messages.GLOSSARY_LABEL}
					subLabel={messages.GLOSSARY_SUB}
					placeholder={messages.GLOSSARY_PLACEHOLDER}
					value={glossary}
					onChange={(value) => (settings.glossary = value)}
				/>
			</ui.Section>

			<Discord.Stack spacing={10}>
				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={16}
					style={{ padding: 14 }}
				>
					<Discord.Text
						variant='text-sm/semibold'
						color='text-muted'
						style={{ marginBottom: 10 }}
					>
						{messages.SECTION_PROMPT_PRESETS}
					</Discord.Text>
					<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
						{PROMPT_PRESETS.map((preset) => {
							const selected = customPrompt.trim() === preset.prompt;

							return (
								<Discord.Button
									key={preset.key}
									variant={selected ? 'primary' : 'secondary'}
									size='sm'
									text={promptPresetLabel(preset.key)}
									onPress={() => (settings.customPrompt = preset.prompt)}
								/>
							);
						})}
					</View>
				</Discord.Card>

				<ui.Section title={messages.SECTION_PROMPT}>
					<ui.MultilineRow
						label={messages.CUSTOM_PROMPT}
						value={customPrompt}
						onChange={(value) => (settings.customPrompt = value)}
					/>
				</ui.Section>
			</Discord.Stack>

			<ui.Section title={messages.SECTION_UPDATES}>
				<ui.SwitchRow
					icon={icons.download}
					label={messages.AUTO_UPDATE}
					subLabel={messages.AUTO_UPDATE_SUB}
					value={autoUpdate}
					onValueChange={(value) => (settings.autoUpdate = value)}
				/>
				<ui.Row
					icon={icons.refresh}
					label={
						updateInfo?.hasUpdate
							? format('INSTALL_UPDATE', {
									version: updateInfo.remoteVersion,
								})
							: messages.CHECK_UPDATE
					}
					subLabel={updateSubLabel}
					trailing={
						<Discord.Badge
							type={{
								text: updateInfo?.hasUpdate
									? `v${updateInfo.remoteVersion}`
									: `v${currentVersion}`,
							}}
							variant={updateInfo?.hasUpdate ? 'expressive' : 'secondary'}
						/>
					}
					disabled={updating}
					onPress={onUpdatePress}
				/>
			</ui.Section>
		</Discord.Stack>
	);
}
