import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { View } from 'react-native';

import {
	AnimatedProgressBar,
	BRAND_COLOR,
	CRITICAL_COLOR,
	LiveStatusDot,
	POSITIVE_COLOR,
	PulsingIconBadge,
	SURFACE_BORDER,
	SURFACE_TINT,
	WARNING_COLOR,
} from '~/components/motion';
import type { IconAsset, SettingsTab } from '~/components/settings/constants';
import type { ModelInfo, ScanProgress } from '~/lib/gemini';
import type { UpdateInfo } from '~/lib/updater';

type SettingsHeroProps = {
	tab: SettingsTab;
	currentVersion: string;
	hasKey: boolean;
	keyCount: number;
	preferredModel: string;
	models: readonly ModelInfo[];
	enabledModels: readonly ModelInfo[];
	topModel?: ModelInfo;
	dailyUsageToday: number;
	resetInLabel: string;
	updateInfo: UpdateInfo | null;
	syncing: boolean;
	scanning: boolean;
	scanProgress: ScanProgress | null;
	updating: boolean;
	animationsEnabled: boolean;
	languageIcon: IconAsset;
	onSelectTab: (tab: SettingsTab) => void;
	onSyncPress: () => void;
	onUpdatePress: () => void;
};

function shortenModelName(shortId: string): string {
	return shortId.replace(/^gemini-/, '').replace(/-latest$/, '★');
}

