/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { copyToClipboard } from "@utils/clipboard";
import type { Message } from "@vencord/discord-types";
import { MessageActions, showToast } from "@webpack/common";

import {
    applyPreferredModel,
    createAbortError,
    fetchAvailableModelsForKeys,
    GeminiApiError,
    generateGeminiText,
    getCachedModelsForKeys,
    getKeyAuthCooldownRemainingMs,
    getModelCooldownRemainingMs,
    isAbortError,
    setKeyAuthCooldown,
    sortModelIdsByPower
} from "./api";
import {
    DialogueContext,
    getLatestDialogueContext,
    getRecentDialogueContext
} from "./context";
import {
    extractMessageText,
    protectDiscordTokens,
    resolveTargetLanguage,
    restoreDiscordTokens
} from "./outgoing";
import {
    buildBatchTranslationPrompt,
    buildGlossaryRules,
    buildSingleTranslationPrompt,
    buildTranslationCacheKey,
    chunkBatchItems,
    collectBatchMatches,
    getCachedTranslation,
    parseBatchJson,
    PreparedBatchItem,
    setCachedTranslation
} from "./prompt";
import {
    ensureChecksHydratedForKeys,
    getAggregatedNoQuotaModels,
    getAggregatedWorkingChain,
    getConfiguredApiKeys,
    getDisabledModelsSet,
    getDiscordMaxMessageLength,
    getPersistedNoQuotaModels,
    incrementDailyUsage,
    markModelDailyExhausted,
    persistModelOutcome,
    recordBatchTranslationStat,
    recordTranslationStat,
    schedulePersistTranslationCache,
    settings
} from "./settings";

export interface TranslationEntry {
    status: "loading" | "done" | "error";
    text: string;
    model?: string;
    targetLang?: string;
    latencyMs?: number;
    cached?: boolean;
    usedFallback?: boolean;
    sourceText?: string;
    channelId?: string;
}

export type ChainTranslateResult =
    | {
        ok: true;
        text: string;
        model: string;
        targetLang: string;
        latencyMs: number;
        cached?: boolean;
        usedFallback?: boolean;
    }
    | {
        ok: false;
        error: string;
        model?: string;
        cancelled?: boolean;
    };

export interface BatchInputItem {
    id: string;
    text: string;
}

export interface BatchItemResult {
    text: string;
    model: string;
    targetLang: string;
    latencyMs: number;
    cached: boolean;
}

export interface BatchTranslateResult {
    translations: Map<string, BatchItemResult>;
    usedModel?: string;
}

interface ModelKeyAttempt {
    model: string;
    apiKey: string;
}

const MAX_CACHED_ENTRIES = 300;
const SPEED_TEST_SAMPLE = "Hello! Everything works smoothly and fast.";

const translations = new Map<string, TranslationEntry>();
const loadingIds = new Set<string>();
const requestSeq = new Map<string, number>();
const messageAbortControllers = new Map<string, AbortController>();
const listeners = new Map<string, Set<() => void>>();

function notify(messageId: string) {
    const subs = listeners.get(messageId);
    if (!subs) return;

    for (const cb of subs) {
        cb();
    }
}

export function getTranslation(messageId: string): TranslationEntry | undefined {
    return translations.get(messageId);
}

export function hasTranslation(messageId: string): boolean {
    return translations.has(messageId);
}

export function setTranslation(messageId: string, entry: TranslationEntry) {
    translations.delete(messageId);
    translations.set(messageId, entry);

    while (translations.size > MAX_CACHED_ENTRIES) {
        const oldestKey = translations.keys().next().value;
        if (!oldestKey) break;
        translations.delete(oldestKey);
        notify(oldestKey);
    }

    notify(messageId);
}

export function dismissTranslation(messageId: string) {
    requestSeq.set(messageId, (requestSeq.get(messageId) ?? 0) + 1);
    const controller = messageAbortControllers.get(messageId);
    if (controller) {
        messageAbortControllers.delete(messageId);
        controller.abort();
    }
    loadingIds.delete(messageId);
    translations.delete(messageId);
    notify(messageId);
}

export function clearTranslations() {
    for (const controller of messageAbortControllers.values()) {
        controller.abort();
    }
    messageAbortControllers.clear();
    translations.clear();
    loadingIds.clear();
    requestSeq.clear();
    listeners.clear();
}

