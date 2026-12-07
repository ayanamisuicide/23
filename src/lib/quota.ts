import { storage } from '@unbound-app/api';

import {
	estimateFreeRpd,
	extractRetryAfterMs,
	formatCompactCount,
	formatDurationMs,
	formatUsageBadge,
	getKeyFingerprint,
	getMsUntilPacificMidnight,
	getPacificDayKey,
	parseRetryDelayMs,
} from '~/lib/quota-utils';

export {
	estimateFreeRpd,
	extractRetryAfterMs,
	formatCompactCount,
	formatDurationMs,
	formatUsageBadge,
	getKeyFingerprint,
	getMsUntilPacificMidnight,
	getPacificDayKey,
	parseRetryDelayMs,
};

const QUOTA_STATE_KEY = '_quotaState';

export type DailyUsageSnapshot = {
	counts: Record<string, number>;
	exhausted: Set<string>;
	totalToday: number;
};

export type QuotaOverview = {
	workingSet: Set<string>;
	noQuotaSet: Set<string>;
	dailyUsage: DailyUsageSnapshot;
};

type KeyQuotaState = {
	workingModels: string[];
	noQuotaModels: string[];
	dailyDate: string;
	dailyCounts: Record<string, number>;
	dailyExhausted: string[];
};

type LegacyQuotaState = KeyQuotaState & {
	keyFingerprint?: string;
};

type MultiKeyQuotaStore = {
	v: 2;
	keys: Record<string, KeyQuotaState>;
};

const MAX_STORED_KEYS = 12;

function createEmptyKeyState(today = ''): KeyQuotaState {
	return {
		workingModels: [],
		noQuotaModels: [],
		dailyDate: today,
		dailyCounts: {},
		dailyExhausted: [],
	};
}

function normalizeKeyState(raw: Partial<KeyQuotaState> | undefined): KeyQuotaState {
	return {
		workingModels: Array.isArray(raw?.workingModels) ? [...raw.workingModels] : [],
		noQuotaModels: Array.isArray(raw?.noQuotaModels) ? [...raw.noQuotaModels] : [],
		dailyDate: typeof raw?.dailyDate === 'string' ? raw.dailyDate : '',
		dailyCounts:
			raw?.dailyCounts && typeof raw.dailyCounts === 'object' ? { ...raw.dailyCounts } : {},
		dailyExhausted: Array.isArray(raw?.dailyExhausted) ? [...raw.dailyExhausted] : [],
	};
}

function cloneKeyState(state: KeyQuotaState): KeyQuotaState {
	return {
		workingModels: [...state.workingModels],
		noQuotaModels: [...state.noQuotaModels],
		dailyDate: state.dailyDate,
		dailyCounts: { ...state.dailyCounts },
		dailyExhausted: [...state.dailyExhausted],
	};
}

function cloneStore(store: MultiKeyQuotaStore): MultiKeyQuotaStore {
	const keys: Record<string, KeyQuotaState> = {};

	for (const [fp, state] of Object.entries(store.keys)) {
		keys[fp] = cloneKeyState(state);
	}

	return { v: 2, keys };
}

let cachedRawQuota: string | undefined;
let cachedParsedQuota: MultiKeyQuotaStore | undefined;

function readQuotaStore(): MultiKeyQuotaStore {
	try {
		const raw = storage.getBucket().get<string>(QUOTA_STATE_KEY, '');

		if (!raw) {
			cachedRawQuota = '';
			cachedParsedQuota = undefined;
			return { v: 2, keys: {} };
		}

		if (raw === cachedRawQuota && cachedParsedQuota) {
			return cloneStore(cachedParsedQuota);
		}

		const parsed = JSON.parse(raw) as Partial<MultiKeyQuotaStore> & Partial<LegacyQuotaState>;
		const normalized: MultiKeyQuotaStore = { v: 2, keys: {} };

		if (parsed.v === 2 && parsed.keys && typeof parsed.keys === 'object') {
			for (const [fp, entry] of Object.entries(parsed.keys)) {
				if (fp && entry && typeof entry === 'object') {
					normalized.keys[fp] = normalizeKeyState(entry);
				}
			}
		} else if (typeof parsed.keyFingerprint === 'string' && parsed.keyFingerprint) {
			// Seamless migration from v1 single-key format.
			normalized.keys[parsed.keyFingerprint] = normalizeKeyState(parsed);
		}

		cachedRawQuota = raw;
		cachedParsedQuota = normalized;

		return cloneStore(normalized);
	} catch {
		return { v: 2, keys: {} };
	}
}

