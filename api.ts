/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { PluginNative } from "@utils/types";

import type { NativeHttpResult } from "./native";

export const DEFAULT_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
const MAX_MODEL_PAGES = 10;
const EXCLUDED_MODEL_RE = /(?:^|-)(?:tts|image|imagen|veo|lyria|embedding|aqa|robotics|transcribe|audio|live|computer-use|deep-research|hydrogen|thinking)(?:-|$)/i;
const DATED_PREVIEW_RE = /-(?:preview|exp)-\d{2}-\d{2,4}$/i;
const ABORTED_STATUS = -2;

type ThinkingPreference = "budget0" | "levelMinimal" | "none";
const thinkingPrefCache = new Map<string, ThinkingPreference>();

export type ModelTier = "pro" | "flash" | "lite" | "gemma" | "other";

export interface GeminiModel {
    id: string;
    displayName: string;
}

export type GeminiErrorKind =
    | "no_quota"
    | "rate_limited"
    | "overloaded"
    | "auth"
    | "safety"
    | "not_found"
    | "network"
    | "api"
    | "aborted";

const SAFETY_BLOCK_REASONS = new Set([
    "SAFETY",
    "PROHIBITED_CONTENT",
    "BLOCKLIST",
    "SPII",
    "RECITATION"
]);

export interface GeminiApiError {
    kind: GeminiErrorKind;
    status: number;
    message: string;
    retryAfter?: string;
    retryAfterMs?: number;
    isDailyLimit?: boolean;
    isLocationBlocked?: boolean;
}

export type GenerateTextResult =
    | { ok: true; text: string; latencyMs: number; }
    | { ok: false; error: GeminiApiError; };

export type ModelCheckStatus = "ok" | "no_quota" | "rate_limited" | "error" | "aborted";

export interface ModelCheckResult {
    status: ModelCheckStatus;
    message: string;
    retryAfter?: string;
    retryAfterMs?: number;
    isDailyLimit?: boolean;
}

const modelsCache = new Map<string, GeminiModel[]>();
const inFlightModelFetches = new Map<string, Promise<GeminiModel[]>>();
const modelChecksCache = new Map<string, Map<string, ModelCheckResult>>();
const modelCooldowns = new Map<string, Map<string, number>>();
const keyAuthCooldowns = new Map<string, number>();
const stateListeners = new Set<() => void>();
const emptyChecksMap: ReadonlyMap<string, ModelCheckResult> = new Map();

