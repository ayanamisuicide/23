import { assets, metro, toasts, ui } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { useEffect, useRef, useState } from 'react';

import { FadeSlideView } from '~/components/motion';
import { ChatsTab } from '~/components/settings/chats-tab';
import type { SettingsIcons, SettingsTab } from '~/components/settings/constants';
import { GeneralTab } from '~/components/settings/general-tab';
import { SettingsHero } from '~/components/settings/hero-card';
import { ModelsTab } from '~/components/settings/models-tab';
import { MoreTab } from '~/components/settings/more-tab';
import {
	getCurrentChannelId,
	toggleChannelAutoTranslate,
	translateChannelHistory,
} from '~/lib/auto-translate';
import {
	clearTranslationCache,
	fetchAndFilterModels,
	getCachedModels,
	getCacheSize,
	getConfiguredApiKeys,
	parseApiKeys,
	pickActiveTopModel,
	resetTemporaryCooldowns,
	runSpeedTest,
	scanWorkingModels,
	type ModelInfo,
	type ScanProgress,
	type TranslationResult,
} from '~/lib/gemini';
import { hapticError, hapticLight, hapticSuccess } from '~/lib/haptics';
import { toggleChannelOutgoingTranslate } from '~/lib/outgoing';
import {
	formatDurationMs,
	getAggregatedQuotaOverview,
	getKeyFingerprint,
	getMsUntilPacificMidnight,
} from '~/lib/quota';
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

const AI_STUDIO_RATE_LIMIT_URL = 'https://aistudio.google.com/rate-limit';