export function subscribeTranslation(messageId: string, cb: () => void) {
    let subs = listeners.get(messageId);
    if (!subs) {
        subs = new Set();
        listeners.set(messageId, subs);
    }
    subs.add(cb);

    return () => {
        subs.delete(cb);
        if (subs.size === 0) {
            listeners.delete(messageId);
        }
    };
}

function recordErrorOutcome(apiKey: string, model: string, error: GeminiApiError) {
    if (error.kind === "no_quota") {
        persistModelOutcome(apiKey, model, "no_quota");
    } else if (error.kind === "rate_limited" && error.isDailyLimit) {
        markModelDailyExhausted(apiKey, model);
    }
}

function getEligibleKeys(apiKeys: readonly string[], now = Date.now()): string[] {
    const healthy = apiKeys.filter(key => getKeyAuthCooldownRemainingMs(key, now) === 0);
    return healthy.length > 0 ? healthy : [...apiKeys];
}

function buildModelKeyAttempts(
    models: readonly string[],
    apiKeys: readonly string[],
    now = Date.now()
): ModelKeyAttempt[] {
    const eligibleKeys = getEligibleKeys(apiKeys, now);
    const noQuotaByKey = new Map<string, Set<string>>();
    for (const key of eligibleKeys) {
        noQuotaByKey.set(key, new Set(getPersistedNoQuotaModels(key)));
    }

    const ready: ModelKeyAttempt[] = [];
    const cooling: Array<ModelKeyAttempt & { remMs: number; }> = [];

    for (const model of models) {
        for (const apiKey of eligibleKeys) {
            if (noQuotaByKey.get(apiKey)?.has(model)) continue;

            const remMs = getModelCooldownRemainingMs(apiKey, model, now);
            if (remMs === 0) {
                ready.push({ model, apiKey });
            } else if (Number.isFinite(remMs)) {
                cooling.push({ model, apiKey, remMs });
            }
        }
    }

    if (ready.length > 0) return ready;

    if (cooling.length > 0) {
        cooling.sort((a, b) => a.remMs - b.remMs);
        return [{ model: cooling[0].model, apiKey: cooling[0].apiKey }];
    }

    return [];
}

async function resolveCandidatePool(
    apiKeys: readonly string[],
    apiBaseUrl: string,
    onProgress?: (statusText: string, model?: string) => void,
    isCancelled?: () => boolean,
    signal?: AbortSignal
): Promise<{
    toTry: ModelKeyAttempt[];
    extraFactory: () => Promise<ModelKeyAttempt[]>;
    error?: string;
    cancelled?: boolean;
}> {
    ensureChecksHydratedForKeys(apiKeys);
    const disabledSet = getDisabledModelsSet();
    const commonNoQuotaSet = new Set(getAggregatedNoQuotaModels(apiKeys));

    let catalog = getCachedModelsForKeys(apiKeys, apiBaseUrl);
    if (!catalog) {
        onProgress?.("Загружаю список моделей...");
        try {
            catalog = await fetchAvailableModelsForKeys(apiKeys, false, apiBaseUrl, signal);
        } catch (err) {
            if (isAbortError(err) || signal?.aborted || isCancelled?.()) {
                return { toTry: [], extraFactory: async () => [], cancelled: true };
            }
            throw err;
        }
        if (signal?.aborted || isCancelled?.()) {
            return { toTry: [], extraFactory: async () => [], cancelled: true };
        }
    }

    const catalogSorted = sortModelIdsByPower(catalog.map(m => m.id)).filter(id => !commonNoQuotaSet.has(id));
    const persistedWorking = getAggregatedWorkingChain(apiKeys).filter(id => !commonNoQuotaSet.has(id));
    const baseSorted = catalogSorted.length > 0 ? catalogSorted : persistedWorking;
    const ordered = applyPreferredModel(baseSorted, settings.store.preferredModel);
    const candidates = ordered.filter(id => !disabledSet.has(id));

    if (ordered.length > 0 && candidates.length === 0) {
        return {
            toTry: [],
            extraFactory: async () => [],
            error: "Все модели выключены в настройках — включите хотя бы одну."
        };
    }

    if (candidates.length === 0) {
        return {
            toTry: [],
            extraFactory: async () => [],
            error: "Не найдено доступных текстовых моделей для настроенных API-ключей."
        };
    }

    const now = Date.now();
    const toTry = buildModelKeyAttempts(candidates, apiKeys, now);

    const extraFactory = async () => {
        if (signal?.aborted || isCancelled?.()) return [];
        const triedPairs = new Set(toTry.map(a => `${a.apiKey}\0${a.model}`));
        const latestDisabled = getDisabledModelsSet();
        const latestCatalog = await fetchAvailableModelsForKeys(apiKeys, false, apiBaseUrl, signal).catch(() => []);
        const refreshedOrder = applyPreferredModel(
            sortModelIdsByPower(latestCatalog.map(m => m.id)),
            settings.store.preferredModel
        ).filter(id => !latestDisabled.has(id));

        return buildModelKeyAttempts(refreshedOrder, apiKeys, Date.now()).filter(
            attempt => !triedPairs.has(`${attempt.apiKey}\0${attempt.model}`)
                && getModelCooldownRemainingMs(attempt.apiKey, attempt.model) === 0
        );
    };

    if (toTry.length === 0) {
        return {
            toTry: [],
            extraFactory,
            error: "Для всех моделей в цепочке квота исчерпана (limit: 0). Нажмите «Найти рабочие» в настройках."
        };
    }

    return { toTry, extraFactory };
}