function writeQuotaStore(store: MultiKeyQuotaStore): void {
	try {
		const entries = Object.entries(store.keys);

		if (entries.length > MAX_STORED_KEYS) {
			store.keys = Object.fromEntries(entries.slice(-MAX_STORED_KEYS));
		}

		const serialized = JSON.stringify(store);

		storage.getBucket().set(QUOTA_STATE_KEY, serialized);
		cachedRawQuota = serialized;
		cachedParsedQuota = cloneStore(store);
	} catch {
		// Ignore storage write failures.
	}
}

function ensureStoreKeyEntry(
	store: MultiKeyQuotaStore,
	apiKey: string,
): { fp: string; entry: KeyQuotaState } | null {
	const fp = getKeyFingerprint(apiKey);

	if (!fp) return null;

	const today = getPacificDayKey();
	let entry = store.keys[fp];

	if (!entry) {
		entry = createEmptyKeyState(today);
		store.keys[fp] = entry;
	} else if (entry.dailyDate !== today) {
		entry.dailyDate = today;
		entry.dailyCounts = {};
		entry.dailyExhausted = [];
	}

	return { fp, entry };
}

export function getPersistedWorkingModels(apiKey: string): string[] {
	const fp = getKeyFingerprint(apiKey);

	if (!fp) return [];

	const entry = readQuotaStore().keys[fp];

	return entry ? [...entry.workingModels] : [];
}

export function getPersistedNoQuotaModels(apiKey: string): string[] {
	const fp = getKeyFingerprint(apiKey);

	if (!fp) return [];

	const entry = readQuotaStore().keys[fp];

	return entry ? [...entry.noQuotaModels] : [];
}

export function persistModelOutcome(
	apiKey: string,
	modelId: string,
	outcome: 'ok' | 'no_quota',
): void {
	const store = readQuotaStore();
	const target = ensureStoreKeyEntry(store, apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!target || !normalized) return;

	const working = new Set(target.entry.workingModels);
	const noQuota = new Set(target.entry.noQuotaModels);

	if (outcome === 'ok') {
		working.add(normalized);
		noQuota.delete(normalized);
	} else {
		noQuota.add(normalized);
		working.delete(normalized);
	}

	target.entry.workingModels = [...working];
	target.entry.noQuotaModels = [...noQuota];
	writeQuotaStore(store);
}

export function incrementDailyUsage(apiKey: string, modelId: string): void {
	const store = readQuotaStore();
	const target = ensureStoreKeyEntry(store, apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!target || !normalized) return;

	target.entry.dailyCounts[normalized] = (target.entry.dailyCounts[normalized] ?? 0) + 1;
	writeQuotaStore(store);
}

export function recordModelSuccess(apiKey: string, modelId: string): void {
	const store = readQuotaStore();
	const target = ensureStoreKeyEntry(store, apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!target || !normalized) return;

	const working = new Set(target.entry.workingModels);
	const noQuota = new Set(target.entry.noQuotaModels);

	working.add(normalized);
	noQuota.delete(normalized);
	target.entry.workingModels = [...working];
	target.entry.noQuotaModels = [...noQuota];
	target.entry.dailyCounts[normalized] = (target.entry.dailyCounts[normalized] ?? 0) + 1;
	writeQuotaStore(store);
}

export function markModelDailyExhausted(apiKey: string, modelId: string): void {
	const store = readQuotaStore();
	const target = ensureStoreKeyEntry(store, apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!target || !normalized) return;

	const exhausted = new Set(target.entry.dailyExhausted);

	exhausted.add(normalized);
	target.entry.dailyExhausted = [...exhausted];
	writeQuotaStore(store);
}

export function getDailyUsageSnapshot(apiKey: string): DailyUsageSnapshot {
	const fp = getKeyFingerprint(apiKey);
	const today = getPacificDayKey();

	if (!fp) return { counts: {}, exhausted: new Set(), totalToday: 0 };

	const entry = readQuotaStore().keys[fp];

	if (!entry || entry.dailyDate !== today) {
		return { counts: {}, exhausted: new Set(), totalToday: 0 };
	}

	const totalToday = Object.values(entry.dailyCounts).reduce((sum, n) => sum + n, 0);

	return {
		counts: { ...entry.dailyCounts },
		exhausted: new Set(entry.dailyExhausted),
		totalToday,
	};
}

