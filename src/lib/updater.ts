import { plugins, storage, toasts } from '@unbound-app/api';
import { format } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import manifest from '../../manifest.json';
import { compareSemver } from '~/lib/semver';

export { compareSemver };

export const DIST_BASE_URL = 'https://raw.githubusercontent.com/ayanamisuicide/23/dist';
export const MANIFEST_URL = `${DIST_BASE_URL}/manifest.json`;

const DIST_COMMIT_API_URL = 'https://api.github.com/repos/ayanamisuicide/23/commits/dist';
const COMMIT_SHA_RE = /^[0-9a-f]{40}$/i;
const FALLBACK_ID = manifest.id;
const FALLBACK_VERSION = manifest.version;
const LAST_CHECK_KEY = '_lastUpdateCheckAt';
const REMOTE_VERSION_KEY = '_remoteVersion';
const MIN_AUTO_CHECK_GAP_MS = 15_000;
const START_DELAY_MS = 3_000;
const FETCH_TIMEOUT_MS = 10_000;

let autoUpdateTimer: ReturnType<typeof setTimeout> | undefined;
let updateGeneration = 0;
let inFlightApply: Promise<{ updated: boolean; info: UpdateInfo }> | null = null;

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
	baseUrl: string;
};

function getBucket() {
	return storage.getBucket();
}

export function getAddonId(): string {
	return typeof addon !== 'undefined' && addon?.id ? addon.id : FALLBACK_ID;
}

export function getCurrentVersion(): string {
	const runtimeVersion =
		typeof addon !== 'undefined' && addon?.version ? addon.version.trim() : '';

	if (runtimeVersion && compareSemver(runtimeVersion, FALLBACK_VERSION) > 0) {
		return runtimeVersion;
	}

	return FALLBACK_VERSION;
}

async function fetchNoCache(
	url: string,
	extraHeaders?: Record<string, string>,
): Promise<Response> {
	const separator = url.includes('?') ? '&' : '?';
	const target = `${url}${separator}t=${Date.now()}`;
	const init: RequestInit = {
		headers: {
			'Cache-Control': 'no-cache',
			...extraHeaders,
		},
	};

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

async function resolveDistBaseUrl(): Promise<string> {
	try {
		const res = await fetchNoCache(DIST_COMMIT_API_URL, {
			Accept: 'application/vnd.github.sha',
		});

		if (res.ok) {
			const sha = (await res.text()).trim();

			if (COMMIT_SHA_RE.test(sha)) {
				return `https://raw.githubusercontent.com/ayanamisuicide/23/${sha}`;
			}
		}
	} catch {
		// Fall back to branch URL below if GitHub API is rate-limited or unreachable.
	}

	return DIST_BASE_URL;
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
	let baseUrl = await resolveDistBaseUrl();
	let res = await fetchNoCache(`${baseUrl}/manifest.json`);

	if (!res.ok && baseUrl !== DIST_BASE_URL) {
		baseUrl = DIST_BASE_URL;
		res = await fetchNoCache(MANIFEST_URL);
	}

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
		baseUrl,
	};
}

async function applyRemoteUpdate(
	remoteManifest: RemoteManifest,
	baseUrl: string,
): Promise<boolean> {
	const addonId = getAddonId();
	const targetVersion = (remoteManifest.version ?? '').trim();

	// 1. Try Unbound's native plugin updater first (persists to disk & reloads cleanly).
	try {
		const nativeUpdated = await plugins.update(addonId);
		const runningVersion = plugins.get(addonId)?.version ?? '';

		if (
			nativeUpdated &&
			(!targetVersion || !runningVersion || compareSemver(runningVersion, targetVersion) >= 0)
		) {
			return true;
		}
	} catch {
		// Fall through to direct install from manifest URL.
	}

	// 2. Try reinstalling directly from the canonical dist manifest URL (persists to disk).
	try {
		const installed = await plugins.install(MANIFEST_URL);
		const runningVersion = installed?.version ?? plugins.get(addonId)?.version ?? '';

		if (runningVersion && targetVersion && compareSemver(runningVersion, targetVersion) >= 0) {
			return true;
		}
	} catch {
		// Fall through to live bundle reload from the exact commit SHA (zero CDN cache).
	}

	// 3. Fallback: fetch the exact commit bundle and hot-reload in place immediately.
	const mainFile = (remoteManifest.main ?? 'index.js').replace(/^\/+/, '');
	let bundleRes = await fetchNoCache(`${baseUrl}/${mainFile}`);

	if (!bundleRes.ok && baseUrl !== DIST_BASE_URL) {
		bundleRes = await fetchNoCache(`${DIST_BASE_URL}/${mainFile}`);
	}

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
	if (inFlightApply) {
		return inFlightApply;
	}

	const run = (async () => {
		const checked = await checkForUpdate();

		if (!checked.hasUpdate || (options?.shouldApply && !options.shouldApply())) {
			return { updated: false, info: checked };
		}

		await applyRemoteUpdate(checked.remoteManifest, checked.baseUrl);

		return { updated: true, info: checked };
	})();

	inFlightApply = run;

	try {
		return await run;
	} finally {
		if (inFlightApply === run) {
			inFlightApply = null;
		}
	}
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

		// Always check on every Discord launch; only guard rapid disable/re-enable loops.
		if (!cached?.hasUpdate && Date.now() - lastCheck < MIN_AUTO_CHECK_GAP_MS) {
			return;
		}

		void checkAndApplyUpdate({
			shouldApply: () => generation === updateGeneration && Boolean(settings.autoUpdate),
		})
			.then(({ updated, info }) => {
				if (updated) {
					toasts.show({ title: format('UPDATE_DONE', { version: info.remoteVersion }) });
				}
			})
			.catch(() => undefined);
	}, START_DELAY_MS);
}