async function runPromptThroughChain(params: {
    apiKeys: readonly string[];
    apiBaseUrl: string;
    fastMode: boolean;
    prompt: string;
    responseMimeType?: string;
    timeoutMs?: number;
    onProgress?: (statusText: string, model?: string) => void;
    isCancelled?: () => boolean;
    signal?: AbortSignal;
}): Promise<
    | { ok: true; text: string; model: string; latencyMs: number; usedFallback: boolean; }
    | { ok: false; error: string; model?: string; cancelled?: boolean; }
> {
    const {
        apiKeys,
        apiBaseUrl,
        fastMode,
        prompt,
        responseMimeType,
        timeoutMs,
        onProgress,
        isCancelled,
        signal
    } = params;

    const isAborted = () => Boolean(signal?.aborted || isCancelled?.());
    const deadKeys = new Set<string>();

    const tryAttempts = async (attempts: ModelKeyAttempt[], firstModel: string) => {
        let consecutiveNetworkErrors = 0;
        let lastError: GeminiApiError | undefined;
        let attempted = 0;

        for (let i = 0; i < attempts.length; i++) {
            if (isAborted()) {
                return { done: { ok: false as const, error: "Отменено", cancelled: true } };
            }

            const attempt = attempts[i];
            if (deadKeys.has(attempt.apiKey)) continue;

            attempted++;
            onProgress?.(
                attempted === 1 && attempt.model === firstModel
                    ? "Перевожу..."
                    : `Переключаюсь на ${attempt.model}...`,
                attempt.model
            );

            const res = await generateGeminiText({
                apiKey: attempt.apiKey,
                model: attempt.model,
                prompt,
                apiBaseUrl,
                fastMode,
                responseMimeType,
                timeoutMs,
                signal
            });
            if (isAborted() || (!res.ok && res.error.kind === "aborted")) {
                return { done: { ok: false as const, error: "Отменено", cancelled: true } };
            }

            if (res.ok) {
                persistModelOutcome(attempt.apiKey, attempt.model, "ok");
                incrementDailyUsage(attempt.apiKey, attempt.model);
                return {
                    done: {
                        ok: true as const,
                        text: res.text,
                        model: attempt.model,
                        latencyMs: res.latencyMs,
                        usedFallback: attempt.model !== firstModel
                    }
                };
            }

            lastError = res.error;
            recordErrorOutcome(attempt.apiKey, attempt.model, res.error);

            if (res.error.kind === "safety") {
                return { done: { ok: false as const, error: res.error.message, model: attempt.model }, lastError };
            }

            if (res.error.kind === "auth") {
                if (res.error.isLocationBlocked || apiKeys.length <= 1) {
                    return { done: { ok: false as const, error: res.error.message, model: attempt.model }, lastError };
                }
                setKeyAuthCooldown(attempt.apiKey);
                deadKeys.add(attempt.apiKey);
                consecutiveNetworkErrors = 0;
                continue;
            }

            if (res.error.kind === "network") {
                consecutiveNetworkErrors++;
                if (consecutiveNetworkErrors >= 2) {
                    return {
                        done: { ok: false as const, error: `Ошибка сети: ${res.error.message}`, model: attempt.model },
                        lastError
                    };
                }
            } else {
                consecutiveNetworkErrors = 0;
            }
        }

        return { lastError };
    };

    if (settings.store.autoChain) {
        const pool = await resolveCandidatePool(apiKeys, apiBaseUrl, onProgress, isCancelled, signal);
        if (pool.cancelled || isAborted()) return { ok: false, error: "Отменено", cancelled: true };
        if (pool.error) return { ok: false, error: pool.error };

        const firstModel = pool.toTry[0].model;
        const primaryAttempt = await tryAttempts(pool.toTry, firstModel);
        if (primaryAttempt.done) return primaryAttempt.done;

        const extraAttempts = await pool.extraFactory();
        if (isAborted()) return { ok: false, error: "Отменено", cancelled: true };

        if (extraAttempts.length > 0) {
            const extraAttempt = await tryAttempts(extraAttempts, firstModel);
            if (extraAttempt.done) return extraAttempt.done;

            const finalErr = extraAttempt.lastError ?? primaryAttempt.lastError;
            return {
                ok: false,
                error: finalErr
                    ? `Не удалось перевести ни одной моделью. Последняя ошибка: ${finalErr.message}`
                    : "Не удалось перевести сообщение."
            };
        }

        return {
            ok: false,
            error: primaryAttempt.lastError
                ? `Не удалось перевести ни одной моделью. Последняя ошибка: ${primaryAttempt.lastError.message}`
                : "Не удалось перевести сообщение."
        };
    }

    const model = settings.store.model.trim();
    if (!model) {
        return { ok: false, error: "Выберите модель Gemini в настройках плагина." };
    }

    const fallbackModel = settings.store.fallbackModel.trim();
    const eligibleKeys = getEligibleKeys(apiKeys);
    const primaryAttempts = eligibleKeys.map(apiKey => ({ model, apiKey }));
    const primary = await tryAttempts(primaryAttempts, model);
    if (primary.done) return primary.done;

    const primaryErr = primary.lastError;
    const shouldFallback = primaryErr && (
        primaryErr.kind === "no_quota"
        || primaryErr.kind === "rate_limited"
        || primaryErr.kind === "overloaded"
    ) && Boolean(fallbackModel) && fallbackModel !== model;

    if (shouldFallback) {
        const reason = primaryErr.kind === "overloaded"
            ? `${model} перегружена`
            : `Нет квоты у ${model}`;
        onProgress?.(`${reason}, пробую ${fallbackModel}...`, fallbackModel);

        const fallbackAttempts = eligibleKeys
            .filter(apiKey => !deadKeys.has(apiKey))
            .map(apiKey => ({ model: fallbackModel, apiKey }));
        const secondary = await tryAttempts(fallbackAttempts, model);
        if (secondary.done) return secondary.done;

        const secErr = secondary.lastError;
        return {
            ok: false,
            error: secErr
                ? `${primaryErr.message}\nЗапасная модель (${fallbackModel}): ${secErr.message}`
                : primaryErr.message,
            model: fallbackModel
        };
    }

    return { ok: false, error: primaryErr?.message ?? "Не удалось перевести сообщение.", model };
}