export function SettingsPanel() {
	const apiKey = useSetting('apiKey');
	const extraApiKeys = useSetting('extraApiKeys');
	const disabledModels = useSetting('disabledModels');
	const preferredModel = useSetting('preferredModel');
	const animationsEnabled = useSetting('animationsEnabled');

	const [tab, setTab] = useState<SettingsTab>('general');
	const [models, setModels] = useState<ModelInfo[]>(() => getCachedModels());
	const [syncing, setSyncing] = useState(false);
	const [scanning, setScanning] = useState(false);
	const [scanProgress, setScanProgress] = useState<ScanProgress | null>(null);
	const [updating, setUpdating] = useState(false);
	const [testing, setTesting] = useState(false);
	const [speedResult, setSpeedResult] = useState<TranslationResult | null>(null);
	const [cacheCount, setCacheCount] = useState(() => getCacheSize());
	const [stats, setStats] = useState<TranslationStats>(() => getTranslationStats());
	const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(() => getCachedUpdateInfo());
	const [, setQuotaTick] = useState(0);

	const scanRunIdRef = useRef(0);
	const scanAbortRef = useRef<AbortController | null>(null);

	const apiKeys = parseApiKeys(apiKey ?? '', extraApiKeys ?? '');
	const keyFingerprints = apiKeys.map((k) => getKeyFingerprint(k)).filter(Boolean);
	const pinnedModel = (preferredModel ?? '').trim();
	const currentVersion = getCurrentVersion();
	const disabledSet = new Set(disabledModels ?? []);
	const { workingSet, noQuotaSet, dailyUsage } = getAggregatedQuotaOverview(apiKeys);
	const resetInLabel = formatDurationMs(getMsUntilPacificMidnight());

	const enabledModels = models.filter(
		(model) => !disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId),
	);
	const topModel = pickActiveTopModel(
		models,
		disabledSet,
		noQuotaSet,
		dailyUsage.exhausted,
		Date.now(),
		pinnedModel,
		keyFingerprints,
	);
	const hasKey = apiKeys.length > 0;

	const icons: SettingsIcons = {
		language: assets.getIdByName('LanguageIcon'),
		sparkles: assets.getIdByName('SparklesIcon'),
		wand: assets.getIdByName('MagicWandIcon'),
		clock: assets.getIdByName('ClockIcon'),
		refresh: assets.getIdByName('RefreshIcon'),
		download: assets.getIdByName('DownloadIcon'),
		copy: assets.getIdByName('CopyIcon'),
		pencil: assets.getIdByName('PencilIcon'),
		trash: assets.getIdByName('TrashIcon'),
		robot: assets.getIdByName('RobotIcon'),
	};

	useEffect(() => {
		let cancelled = false;

		void checkForUpdate()
			.then((info) => {
				if (!cancelled) setUpdateInfo(info);
			})
			.catch(() => undefined);

		return () => {
			cancelled = true;
			scanRunIdRef.current += 1;
			scanAbortRef.current?.abort();
			scanAbortRef.current = null;
		};
	}, []);

	function handleSelectTab(nextTab: SettingsTab) {
		if (nextTab !== tab) {
			hapticLight();
		}

		if (nextTab === 'models') {
			setModels(getCachedModels());
			setCacheCount(getCacheSize());
			setQuotaTick((n) => n + 1);
		} else if (nextTab === 'more') {
			setStats(getTranslationStats());
		}

		setTab(nextTab);
	}

	async function handleManualSync() {
		const keys = getConfiguredApiKeys();

		if (!keys.length) {
			toasts.show({ title: messages.SYNC_NO_KEY });

			return;
		}

		setSyncing(true);
		toasts.show({ title: messages.SYNC_MODELS_LOADING });

		try {
			const fresh = await fetchAndFilterModels(keys, { resetCooldowns: true });

			setModels(fresh);
			setQuotaTick((n) => n + 1);
			hapticSuccess();
			toasts.show({ title: format('SYNC_MODELS_DONE', { count: fresh.length }) });
		} catch (error) {
			hapticError();
			toasts.show({
				title: messages.TRANSLATE_ERROR,
				content: error instanceof Error ? error.message : String(error),
			});
		} finally {
			setSyncing(false);
		}
	}

	async function handleScanModels() {
		if (scanning) {
			scanRunIdRef.current += 1;
			scanAbortRef.current?.abort();
			scanAbortRef.current = null;
			setScanning(false);
			return;
		}

		const keys = getConfiguredApiKeys();

		if (!keys.length) {
			toasts.show({ title: messages.SYNC_NO_KEY });
			return;
		}

		let pool = models;

		if (!pool.length) {
			setSyncing(true);
			try {
				pool = await fetchAndFilterModels(keys);
				setModels(pool);
			} catch (error) {
				toasts.show({
					title: messages.TRANSLATE_ERROR,
					content: error instanceof Error ? error.message : String(error),
				});
				return;
			} finally {
				setSyncing(false);
			}
		}

		if (!pool.length) return;

		const runId = ++scanRunIdRef.current;
		const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

		scanAbortRef.current = controller;
		setScanning(true);
		setScanProgress({ done: 0, total: pool.length, ok: 0 });

		try {
			const result = await scanWorkingModels(
				keys,
				pool,
				(progress) => {
					if (scanRunIdRef.current === runId) {
						setScanProgress(progress);
						setQuotaTick((n) => n + 1);
					}
				},
				() => scanRunIdRef.current !== runId,
				controller?.signal,
			);

			if (scanRunIdRef.current === runId) {
				setQuotaTick((n) => n + 1);
				hapticSuccess();
				toasts.show({
					title: format('SCAN_DONE_TOAST', { ok: result.ok, total: result.total }),
				});
			}
		} finally {
			if (scanRunIdRef.current === runId) {
				scanAbortRef.current = null;
				setScanning(false);
			}
		}
	}

	function handleResetCooldowns() {
		resetTemporaryCooldowns(getConfiguredApiKeys());
		setQuotaTick((n) => n + 1);
		toasts.show({ title: messages.RESET_COOLDOWNS_DONE });
	}

	function handleOpenAiStudio() {
		void metro.api.Linking?.openURL?.(AI_STUDIO_RATE_LIMIT_URL);
	}

	async function handleSpeedTest() {
		if (!getConfiguredApiKeys().length) {
			toasts.show({ title: messages.SYNC_NO_KEY });

			return;
		}

		setTesting(true);
		toasts.show({ title: messages.SPEED_TEST_RUNNING });

		try {
			const res = await runSpeedTest();

			setSpeedResult(res);
			setCacheCount(getCacheSize());
			setQuotaTick((n) => n + 1);
			hapticSuccess();
			toasts.show({
				title: format('SPEED_TEST_RESULT', { model: res.usedModel, ms: res.latencyMs }),
				content: res.translated,
			});
		} catch (error) {
			hapticError();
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

		if ((settings.autoTranslateChannels ?? []).includes(channelId)) {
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

	function handleAddCurrentOutgoingChannel() {
		const channelId = getCurrentChannelId();

		if (!channelId) {
			toasts.show({ title: messages.NO_ACTIVE_CHANNEL });

			return;
		}

		if ((settings.outgoingChannels ?? []).includes(channelId)) {
			toasts.show({ title: messages.OUTGOING_CHANNEL_ALREADY_ADDED });

			return;
		}

		toggleChannelOutgoingTranslate(channelId);
		toasts.show({ title: messages.OUTGOING_ON_TOAST });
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

	function handleSelectPreferredModel(shortId: string) {
		hapticLight();
		settings.preferredModel = shortId;

		if (shortId && disabledSet.has(shortId)) {
			const next = new Set(settings.disabledModels ?? []);

			next.delete(shortId);
			settings.disabledModels = [...next];
		}
	}

	function toggleModel(shortId: string, enabled: boolean) {
		const next = new Set(settings.disabledModels ?? []);

		if (enabled) next.delete(shortId);
		else {
			next.add(shortId);
			if (settings.preferredModel === shortId) {
				settings.preferredModel = '';
			}
		}

		settings.disabledModels = [...next];
	}

	function enableAllModels() {
		settings.disabledModels = [];
	}

	function enableTopThreeModels() {
		const eligible = models.filter((m) => !noQuotaSet.has(m.shortId));
		const keep = new Set(eligible.slice(0, 3).map((m) => m.shortId));

		if (pinnedModel && !keep.has(pinnedModel)) {
			settings.preferredModel = '';
		}

		settings.disabledModels = models
			.filter((m) => !keep.has(m.shortId))
			.map((m) => m.shortId);
	}

	function disableAllModels() {
		settings.preferredModel = '';
		settings.disabledModels = models.map((model) => model.shortId);
	}

	return (
		<ui.Page>
			<SettingsHero
				tab={tab}
				currentVersion={currentVersion}
				hasKey={hasKey}
				keyCount={apiKeys.length}
				preferredModel={pinnedModel}
				models={models}
				enabledModels={enabledModels}
				topModel={topModel}
				dailyUsageToday={dailyUsage.totalToday}
				resetInLabel={resetInLabel}
				updateInfo={updateInfo}
				syncing={syncing}
				scanning={scanning}
				scanProgress={scanProgress}
				updating={updating}
				animationsEnabled={animationsEnabled}
				languageIcon={icons.language}
				onSelectTab={handleSelectTab}
				onSyncPress={() => void handleManualSync()}
				onUpdatePress={() => void handleUpdatePress()}
			/>

			<FadeSlideView triggerKey={tab} animated={animationsEnabled}>
				{tab === 'general' ? <GeneralTab icons={icons} /> : null}

				{tab === 'chats' ? (
					<ChatsTab
						icons={icons}
						onAddCurrentChannel={handleAddCurrentChannel}
						onAddCurrentOutgoingChannel={handleAddCurrentOutgoingChannel}
					/>
				) : null}

				{tab === 'models' ? (
					<ModelsTab
						models={models}
						preferredModel={pinnedModel}
						keyFingerprints={keyFingerprints}
						disabledSet={disabledSet}
						workingSet={workingSet}
						noQuotaSet={noQuotaSet}
						dailyUsage={dailyUsage}
						resetInLabel={resetInLabel}
						enabledCount={enabledModels.length}
						syncing={syncing}
						scanning={scanning}
						scanProgress={scanProgress}
						testing={testing}
						speedResult={speedResult}
						cacheCount={cacheCount}
						animationsEnabled={animationsEnabled}
						icons={icons}
						onManualSync={() => void handleManualSync()}
						onScanModels={() => void handleScanModels()}
						onResetCooldowns={handleResetCooldowns}
						onOpenAiStudio={handleOpenAiStudio}
						onSpeedTest={() => void handleSpeedTest()}
						onClearCache={handleClearCache}
						onSelectPreferredModel={handleSelectPreferredModel}
						onToggleModel={toggleModel}
						onEnableAll={enableAllModels}
						onEnableTopThree={enableTopThreeModels}
						onDisableAll={disableAllModels}
					/>
				) : null}

				{tab === 'more' ? (
					<MoreTab
						stats={stats}
						updateInfo={updateInfo}
						currentVersion={currentVersion}
						updating={updating}
						animationsEnabled={animationsEnabled}
						icons={icons}
						onResetStats={handleResetStats}
						onUpdatePress={() => void handleUpdatePress()}
					/>
				) : null}
			</FadeSlideView>
		</ui.Page>
	);
}
