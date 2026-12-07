/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { OptionType } from "@utils/types";
import { React } from "@webpack/common";

import {
    clearTemporaryCooldowns,
    getKeyFingerprint,
    getModelCooldownRemainingMs,
    getMsUntilPacificMidnight,
    getPacificDayKey,
    hydrateModelChecks,
    notifyModelState,
    setModelCooldown,
    sortModelIdsByPower
} from "./api";
import { DEFAULT_CUSTOM_PROMPT } from "./prompt";
import { SettingsPanel } from "./SettingsPanel";

export const DEFAULT_MODEL = "gemini-flash-latest";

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

export const settings = definePluginSettings({
    dashboard: {
        type: OptionType.COMPONENT,
        component: () => <SettingsPanel />
    },
    apiKey: {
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
    outgoingChannels?: string[];
    autoTranslateChannels?: string[];
    stats?: StoredTranslationStats;
}>();

function ensureDailyUsageFresh(apiKey: string): boolean {
    const fp = getKeyFingerprint(apiKey);
    const today = getPacificDayKey();
    if (!fp) return false;

    if (settings.store.dailyUsageDate !== today || settings.store.dailyUsageKeyFingerprint !== fp) {
        settings.store.dailyUsageDate = today;
        settings.store.dailyUsageKeyFingerprint = fp;
        settings.store.dailyUsageCounts = {};
        settings.store.dailyExhaustedModels = [];
    }

    return true;
}

export function incrementDailyUsage(apiKey: string, modelId: string) {
    if (!ensureDailyUsageFresh(apiKey)) return;

    const id = modelId.trim().replace(/^models\//, "");
    if (!id) return;

    const current = settings.store.dailyUsageCounts ?? {};
    settings.store.dailyUsageCounts = {
        ...current,
        [id]: (current[id] ?? 0) + 1
    };

    notifyModelState();
}

export function markModelDailyExhausted(apiKey: string, modelId: string) {
    if (!ensureDailyUsageFresh(apiKey)) return;

    const id = modelId.trim().replace(/^models\//, "");
    if (!id) return;

    const exhausted = new Set(settings.store.dailyExhaustedModels ?? []);
    if (!exhausted.has(id)) {
        exhausted.add(id);
        settings.store.dailyExhaustedModels = Array.from(exhausted);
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

    if (!fp || settings.store.dailyUsageDate !== today || settings.store.dailyUsageKeyFingerprint !== fp) {
        return { counts: {}, exhausted: new Set(), totalToday: 0 };
    }

    const counts = settings.store.dailyUsageCounts ?? {};
    const exhausted = new Set(settings.store.dailyExhaustedModels ?? []);
    const totalToday = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return { counts, exhausted, totalToday };
}

export function clearDailyExhausted(apiKey: string) {
    const fp = getKeyFingerprint(apiKey);
    if (fp && settings.store.dailyUsageKeyFingerprint === fp) {
        settings.store.dailyExhaustedModels = [];
    }

    clearTemporaryCooldowns(apiKey);
}

export function ensureChecksHydrated(apiKey: string) {
    const fp = getKeyFingerprint(apiKey);
    if (!fp) return;

    if (settings.store.cachedKeyFingerprint === fp) {
        hydrateModelChecks(
            apiKey,
            settings.store.workingModels ?? [],
            settings.store.noQuotaModels ?? []
        );
    }

    const today = getPacificDayKey();
    if (settings.store.dailyUsageDate === today && settings.store.dailyUsageKeyFingerprint === fp) {
        const exhausted = settings.store.dailyExhaustedModels ?? [];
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

export function persistModelOutcome(apiKey: string, modelId: string, outcome: "ok" | "no_quota") {
    const fp = getKeyFingerprint(apiKey);
    const normalizedId = modelId.trim().replace(/^models\//, "");
    if (!fp || !normalizedId) return;

    if (settings.store.cachedKeyFingerprint !== fp) {
        settings.store.cachedKeyFingerprint = fp;
        settings.store.workingModels = [];
        settings.store.noQuotaModels = [];
    }

    const working = new Set(settings.store.workingModels ?? []);
    const noQuota = new Set(settings.store.noQuotaModels ?? []);

    if (outcome === "ok") {
        working.add(normalizedId);
        noQuota.delete(normalizedId);
    } else {
        noQuota.add(normalizedId);
        working.delete(normalizedId);
    }

    settings.store.workingModels = sortModelIdsByPower(Array.from(working));
    settings.store.noQuotaModels = Array.from(noQuota);
}

export function getPersistedWorkingChain(apiKey: string): string[] {
    const fp = getKeyFingerprint(apiKey);
    if (!fp || settings.store.cachedKeyFingerprint !== fp) return [];
    return sortModelIdsByPower(settings.store.workingModels ?? []);
}

export function getPersistedNoQuotaModels(apiKey: string): string[] {
    const fp = getKeyFingerprint(apiKey);
    if (!fp || settings.store.cachedKeyFingerprint !== fp) return [];
    return settings.store.noQuotaModels ?? [];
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