export async function translateTextWithChain(
    text: string,
    opts?: {
        channelId?: string;
        messageId?: string;
        replyToMessageId?: string;
        dialogue?: DialogueContext;
        explicitTargetLang?: string;
        customPromptOverride?: string;
        disableTwoWay?: boolean;
        bypassCache?: boolean;
        isOutgoing?: boolean;
        skipStats?: boolean;
        onProgress?: (statusText: string, model?: string) => void;
        isCancelled?: () => boolean;
        signal?: AbortSignal;
    }
): Promise<ChainTranslateResult> {
    if (opts?.signal?.aborted || opts?.isCancelled?.()) {
        return { ok: false, error: "Отменено", cancelled: true };
    }

    const trimmed = text.trim();
    if (!trimmed) return { ok: false, error: "Пустой текст" };

    const apiKeys = getConfiguredApiKeys();
    if (apiKeys.length === 0) {
        return { ok: false, error: "Укажите Gemini API Key в настройках плагина." };
    }

    const protectedText = protectDiscordTokens(trimmed);
    if (!protectedText.hasTranslatable) {
        return { ok: false, error: "Нечего переводить (только ссылки, упоминания или эмодзи)." };
    }

    const targetLang = resolveTargetLanguage(trimmed, {
        targetLang: settings.store.targetLanguage || "русский",
        secondaryLang: settings.store.secondaryLanguage || "English",
        smartTwoWay: Boolean(settings.store.smartTwoWay),
        explicitTargetLang: opts?.explicitTargetLang,
        disableTwoWay: opts?.disableTwoWay
    });

    const dialogue: DialogueContext = opts?.dialogue ?? (
        settings.store.contextEnabled && opts?.channelId
            ? opts.isOutgoing
                ? opts.messageId
                    ? getRecentDialogueContext(opts.channelId, opts.messageId, { replyToMessageId: opts.replyToMessageId })
                    : getLatestDialogueContext(opts.channelId, { replyToMessageId: opts.replyToMessageId })
                : getRecentDialogueContext(opts.channelId, opts.messageId, { replyToMessageId: opts.replyToMessageId })
            : { lines: [] }
    );

    const customPrompt = opts?.customPromptOverride !== undefined
        ? opts.customPromptOverride
        : (settings.store.customPrompt ?? "");
    const glossaryBlock = buildGlossaryRules(settings.store.glossary ?? "", trimmed);
    const { prompt, contextBlock } = buildSingleTranslationPrompt({
        customPrompt,
        targetLang,
        masked: protectedText.masked,
        hasPlaceholders: protectedText.tokens.length > 0,
        glossaryBlock,
        contextLines: dialogue.lines,
        replyContext: dialogue.replyLine,
        mode: opts?.isOutgoing ? "outgoing" : "incoming"
    });

    const cacheKey = buildTranslationCacheKey(targetLang, customPrompt, glossaryBlock, contextBlock, trimmed);

    if (!opts?.bypassCache) {
        const cached = getCachedTranslation(cacheKey);
        if (cached) {
            if (!opts?.skipStats) {
                recordTranslationStat(cached.usedModel, 0, true);
            }
            return {
                ok: true,
                text: cached.translated,
                model: cached.usedModel,
                targetLang: cached.targetLang,
                latencyMs: 0,
                cached: true
            };
        }
    }

    try {
        const res = await runPromptThroughChain({
            apiKeys,
            apiBaseUrl: settings.store.apiBaseUrl ?? "",
            fastMode: Boolean(settings.store.fastMode),
            prompt,
            onProgress: opts?.onProgress,
            isCancelled: opts?.isCancelled,
            signal: opts?.signal
        });

        if (!res.ok) return res;

        const restored = restoreDiscordTokens(res.text, protectedText.tokens);
        setCachedTranslation(cacheKey, {
            translated: restored,
            usedModel: res.model,
            targetLang
        });
        schedulePersistTranslationCache();

        if (!opts?.skipStats) {
            recordTranslationStat(res.model, res.latencyMs, false);
        }

        return {
            ok: true,
            text: restored,
            model: res.model,
            targetLang,
            latencyMs: res.latencyMs,
            cached: false,
            usedFallback: res.usedFallback
        };
    } catch (err) {
        if (isAbortError(err) || opts?.signal?.aborted || opts?.isCancelled?.()) {
            return { ok: false, error: "Отменено", cancelled: true };
        }
        return {
            ok: false,
            error: `Ошибка API: ${err instanceof Error ? err.message : String(err)}`
        };
    }
}

