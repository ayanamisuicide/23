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

type PersistedQuotaState = {
	keyFingerprint: string;
	workingModels: string[];
	noQuotaModels: string[];
	dailyDate: string;
	dailyCounts: Record<string, number>;
	dailyExhausted: string[];
};

const EMPTY_STATE: PersistedQuotaState = {
	keyFingerprint: '',
	workingModels: [],
	noQuotaModels: [],
	dailyDate: '',
	dailyCounts: {},
	dailyExhausted: [],
};

let cachedRawQuota: string | undefined;
let cachedParsedQuota: PersistedQuotaState | undefined;

function cloneQuotaState(state: PersistedQuotaState): PersistedQuotaState {
	return {
		keyFingerprint: state.keyFingerprint,
		workingModels: [...state.workingModels],
		noQuotaModels: [...state.noQuotaModels],
		dailyDate: state.dailyDate,
		dailyCounts: { ...state.dailyCounts },
		dailyExhausted: [...state.dailyExhausted],
	};
}

function readQuotaState(): PersistedQuotaState {
	try {
		const raw = storage.getBucket().get<string>(QUOTA_STATE_KEY, '');

		if (!raw) {
			cachedRawQuota = '';
			cachedParsedQuota = undefined;
			return cloneQuotaState(EMPTY_STATE);
		}

		if (raw === cachedRawQuota && cachedParsedQuota) {
			return cloneQuotaState(cachedParsedQuota);
		}

		const parsed = JSON.parse(raw) as Partial<PersistedQuotaState>;
		const normalized: PersistedQuotaState = {
			keyFingerprint: typeof parsed.keyFingerprint === 'string' ? parsed.keyFingerprint : '',
			workingModels: Array.isArray(parsed.workingModels) ? [...parsed.workingModels] : [],
			noQuotaModels: Array.isArray(parsed.noQuotaModels) ? [...parsed.noQuotaModels] : [],
			dailyDate: typeof parsed.dailyDate === 'string' ? parsed.dailyDate : '',
			dailyCounts:
				parsed.dailyCounts && typeof parsed.dailyCounts === 'object'
					? { ...parsed.dailyCounts }
					: {},
			dailyExhausted: Array.isArray(parsed.dailyExhausted) ? [...parsed.dailyExhausted] : [],
		};

		cachedRawQuota = raw;
		cachedParsedQuota = normalized;

		return cloneQuotaState(normalized);
	} catch {
		return cloneQuotaState(EMPTY_STATE);
	}
}

function writeQuotaState(state: PersistedQuotaState): void {
	try {
		const serialized = JSON.stringify(state);

		storage.getBucket().set(QUOTA_STATE_KEY, serialized);
		cachedRawQuota = serialized;
		cachedParsedQuota = cloneQuotaState(state);
	} catch {
		// Ignore storage write failures.
	}
}

function ensureStateForKey(apiKey: string): PersistedQuotaState | null {
	const fp = getKeyFingerprint(apiKey);

	if (!fp) return null;

	const state = readQuotaState();
	const today = getPacificDayKey();

	if (state.keyFingerprint !== fp) {
		return {
			keyFingerprint: fp,
			workingModels: [],
			noQuotaModels: [],
			dailyDate: today,
			dailyCounts: {},
			dailyExhausted: [],
		};
	}

	if (state.dailyDate !== today) {
		state.dailyDate = today;
		state.dailyCounts = {};
		state.dailyExhausted = [];
	}

	return state;
}

export function getPersistedWorkingModels(apiKey: string): string[] {
	const fp = getKeyFingerprint(apiKey);

	if (!fp) return [];

	const state = readQuotaState();

	return state.keyFingerprint === fp ? state.workingModels : [];
}

export function getPersistedNoQuotaModels(apiKey: string): string[] {
	const fp = getKeyFingerprint(apiKey);

	if (!fp) return [];

	const state = readQuotaState();

	return state.keyFingerprint === fp ? state.noQuotaModels : [];
}

export function persistModelOutcome(
	apiKey: string,
	modelId: string,
	outcome: 'ok' | 'no_quota',
): void {
	const state = ensureStateForKey(apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!state || !normalized) return;

	const working = new Set(state.workingModels);
	const noQuota = new Set(state.noQuotaModels);

	if (outcome === 'ok') {
		working.add(normalized);
		noQuota.delete(normalized);
	} else {
		noQuota.add(normalized);
		working.delete(normalized);
	}

	state.workingModels = [...working];
	state.noQuotaModels = [...noQuota];
	writeQuotaState(state);
}

export function incrementDailyUsage(apiKey: string, modelId: string): void {
	const state = ensureStateForKey(apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!state || !normalized) return;

	state.dailyCounts[normalized] = (state.dailyCounts[normalized] ?? 0) + 1;
	writeQuotaState(state);
}

export function recordModelSuccess(apiKey: string, modelId: string): void {
	const state = ensureStateForKey(apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!state || !normalized) return;

	const working = new Set(state.workingModels);
	const noQuota = new Set(state.noQuotaModels);

	working.add(normalized);
	noQuota.delete(normalized);
	state.workingModels = [...working];
	state.noQuotaModels = [...noQuota];
	state.dailyCounts[normalized] = (state.dailyCounts[normalized] ?? 0) + 1;
	writeQuotaState(state);
}

export function markModelDailyExhausted(apiKey: string, modelId: string): void {
	const state = ensureStateForKey(apiKey);
	const normalized = modelId.trim().replace(/^models\//, '');

	if (!state || !normalized) return;

	const exhausted = new Set(state.dailyExhausted);

	exhausted.add(normalized);
	state.dailyExhausted = [...exhausted];
	writeQuotaState(state);
}

export function getDailyUsageSnapshot(apiKey: string): DailyUsageSnapshot {
	const fp = getKeyFingerprint(apiKey);
	const today = getPacificDayKey();

	if (!fp) return { counts: {}, exhausted: new Set(), totalToday: 0 };

	const state = readQuotaState();

	if (state.keyFingerprint !== fp || state.dailyDate !== today) {
		return { counts: {}, exhausted: new Set(), totalToday: 0 };
	}

	const totalToday = Object.values(state.dailyCounts).reduce((sum, n) => sum + n, 0);

	return {
		counts: state.dailyCounts,
		exhausted: new Set(state.dailyExhausted),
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

	const state = readQuotaState();

	if (state.keyFingerprint !== fp) {
		return {
			workingSet: new Set(),
			noQuotaSet: new Set(),
			dailyUsage: { counts: {}, exhausted: new Set(), totalToday: 0 },
		};
	}

	const isToday = state.dailyDate === today;
	const counts = isToday ? state.dailyCounts : {};
	const exhausted = isToday ? new Set(state.dailyExhausted) : new Set<string>();
	const totalToday = isToday
		? Object.values(counts).reduce((sum, n) => sum + n, 0)
		: 0;

	return {
		workingSet: new Set(state.workingModels),
		noQuotaSet: new Set(state.noQuotaModels),
		dailyUsage: { counts, exhausted, totalToday },
	};
}

export function clearDailyExhausted(apiKey: string): void {
	const state = ensureStateForKey(apiKey);

	if (!state) return;

	state.dailyExhausted = [];
	writeQuotaState(state);
}

export function clearNoQuotaModels(apiKey: string): void {
	const state = ensureStateForKey(apiKey);

	if (!state) return;

	state.noQuotaModels = [];
	writeQuotaState(state);
}
