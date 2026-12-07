import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { View } from 'react-native';

import {
	PROMPT_PRESETS,
	QUICK_LANGUAGES,
	promptPresetLabel,
	type SettingsIcons,
} from '~/components/settings/constants';
import {
	disableAllAutoTranslateChannels,
	getChannelLabel,
	toggleChannelAutoTranslate,
} from '~/lib/auto-translate';
import {
	disableAllOutgoingChannels,
	toggleChannelOutgoingTranslate,
} from '~/lib/outgoing';
import type { TranslationStats } from '~/lib/stats';
import type { UpdateInfo } from '~/lib/updater';

type MoreTabProps = {
	stats: TranslationStats;
	updateInfo: UpdateInfo | null;
	currentVersion: string;
	updating: boolean;
	icons: SettingsIcons;
	onResetStats: () => void;
	onAddCurrentChannel: () => void;
	onAddCurrentOutgoingChannel: () => void;
	onUpdatePress: () => void;
};

export function MoreTab({
	stats,
	updateInfo,
	currentVersion,
	updating,
	icons,
	onResetStats,
	onAddCurrentChannel,
	onAddCurrentOutgoingChannel,
	onUpdatePress,
}: MoreTabProps) {
	const glossary = useSetting('glossary');
	const autoUpdate = useSetting('autoUpdate');
	const autoTranslateChannels = useSetting('autoTranslateChannels');
	const outgoingLang = useSetting('outgoingLang');
	const outgoingChannels = useSetting('outgoingChannels');
	const outgoingConfirm = useSetting('outgoingConfirm');
	const outgoingPrefixEnabled = useSetting('outgoingPrefixEnabled');
	const skipBotMessages = useSetting('skipBotMessages');
	const autoTranslateHistory = useSetting('autoTranslateHistory');
	const autoTranslateOnScroll = useSetting('autoTranslateOnScroll');
	const autoTranslateBatchSize = useSetting('autoTranslateBatchSize');
	const customPrompt = useSetting('customPrompt');

	const updateSubLabel = updateInfo
		? updateInfo.hasUpdate
			? format('UPDATE_STATUS_AVAILABLE', { version: updateInfo.remoteVersion })
			: format('UPDATE_STATUS_LATEST', { version: updateInfo.currentVersion })
		: format('UPDATE_STATUS_IDLE', { version: currentVersion });

	const avgSpeedDisplay =
		stats.avgLatencyMs > 0 ? `${(stats.avgLatencyMs / 1000).toFixed(1)}s` : '—';

	return (
		<Discord.Stack spacing={20}>
			<Discord.Card variant='secondary' border='subtle' radius={16} style={{ padding: 14 }}>
				<Discord.Stack spacing={12}>
					<Discord.Text variant='text-sm/semibold' color='text-muted'>
						{messages.SECTION_STATS}
					</Discord.Text>

					<Discord.Stack direction='horizontal' spacing={8}>
						<View style={{ flex: 1, alignItems: 'center' }}>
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

						<View style={{ flex: 1, alignItems: 'center' }}>
							<Discord.Text variant='heading-lg/bold' color='text-feedback-positive'>
								{stats.cacheHits}
							</Discord.Text>
							<Discord.Text variant='text-xs/normal' color='text-muted'>
								{messages.STATS_CACHED}
							</Discord.Text>
						</View>

						<View style={{ flex: 1, alignItems: 'center' }}>
							<Discord.Text variant='heading-lg/bold' color='text-brand'>
								{avgSpeedDisplay}
							</Discord.Text>
							<Discord.Text variant='text-xs/normal' color='text-muted'>
								{messages.STATS_AVG_SPEED}
							</Discord.Text>
						</View>
					</Discord.Stack>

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

			<ui.Section title={messages.SECTION_AUTO_TRANSLATE}>
				{[
					<ui.SwitchRow
						key='__auto_history'
						icon={icons.clock}
						label={messages.AUTO_TRANSLATE_HISTORY}
						subLabel={messages.AUTO_TRANSLATE_HISTORY_SUB}
						value={autoTranslateHistory}
						onValueChange={(value) => (settings.autoTranslateHistory = value)}
					/>,
					<ui.SwitchRow
						key='__auto_scroll'
						icon={icons.refresh}
						label={messages.AUTO_TRANSLATE_ON_SCROLL}
						subLabel={messages.AUTO_TRANSLATE_ON_SCROLL_SUB}
						value={autoTranslateOnScroll}
						onValueChange={(value) => (settings.autoTranslateOnScroll = value)}
					/>,
					<ui.SegmentedRow
						key='__batch_size'
						label={messages.AUTO_TRANSLATE_BATCH_SIZE}
						subLabel={messages.AUTO_TRANSLATE_BATCH_SIZE_SUB}
						value={autoTranslateBatchSize}
						options={[
							{ value: '10', label: messages.BATCH_10 },
							{ value: '20', label: messages.BATCH_20 },
							{ value: '30', label: messages.BATCH_30 },
						]}
						onChange={(value) =>
							(settings.autoTranslateBatchSize =
								value as typeof autoTranslateBatchSize)
						}
					/>,
					<ui.SwitchRow
						key='__skip_bots'
						icon={icons.robot}
						label={messages.SKIP_BOTS}
						subLabel={messages.SKIP_BOTS_SUB}
						value={skipBotMessages}
						onValueChange={(value) => (settings.skipBotMessages = value)}
					/>,
					<ui.Row
						key='__add_current'
						icon={icons.sparkles}
						label={messages.ADD_CURRENT_CHANNEL}
						subLabel={messages.ADD_CURRENT_CHANNEL_SUB}
						onPress={onAddCurrentChannel}
					/>,
					...(autoTranslateChannels.length === 0
						? [
								<ui.Row
									key='__empty'
									label={messages.AUTO_TRANSLATE_EMPTY}
									disabled
								/>,
							]
						: [
								...autoTranslateChannels.map((channelId) => {
									const info = getChannelLabel(channelId);

									return (
										<ui.SwitchRow
											key={channelId}
											icon={icons.language}
											label={info.title}
											subLabel={info.subtitle}
											value
											onValueChange={() =>
												toggleChannelAutoTranslate(channelId)
											}
										/>
									);
								}),
								<ui.Row
									key='__disable_all_channels'
									icon={icons.trash}
									label={messages.DISABLE_ALL_CHANNELS}
									variant='danger'
									onPress={disableAllAutoTranslateChannels}
								/>,
							]),
				]}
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
						{messages.OUTGOING_QUICK_LANG_TITLE}
					</Discord.Text>
					<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
						{QUICK_LANGUAGES.map((lang) => {
							const selected =
								outgoingLang.trim().toLowerCase() === lang.value.toLowerCase();

							return (
								<Discord.Button
									key={lang.value}
									variant={selected ? 'primary' : 'secondary'}
									size='sm'
									text={lang.label}
									onPress={() => (settings.outgoingLang = lang.value)}
								/>
							);
						})}
					</View>
				</Discord.Card>

				<ui.Section title={messages.SECTION_OUTGOING}>
					{[
						<ui.InputRow
							key='__outgoing_lang'
							label={messages.OUTGOING_LANG}
							placeholder={messages.OUTGOING_LANG_PLACEHOLDER}
							value={outgoingLang}
							onChange={(value) => (settings.outgoingLang = value)}
						/>,
						<ui.SwitchRow
							key='__outgoing_confirm'
							icon={icons.pencil}
							label={messages.OUTGOING_CONFIRM}
							subLabel={messages.OUTGOING_CONFIRM_SUB}
							value={outgoingConfirm}
							onValueChange={(value) => (settings.outgoingConfirm = value)}
						/>,
						<ui.SwitchRow
							key='__outgoing_prefix'
							icon={icons.wand}
							label={messages.OUTGOING_PREFIX_ENABLED}
							subLabel={messages.OUTGOING_PREFIX_ENABLED_SUB}
							value={outgoingPrefixEnabled}
							onValueChange={(value) => (settings.outgoingPrefixEnabled = value)}
						/>,
						<ui.Row
							key='__outgoing_add_current'
							icon={icons.sparkles}
							label={messages.OUTGOING_ADD_CURRENT_CHANNEL}
							subLabel={messages.OUTGOING_ADD_CURRENT_CHANNEL_SUB}
							onPress={onAddCurrentOutgoingChannel}
						/>,
						...(outgoingChannels.length === 0
							? [
									<ui.Row
										key='__outgoing_empty'
										label={messages.OUTGOING_EMPTY}
										disabled
									/>,
								]
							: [
									...outgoingChannels.map((channelId) => {
										const info = getChannelLabel(channelId);

										return (
											<ui.SwitchRow
												key={`out_${channelId}`}
												icon={icons.language}
												label={info.title}
												subLabel={info.subtitle}
												value
												onValueChange={() =>
													toggleChannelOutgoingTranslate(channelId)
												}
											/>
										);
									}),
									<ui.Row
										key='__outgoing_disable_all'
										icon={icons.trash}
										label={messages.OUTGOING_DISABLE_ALL_CHANNELS}
										variant='danger'
										onPress={disableAllOutgoingChannels}
									/>,
								]),
					]}
				</ui.Section>
			</Discord.Stack>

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