export async function translateBatchWithChain(
    items: readonly BatchInputItem[],
    targetLang: string,
    opts?: {
        onChunkTranslated?: (chunk: Map<string, BatchItemResult>) => void;
        signal?: AbortSignal;
    }
): Promise<BatchTranslateResult> {
    if (opts?.signal?.aborted) {
        throw createAbortError();
    }

    const apiKeys = getConfiguredApiKeys();
    if (apiKeys.length === 0) {
        throw new Error("Укажите Gemini API Key в настройках плагина.");
    }

    const customPrompt = settings.store.customPrompt ?? "";
    const rawGlossary = settings.store.glossary ?? "";
    const resolvedLang = targetLang.trim() || settings.store.targetLanguage.trim() || "русский";
    const resultMap = new Map<string, BatchItemResult>();
    const cachedChunk = new Map<string, BatchItemResult>();
    const uncached: PreparedBatchItem[] = [];
    let cachedCount = 0;

    for (const item of items) {
        const protectedText = protectDiscordTokens(item.text);
        if (!protectedText.hasTranslatable) continue;

        const itemGlossary = buildGlossaryRules(rawGlossary, item.text);
        const cacheKey = buildTranslationCacheKey(resolvedLang, customPrompt, itemGlossary, "", item.text);
        const cached = getCachedTranslation(cacheKey);

        if (cached) {
            const entry: BatchItemResult = {
                text: cached.translated,
                model: cached.usedModel,
                targetLang: cached.targetLang,
                latencyMs: 0,
                cached: true
            };
            resultMap.set(item.id, entry);
            cachedChunk.set(item.id, entry);
            cachedCount++;
            continue;
        }

        uncached.push({
            id: item.id,
            text: item.text,
            cacheKey,
            masked: protectedText.masked,
            tokens: protectedText.tokens
        });
    }

    if (cachedChunk.size > 0) {
        opts?.onChunkTranslated?.(cachedChunk);
        recordBatchTranslationStat("", 0, 0, cachedCount);
    }

    if (uncached.length === 0) {
        return { translations: resultMap };
    }

    const fastMode = Boolean(settings.store.fastMode);
    const timeoutMs = fastMode ? 20_000 : 35_000;
    const pendingChunks: Array<{ items: PreparedBatchItem[]; isRetry: boolean; }> = chunkBatchItems(uncached)
        .map(items => ({ items, isRetry: false }));
    let lastUsedModel: string | undefined;

    while (pendingChunks.length > 0) {
        if (opts?.signal?.aborted) {
            throw createAbortError();
        }

        const current = pendingChunks.shift();
        if (!current) break;

        const { items: chunk, isRetry } = current;
        const prompt = buildBatchTranslationPrompt({
            customPrompt,
            targetLang: resolvedLang,
            chunk,
            rawGlossary
        });

        const res = await runPromptThroughChain({
            apiKeys,
            apiBaseUrl: settings.store.apiBaseUrl ?? "",
            fastMode,
            prompt,
            responseMimeType: "application/json",
            timeoutMs,
            signal: opts?.signal
        });

        if (!res.ok) {
            if (res.cancelled || opts?.signal?.aborted) {
                throw createAbortError();
            }
            if (isRetry && resultMap.size > 0) {
                continue;
            }
            throw new Error(res.error);
        }

        if (opts?.signal?.aborted) {
            throw createAbortError();
        }

        const parsed = parseBatchJson(res.text);
        if (!parsed) {
            if (isRetry && resultMap.size > 0) {
                continue;
            }
            throw new Error(`${res.model}: некорректный JSON ответа пачки`);
        }

        const { matched, missing } = collectBatchMatches(chunk, parsed);
        const chunkMap = new Map<string, BatchItemResult>();

        for (const { item, rawTranslated } of matched) {
            const translated = restoreDiscordTokens(rawTranslated, item.tokens);
            setCachedTranslation(item.cacheKey, {
                translated,
                usedModel: res.model,
                targetLang: resolvedLang
            });

            const entry: BatchItemResult = {
                text: translated,
                model: res.model,
                targetLang: resolvedLang,
                latencyMs: res.latencyMs,
                cached: false
            };

            resultMap.set(item.id, entry);
            chunkMap.set(item.id, entry);
        }

        if (chunkMap.size > 0) {
            schedulePersistTranslationCache();
            lastUsedModel = res.model;
            recordBatchTranslationStat(res.model, res.latencyMs, chunkMap.size, 0);
            opts?.onChunkTranslated?.(chunkMap);

            if (!isRetry && missing.length > 0) {
                pendingChunks.unshift({ items: missing, isRetry: true });
            }
        } else if (!isRetry) {
            throw new Error(`${res.model}: JSON ответа пачки не содержит ожидаемых ключей`);
        }
    }

    return { translations: resultMap, usedModel: lastUsedModel };
}