export function getQuotaOverview(apiKey: string): QuotaOverview {
	const fp = getKeyFingerprint(apiKey);
	const today = getPacificDayKey();

	if (!fp) {
		return {
			workingSet: new Set(),
			noQuotaSet: new Set(),
			dailyUsage: { counts: {}, exhausted: new Set(), totalToday: 0 },
		};
	}

	const entry = readQuotaStore().keys[fp];

	if (!entry) {
		return {
			workingSet: new Set(),
			noQuotaSet: new Set(),
			dailyUsage: { counts: {}, exhausted: new Set(), totalToday: 0 },
		};
	}

	const isToday = entry.dailyDate === today;
	const counts = isToday ? { ...entry.dailyCounts } : {};
	const exhausted = isToday ? new Set(entry.dailyExhausted) : new Set<string>();
	const totalToday = isToday
		? Object.values(counts).reduce((sum, n) => sum + n, 0)
		: 0;

	return {
		workingSet: new Set(entry.workingModels),
		noQuotaSet: new Set(entry.noQuotaModels),
		dailyUsage: { counts, exhausted, totalToday },
	};
}

export function getAggregatedQuotaOverview(apiKeys: readonly string[]): QuotaOverview {
	const fps = apiKeys.map((key) => getKeyFingerprint(key)).filter(Boolean);

	if (fps.length === 0) {
		return {
			workingSet: new Set(),
			noQuotaSet: new Set(),
			dailyUsage: { counts: {}, exhausted: new Set(), totalToday: 0 },
		};
	}

	if (fps.length === 1) {
		return getQuotaOverview(apiKeys[0]);
	}

	const store = readQuotaStore();
	const today = getPacificDayKey();
	const workingSet = new Set<string>();
	const counts: Record<string, number> = {};
	let totalToday = 0;

	const perKeyNoQuota: Set<string>[] = [];
	const perKeyExhausted: Set<string>[] = [];
	const allNoQuotaCandidates = new Set<string>();
	const allExhaustedCandidates = new Set<string>();

	for (const fp of fps) {
		const entry = store.keys[fp];
		const noQuota = new Set(entry?.noQuotaModels ?? []);
		const isToday = entry?.dailyDate === today;
		const exhausted = isToday ? new Set(entry?.dailyExhausted ?? []) : new Set<string>();

		perKeyNoQuota.push(noQuota);
		perKeyExhausted.push(exhausted);

		for (const id of entry?.workingModels ?? []) {
			workingSet.add(id);
		}

		for (const id of noQuota) {
			allNoQuotaCandidates.add(id);
		}

		for (const id of exhausted) {
			allExhaustedCandidates.add(id);
		}

		if (isToday && entry?.dailyCounts) {
			for (const [id, count] of Object.entries(entry.dailyCounts)) {
				counts[id] = (counts[id] ?? 0) + count;
				totalToday += count;
			}
		}
	}

	// A model has zero quota overall only if EVERY configured key reports limit: 0 for it.
	const noQuotaSet = new Set<string>();

	for (const id of allNoQuotaCandidates) {
		if (perKeyNoQuota.every((set) => set.has(id))) {
			noQuotaSet.add(id);
		}
	}

	// A model is daily-exhausted overall only if every key without limit: 0 has exhausted it today.
	const exhaustedSet = new Set<string>();

	for (const id of allExhaustedCandidates) {
		const eligibleKeys = perKeyNoQuota
			.map((nq, idx) => ({ nq, ex: perKeyExhausted[idx] }))
			.filter((k) => !k.nq.has(id));

		if (eligibleKeys.length > 0 && eligibleKeys.every((k) => k.ex.has(id))) {
			exhaustedSet.add(id);
		}
	}

	return {
		workingSet,
		noQuotaSet,
		dailyUsage: { counts, exhausted: exhaustedSet, totalToday },
	};
}

export function clearDailyExhausted(apiKey: string): void {
	clearDailyExhaustedForKeys([apiKey]);
}

export function clearDailyExhaustedForKeys(apiKeys: readonly string[]): void {
	const store = readQuotaStore();
	let mutated = false;

	for (const apiKey of apiKeys) {
		const target = ensureStoreKeyEntry(store, apiKey);

		if (target && target.entry.dailyExhausted.length > 0) {
			target.entry.dailyExhausted = [];
			mutated = true;
		}
	}

	if (mutated) {
		writeQuotaStore(store);
	}
}

export function clearNoQuotaModels(apiKey: string): void {
	clearNoQuotaModelsForKeys([apiKey]);
}

export function clearNoQuotaModelsForKeys(apiKeys: readonly string[]): void {
	const store = readQuotaStore();
	let mutated = false;

	for (const apiKey of apiKeys) {
		const target = ensureStoreKeyEntry(store, apiKey);

		if (target && target.entry.noQuotaModels.length > 0) {
			target.entry.noQuotaModels = [];
			mutated = true;
		}
	}

	if (mutated) {
		writeQuotaStore(store);
	}
}
