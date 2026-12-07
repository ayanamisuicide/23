/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";
import { React, UserStore } from "@webpack/common";

import {
    clearTemporaryCooldowns,
    clearTemporaryCooldownsForKeys,
    getKeyFingerprint,
    getModelCooldownRemainingMs,
    getMsUntilPacificMidnight,
    getPacificDayKey,
    hydrateModelChecks,
    notifyModelState,
    parseApiKeys,
    setModelCooldown,
    sortModelIdsByPower
} from "./api";
import { DISCORD_MAX_MESSAGE_LENGTH, DISCORD_NITRO_MESSAGE_LENGTH } from "./outgoing";
import {
    clearTranslationCache,
    DEFAULT_CUSTOM_PROMPT,
    exportTranslationCache,
    hydrateTranslationCache
} from "./prompt";
import { SettingsPanel } from "./SettingsPanel";

export const DEFAULT_MODEL = "gemini-flash-latest";

export interface StoredKeyQuotaState {
    workingModels?: string[];
    noQuotaModels?: string[];
    dailyUsageDate?: string;
    dailyUsageCounts?: Record<string, number>;
    dailyExhaustedModels?: string[];
}

export interface StoredTranslationStats {
    total: number;
    cacheHits: number;
    apiCount: number;
    totalLatencyMs: number;
    models: Record<string, number>;
}

export interface TranslationStats extends StoredTranslationStats {
    avgLatencyMs: number;
    topModel: { name: string; count: number; } | null;
}

const EMPTY_STATS: StoredTranslationStats = {
    total: 0,
    cacheHits: 0,
    apiCount: 0,
    totalLatencyMs: 0,
    models: {}
};

const CACHE_PERSIST_DEBOUNCE_MS = 1500;
let cachePersistTimer: ReturnType<typeof setTimeout> | undefined;
let cacheHydrated = false;

export const settings = definePluginSettings({
    dashboard: {
        type: OptionType.COMPONENT,
        component: () => <SettingsPanel />
    },
    apiKey: {
        type: OptionType.CUSTOM,
        default: ""
    },
    extraApiKeys: {
        type: OptionType.CUSTOM,
        default: ""
    },
    apiBaseUrl: {
        type: OptionType.CUSTOM,
        default: ""
    },
    autoChain: {
        type: OptionType.CUSTOM,
        default: true
    },
    preferredModel: {
        type: OptionType.CUSTOM,
        default: ""
    },
    model: {
        type: OptionType.CUSTOM,
        default: DEFAULT_MODEL
    },
    fallbackModel: {
        type: OptionType.CUSTOM,
        default: ""
    },
    targetLanguage: {
        type: OptionType.CUSTOM,
        default: "русский"
    },
    smartTwoWay: {
        type: OptionType.CUSTOM,
        default: true
    },
    secondaryLanguage: {
        type: OptionType.CUSTOM,
        default: "English"
    },
    contextEnabled: {
        type: OptionType.CUSTOM,
        default: true
    },
    glossary: {
        type: OptionType.CUSTOM,
        default: ""
    },
    customPrompt: {
        type: OptionType.CUSTOM,
        default: DEFAULT_CUSTOM_PROMPT
    },
    fastMode: {
        type: OptionType.CUSTOM,
        default: true
    },
    autoCopy: {
        type: OptionType.CUSTOM,
        default: false
    },
    showModelTag: {
        type: OptionType.CUSTOM,
        default: true
    },
    outgoingLanguage: {
        type: OptionType.CUSTOM,
        default: "English"
    },
    outgoingConfirm: {
        type: OptionType.CUSTOM,
        default: false
    },
    outgoingPrefixEnabled: {
        type: OptionType.CUSTOM,
        default: true
    },
    skipBotMessages: {
        type: OptionType.CUSTOM,
        default: true
    },
    autoTranslateHistory: {
        type: OptionType.CUSTOM,
        default: true
    },
    autoTranslateOnScroll: {
        type: OptionType.CUSTOM,
        default: true
    },
    autoTranslateBatchSize: {
        type: OptionType.CUSTOM,
        default: "20"
    }
}).withPrivateSettings<{
    cachedKeyFingerprint?: string;
    workingModels?: string[];
    noQuotaModels?: string[];
    disabledModels?: string[];
    dailyUsageDate?: string;
    dailyUsageKeyFingerprint?: string;
    dailyUsageCounts?: Record<string, number>;
    dailyExhaustedModels?: string[];
    quotaByKey?: Record<string, StoredKeyQuotaState>;
    translationCache?: string;
    outgoingChannels?: string[];
    autoTranslateChannels?: string[];
    stats?: StoredTranslationStats;
}>();

