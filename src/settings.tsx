import { assets, toasts, ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';

import {
	getChannelLabel,
	getCurrentChannelId,
	toggleChannelAutoTranslate,
	translateChannelHistory,
} from '~/lib/auto-translate';
import {
	cleanApiKey,
	clearTranslationCache,
	fetchAndFilterModels,
	getCachedModels,
	getCacheSize,
	getModelCooldownSeconds,
	runSpeedTest,
	type ModelInfo,
	type ModelTier,
	type TranslationResult,
} from '~/lib/gemini';
import {
	getTranslationStats,
	resetTranslationStats,
	type TranslationStats,
} from '~/lib/stats';
import {
	checkAndApplyUpdate,
	checkForUpdate,
	getCachedUpdateInfo,
	getCurrentVersion,
	type UpdateInfo,
} from '~/lib/updater';

type SettingsTab = 'general' | 'models' | 'more';

const QUICK_LANGUAGES = [
	{ value: 'Russian', label: 'Русский' },
	{ value: 'English', label: 'English' },
	{ value: 'Ukrainian', label: 'Українська' },
	{ value: 'German', label: 'Deutsch' },
	{ value: 'Spanish', label: 'Español' },
	{ value: 'Japanese', label: '日本語' },
] as const;

const PROMPT_PRESETS = [
	{
		key: 'standard',
		prompt:
			'Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations.',
	},
	{
		key: 'casual',
		prompt:
			'Translate the message into natural, casual everyday language keeping Discord slang, humor, and emojis. Return ONLY the translated text.',
	},
	{
		key: 'formal',
		prompt:
			'Translate the message cleanly in a clear, polite, and natural style preserving formatting. Return ONLY the translated text.',
	},
	{
		key: 'concise',
		prompt:
			'Translate the message concisely and clearly, keeping the exact meaning without filler. Return ONLY the translated text.',
	},
] as const;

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

function promptPresetLabel(key: (typeof PROMPT_PRESETS)[number]['key']): string {
	switch (key) {
		case 'casual':
			return messages.PROMPT_PRESET_CASUAL;
		case 'formal':
			return messages.PROMPT_PRESET_FORMAL;
		case 'concise':
			return messages.PROMPT_PRESET_CONCISE;
		default:
			return messages.PROMPT_PRESET_STANDARD;
	}
}

export function SettingsPanel() {
	const apiKey = useSetting('apiKey');
	const apiBaseUrl = useSetting('apiBaseUrl');
	const targetLang = useSetting('targetLang');
	const smartTwoWay = useSetting('smartTwoWay');
	const secondaryLang = useSetting('secondaryLang');
	const contextEnabled = useSetting('contextEnabled');
	const glossary = useSetting('glossary');
	const display = useSetting('display');
	const disabledModels = useSetting('disabledModels');
	const autoRefreshModels = useSetting('autoRefreshModels');
	const fastMode = useSetting('fastMode');
	const autoUpdate = useSetting('autoUpdate');
	const autoCopy = useSetting('autoCopy');
	const showModelTag = useSetting('showModelTag');
	const autoTranslateChannels = useSetting('autoTranslateChannels');
	const skipBotMessages = useSetting('skipBotMessages');
	const autoTranslateHistory = useSetting('autoTranslateHistory');
	const autoTranslateOnScroll = useSetting('autoTranslateOnScroll');
	const autoTranslateBatchSize = useSetting('autoTranslateBatchSize');
	const customPrompt = useSetting('customPrompt');

	const [tab, setTab] = useState<SettingsTab>('general');
	const [models, setModels] = useState<ModelInfo[]>(() => getCachedModels());
	const [syncing, setSyncing] = useState(false);
	const [updating, setUpdating] = useState(false);
	const [testing, setTesting] = useState(false);
	const [speedResult, setSpeedResult] = useState<TranslationResult | null>(null);
	const [cacheCount, setCacheCount] = useState(() => getCacheSize());
	const [stats, setStats] = useState<TranslationStats>(() => getTranslationStats());
	const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(() => getCachedUpdateInfo());

	const currentVersion = getCurrentVersion();
	const disabledSet = new Set(disabledModels);
	const enabledModels = models.filter((model) => !disabledSet.has(model.shortId));
	const enabledCount = enabledModels.length;
	const hasKey = Boolean(cleanApiKey(apiKey));

	const languageIcon = assets.getIdByName('LanguageIcon');
	const sparklesIcon = assets.getIdByName('SparklesIcon');
	const wandIcon = assets.getIdByName('MagicWandIcon');
	const clockIcon = assets.getIdByName('ClockIcon');
	const refreshIcon = assets.getIdByName('RefreshIcon');
	const downloadIcon = assets.getIdByName('DownloadIcon');
	const copyIcon = assets.getIdByName('CopyIcon');
	const pencilIcon = assets.getIdByName('PencilIcon');
	const trashIcon = assets.getIdByName('TrashIcon');
	const robotIcon = assets.getIdByName('RobotIcon');

	useEffect(() => {
		let cancelled = false;

		void checkForUpdate()
			.then((info) => {
				if (!cancelled) setUpdateInfo(info);
			})
			.catch(() => undefined);

		return () => {
			cancelled = true;
		};
	}, []);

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

	async function handleSpeedTest() {
		if (!cleanApiKey(settings.apiKey)) {
			toasts.show({ title: messages.SYNC_NO_KEY });

			return;
		}

		setTesting(true);
		toasts.show({ title: messages.SPEED_TEST_RUNNING });

		try {
			const res = await runSpeedTest();

			setSpeedResult(res);
			setCacheCount(getCacheSize());
			toasts.show({
				title: format('SPEED_TEST_RESULT', { model: res.usedModel, ms: res.latencyMs }),
				content: res.translated,
			});
		} catch (error) {
			toasts.show({
				title: messages.TRANSLATE_ERROR,
				content: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setTesting(false);
		}
	}

	function handleClearCache() {
		clearTranslationCache();
		setCacheCount(0);
		toasts.show({ title: messages.CACHE_CLEARED });
	}

	function handleResetStats() {
		resetTranslationStats();
		setStats(getTranslationStats());
		toasts.show({ title: messages.STATS_RESET_DONE });
	}

	function handleAddCurrentChannel() {
		const channelId = getCurrentChannelId();

		if (!channelId) {
			toasts.show({ title: messages.NO_ACTIVE_CHANNEL });

			return;
		}

		if (autoTranslateChannels.includes(channelId)) {
			toasts.show({ title: messages.CHANNEL_ALREADY_ADDED });

			return;
		}

		toggleChannelAutoTranslate(channelId);

		const queuedCount = settings.autoTranslateHistory
			? translateChannelHistory(channelId)
			: 0;

		if (queuedCount === 0) {
			toasts.show({ title: messages.AUTO_TRANSLATE_ON_TOAST });
		}
	}

	async function handleUpdatePress() {
		setUpdating(true);
		toasts.show({
			title: updateInfo?.hasUpdate
				? format('UPDATE_INSTALLING', { version: updateInfo.remoteVersion })
				: messages.UPDATE_CHECKING,
		});

		try {
			const result = await checkAndApplyUpdate();

			setUpdateInfo(result.info);

			if (result.updated) {
				toasts.show({ title: format('UPDATE_DONE', { version: result.info.remoteVersion }) });
			} else {
				toasts.show({
					title: format('UPDATE_UP_TO_DATE', { version: result.info.currentVersion }),
				});
			}
		} catch (error) {
			toasts.show({
				title: messages.UPDATE_ERROR,
				content: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setUpdating(false);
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

	const statusColor = !hasKey || !models.length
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
						top: enabledModels[0].shortId,
					});

	const displayDescription =
		display === 'sheet'
			? messages.DISPLAY_SHEET_SUB
			: display === 'toast'
				? messages.DISPLAY_TOAST_SUB
				: messages.DISPLAY_INLINE_SUB;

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

	const updateSubLabel = updateInfo
		? updateInfo.hasUpdate
			? format('UPDATE_STATUS_AVAILABLE', { version: updateInfo.remoteVersion })
			: format('UPDATE_STATUS_LATEST', { version: updateInfo.currentVersion })
		: format('UPDATE_STATUS_IDLE', { version: currentVersion });

	const avgSpeedDisplay =
		stats.avgLatencyMs > 0 ? `${(stats.avgLatencyMs / 1000).toFixed(1)}s` : '—';

	return (
		<ui.Page>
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
							</View>
						</Discord.Stack>

						<Discord.Stack direction='horizontal' spacing={8}>
							<Discord.Button
								variant='primary'
								size='sm'
								text={messages.HERO_SYNC_BTN}
								loading={syncing}
								disabled={syncing}
								onPress={() => void handleManualSync()}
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
								onPress={() => void handleUpdatePress()}
								style={{ flex: 1 }}
							/>
						</Discord.Stack>
					</Discord.Stack>
				</Discord.Card>

				<Discord.Stack direction='horizontal' spacing={8}>
					<Discord.Button
						variant={tab === 'general' ? 'primary' : 'secondary'}
						size='sm'
						text={messages.TAB_GENERAL}
						onPress={() => setTab('general')}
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
						onPress={() => setTab('models')}
						style={{ flex: 1 }}
					/>
					<Discord.Button
						variant={tab === 'more' ? 'primary' : 'secondary'}
						size='sm'
						text={updateInfo?.hasUpdate ? `${messages.TAB_MORE} •` : messages.TAB_MORE}
						onPress={() => {
							setStats(getTranslationStats());
							setTab('more');
						}}
						style={{ flex: 1 }}
					/>
				</Discord.Stack>
			</Discord.Stack>

			{tab === 'general' ? (
				<Discord.Stack spacing={20}>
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
							onChange={(value) =>
								(settings.apiBaseUrl = value as typeof apiBaseUrl)
							}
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
								{messages.QUICK_LANG_TITLE}
							</Discord.Text>
							<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
								{QUICK_LANGUAGES.map((lang) => {
									const selected =
										targetLang.trim().toLowerCase() ===
										lang.value.toLowerCase();

									return (
										<Discord.Button
											key={lang.value}
											variant={selected ? 'primary' : 'secondary'}
											size='sm'
											text={lang.label}
											onPress={() => (settings.targetLang = lang.value)}
										/>
									);
								})}
							</View>
						</Discord.Card>

						<ui.Section>
							<ui.InputRow
								label={messages.TARGET_LANG}
								placeholder={messages.TARGET_LANG_PLACEHOLDER}
								value={targetLang}
								onChange={(value) => (settings.targetLang = value)}
							/>
							<ui.SwitchRow
								icon={refreshIcon}
								label={messages.SMART_TWO_WAY}
								subLabel={messages.SMART_TWO_WAY_SUB}
								value={smartTwoWay}
								onValueChange={(value) => (settings.smartTwoWay = value)}
							/>
							<ui.InputRow
								label={messages.SECONDARY_LANG}
								placeholder={messages.SECONDARY_LANG_PLACEHOLDER}
								value={secondaryLang}
								disabled={!smartTwoWay}
								onChange={(value) => (settings.secondaryLang = value)}
							/>
							<ui.SwitchRow
								icon={sparklesIcon}
								label={messages.CONTEXT_ENABLED}
								subLabel={messages.CONTEXT_ENABLED_SUB}
								value={contextEnabled}
								onValueChange={(value) => (settings.contextEnabled = value)}
							/>
						</ui.Section>
					</Discord.Stack>

					<ui.Section title={messages.SECTION_APPEARANCE}>
						<ui.SegmentedRow
							label={messages.SECTION_DISPLAY}
							subLabel={displayDescription}
							value={display}
							options={[
								{ value: 'inline', label: messages.DISPLAY_INLINE_SHORT },
								{ value: 'sheet', label: messages.DISPLAY_SHEET_SHORT },
								{ value: 'toast', label: messages.DISPLAY_TOAST_SHORT },
							]}
							onChange={(value) => (settings.display = value as typeof display)}
						/>
						<ui.SwitchRow
							icon={copyIcon}
							label={messages.AUTO_COPY}
							subLabel={messages.AUTO_COPY_SUB}
							value={autoCopy}
							onValueChange={(value) => (settings.autoCopy = value)}
						/>
						<ui.SwitchRow
							icon={pencilIcon}
							label={messages.SHOW_MODEL_TAG}
							subLabel={messages.SHOW_MODEL_TAG_SUB}
							value={showModelTag}
							onValueChange={(value) => (settings.showModelTag = value)}
						/>
					</ui.Section>
				</Discord.Stack>
			) : null}

			{tab === 'models' ? (
				<Discord.Stack spacing={16}>
					<ui.Section title={messages.SECTION_MODELS}>
						<ui.SwitchRow
							icon={sparklesIcon}
							label={messages.FAST_MODE}
							subLabel={messages.FAST_MODE_SUB}
							value={fastMode}
							onValueChange={(value) => (settings.fastMode = value)}
						/>
						<ui.SwitchRow
							icon={clockIcon}
							label={messages.AUTO_REFRESH}
							subLabel={messages.AUTO_REFRESH_SUB}
							value={autoRefreshModels}
							onValueChange={(value) => (settings.autoRefreshModels = value)}
						/>
						<ui.Row
							icon={refreshIcon}
							label={messages.SYNC_MODELS}
							subLabel={syncSubtitle}
							disabled={syncing}
							onPress={() => void handleManualSync()}
						/>
						<ui.Row
							icon={wandIcon}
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
							onPress={() => void handleSpeedTest()}
						/>
						<ui.Row
							icon={trashIcon}
							label={messages.CLEAR_CACHE}
							subLabel={format('CLEAR_CACHE_SUB', { count: cacheCount })}
							disabled={cacheCount === 0}
							onPress={handleClearCache}
						/>
					</ui.Section>

					{models.length > 0 ? (
						<Discord.Stack direction='horizontal' spacing={8}>
							<Discord.Button
								variant='secondary'
								size='sm'
								text={messages.MODELS_QUICK_ALL}
								onPress={enableAllModels}
								style={{ flex: 1 }}
							/>
							<Discord.Button
								variant='secondary'
								size='sm'
								text={messages.MODELS_QUICK_TOP3}
								onPress={enableTopThreeModels}
								style={{ flex: 1 }}
							/>
							<Discord.Button
								variant='secondary'
								size='sm'
								text={messages.MODELS_QUICK_NONE}
								onPress={disableAllModels}
								style={{ flex: 1 }}
							/>
						</Discord.Stack>
					) : null}

					<ui.Section title={modelListTitle}>
						{models.length === 0 ? (
							<ui.Row
								icon={refreshIcon}
								label={messages.MODEL_LIST_EMPTY_TITLE}
								subLabel={messages.MODEL_LIST_EMPTY_SUB}
								disabled={syncing}
								onPress={() => void handleManualSync()}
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
										icon={model.tier === 'lite' ? wandIcon : sparklesIcon}
										label={`#${index + 1} · ${model.displayName}`}
										subLabel={details}
										value={!disabledSet.has(model.shortId)}
										onValueChange={(enabled) =>
											toggleModel(model.shortId, enabled)
										}
									/>
								);
							})
						)}
					</ui.Section>
				</Discord.Stack>
			) : null}

			{tab === 'more' ? (
				<Discord.Stack spacing={20}>
					<Discord.Card
						variant='secondary'
						border='subtle'
						radius={16}
						style={{ padding: 14 }}
					>
						<Discord.Stack spacing={12}>
							<Discord.Text
								variant='text-sm/semibold'
								color='text-muted'
							>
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
									<Discord.Text
										variant='heading-lg/bold'
										color='text-feedback-positive'
									>
										{stats.cacheHits}
									</Discord.Text>
									<Discord.Text variant='text-xs/normal' color='text-muted'>
										{messages.STATS_CACHED}
									</Discord.Text>
								</View>

								<View style={{ flex: 1, alignItems: 'center' }}>
									<Discord.Text
										variant='heading-lg/bold'
										color='text-brand'
									>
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
									onPress={handleResetStats}
								/>
							</Discord.Stack>
						</Discord.Stack>
					</Discord.Card>

					<ui.Section title={messages.SECTION_AUTO_TRANSLATE}>
						{[
							<ui.SwitchRow
								key='__auto_history'
								icon={clockIcon}
								label={messages.AUTO_TRANSLATE_HISTORY}
								subLabel={messages.AUTO_TRANSLATE_HISTORY_SUB}
								value={autoTranslateHistory}
								onValueChange={(value) => (settings.autoTranslateHistory = value)}
							/>,
							<ui.SwitchRow
								key='__auto_scroll'
								icon={refreshIcon}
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
								icon={robotIcon}
								label={messages.SKIP_BOTS}
								subLabel={messages.SKIP_BOTS_SUB}
								value={skipBotMessages}
								onValueChange={(value) => (settings.skipBotMessages = value)}
							/>,
							<ui.Row
								key='__add_current'
								icon={sparklesIcon}
								label={messages.ADD_CURRENT_CHANNEL}
								subLabel={messages.ADD_CURRENT_CHANNEL_SUB}
								onPress={handleAddCurrentChannel}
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
													icon={languageIcon}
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
											icon={trashIcon}
											label={messages.DISABLE_ALL_CHANNELS}
											variant='danger'
											onPress={() => (settings.autoTranslateChannels = [])}
										/>,
									]),
						]}
					</ui.Section>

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
							icon={downloadIcon}
							label={messages.AUTO_UPDATE}
							subLabel={messages.AUTO_UPDATE_SUB}
							value={autoUpdate}
							onValueChange={(value) => (settings.autoUpdate = value)}
						/>
						<ui.Row
							icon={refreshIcon}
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
							onPress={() => void handleUpdatePress()}
						/>
					</ui.Section>
				</Discord.Stack>
			) : null}
		</ui.Page>
	);
}