export async function runSpeedTest(): Promise<ChainTranslateResult> {
    return translateTextWithChain(SPEED_TEST_SAMPLE, {
        bypassCache: true,
        disableTwoWay: true,
        skipStats: true
    });
}

export async function translateMessage(
    message: Message,
    opts?: {
        overrideText?: string;
        explicitTargetLang?: string;
        bypassCache?: boolean;
        manual?: boolean;
    }
) {
    const extracted = opts?.overrideText !== undefined
        ? { text: opts.overrideText.trim(), isEmbedOnly: false }
        : extractMessageText(message);

    if (!extracted.text) {
        if (opts?.manual) {
            showToast({ text: "Нечего переводить (только ссылки, упоминания или эмодзи)", variant: "default" });
        }
        return;
    }

    if (getConfiguredApiKeys().length === 0) {
        setTranslation(message.id, {
            status: "error",
            text: "Укажите Gemini API Key в настройках плагина.",
            sourceText: extracted.text,
            channelId: message.channel_id
        });
        return;
    }

    if (loadingIds.has(message.id)) return;

    loadingIds.add(message.id);
    const reqId = (requestSeq.get(message.id) ?? 0) + 1;
    requestSeq.set(message.id, reqId);
    const controller = new AbortController();
    messageAbortControllers.set(message.id, controller);

    try {
        const res = await translateTextWithChain(extracted.text, {
            channelId: message.channel_id,
            messageId: message.id,
            explicitTargetLang: opts?.explicitTargetLang,
            bypassCache: opts?.bypassCache,
            onProgress: (statusText, model) => {
                if (requestSeq.get(message.id) !== reqId || controller.signal.aborted) return;
                setTranslation(message.id, {
                    status: "loading",
                    text: statusText,
                    model,
                    sourceText: extracted.text,
                    channelId: message.channel_id
                });
            },
            isCancelled: () => requestSeq.get(message.id) !== reqId,
            signal: controller.signal
        });

        if ((!res.ok && res.cancelled) || controller.signal.aborted || requestSeq.get(message.id) !== reqId) return;

        if (res.ok) {
            setTranslation(message.id, {
                status: "done",
                text: res.text,
                model: res.model,
                targetLang: res.targetLang,
                latencyMs: res.latencyMs,
                cached: res.cached,
                usedFallback: res.usedFallback,
                sourceText: extracted.text,
                channelId: message.channel_id
            });

            if (opts?.manual && settings.store.autoCopy) {
                void copyToClipboard(res.text);
                showToast({ text: "Перевод скопирован в буфер", variant: "success" });
            }
        } else {
            setTranslation(message.id, {
                status: "error",
                text: res.error,
                model: res.model,
                sourceText: extracted.text,
                channelId: message.channel_id
            });
        }
    } finally {
        if (messageAbortControllers.get(message.id) === controller) {
            messageAbortControllers.delete(message.id);
        }
        loadingIds.delete(message.id);
    }
}