export function getConfiguredApiKeys(): string[] {
    return parseApiKeys(settings.store.apiKey ?? "", settings.store.extraApiKeys ?? "");
}

export function getDiscordMaxMessageLength(): number {
    try {
        const premiumType = (UserStore.getCurrentUser() as { premiumType?: number; } | undefined)?.premiumType;
        return premiumType === 2 ? DISCORD_NITRO_MESSAGE_LENGTH : DISCORD_MAX_MESSAGE_LENGTH;
    } catch {
        return DISCORD_MAX_MESSAGE_LENGTH;
    }
}

function readKeyQuotaState(fp: string): StoredKeyQuotaState {
    if (!fp) return {};

    const stored = settings.store.quotaByKey?.[fp];
    if (stored && typeof stored === "object") {
        return {
            workingModels: Array.isArray(stored.workingModels) ? [...stored.workingModels] : [],
            noQuotaModels: Array.isArray(stored.noQuotaModels) ? [...stored.noQuotaModels] : [],
            dailyUsageDate: typeof stored.dailyUsageDate === "string" ? stored.dailyUsageDate : undefined,
            dailyUsageCounts: stored.dailyUsageCounts && typeof stored.dailyUsageCounts === "object"
                ? { ...stored.dailyUsageCounts }
                : {},
            dailyExhaustedModels: Array.isArray(stored.dailyExhaustedModels)
                ? [...stored.dailyExhaustedModels]
                : []
        };
    }

    const migrated: StoredKeyQuotaState = {};
    if (settings.store.cachedKeyFingerprint === fp) {
        migrated.workingModels = [...(settings.store.workingModels ?? [])];
        migrated.noQuotaModels = [...(settings.store.noQuotaModels ?? [])];
    }
    if (settings.store.dailyUsageKeyFingerprint === fp) {
        migrated.dailyUsageDate = settings.store.dailyUsageDate;
        migrated.dailyUsageCounts = { ...(settings.store.dailyUsageCounts ?? {}) };
        migrated.dailyExhaustedModels = [...(settings.store.dailyExhaustedModels ?? [])];
    }
    return migrated;
}

function writeKeyQuotaState(fp: string, next: StoredKeyQuotaState) {
    if (!fp) return;
    const map = { ...(settings.store.quotaByKey ?? {}), [fp]: next };
    const keys = Object.keys(map);
    if (keys.length > 16) {
        for (const stale of keys.slice(0, keys.length - 16)) {
            if (stale !== fp) delete map[stale];
        }
    }
    settings.store.quotaByKey = map;
}

function ensureDailyFreshState(fp: string): StoredKeyQuotaState {
    const today = getPacificDayKey();
    const state = readKeyQuotaState(fp);
    if (state.dailyUsageDate !== today) {
        state.dailyUsageDate = today;
        state.dailyUsageCounts = {};
        state.dailyExhaustedModels = [];
    }
    return state;
}

