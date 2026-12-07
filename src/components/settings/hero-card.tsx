import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { Image, View } from 'react-native';

import type { IconAsset, SettingsTab } from '~/components/settings/constants';
import type { ModelInfo } from '~/lib/gemini';
import type { UpdateInfo } from '~/lib/updater';

type SettingsHeroProps = {
	tab: SettingsTab;
	currentVersion: string;
	hasKey: boolean;
	models: readonly ModelInfo[];
	enabledModels: readonly ModelInfo[];
	topModel?: ModelInfo;
	dailyUsageToday: number;
	resetInLabel: string;
	updateInfo: UpdateInfo | null;
	syncing: boolean;
	scanning: boolean;
	updating: boolean;
	languageIcon: IconAsset;
	onSelectTab: (tab: SettingsTab) => void;
	onSyncPress: () => void;
	onUpdatePress: () => void;
};

export function SettingsHero({
	tab,
	currentVersion,
	hasKey,
	models,
	enabledModels,
	topModel,
	dailyUsageToday,
	resetInLabel,
	updateInfo,
	syncing,
	scanning,
	updating,
	languageIcon,
	onSelectTab,
	onSyncPress,
	onUpdatePress,
}: SettingsHeroProps) {
	const enabledCount = enabledModels.length;

	const statusColor =
		!hasKey || !models.length
			? 'text-feedback-warning'
			: enabledCount === 0
				? 'text-feedback-critical'
				: 'text-feedback-positive';

	const statusText = !hasKey
		? messages.HERO_NO_KEY
		: !models.length
			? messages.HERO_NO_MODELS
			: enabledCount === 0
				? messages.HERO_ALL_DISABLED
				: format('HERO_READY', {
						enabled: enabledCount,
						total: models.length,
						top: (topModel ?? enabledModels[0]).shortId,
					});

	return (
		<Discord.Stack spacing={12}>
			<Discord.Card variant='secondary' border='subtle' radius={16} style={{ padding: 14 }}>
				<Discord.Stack spacing={12}>
					<Discord.Stack direction='horizontal' align='center' spacing={12}>
						<View
							style={{
								width: 44,
								height: 44,
								borderRadius: 12,
								backgroundColor: '#5865F2',
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							{languageIcon ? (
								<Image
									source={languageIcon}
									style={{ width: 24, height: 24, tintColor: '#ffffff' }}
								/>
							) : null}
						</View>

						<View style={{ flex: 1 }}>
							<Discord.Stack direction='horizontal' align='center' spacing={6}>
								<Discord.Text
									variant='heading-md/bold'
									color='mobile-text-heading-primary'
								>
									Gemini Translate
								</Discord.Text>
								<Discord.Badge
									type={{ text: `v${currentVersion}` }}
									variant='primary'
								/>
								{updateInfo?.hasUpdate ? (
									<Discord.Badge
										type={{ text: messages.UPDATE_BADGE_NEW }}
										variant='expressive'
									/>
								) : null}
							</Discord.Stack>

							<Discord.Text
								variant='text-sm/normal'
								color={statusColor}
								style={{ marginTop: 2 }}
							>
								{statusText}
							</Discord.Text>

							{hasKey ? (
								<Discord.Text
									variant='text-xs/normal'
									color='text-muted'
									style={{ marginTop: 2 }}
								>
									{format('HERO_QUOTA_TODAY', {
										used: dailyUsageToday,
										reset: resetInLabel,
									})}
								</Discord.Text>
							) : null}
						</View>
					</Discord.Stack>

					<Discord.Stack direction='horizontal' spacing={8}>
						<Discord.Button
							variant='primary'
							size='sm'
							text={messages.HERO_SYNC_BTN}
							loading={syncing}
							disabled={syncing || scanning}
							onPress={onSyncPress}
							style={{ flex: 1 }}
						/>
						<Discord.Button
							variant={updateInfo?.hasUpdate ? 'active' : 'secondary'}
							size='sm'
							text={
								updateInfo?.hasUpdate
									? format('HERO_INSTALL_UPDATE_BTN', {
											version: updateInfo.remoteVersion,
										})
									: messages.HERO_UPDATE_BTN
							}
							loading={updating}
							disabled={updating}
							onPress={onUpdatePress}
							style={{ flex: 1 }}
						/>
					</Discord.Stack>
				</Discord.Stack>
			</Discord.Card>

			<Discord.Stack direction='horizontal' spacing={6}>
				<Discord.Button
					variant={tab === 'general' ? 'primary' : 'secondary'}
					size='sm'
					text={messages.TAB_GENERAL}
					onPress={() => onSelectTab('general')}
					style={{ flex: 1 }}
				/>
				<Discord.Button
					variant={tab === 'chats' ? 'primary' : 'secondary'}
					size='sm'
					text={messages.TAB_CHATS}
					onPress={() => onSelectTab('chats')}
					style={{ flex: 1 }}
				/>
				<Discord.Button
					variant={tab === 'models' ? 'primary' : 'secondary'}
					size='sm'
					text={
						models.length
							? format('TAB_MODELS', { enabled: enabledCount })
							: messages.TAB_MODELS_SHORT
					}
					onPress={() => onSelectTab('models')}
					style={{ flex: 1 }}
				/>
				<Discord.Button
					variant={tab === 'more' ? 'primary' : 'secondary'}
					size='sm'
					text={updateInfo?.hasUpdate ? `${messages.TAB_MORE} •` : messages.TAB_MORE}
					onPress={() => onSelectTab('more')}
					style={{ flex: 1 }}
				/>
			</Discord.Stack>
		</Discord.Stack>
	);
}
