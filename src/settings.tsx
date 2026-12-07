import { assets, toasts, ui } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { useEffect, useState } from 'react';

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
import { toggleChannelOutgoingTranslate } from '~/lib/outgoing';
import {
	cleanApiKey,
	clearTranslationCache,
	fetchAndFilterModels,
	getCachedModels,
	getCacheSize,
	runSpeedTest,
	type ModelInfo,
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

export function SettingsPanel() {
	const apiKey = useSetting('apiKey');
	const disabledModels = useSetting('disabledModels');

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
	const disabledSet = new Set(disabledModels ?? []);
	const enabledModels = models.filter((model) => !disabledSet.has(model.shortId));
	const hasKey = Boolean(cleanApiKey(apiKey ?? ''));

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
		};
	}, []);

	function handleSelectTab(nextTab: SettingsTab) {
		if (nextTab === 'models') {
			setModels(getCachedModels());
			setCacheCount(getCacheSize());
		} else if (nextTab === 'more') {
			setStats(getTranslationStats());
		}

		setTab(nextTab);
	}

	async function handleManualSync() {
		const key = cleanApiKey(settings.apiKey ?? '');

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
		if (!cleanApiKey(settings.apiKey ?? '')) {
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

	function toggleModel(shortId: string, enabled: boolean) {
		const next = new Set(settings.disabledModels ?? []);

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

	return (
		<ui.Page>
			<SettingsHero
				tab={tab}
				currentVersion={currentVersion}
				hasKey={hasKey}
				models={models}
				enabledModels={enabledModels}
				updateInfo={updateInfo}
				syncing={syncing}
				updating={updating}
				languageIcon={icons.language}
				onSelectTab={handleSelectTab}
				onSyncPress={() => void handleManualSync()}
				onUpdatePress={() => void handleUpdatePress()}
			/>

			{tab === 'general' ? <GeneralTab icons={icons} /> : null}

			{tab === 'models' ? (
				<ModelsTab
					models={models}
					disabledSet={disabledSet}
					enabledCount={enabledModels.length}
					syncing={syncing}
					testing={testing}
					speedResult={speedResult}
					cacheCount={cacheCount}
					icons={icons}
					onManualSync={() => void handleManualSync()}
					onSpeedTest={() => void handleSpeedTest()}
					onClearCache={handleClearCache}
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
					icons={icons}
					onResetStats={handleResetStats}
					onAddCurrentChannel={handleAddCurrentChannel}
					onAddCurrentOutgoingChannel={handleAddCurrentOutgoingChannel}
					onUpdatePress={() => void handleUpdatePress()}
				/>
			) : null}
		</ui.Page>
	);
}