export function incrementDailyUsage(apiKey: string, modelId: string) {
    const fp = getKeyFingerprint(apiKey);
    const id = modelId.trim().replace(/^models\//, "");
    if (!fp || !id) return;

    const state = ensureDailyFreshState(fp);
    const counts = { ...(state.dailyUsageCounts ?? {}) };
    counts[id] = (counts[id] ?? 0) + 1;
    state.dailyUsageCounts = counts;
    writeKeyQuotaState(fp, state);
    notifyModelState();
}

export function markModelDailyExhausted(apiKey: string, modelId: string) {
    const fp = getKeyFingerprint(apiKey);
    const id = modelId.trim().replace(/^models\//, "");
    if (!fp || !id) return;

    const state = ensureDailyFreshState(fp);
    const exhausted = new Set(state.dailyExhaustedModels ?? []);
    if (!exhausted.has(id)) {
        exhausted.add(id);
        state.dailyExhaustedModels = Array.from(exhausted);
        writeKeyQuotaState(fp, state);
    }

    notifyModelState();
}

export function getDailyUsageSnapshot(apiKey: string): {
    counts: Record<string, number>;
    exhausted: Set<string>;
    totalToday: number;
} {
    const fp = getKeyFingerprint(apiKey);
    const today = getPacificDayKey();
    if (!fp) return { counts: {}, exhausted: new Set(), totalToday: 0 };

    const state = readKeyQuotaState(fp);
    if (state.dailyUsageDate !== today) {
        return { counts: {}, exhausted: new Set(), totalToday: 0 };
    }

    const counts = state.dailyUsageCounts ?? {};
    const exhausted = new Set(state.dailyExhaustedModels ?? []);
    const totalToday = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return { counts, exhausted, totalToday };
}

export function getAggregatedDailyUsageSnapshot(apiKeys: readonly string[]): {
    counts: Record<string, number>;
    exhausted: Set<string>;
    totalToday: number;
} {
    if (apiKeys.length === 0) {
        return { counts: {}, exhausted: new Set(), totalToday: 0 };
    }
    if (apiKeys.length === 1) {
        return getDailyUsageSnapshot(apiKeys[0]);
    }

    const counts: Record<string, number> = {};
    let totalToday = 0;
    let commonExhausted: Set<string> | null = null;

    for (const key of apiKeys) {
        const snap = getDailyUsageSnapshot(key);
        totalToday += snap.totalToday;
        for (const [modelId, count] of Object.entries(snap.counts)) {
            counts[modelId] = (counts[modelId] ?? 0) + count;
        }

        if (commonExhausted === null) {
            commonExhausted = new Set(snap.exhausted);
        } else {
            for (const id of Array.from(commonExhausted)) {
                if (!snap.exhausted.has(id)) {
                    commonExhausted.delete(id);
                }
            }
        }
    }

    return {
        counts,
        exhausted: commonExhausted ?? new Set(),
        totalToday
    };
}

export function clearDailyExhausted(apiKey: string) {
    const fp = getKeyFingerprint(apiKey);
    if (fp) {
        const state = readKeyQuotaState(fp);
        if ((state.dailyExhaustedModels?.length ?? 0) > 0) {
            state.dailyExhaustedModels = [];
            writeKeyQuotaState(fp, state);
        }
        if (settings.store.dailyUsageKeyFingerprint === fp) {
            settings.store.dailyExhaustedModels = [];
        }
    }

    clearTemporaryCooldowns(apiKey);
}

export function clearDailyExhaustedForKeys(apiKeys: readonly string[]) {
    for (const key of apiKeys) {
        const fp = getKeyFingerprint(key);
        if (!fp) continue;
        const state = readKeyQuotaState(fp);
        if ((state.dailyExhaustedModels?.length ?? 0) > 0) {
            state.dailyExhaustedModels = [];
            writeKeyQuotaState(fp, state);
        }
        if (settings.store.dailyUsageKeyFingerprint === fp) {
            settings.store.dailyExhaustedModels = [];
        }
    }

    clearTemporaryCooldownsForKeys(apiKeys);
}

export function ensureChecksHydrated(apiKey: string) {
    const fp = getKeyFingerprint(apiKey);
    if (!fp) return;

    const state = readKeyQuotaState(fp);
    if ((state.workingModels?.length ?? 0) > 0 || (state.noQuotaModels?.length ?? 0) > 0) {
        hydrateModelChecks(
            apiKey,
            state.workingModels ?? [],
            state.noQuotaModels ?? []
        );
    }

    const today = getPacificDayKey();
    if (state.dailyUsageDate === today) {
        const exhausted = state.dailyExhaustedModels ?? [];
        if (exhausted.length > 0) {
            const until = Date.now() + getMsUntilPacificMidnight();
            for (const id of exhausted) {
                if (getModelCooldownRemainingMs(apiKey, id) === 0) {
                    setModelCooldown(apiKey, id, until);
                }
            }
        }
    }
}

export function ensureChecksHydratedForKeys(apiKeys: readonly string[]) {
    for (const key of apiKeys) {
        ensureChecksHydrated(key);
    }
}

export function persistModelOutcome(apiKey: string, modelId: string, outcome: "ok" | "no_quota") {
    const fp = getKeyFingerprint(apiKey);
    const normalizedId = modelId.trim().replace(/^models\//, "");
    if (!fp || !normalizedId) return;

    const state = readKeyQuotaState(fp);
    const working = new Set(state.workingModels ?? []);
    const noQuota = new Set(state.noQuotaModels ?? []);

    if (outcome === "ok") {
        working.add(normalizedId);
        noQuota.delete(normalizedId);
    } else {
        noQuota.add(normalizedId);
        working.delete(normalizedId);
    }

    state.workingModels = sortModelIdsByPower(Array.from(working));
    state.noQuotaModels = Array.from(noQuota);
    writeKeyQuotaState(fp, state);
}

export function getPersistedWorkingChain(apiKey: string): string[] {
    const fp = getKeyFingerprint(apiKey);
    if (!fp) return [];
    return sortModelIdsByPower(readKeyQuotaState(fp).workingModels ?? []);
}

export function getAggregatedWorkingChain(apiKeys: readonly string[]): string[] {
    const combined = new Set<string>();
    for (const key of apiKeys) {
        for (const id of getPersistedWorkingChain(key)) {
            combined.add(id);
        }
    }
    return sortModelIdsByPower(Array.from(combined));
}

export function getPersistedNoQuotaModels(apiKey: string): string[] {
    const fp = getKeyFingerprint(apiKey);
    if (!fp) return [];
    return readKeyQuotaState(fp).noQuotaModels ?? [];
}

export function getAggregatedNoQuotaModels(apiKeys: readonly string[]): string[] {
    if (apiKeys.length === 0) return [];
    if (apiKeys.length === 1) return getPersistedNoQuotaModels(apiKeys[0]);

    let common: Set<string> | null = null;
    for (const key of apiKeys) {
        const keySet = new Set(getPersistedNoQuotaModels(key));
        if (common === null) {
            common = keySet;
        } else {
            for (const id of Array.from(common)) {
                if (!keySet.has(id)) {
                    common.delete(id);
                }
            }
        }
    }

    return common ? Array.from(common) : [];
}

export function hydratePersistedTranslationCache(): number {
    if (cacheHydrated) return 0;
    cacheHydrated = true;
    return hydrateTranslationCache(settings.store.translationCache ?? "");
}

export function schedulePersistTranslationCache() {
    if (cachePersistTimer) {
        clearTimeout(cachePersistTimer);
    }
    cachePersistTimer = setTimeout(() => {
        cachePersistTimer = undefined;
        settings.store.translationCache = exportTranslationCache();
    }, CACHE_PERSIST_DEBOUNCE_MS);
}

export function flushTranslationCache() {
    if (cachePersistTimer) {
        clearTimeout(cachePersistTimer);
        cachePersistTimer = undefined;
    }
    settings.store.translationCache = exportTranslationCache();
}

export function clearPersistedTranslationCache() {
    if (cachePersistTimer) {
        clearTimeout(cachePersistTimer);
        cachePersistTimer = undefined;
    }
    clearTranslationCache();
    settings.store.translationCache = "";
}

export function getDisabledModelsSet(): Set<string> {
    return new Set(settings.store.disabledModels ?? []);
}

export function toggleModelDisabled(modelId: string, enabled: boolean) {
    const next = new Set(settings.store.disabledModels ?? []);
    if (enabled) next.delete(modelId);
    else next.add(modelId);
    settings.store.disabledModels = Array.from(next);
    notifyModelState();
}

export function enableAllModels() {
    settings.store.disabledModels = [];
    notifyModelState();
}

export function enableTopThreeModels(orderedIds: readonly string[]) {
    settings.store.disabledModels = orderedIds.slice(3);
    notifyModelState();
}

export function isChannelOutgoingEnabled(channelId?: string | null): boolean {
    if (!channelId) return false;
    return (settings.store.outgoingChannels ?? []).includes(channelId);
}

export function toggleChannelOutgoing(channelId: string): boolean {
    const next = new Set(settings.store.outgoingChannels ?? []);
    let enabled: boolean;

    if (next.has(channelId)) {
        next.delete(channelId);
        enabled = false;
    } else {
        next.add(channelId);
        enabled = true;
    }

    settings.store.outgoingChannels = Array.from(next);
    return enabled;
}

export function disableAllOutgoingChannels() {
    settings.store.outgoingChannels = [];
}

export function isChannelAutoTranslateEnabled(channelId?: string | null): boolean {
    if (!channelId) return false;
    return (settings.store.autoTranslateChannels ?? []).includes(channelId);
}

export function toggleChannelAutoTranslate(channelId: string): boolean {
    const next = new Set(settings.store.autoTranslateChannels ?? []);
    let enabled: boolean;

    if (next.has(channelId)) {
        next.delete(channelId);
        enabled = false;
    } else {
        next.add(channelId);
        enabled = true;
    }

    settings.store.autoTranslateChannels = Array.from(next);
    return enabled;
}

export function disableAllAutoTranslateChannels() {
    settings.store.autoTranslateChannels = [];
}

function readStoredStats(): StoredTranslationStats {
    const raw = settings.store.stats;
    if (!raw || typeof raw !== "object") {
        return { ...EMPTY_STATS, models: {} };
    }

    return {
        total: typeof raw.total === "number" ? raw.total : 0,
        cacheHits: typeof raw.cacheHits === "number" ? raw.cacheHits : 0,
        apiCount: typeof raw.apiCount === "number" ? raw.apiCount : 0,
        totalLatencyMs: typeof raw.totalLatencyMs === "number" ? raw.totalLatencyMs : 0,
        models: raw.models && typeof raw.models === "object" ? { ...raw.models } : {}
    };
}

export function getTranslationStats(): TranslationStats {
    const raw = readStoredStats();
    const avgLatencyMs = raw.apiCount > 0 ? Math.round(raw.totalLatencyMs / raw.apiCount) : 0;

    let topModel: { name: string; count: number; } | null = null;
    for (const [name, count] of Object.entries(raw.models)) {
        if (!topModel || count > topModel.count) {
            topModel = { name, count };
        }
    }

    return { ...raw, avgLatencyMs, topModel };
}

export function recordTranslationStat(usedModel: string, latencyMs: number, cached: boolean) {
    const stats = readStoredStats();
    stats.total += 1;

    if (cached) {
        stats.cacheHits += 1;
    } else {
        stats.apiCount += 1;
        stats.totalLatencyMs += Math.max(0, latencyMs);
        if (usedModel) {
            stats.models[usedModel] = (stats.models[usedModel] ?? 0) + 1;
        }
    }

    settings.store.stats = stats;
}

export function recordBatchTranslationStat(
    usedModel: string,
    latencyMs: number,
    translatedCount: number,
    cachedCount: number
) {
    if (translatedCount <= 0 && cachedCount <= 0) return;

    const stats = readStoredStats();
    stats.total += Math.max(0, translatedCount) + Math.max(0, cachedCount);
    stats.cacheHits += Math.max(0, cachedCount);

    if (translatedCount > 0 && usedModel) {
        stats.apiCount += 1;
        stats.totalLatencyMs += Math.max(0, latencyMs);
        stats.models[usedModel] = (stats.models[usedModel] ?? 0) + 1;
    }

    settings.store.stats = stats;
}

export function resetTranslationStats() {
    settings.store.stats = { ...EMPTY_STATS, models: {} };
}