export function cleanApiKey(raw: string): string {
    return raw.trim().replace(/^["']+|["']+$/g, "");
}

export function parseApiKeys(primary: string, extra?: string): string[] {
    const seen = new Set<string>();
    const keys: string[] = [];

    for (const source of [primary, extra ?? ""]) {
        if (!source) continue;
        for (const part of source.split(/[\r\n,;]+/)) {
            const cleaned = cleanApiKey(part);
            if (!cleaned || seen.has(cleaned)) continue;
            seen.add(cleaned);
            keys.push(cleaned);
        }
    }

    return keys;
}

export function createAbortError(): Error {
    const err = new Error("Отменено");
    err.name = "AbortError";
    return err;
}

export function isAbortError(err: unknown): boolean {
    return err instanceof Error && err.name === "AbortError";
}

export function normalizeApiBaseUrl(raw?: string): string {
    const trimmed = (raw ?? "").trim().replace(/\/+$/, "");
    return trimmed && /^https?:\/\//i.test(trimmed) ? trimmed : DEFAULT_GEMINI_API_BASE;
}

function getCacheScopeKey(apiKey: string, apiBaseUrl?: string): string {
    return `${cleanApiKey(apiKey)}\0${normalizeApiBaseUrl(apiBaseUrl)}`;
}

export function notifyModelState() {
    for (const cb of stateListeners) {
        cb();
    }
}

export function subscribeModelState(cb: () => void): () => void {
    stateListeners.add(cb);
    return () => {
        stateListeners.delete(cb);
    };
}

export function isTextChatModel(modelId: string): boolean {
    return !EXCLUDED_MODEL_RE.test(modelId);
}

export function getModelTier(modelId: string): ModelTier {
    const lower = modelId.toLowerCase();
    if (lower.startsWith("gemma-")) return "gemma";
    if (/(?:^|-)lite(?:-|$)|flash-8b/.test(lower)) return "lite";
    if (/(?:^|-)(?:pro|ultra)(?:-|$)/.test(lower)) return "pro";
    if (/(?:^|-)flash(?:-|$)/.test(lower)) return "flash";
    return "other";
}

export function getKeyFingerprint(apiKey: string): string {
    const trimmed = cleanApiKey(apiKey);
    if (!trimmed) return "";

    let hash = 2166136261;
    for (let i = 0; i < trimmed.length; i++) {
        hash ^= trimmed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return `${trimmed.length}:${(hash >>> 0).toString(36)}`;
}

export function getModelRank(id: string): number {
    const lower = id.toLowerCase();

    if (lower === "gemini-flash-latest") return 65_000;
    if (lower === "gemini-flash-lite-latest") return 55_000;
    if (lower === "gemini-pro-latest") return 35_000;

    const isPreview = /(?:^|-)(?:preview|exp|experimental)(?:-|$)/.test(lower);
    const isLatestAlias = /-latest$/.test(lower);
    const isDated = /-(?:\d{2}-\d{2}|\d{2}-\d{4}|\d{3})$/.test(lower);
    const stabilityBonus = (isPreview ? -8 : 0) + (isDated ? -4 : 0) + (isLatestAlias ? -2 : 0);

    if (lower.startsWith("gemini-")) {
        const verMatch = /^gemini-(\d+(?:\.\d+)?)/.exec(lower);
        const version = verMatch ? parseFloat(verMatch[1]) : 0;
        const isLite = /(?:^|-)lite(?:-|$)|flash-8b/.test(lower);
        const isFlash = /(?:^|-)flash(?:-|$)/.test(lower);
        const isPro = /(?:^|-)(?:pro|ultra)(?:-|$)/.test(lower);

        if (isFlash && !isLite) {
            return 60_000 + Math.round(version * 100) + stabilityBonus;
        }

        if (isLite) {
            return 50_000 + Math.round(version * 100) + stabilityBonus;
        }

        if (isPro || version >= 4) {
            const tierBonus = /(?:ultra|argon|carbon|neon)/.test(lower)
                ? 30
                : isPro
                    ? 20
                    : 10;
            return 30_000 + Math.round(version * 100) + tierBonus + stabilityBonus;
        }

        return 25_000 + Math.round(version * 100) + stabilityBonus;
    }

    if (lower.startsWith("gemma-")) {
        const verMatch = /^gemma-(\d+(?:\.\d+)?)/.exec(lower);
        const version = verMatch ? parseFloat(verMatch[1]) : 0;
        const paramMatch = /-(\d+)b(?:-|$)/.exec(lower);
        const params = paramMatch ? parseInt(paramMatch[1], 10) : 0;
        return 10_000 + Math.round(version * 1000) + params + stabilityBonus;
    }

    return 1_000 + stabilityBonus;
}

export function sortModelIdsByPower(ids: string[]): string[] {
    const unique = Array.from(new Set(
        ids
            .map(id => id.trim().replace(/^models\//, ""))
            .filter(id => Boolean(id) && isTextChatModel(id))
    ));

    const stableSet = new Set(
        unique
            .filter(id => !DATED_PREVIEW_RE.test(id))
            .map(id => id.toLowerCase())
    );
    const pruned = unique.filter(id => {
        if (!DATED_PREVIEW_RE.test(id)) return true;
        const baseId = id.toLowerCase().replace(DATED_PREVIEW_RE, "");
        return !stableSet.has(baseId);
    });

    return pruned.sort((a, b) =>
        getModelRank(b) - getModelRank(a) || b.localeCompare(a, undefined, { numeric: true })
    );
}

export function applyPreferredModel(ids: readonly string[], preferredModel?: string): string[] {
    const target = (preferredModel ?? "").trim().replace(/^models\//, "");
    if (!target || ids.length <= 1) return [...ids];

    const index = ids.indexOf(target);
    if (index <= 0) return [...ids];

    return [ids[index], ...ids.slice(0, index), ...ids.slice(index + 1)];
}

export function buildThinkingConfig(modelId: string, fastMode: boolean): Record<string, unknown> | undefined {
    if (!fastMode) return undefined;

    const id = modelId.toLowerCase();
    if (id.startsWith("gemma-")) return undefined;
    if (id === "gemini-flash-latest" || id === "gemini-flash-lite-latest") {
        return { thinkingBudget: 0 };
    }

    const verMatch = /gemini-(\d+(?:\.\d+)?)/.exec(id);
    if (!verMatch) return undefined;

    const version = parseFloat(verMatch[1]);
    if (version >= 3) {
        return { thinkingLevel: "MINIMAL" };
    }

    if (version >= 2.5) {
        if (id.includes("pro")) return { thinkingBudget: 128 };
        if (id.includes("flash")) return { thinkingBudget: 0 };
    }

    return undefined;
}

function resolveThinkingConfig(modelId: string, fastMode: boolean): Record<string, unknown> | undefined {
    if (!fastMode) return undefined;

    const pref = thinkingPrefCache.get(modelId);
    if (pref === "none") return undefined;
    if (pref === "budget0") return { thinkingBudget: 0 };
    if (pref === "levelMinimal") return { thinkingLevel: "MINIMAL" };
    return buildThinkingConfig(modelId, true);
}

function getAlternativeThinkingConfig(
    current: Record<string, unknown> | undefined
): { pref: ThinkingPreference; config?: Record<string, unknown>; } | null {
    if (!current) return null;
    if ("thinkingBudget" in current) {
        return { pref: "levelMinimal", config: { thinkingLevel: "MINIMAL" } };
    }
    if ("thinkingLevel" in current) {
        return { pref: "budget0", config: { thinkingBudget: 0 } };
    }
    return { pref: "none" };
}

function isThinkingConfigError(message: string): boolean {
    const lowered = message.toLowerCase();
    return lowered.includes("thinking") && (
        lowered.includes("budget")
        || lowered.includes("level")
        || lowered.includes("config")
        || lowered.includes("not supported")
        || lowered.includes("invalid")
    );
}

function isGenerationConfigFallbackError(message: string): boolean {
    if (isThinkingConfigError(message)) return true;
    const lowered = message.toLowerCase();
    return lowered.includes("responsemimetype")
        || lowered.includes("response_mime_type")
        || lowered.includes("json mode")
        || lowered.includes("mime");
}

export function getCachedModels(apiKey: string, apiBaseUrl?: string): GeminiModel[] | undefined {
    return modelsCache.get(getCacheScopeKey(apiKey, apiBaseUrl));
}

export function getCachedModelsForKeys(apiKeys: readonly string[], apiBaseUrl?: string): GeminiModel[] | undefined {
    for (const key of apiKeys) {
        const cached = getCachedModels(key, apiBaseUrl);
        if (cached) return cached;
    }
    return undefined;
}

export function getModelChecks(apiKey: string): ReadonlyMap<string, ModelCheckResult> {
    return modelChecksCache.get(cleanApiKey(apiKey)) ?? emptyChecksMap;
}

export function getAggregatedModelChecks(apiKeys: readonly string[]): ReadonlyMap<string, ModelCheckResult> {
    const cleaned = apiKeys.map(cleanApiKey).filter(Boolean);
    if (cleaned.length === 0) return emptyChecksMap;
    if (cleaned.length === 1) return getModelChecks(cleaned[0]);

    const allModelIds = new Set<string>();
    for (const key of cleaned) {
        const checks = modelChecksCache.get(key);
        if (!checks) continue;
        for (const id of checks.keys()) {
            allModelIds.add(id);
        }
    }

    const result = new Map<string, ModelCheckResult>();
    for (const id of allModelIds) {
        let best: ModelCheckResult | undefined;
        let allNoQuota = true;

        for (const key of cleaned) {
            const check = modelChecksCache.get(key)?.get(id);
            if (!check) {
                allNoQuota = false;
                continue;
            }
            if (check.status !== "no_quota") {
                allNoQuota = false;
            }
            if (check.status === "ok") {
                best = check;
                break;
            }
            if (!best || (best.status === "no_quota" && check.status !== "no_quota")) {
                best = check;
            } else if (best.status === "error" && check.status === "rate_limited") {
                best = check;
            }
        }

        if (best) {
            if (best.status === "no_quota" && !allNoQuota) {
                continue;
            }
            result.set(id, best);
        }
    }

    return result;
}

function setModelCooldownInternal(trimmedKey: string, normalizedId: string, untilMs: number) {
    if (!trimmedKey || !normalizedId) return;

    let map = modelCooldowns.get(trimmedKey);
    if (untilMs <= 0) {
        map?.delete(normalizedId);
        return;
    }

    if (!map) {
        map = new Map();
        modelCooldowns.set(trimmedKey, map);
    }

    map.set(normalizedId, untilMs);
}

export function setModelCooldown(apiKey: string, modelId: string, untilMs: number) {
    const trimmedKey = cleanApiKey(apiKey);
    const normalizedId = modelId.trim().replace(/^models\//, "");
    setModelCooldownInternal(trimmedKey, normalizedId, untilMs);
    notifyModelState();
}

export function getModelCooldownRemainingMs(apiKey: string, modelId: string, now = Date.now()): number {
    const trimmedKey = cleanApiKey(apiKey);
    const normalizedId = modelId.trim().replace(/^models\//, "");
    const until = modelCooldowns.get(trimmedKey)?.get(normalizedId);
    if (until === undefined) return 0;
    if (!Number.isFinite(until)) return Number.POSITIVE_INFINITY;
    return Math.max(0, until - now);
}

export function getMinModelCooldownRemainingMs(
    apiKeys: readonly string[],
    modelId: string,
    now = Date.now()
): number {
    const cleaned = apiKeys.map(cleanApiKey).filter(Boolean);
    if (cleaned.length === 0) return 0;

    let minMs = Number.POSITIVE_INFINITY;
    for (const key of cleaned) {
        const rem = getModelCooldownRemainingMs(key, modelId, now);
        if (rem === 0) return 0;
        if (rem < minMs) minMs = rem;
    }
    return minMs;
}

export function setKeyAuthCooldown(apiKey: string, durationMs = 5 * 60_000, now = Date.now()) {
    const trimmedKey = cleanApiKey(apiKey);
    if (!trimmedKey) return;
    keyAuthCooldowns.set(trimmedKey, now + Math.max(10_000, durationMs));
    notifyModelState();
}

export function getKeyAuthCooldownRemainingMs(apiKey: string, now = Date.now()): number {
    const trimmedKey = cleanApiKey(apiKey);
    if (!trimmedKey) return 0;
    const until = keyAuthCooldowns.get(trimmedKey);
    if (until === undefined) return 0;
    const rem = until - now;
    if (rem <= 0) {
        keyAuthCooldowns.delete(trimmedKey);
        return 0;
    }
    return rem;
}

export function clearTemporaryCooldowns(apiKey: string) {
    const trimmedKey = cleanApiKey(apiKey);
    keyAuthCooldowns.delete(trimmedKey);

    const map = modelCooldowns.get(trimmedKey);
    if (map) {
        for (const [modelId, until] of map.entries()) {
            if (Number.isFinite(until)) {
                map.delete(modelId);
            }
        }
    }

    const checks = modelChecksCache.get(trimmedKey);
    if (checks) {
        for (const [modelId, check] of checks.entries()) {
            if (check.status === "rate_limited") {
                checks.delete(modelId);
            }
        }
    }

    notifyModelState();
}

export function clearTemporaryCooldownsForKeys(apiKeys: readonly string[]) {
    for (const key of apiKeys) {
        const trimmedKey = cleanApiKey(key);
        if (!trimmedKey) continue;
        keyAuthCooldowns.delete(trimmedKey);

        const map = modelCooldowns.get(trimmedKey);
        if (map) {
            for (const [modelId, until] of map.entries()) {
                if (Number.isFinite(until)) {
                    map.delete(modelId);
                }
            }
        }

        const checks = modelChecksCache.get(trimmedKey);
        if (checks) {
            for (const [modelId, check] of checks.entries()) {
                if (check.status === "rate_limited") {
                    checks.delete(modelId);
                }
            }
        }
    }

    notifyModelState();
}

export function clearAllCooldowns(apiKey: string) {
    const trimmedKey = cleanApiKey(apiKey);
    keyAuthCooldowns.delete(trimmedKey);
    modelCooldowns.delete(trimmedKey);
    modelChecksCache.delete(trimmedKey);
    notifyModelState();
}

export function hydrateModelChecks(apiKey: string, workingModels: string[], noQuotaModels: string[]) {
    const trimmedKey = cleanApiKey(apiKey);
    if (!trimmedKey) return;

    let checks = modelChecksCache.get(trimmedKey);
    if (!checks) {
        checks = new Map();
        modelChecksCache.set(trimmedKey, checks);
    }

    for (const rawId of workingModels) {
        const id = rawId.trim().replace(/^models\//, "");
        if (!id || !isTextChatModel(id) || checks.has(id)) continue;
        checks.set(id, { status: "ok", message: "Модель работает" });
    }

    for (const rawId of noQuotaModels) {
        const id = rawId.trim().replace(/^models\//, "");
        if (!id || checks.has(id)) continue;
        checks.set(id, { status: "no_quota", message: "Нет квоты (limit: 0)" });
        setModelCooldownInternal(trimmedKey, id, Number.POSITIVE_INFINITY);
    }

    notifyModelState();
}

export function recordModelCheck(apiKey: string, modelId: string, result: ModelCheckResult) {
    if (result.status === "aborted") return;

    const trimmedKey = cleanApiKey(apiKey);
    const normalizedId = modelId.trim().replace(/^models\//, "");
    if (!trimmedKey || !normalizedId) return;

    let map = modelChecksCache.get(trimmedKey);
    if (!map) {
        map = new Map();
        modelChecksCache.set(trimmedKey, map);
    }

    map.set(normalizedId, result);

    if (result.status === "ok") {
        setModelCooldownInternal(trimmedKey, normalizedId, 0);
    } else if (result.status === "no_quota") {
        setModelCooldownInternal(trimmedKey, normalizedId, Number.POSITIVE_INFINITY);
    } else if (result.status === "rate_limited") {
        const delayMs = Math.max(15_000, result.retryAfterMs ?? 60_000);
        setModelCooldownInternal(trimmedKey, normalizedId, Date.now() + delayMs);
    }

    notifyModelState();
}

export function clearModelsCache() {
    modelsCache.clear();
    modelChecksCache.clear();
    modelCooldowns.clear();
    keyAuthCooldowns.clear();
    notifyModelState();
}

function getNative() {
    if (typeof IS_WEB === "undefined" || IS_WEB) return undefined;
    if (typeof VencordNative === "undefined") return undefined;
    return VencordNative.pluginHelpers.GeminiTranslate as PluginNative<typeof import("./native")> | undefined;
}

function parseJsonSafe(body: string): any {
    try {
        return JSON.parse(body);
    } catch {
        return null;
    }
}

export function getPacificDayKey(now = new Date()): string {
    try {
        return new Intl.DateTimeFormat("en-CA", {
            timeZone: "America/Los_Angeles",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).format(now);
    } catch {
        return now.toISOString().slice(0, 10);
    }
}

export function getMsUntilPacificMidnight(now = new Date()): number {
    try {
        const parts = new Intl.DateTimeFormat("en-US", {
            timeZone: "America/Los_Angeles",
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        }).formatToParts(now);

        const hour = Number(parts.find(p => p.type === "hour")?.value ?? 0) % 24;
        const minute = Number(parts.find(p => p.type === "minute")?.value ?? 0);
        const second = Number(parts.find(p => p.type === "second")?.value ?? 0);
        const elapsedSec = (hour * 3600) + (minute * 60) + second;
        return Math.max(60_000, (86_400 - elapsedSec) * 1000);
    } catch {
        return 12 * 3600 * 1000;
    }
}

export function estimateFreeRpd(modelId: string): number | undefined {
    const lower = modelId.toLowerCase();
    if (lower.startsWith("gemma-")) {
        return 14_400;
    }

    if (lower.startsWith("gemini-")) {
        if (/(?:^|-)lite(?:-|$)/.test(lower)) {
            return 500;
        }
        if (/(?:^|-)flash(?:-|$)/.test(lower)) {
            return 20;
        }
    }

    return undefined;
}

export function formatCompactCount(count: number): string {
    if (count >= 1000) {
        const k = count / 1000;
        return `${Number.isInteger(k) ? k : k.toFixed(1)}K`;
    }

    return String(count);
}

export function formatDurationMs(ms: number): string {
    const totalSec = Math.max(1, Math.ceil(ms / 1000));
    if (totalSec >= 3600) {
        const hours = Math.floor(totalSec / 3600);
        const minutes = Math.floor((totalSec % 3600) / 60);
        return minutes > 0 ? `${hours}ч ${minutes}м` : `${hours}ч`;
    }

    if (totalSec >= 60) {
        const minutes = Math.floor(totalSec / 60);
        const seconds = totalSec % 60;
        return seconds > 0 ? `${minutes}м ${seconds}с` : `${minutes}м`;
    }

    return `${totalSec}с`;
}

function parseRetryDelayMs(raw: string): number | undefined {
    const compound = /^(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s$/i.exec(raw.trim());
    if (!compound) return undefined;

    const hours = Number(compound[1] ?? 0);
    const minutes = Number(compound[2] ?? 0);
    const seconds = Number(compound[3] ?? 0);
    const totalMs = Math.round(((hours * 3600) + (minutes * 60) + seconds) * 1000);
    return Number.isFinite(totalMs) && totalMs > 0 ? totalMs : undefined;
}

function formatRetryDelay(raw: string): string {
    const ms = parseRetryDelayMs(raw);
    return ms !== undefined ? formatDurationMs(ms) : raw;
}

function extractRetryAfter(data: any, rawMessage: string): { text?: string; ms?: number; } {
    const details = Array.isArray(data?.error?.details) ? data.error.details : [];
    for (const detail of details) {
        if (typeof detail?.retryDelay === "string" && detail.retryDelay) {
            return {
                text: formatRetryDelay(detail.retryDelay),
                ms: parseRetryDelayMs(detail.retryDelay)
            };
        }
    }

    const match = /Please retry in ([0-9a-z.]+s)/i.exec(rawMessage);
    if (!match) return {};

    return {
        text: formatRetryDelay(match[1]),
        ms: parseRetryDelayMs(match[1])
    };
}

function parseApiError(status: number, body: string, model?: string): GeminiApiError {
    if (status === ABORTED_STATUS) {
        return {
            kind: "aborted",
            status,
            message: "Отменено"
        };
    }

    if (status === -1) {
        return {
            kind: "network",
            status,
            message: body || "Ошибка сети"
        };
    }

    const data = parseJsonSafe(body);
    const rawMessage = typeof data?.error?.message === "string" ? data.error.message : "";
    const { text: retryAfter, ms: retryAfterMs } = extractRetryAfter(data, rawMessage);
    const firstLine = rawMessage.split(/\r?\n/)[0]?.trim() || "";

    if (status === 429 || data?.error?.status === "RESOURCE_EXHAUSTED") {
        if (/\blimit:\s*0\b/i.test(rawMessage)) {
            return {
                kind: "no_quota",
                status,
                message: `Нет квоты (limit: 0) для ${model ?? "этой модели"} на текущем тарифе.`
            };
        }

        const isDailyLimit = /per day|requests_per_day/i.test(rawMessage)
            || (retryAfterMs !== undefined && retryAfterMs >= 30 * 60 * 1000);
        const effectiveRetryMs = isDailyLimit && !retryAfterMs
            ? getMsUntilPacificMidnight()
            : retryAfterMs;
        const effectiveRetryText = retryAfter ?? (effectiveRetryMs !== undefined ? formatDurationMs(effectiveRetryMs) : undefined);

        return {
            kind: "rate_limited",
            status,
            retryAfter: effectiveRetryText,
            retryAfterMs: effectiveRetryMs,
            isDailyLimit,
            message: isDailyLimit
                ? `Дневной лимит запросов исчерпан (429)${model ? ` для ${model}` : ""}${effectiveRetryText ? ` — сброс через ${effectiveRetryText}` : ""}.`
                : `Превышен лимит запросов (429)${model ? ` для ${model}` : ""}${effectiveRetryText ? ` — повторите через ${effectiveRetryText}` : ""}.`
        };
    }

    if (
        status === 502
        || status === 503
        || status === 504
        || data?.error?.status === "UNAVAILABLE"
        || /high demand|overloaded|temporarily unavailable/i.test(rawMessage)
    ) {
        return {
            kind: "overloaded",
            status,
            retryAfter,
            retryAfterMs,
            message: `Модель${model ? ` ${model}` : ""} временно перегружена (HTTP ${status})${retryAfter ? ` — повторите через ${retryAfter}` : ""}.`
        };
    }

    if (status === 401 || status === 403) {
        const isLocationBlocked = /user location is not supported/i.test(rawMessage);
        return {
            kind: "auth",
            status,
            isLocationBlocked,
            message: firstLine
                ? `Ошибка доступа (${status}): ${firstLine.slice(0, 180)}`
                : `Неверный API-ключ или нет доступа (HTTP ${status}).`
        };
    }

    if (status === 404) {
        return {
            kind: "not_found",
            status,
            message: `Модель ${model ?? ""} не найдена (404).`
        };
    }

    return {
        kind: "api",
        status,
        message: firstLine
            ? firstLine.slice(0, 200)
            : `HTTP ${status}${body ? `: ${body.slice(0, 150)}` : ""}`
    };
}

function raceWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
    if (!signal) return promise;
    if (signal.aborted) {
        promise.catch(() => {});
        return Promise.reject(createAbortError());
    }

    return new Promise<T>((resolve, reject) => {
        const onAbort = () => reject(createAbortError());
        signal.addEventListener("abort", onAbort, { once: true });

        promise.then(
            value => {
                signal.removeEventListener("abort", onAbort);
                resolve(value);
            },
            err => {
                signal.removeEventListener("abort", onAbort);
                reject(err);
            }
        );
    });
}

async function fetchWebWithTimeout(
    url: string,
    init: RequestInit,
    timeoutMs: number,
    signal?: AbortSignal
): Promise<NativeHttpResult> {
    if (signal?.aborted) {
        return { status: ABORTED_STATUS, body: "Отменено" };
    }

    const controller = new AbortController();
    let externalAborted = false;
    const onExternalAbort = () => {
        externalAborted = true;
        controller.abort();
    };
    signal?.addEventListener("abort", onExternalAbort, { once: true });

    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const res = await fetch(url, { ...init, signal: controller.signal });
        return { status: res.status, body: await res.text() };
    } catch (err) {
        if (externalAborted || signal?.aborted) {
            return { status: ABORTED_STATUS, body: "Отменено" };
        }
        if (err instanceof Error && err.name === "AbortError") {
            return { status: -1, body: "Превышено время ожидания ответа (таймаут)" };
        }
        return { status: -1, body: err instanceof Error ? err.message : String(err) };
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", onExternalAbort);
    }
}

async function requestModelsPage(
    apiKey: string,
    pageToken?: string,
    apiBaseUrl?: string,
    signal?: AbortSignal
): Promise<NativeHttpResult> {
    if (signal?.aborted) {
        return { status: ABORTED_STATUS, body: "Отменено" };
    }

    const native = getNative();
    if (native) {
        try {
            return await raceWithAbort(native.listModels(apiKey, pageToken, apiBaseUrl), signal);
        } catch (err) {
            if (isAbortError(err)) return { status: ABORTED_STATUS, body: "Отменено" };
            return { status: -1, body: err instanceof Error ? err.message : String(err) };
        }
    }

    const params = new URLSearchParams({ pageSize: "1000" });
    if (pageToken) {
        params.set("pageToken", pageToken);
    }

    const base = normalizeApiBaseUrl(apiBaseUrl);
    return fetchWebWithTimeout(
        `${base}/models?${params.toString()}`,
        {
            method: "GET",
            headers: { "x-goog-api-key": apiKey }
        },
        15_000,
        signal
    );
}

async function requestGenerateContent(
    apiKey: string,
    model: string,
    payload: string,
    apiBaseUrl?: string,
    timeoutMs = 30_000,
    signal?: AbortSignal
): Promise<NativeHttpResult> {
    if (signal?.aborted) {
        return { status: ABORTED_STATUS, body: "Отменено" };
    }

    const native = getNative();
    if (native) {
        try {
            return await raceWithAbort(
                native.generateContent(apiKey, model, payload, apiBaseUrl, timeoutMs),
                signal
            );
        } catch (err) {
            if (isAbortError(err)) return { status: ABORTED_STATUS, body: "Отменено" };
            return { status: -1, body: err instanceof Error ? err.message : String(err) };
        }
    }

    const base = normalizeApiBaseUrl(apiBaseUrl);
    return fetchWebWithTimeout(
        `${base}/models/${encodeURIComponent(model)}:generateContent`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },
            body: payload
        },
        timeoutMs,
        signal
    );
}

export async function fetchAvailableModels(
    apiKey: string,
    force = false,
    apiBaseUrl?: string,
    signal?: AbortSignal
): Promise<GeminiModel[]> {
    if (signal?.aborted) throw createAbortError();

    const trimmedKey = cleanApiKey(apiKey);
    if (!trimmedKey) return [];

    const scopeKey = getCacheScopeKey(trimmedKey, apiBaseUrl);
    if (!force && modelsCache.has(scopeKey)) {
        return modelsCache.get(scopeKey)!;
    }

    const existing = inFlightModelFetches.get(scopeKey);
    if (existing) {
        return raceWithAbort(existing, signal);
    }

    const fetchPromise = (async () => {
        const collected = new Map<string, GeminiModel>();
        let pageToken: string | undefined;

        for (let page = 0; page < MAX_MODEL_PAGES; page++) {
            const { status, body } = await requestModelsPage(trimmedKey, pageToken, apiBaseUrl, signal);
            if (status === ABORTED_STATUS || signal?.aborted) {
                throw createAbortError();
            }
            if (status < 200 || status >= 300) {
                throw new Error(parseApiError(status, body).message);
            }

            const data = parseJsonSafe(body);
            if (!data || typeof data !== "object") {
                throw new Error("Некорректный ответ API (не JSON)");
            }

            const rawModels = Array.isArray(data.models) ? data.models : [];
            for (const item of rawModels) {
                if (typeof item?.name !== "string") continue;
                if (!Array.isArray(item.supportedGenerationMethods) || !item.supportedGenerationMethods.includes("generateContent")) {
                    continue;
                }

                const id = item.name.replace(/^models\//, "");
                if (!isTextChatModel(id)) continue;

                if (!collected.has(id)) {
                    collected.set(id, {
                        id,
                        displayName: typeof item.displayName === "string" && item.displayName ? item.displayName : id
                    });
                }
            }

            if (typeof data.nextPageToken === "string" && data.nextPageToken) {
                pageToken = data.nextPageToken;
            } else {
                break;
            }
        }

        const sorted = sortModelIdsByPower(Array.from(collected.keys())).map(
            id => collected.get(id) ?? { id, displayName: id }
        );

        modelsCache.set(scopeKey, sorted);
        notifyModelState();
        return sorted;
    })();

    inFlightModelFetches.set(scopeKey, fetchPromise);

    try {
        return await raceWithAbort(fetchPromise, signal);
    } finally {
        if (inFlightModelFetches.get(scopeKey) === fetchPromise) {
            inFlightModelFetches.delete(scopeKey);
        }
    }
}

export async function fetchAvailableModelsForKeys(
    apiKeys: readonly string[],
    force = false,
    apiBaseUrl?: string,
    signal?: AbortSignal
): Promise<GeminiModel[]> {
    if (signal?.aborted) throw createAbortError();

    const cleaned = apiKeys.map(cleanApiKey).filter(Boolean);
    if (cleaned.length === 0) return [];

    if (!force) {
        const cached = getCachedModelsForKeys(cleaned, apiBaseUrl);
        if (cached) return cached;
    }

    let lastError: unknown;
    for (const key of cleaned) {
        if (signal?.aborted) throw createAbortError();
        try {
            const list = await fetchAvailableModels(key, force, apiBaseUrl, signal);
            for (const otherKey of cleaned) {
                if (otherKey !== key) {
                    modelsCache.set(getCacheScopeKey(otherKey, apiBaseUrl), list);
                }
            }
            return list;
        } catch (err) {
            if (isAbortError(err) || signal?.aborted) throw createAbortError();
            lastError = err;
            if (err instanceof Error && /user location is not supported/i.test(err.message)) {
                throw err;
            }
        }
    }

    throw lastError instanceof Error ? lastError : new Error("Не удалось загрузить список моделей");
}

function buildProbePayload(thinkingConfig?: Record<string, unknown>): string {
    const generationConfig: Record<string, unknown> = { temperature: 0 };

    if (!thinkingConfig) {
        generationConfig.maxOutputTokens = 16;
    } else {
        const budget = typeof thinkingConfig.thinkingBudget === "number" ? thinkingConfig.thinkingBudget : 0;
        generationConfig.maxOutputTokens = budget > 0
            ? budget + 16
            : "thinkingLevel" in thinkingConfig
                ? 64
                : 16;
        generationConfig.thinkingConfig = thinkingConfig;
    }

    return JSON.stringify({
        contents: [{ parts: [{ text: "OK" }] }],
        generationConfig
    });
}

export async function testModel(
    apiKey: string,
    model: string,
    apiBaseUrl?: string,
    fastMode = true,
    signal?: AbortSignal
): Promise<ModelCheckResult> {
    if (signal?.aborted) {
        return { status: "aborted", message: "Отменено" };
    }

    const trimmedKey = cleanApiKey(apiKey);
    const normalizedModel = model.trim().replace(/^models\//, "");

    const initialThinking = resolveThinkingConfig(normalizedModel, fastMode);
    let response = await requestGenerateContent(
        trimmedKey,
        normalizedModel,
        buildProbePayload(initialThinking),
        apiBaseUrl,
        12_000,
        signal
    );

    if (response.status === ABORTED_STATUS || signal?.aborted) {
        return { status: "aborted", message: "Отменено" };
    }

    if (response.status === 400 && initialThinking && isThinkingConfigError(response.body)) {
        const alt = getAlternativeThinkingConfig(initialThinking);
        if (alt?.config) {
            response = await requestGenerateContent(
                trimmedKey,
                normalizedModel,
                buildProbePayload(alt.config),
                apiBaseUrl,
                12_000,
                signal
            );
            if (response.status === ABORTED_STATUS || signal?.aborted) {
                return { status: "aborted", message: "Отменено" };
            }
            if (response.status >= 200 && response.status < 300) {
                thinkingPrefCache.set(normalizedModel, alt.pref);
            }
        }

        if (response.status === 400 && isThinkingConfigError(response.body)) {
            thinkingPrefCache.set(normalizedModel, "none");
            response = await requestGenerateContent(
                trimmedKey,
                normalizedModel,
                buildProbePayload(undefined),
                apiBaseUrl,
                12_000,
                signal
            );
            if (response.status === ABORTED_STATUS || signal?.aborted) {
                return { status: "aborted", message: "Отменено" };
            }
        }
    }

    const { status, body } = response;
    let result: ModelCheckResult;

    if (status >= 200 && status < 300) {
        const data = parseJsonSafe(body);
        result = data && typeof data === "object"
            ? { status: "ok", message: "Модель работает" }
            : { status: "error", message: "Некорректный ответ API (не JSON)" };
    } else {
        const err = parseApiError(status, body, normalizedModel);
        if (err.kind === "aborted") {
            return { status: "aborted", message: "Отменено" };
        }
        if (err.kind === "no_quota") {
            result = { status: "no_quota", message: err.message };
        } else if (err.kind === "rate_limited" || err.kind === "overloaded") {
            result = {
                status: "rate_limited",
                message: err.message,
                retryAfter: err.retryAfter,
                retryAfterMs: err.retryAfterMs,
                isDailyLimit: err.isDailyLimit
            };
        } else {
            if (err.kind === "not_found") {
                setModelCooldown(trimmedKey, normalizedModel, Number.POSITIVE_INFINITY);
            }
            result = { status: "error", message: err.message };
        }
    }

    recordModelCheck(trimmedKey, normalizedModel, result);
    return result;
}

export async function generateGeminiText(params: {
    apiKey: string;
    model: string;
    prompt: string;
    apiBaseUrl?: string;
    fastMode?: boolean;
    responseMimeType?: string;
    timeoutMs?: number;
    temperature?: number;
    signal?: AbortSignal;
}): Promise<GenerateTextResult> {
    if (params.signal?.aborted) {
        return {
            ok: false,
            error: { kind: "aborted", status: ABORTED_STATUS, message: "Отменено" }
        };
    }

    const trimmedKey = cleanApiKey(params.apiKey);
    const normalizedModel = params.model.trim().replace(/^models\//, "");
    const startedAt = Date.now();
    const timeoutMs = params.timeoutMs ?? (params.fastMode ? 12_000 : 30_000);

    const buildPayload = (
        thinkingConfig: Record<string, unknown> | undefined,
        responseMimeType: string | undefined
    ) => {
        const generationConfig: Record<string, unknown> = {
            temperature: params.temperature ?? 0.25
        };
        if (thinkingConfig) generationConfig.thinkingConfig = thinkingConfig;
        if (responseMimeType) generationConfig.responseMimeType = responseMimeType;

        return JSON.stringify({
            contents: [{ parts: [{ text: params.prompt }] }],
            generationConfig
        });
    };

    const initialThinking = resolveThinkingConfig(normalizedModel, Boolean(params.fastMode));
    let response = await requestGenerateContent(
        trimmedKey,
        normalizedModel,
        buildPayload(initialThinking, params.responseMimeType),
        params.apiBaseUrl,
        timeoutMs,
        params.signal
    );

    if (response.status === ABORTED_STATUS || params.signal?.aborted) {
        return {
            ok: false,
            error: { kind: "aborted", status: ABORTED_STATUS, message: "Отменено" }
        };
    }

    if (response.status === 400 && initialThinking && isThinkingConfigError(response.body)) {
        const alt = getAlternativeThinkingConfig(initialThinking);
        if (alt?.config) {
            response = await requestGenerateContent(
                trimmedKey,
                normalizedModel,
                buildPayload(alt.config, params.responseMimeType),
                params.apiBaseUrl,
                timeoutMs,
                params.signal
            );
            if (response.status === ABORTED_STATUS || params.signal?.aborted) {
                return {
                    ok: false,
                    error: { kind: "aborted", status: ABORTED_STATUS, message: "Отменено" }
                };
            }
            if (response.status >= 200 && response.status < 300) {
                thinkingPrefCache.set(normalizedModel, alt.pref);
            }
        }
    }

    if (
        response.status === 400
        && (params.responseMimeType
            ? isGenerationConfigFallbackError(response.body)
            : Boolean(initialThinking) && isThinkingConfigError(response.body))
    ) {
        if (initialThinking && isThinkingConfigError(response.body)) {
            thinkingPrefCache.set(normalizedModel, "none");
        }
        response = await requestGenerateContent(
            trimmedKey,
            normalizedModel,
            buildPayload(undefined, undefined),
            params.apiBaseUrl,
            timeoutMs,
            params.signal
        );
        if (response.status === ABORTED_STATUS || params.signal?.aborted) {
            return {
                ok: false,
                error: { kind: "aborted", status: ABORTED_STATUS, message: "Отменено" }
            };
        }
    }

    const { status, body } = response;

    if (status < 200 || status >= 300) {
        const error = parseApiError(status, body, normalizedModel);
        if (error.kind === "aborted") {
            return { ok: false, error };
        }
        if (error.kind === "no_quota") {
            recordModelCheck(trimmedKey, normalizedModel, { status: "no_quota", message: error.message });
        } else if (error.kind === "rate_limited") {
            recordModelCheck(trimmedKey, normalizedModel, {
                status: "rate_limited",
                message: error.message,
                retryAfter: error.retryAfter,
                retryAfterMs: error.retryAfterMs,
                isDailyLimit: error.isDailyLimit
            });
        } else if (error.kind === "overloaded") {
            const delayMs = Math.max(45_000, error.retryAfterMs ?? 60_000);
            setModelCooldown(trimmedKey, normalizedModel, Date.now() + delayMs);
        } else if (error.kind === "not_found") {
            setModelCooldown(trimmedKey, normalizedModel, Number.POSITIVE_INFINITY);
        } else if (error.kind === "network" && /таймаут/i.test(error.message)) {
            setModelCooldown(trimmedKey, normalizedModel, Date.now() + 60_000);
        }

        return { ok: false, error };
    }

    const data = parseJsonSafe(body);
    if (!data || typeof data !== "object") {
        return {
            ok: false,
            error: {
                kind: "api",
                status,
                message: "Некорректный ответ API (не JSON)"
            }
        };
    }

    const parts = data.candidates?.[0]?.content?.parts;
    const text = Array.isArray(parts)
        ? parts
            .filter((part: any) => !part?.thought && typeof part?.text === "string")
            .map((part: any) => part.text)
            .join("")
            .trim()
        : "";

    if (!text) {
        const promptBlock = data.promptFeedback?.blockReason;
        const finishReason = data.candidates?.[0]?.finishReason;
        const safetyReason = (promptBlock && promptBlock !== "BLOCK_REASON_UNSPECIFIED")
            ? promptBlock
            : (finishReason && SAFETY_BLOCK_REASONS.has(finishReason) ? finishReason : null);

        if (safetyReason) {
            return {
                ok: false,
                error: {
                    kind: "safety",
                    status,
                    message: `Заблокировано фильтром безопасности Gemini (${safetyReason})`
                }
            };
        }

        return {
            ok: false,
            error: {
                kind: "api",
                status,
                message: finishReason ? `Пустой ответ от модели (${finishReason})` : "Пустой ответ от модели"
            }
        };
    }

    recordModelCheck(trimmedKey, normalizedModel, { status: "ok", message: "Модель работает" });
    return {
        ok: true,
        text,
        latencyMs: Math.max(1, Date.now() - startedAt)
    };
}