export function SettingsHero({
	tab,
	currentVersion,
	hasKey,
	keyCount,
	preferredModel,
	models,
	enabledModels,
	topModel,
	dailyUsageToday,
	resetInLabel,
	updateInfo,
	syncing,
	scanning,
	scanProgress,
	updating,
	animationsEnabled,
	languageIcon,
	onSelectTab,
	onSyncPress,
	onUpdatePress,
}: SettingsHeroProps) {
	const enabledCount = enabledModels.length;
	const isBusy = syncing || scanning;

	const statusColor = isBusy
		? 'text-brand'
		: !hasKey || !models.length
			? 'text-feedback-warning'
			: enabledCount === 0
				? 'text-feedback-critical'
				: 'text-feedback-positive';

	const dotColor = isBusy
		? BRAND_COLOR
		: !hasKey || !models.length
			? WARNING_COLOR
			: enabledCount === 0
				? CRITICAL_COLOR
				: POSITIVE_COLOR;

	const resolvedTop = topModel ?? enabledModels[0];
	const isTopPinned = Boolean(
		preferredModel && resolvedTop && resolvedTop.shortId === preferredModel,
	);

	const statusText = scanning && scanProgress
		? format('SCAN_PROGRESS', {
				done: scanProgress.done,
				total: scanProgress.total,
				ok: scanProgress.ok,
			})
		: syncing
			? messages.SYNC_MODELS_LOADING
			: !hasKey
				? messages.HERO_NO_KEY
				: !models.length
					? messages.HERO_NO_MODELS
					: enabledCount === 0
						? messages.HERO_ALL_DISABLED
						: format('HERO_READY', {
								enabled: enabledCount,
								total: models.length,
								top: resolvedTop.shortId,
							});

	const scanRatio =
		scanning && scanProgress && scanProgress.total > 0
			? scanProgress.done / scanProgress.total
			: 0;

	return (
		<Discord.Stack spacing={12}>
			<Discord.Card variant='secondary' border='subtle' radius={18} style={{ padding: 14 }}>
				<Discord.Stack spacing={12}>
					<Discord.Stack direction='horizontal' align='center' spacing={12}>
						<PulsingIconBadge
							icon={languageIcon}
							size={46}
							iconSize={24}
							radius={14}
							active={isBusy}
							animated={animationsEnabled}
						/>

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
								{keyCount > 1 ? (
									<Discord.Badge
										type={{ text: format('HERO_KEYS_BADGE', { count: keyCount }) }}
										variant='secondary'
									/>
								) : null}
								{updateInfo?.hasUpdate ? (
									<Discord.Badge
										type={{ text: messages.UPDATE_BADGE_NEW }}
										variant='expressive'
									/>
								) : null}
							</Discord.Stack>

							<View
								style={{
									flexDirection: 'row',
									alignItems: 'center',
									gap: 6,
									marginTop: 4,
								}}
							>
								<LiveStatusDot
									color={dotColor}
									pulse={isBusy || (hasKey && enabledCount > 0)}
									size={7}
									animated={animationsEnabled}
								/>
								<Discord.Text
									variant='text-xs/semibold'
									color={statusColor}
									numberOfLines={1}
									style={{ flex: 1 }}
								>
									{statusText}
								</Discord.Text>
							</View>
						</View>
					</Discord.Stack>

					{hasKey ? (
						<Discord.Stack direction='horizontal' spacing={8}>
							<View
								style={{
									flex: 1,
									paddingVertical: 8,
									paddingHorizontal: 10,
									borderRadius: 12,
									backgroundColor: SURFACE_TINT,
									borderWidth: 1,
									borderColor: SURFACE_BORDER,
								}}
							>
								<Discord.Text variant='text-xs/normal' color='text-muted'>
									{messages.HERO_METRIC_MODELS}
								</Discord.Text>
								<Discord.Text
									variant='text-md/bold'
									color='mobile-text-heading-primary'
									style={{ marginTop: 2 }}
								>
									{models.length ? `${enabledCount}/${models.length}` : '—'}
								</Discord.Text>
							</View>

							<View
								style={{
									flex: 1,
									paddingVertical: 8,
									paddingHorizontal: 10,
									borderRadius: 12,
									backgroundColor: SURFACE_TINT,
									borderWidth: 1,
									borderColor: SURFACE_BORDER,
								}}
							>
								<Discord.Text variant='text-xs/normal' color='text-muted'>
									{messages.HERO_METRIC_TODAY}
								</Discord.Text>
								<Discord.Text
									variant='text-md/bold'
									color='text-brand'
									numberOfLines={1}
									style={{ marginTop: 2 }}
								>
									{`${dailyUsageToday} • ${resetInLabel}`}
								</Discord.Text>
							</View>

							<View
								style={{
									flex: 1,
									paddingVertical: 8,
									paddingHorizontal: 10,
									borderRadius: 12,
									backgroundColor: SURFACE_TINT,
									borderWidth: 1,
									borderColor: SURFACE_BORDER,
								}}
							>
								<Discord.Text variant='text-xs/normal' color='text-muted'>
									{messages.HERO_METRIC_ACTIVE}
								</Discord.Text>
								<Discord.Text
									variant='text-sm/bold'
									color='text-feedback-positive'
									numberOfLines={1}
									style={{ marginTop: 3 }}
								>
									{resolvedTop
										? `${isTopPinned ? '★ ' : ''}${shortenModelName(resolvedTop.shortId)}`
										: '—'}
								</Discord.Text>
							</View>
						</Discord.Stack>
					) : null}

					{scanning && scanProgress ? (
						<AnimatedProgressBar
							progress={scanRatio}
							color={BRAND_COLOR}
							height={5}
							animated={animationsEnabled}
						/>
					) : null}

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

			<View
				style={{
					flexDirection: 'row',
					gap: 4,
					padding: 4,
					borderRadius: 12,
					backgroundColor: SURFACE_TINT,
					borderWidth: 1,
					borderColor: SURFACE_BORDER,
				}}
			>
				<Discord.Button
					variant={tab === 'general' ? 'primary' : 'tertiary'}
					size='sm'
					text={messages.TAB_GENERAL}
					onPress={() => onSelectTab('general')}
					style={{ flex: 1 }}
				/>
				<Discord.Button
					variant={tab === 'chats' ? 'primary' : 'tertiary'}
					size='sm'
					text={messages.TAB_CHATS}
					onPress={() => onSelectTab('chats')}
					style={{ flex: 1 }}
				/>
				<Discord.Button
					variant={tab === 'models' ? 'primary' : 'tertiary'}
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
					variant={tab === 'more' ? 'primary' : 'tertiary'}
					size='sm'
					text={updateInfo?.hasUpdate ? `${messages.TAB_MORE} •` : messages.TAB_MORE}
					onPress={() => onSelectTab('more')}
					style={{ flex: 1 }}
				/>
			</View>
		</Discord.Stack>
	);
}
