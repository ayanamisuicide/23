import { plugins, storage, toasts } from '@unbound-app/api';
import { format } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import manifest from '../../manifest.json';
import { compareSemver } from '~/lib/semver';

export { compareSemver };

export const DIST_BASE_URL = 'https://raw.githubusercontent.com/ayanamisuicide/23/dist';
export const MANIFEST_URL = `${DIST_BASE_URL}/manifest.json`;

const FALLBACK_ID = manifest.id;
const FALLBACK_VERSION = manifest.version;
const LAST_CHECK_KEY = '_lastUpdateCheckAt';
const REMOTE_VERSION_KEY = '_remoteVersion';
const AUTO_CHECK_INTERVAL_MS = 30 * 60 * 1000;
const START_DELAY_MS = 6_000;
const FETCH_TIMEOUT_MS = 10_000;

let autoUpdateTimer: ReturnType<typeof setTimeout> | undefined;
let updateGeneration = 0;

type RemoteManifest = {
	id?: string;
	version?: string;
	main?: string;
};

export type UpdateInfo = {
	currentVersion: string;
	remoteVersion: string;
	hasUpdate: boolean;
};

type CheckedUpdate = UpdateInfo & {
	remoteManifest: RemoteManifest;
};

function getBucket() {
	return storage.getBucket();
}

export function getAddonId(): string {
	return typeof addon !== 'undefined' && addon?.id ? addon.id : FALLBACK_ID;
}

export function getCurrentVersion(): string {
	return typeof addon !== 'undefined' && addon?.version ? addon.version : FALLBACK_VERSION;
}

async function fetchNoCache(url: string): Promise<Response> {
	const separator = url.includes('?') ? '&' : '?';
	const target = `${url}${separator}t=${Date.now()}`;
	const init: RequestInit = { headers: { 'Cache-Control': 'no-cache' } };

	if (typeof AbortController === 'undefined') {
		return fetch(target, init);
	}

	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

	try {
		return await fetch(target, { ...init, signal: controller.signal });
	} finally {
		clearTimeout(timer);
	}
}

export function getCachedUpdateInfo(): UpdateInfo | null {
	const currentVersion = getCurrentVersion();
	const remoteVersion = getBucket().get<string>(REMOTE_VERSION_KEY, '');

	if (!remoteVersion) return null;

	return {
		currentVersion,
		remoteVersion,
		hasUpdate: compareSemver(remoteVersion, currentVersion) > 0,
	};
}

export async function checkForUpdate(): Promise<CheckedUpdate> {
	const res = await fetchNoCache(MANIFEST_URL);

	if (!res.ok) {
		throw new Error(`HTTP ${res.status}`);
	}

	const remoteManifest = (await res.json()) as RemoteManifest;
	const currentVersion = getCurrentVersion();
	const remoteVersion = (remoteManifest.version ?? '').trim();

	if (!remoteVersion) {
		throw new Error('Remote manifest has no version');
	}

	const bucket = getBucket();

	bucket.set(LAST_CHECK_KEY, Date.now());
	bucket.set(REMOTE_VERSION_KEY, remoteVersion);

	return {
		currentVersion,
		remoteVersion,
		hasUpdate: compareSemver(remoteVersion, currentVersion) > 0,
		remoteManifest,
	};
}

async function applyRemoteUpdate(remoteManifest: RemoteManifest): Promise<boolean> {
	const addonId = getAddonId();
	const targetVersion = (remoteManifest.version ?? '').trim();

	// 1. Try Unbound's native plugin updater first (persists to disk & reloads cleanly).
	try {
		const nativeUpdated = await plugins.update(addonId);

		if (nativeUpdated) {
			return true;
		}
	} catch {
		// Fall through to direct install from manifest URL.
	}

	// 2. Try reinstalling directly from the dist manifest URL (persists to disk).
	try {
		const installed = await plugins.install(MANIFEST_URL);
		const runningVersion = installed?.version ?? plugins.get(addonId)?.version ?? '';

		if (runningVersion && targetVersion && compareSemver(runningVersion, targetVersion) >= 0) {
			return true;
		}
	} catch {
		// Fall through to live bundle reload.
	}

	// 3. Fallback: fetch the new bundle and hot-reload in place.
	const mainFile = (remoteManifest.main ?? 'index.js').replace(/^\/+/, '');
	const bundleRes = await fetchNoCache(`${DIST_BASE_URL}/${mainFile}`);

	if (!bundleRes.ok) {
		throw new Error(`Failed to download ${mainFile} (HTTP ${bundleRes.status})`);
	}

	const bundleCode = await bundleRes.text();

	if (!bundleCode || bundleCode.length < 100) {
		throw new Error('Downloaded bundle is empty');
	}

	const reloadResult = await plugins.reload(addonId, bundleCode, {
		id: addonId,
		main: mainFile,
	});

	if (!reloadResult.ok) {
		throw reloadResult.error;
	}

	return true;
}

export async function checkAndApplyUpdate(options?: {
	shouldApply?: () => boolean;
}): Promise<{
	updated: boolean;
	info: UpdateInfo;
}> {
	const checked = await checkForUpdate();

	if (!checked.hasUpdate || (options?.shouldApply && !options.shouldApply())) {
		return { updated: false, info: checked };
	}

	await applyRemoteUpdate(checked.remoteManifest);

	return { updated: true, info: checked };
}

export function cancelAutoUpdate(): void {
	updateGeneration += 1;

	if (autoUpdateTimer !== undefined) {
		clearTimeout(autoUpdateTimer);
		autoUpdateTimer = undefined;
	}
}

export function scheduleAutoUpdate(): void {
	cancelAutoUpdate();

	if (!settings.autoUpdate) return;

	const generation = updateGeneration;

	autoUpdateTimer = setTimeout(() => {
		autoUpdateTimer = undefined;

		if (generation !== updateGeneration || !settings.autoUpdate) return;

		const bucket = getBucket();
		const lastCheck = bucket.get<number>(LAST_CHECK_KEY, 0);
		const cached = getCachedUpdateInfo();

		if (!cached?.hasUpdate && Date.now() - lastCheck < AUTO_CHECK_INTERVAL_MS) {
			return;
		}

		void checkAndApplyUpdate({
			shouldApply: () => generation === updateGeneration && Boolean(settings.autoUpdate),
		})
			.then(({ updated, info }) => {
				if (updated && generation === updateGeneration) {
					toasts.show({ title: format('UPDATE_DONE', { version: info.remoteVersion }) });
				}
			})
			.catch(() => undefined);
	}, START_DELAY_MS);
}
