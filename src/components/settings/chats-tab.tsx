import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { View } from 'react-native';

import { QUICK_LANGUAGES, type SettingsIcons } from '~/components/settings/constants';
import {
	disableAllAutoTranslateChannels,
	getChannelLabel,
	toggleChannelAutoTranslate,
} from '~/lib/auto-translate';
import {
	disableAllOutgoingChannels,
	toggleChannelOutgoingTranslate,
} from '~/lib/outgoing';

type ChatsTabProps = {
	icons: SettingsIcons;
	onAddCurrentChannel: () => void;
	onAddCurrentOutgoingChannel: () => void;
};

export function ChatsTab({
	icons,
	onAddCurrentChannel,
	onAddCurrentOutgoingChannel,
}: ChatsTabProps) {
	const autoTranslateChannels = useSetting('autoTranslateChannels');
	const outgoingLang = useSetting('outgoingLang');
	const outgoingChannels = useSetting('outgoingChannels');
	const outgoingConfirm = useSetting('outgoingConfirm');
	const outgoingPrefixEnabled = useSetting('outgoingPrefixEnabled');
	const skipBotMessages = useSetting('skipBotMessages');
	const autoTranslateHistory = useSetting('autoTranslateHistory');
	const autoTranslateOnScroll = useSetting('autoTranslateOnScroll');
	const autoTranslateBatchSize = useSetting('autoTranslateBatchSize');

	return (
		<Discord.Stack spacing={20}>
			<Discord.Card variant='secondary' border='subtle' radius={14} style={{ padding: 12 }}>
				<Discord.Text variant='text-xs/semibold' color='text-muted'>
					{messages.SLASH_COMMANDS_HINT_TITLE}
				</Discord.Text>
				<Discord.Text variant='text-xs/normal' color='text-muted' style={{ marginTop: 4 }}>
					{messages.SLASH_COMMANDS_HINT_BODY}
				</Discord.Text>
			</Discord.Card>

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
		</Discord.Stack>
	);
}