const bypassedEditIds = new Set<string>();

export function consumeOutgoingEditBypass(messageId: string): boolean {
    if (!bypassedEditIds.has(messageId)) return false;
    bypassedEditIds.delete(messageId);
    return true;
}

export async function translateAndEditOwnMessage(message: Message) {
    const content = message.content?.trim();
    if (!content) return;

    const targetLanguage = settings.store.outgoingLanguage.trim() || "English";
    showToast({ text: "Перевожу сообщение для редактирования...", variant: "default" });

    const res = await translateTextWithChain(content, {
        channelId: message.channel_id,
        messageId: message.id,
        explicitTargetLang: targetLanguage,
        disableTwoWay: true,
        isOutgoing: true
    });

    if (!res.ok) {
        showToast({ text: res.error, variant: "critical" });
        return;
    }

    const maxLen = getDiscordMaxMessageLength();
    if (res.text.length > maxLen) {
        void copyToClipboard(res.text);
        showToast({
            text: `Перевод длиннее лимита Discord (${res.text.length}/${maxLen}) — скопирован в буфер`,
            variant: "critical"
        });
        return;
    }

    bypassedEditIds.add(message.id);
    try {
        await MessageActions.editMessage(message.channel_id, message.id, { content: res.text });
        showToast({ text: `Сообщение отредактировано (${res.model})`, variant: "success" });
    } catch (err) {
        showToast({
            text: `Не удалось отредактировать: ${err instanceof Error ? err.message : String(err)}`,
            variant: "critical"
        });
    } finally {
        bypassedEditIds.delete(message.id);
    }
}
