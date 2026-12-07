/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { copyToClipboard } from "@utils/clipboard";
import type { Message } from "@vencord/discord-types";
import { MessageActions, showToast } from "@webpack/common";

import {
    cleanApiKey,
    fetchAvailableModels,
    GeminiApiError,
    generateGeminiText,
    getCachedModels,
    getModelCooldownRemainingMs,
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
    ensureChecksHydrated,
    getDisabledModelsSet,
    getPersistedNoQuotaModels,
    getPersistedWorkingChain,
    incrementDailyUsage,
    markModelDailyExhausted,
    persistModelOutcome,
    recordBatchTranslationStat,
    recordTranslationStat,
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

const MAX_CACHED_ENTRIES = 300;
const SPEED_TEST_SAMPLE = "Hello! Everything works smoothly and fast.";

const translations = new Map<string, TranslationEntry>();
const loadingIds = new Set<string>();
const requestSeq = new Map<string, number>();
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
    loadingIds.delete(messageId);
    translations.delete(messageId);
    notify(messageId);
}

export function clearTranslations() {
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

async function resolveCandidatePool(
    apiKey: string,
    apiBaseUrl: string,
    onProgress?: (statusText: string, model?: string) => void,
    isCancelled?: () => boolean
): Promise<{
    toTry: string[];
    extraFactory: () => Promise<string[]>;
    error?: string;
}> {
    ensureChecksHydrated(apiKey);
    const disabledSet = getDisabledModelsSet();
    const noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));

    let catalog = getCachedModels(apiKey, apiBaseUrl);
    if (!catalog) {
        onProgress?.("Загружаю список моделей...");
        catalog = await fetchAvailableModels(apiKey, false, apiBaseUrl);
        if (isCancelled?.()) {
            return { toTry: [], extraFactory: async () => [] };
        }
    }

    const catalogSorted = sortModelIdsByPower(catalog.map(m => m.id)).filter(id => !noQuotaSet.has(id));
    const persistedWorking = getPersistedWorkingChain(apiKey).filter(id => !noQuotaSet.has(id));
    const allSorted = catalogSorted.length > 0 ? catalogSorted : persistedWorking;
    const candidates = allSorted.filter(id => !disabledSet.has(id));

    if (allSorted.length > 0 && candidates.length === 0) {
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
            error: "Не найдено доступных текстовых моделей для этого API-ключа."
        };
    }

    const now = Date.now();
    const ready: string[] = [];
    const cooling: Array<{ id: string; remMs: number; }> = [];

    for (const id of candidates) {
        const remMs = getModelCooldownRemainingMs(apiKey, id, now);
        if (remMs === 0) {
            ready.push(id);
        } else if (Number.isFinite(remMs)) {
            cooling.push({ id, remMs });
        }
    }

    cooling.sort((a, b) => a.remMs - b.remMs);
    const toTry = ready.length > 0
        ? ready
        : cooling.length > 0
            ? [cooling[0].id]
            : [];

    const extraFactory = async () => {
        const triedSet = new Set(toTry);
        const latestNoQuota = new Set(getPersistedNoQuotaModels(apiKey));
        const latestDisabled = getDisabledModelsSet();
        const catalog = await fetchAvailableModels(apiKey, false, apiBaseUrl).catch(() => []);
        return sortModelIdsByPower(catalog.map(m => m.id)).filter(id =>
            !triedSet.has(id)
            && !latestNoQuota.has(id)
            && !latestDisabled.has(id)
            && getModelCooldownRemainingMs(apiKey, id) === 0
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
    apiKey: string;
    apiBaseUrl: string;
    fastMode: boolean;
    prompt: string;
    responseMimeType?: string;
    timeoutMs?: number;
    onProgress?: (statusText: string, model?: string) => void;
    isCancelled?: () => boolean;
}): Promise<
    | { ok: true; text: string; model: string; latencyMs: number; usedFallback: boolean; }
    | { ok: false; error: string; model?: string; cancelled?: boolean; }
> {
    const { apiKey, apiBaseUrl, fastMode, prompt, responseMimeType, timeoutMs, onProgress, isCancelled } = params;

    const tryList = async (candidates: string[], firstTried: string) => {
        let consecutiveNetworkErrors = 0;
        let lastError: GeminiApiError | undefined;

        for (let i = 0; i < candidates.length; i++) {
            if (isCancelled?.()) return { done: { ok: false as const, error: "Отменено", cancelled: true } };

            const candidate = candidates[i];
            onProgress?.(
                i === 0 && candidate === firstTried
                    ? "Перевожу..."
                    : `Переключаюсь на ${candidate}...`,
                candidate
            );

            const res = await generateGeminiText({
                apiKey,
                model: candidate,
                prompt,
                apiBaseUrl,
                fastMode,
                responseMimeType,
                timeoutMs
            });
            if (isCancelled?.()) return { done: { ok: false as const, error: "Отменено", cancelled: true } };

            if (res.ok) {
                persistModelOutcome(apiKey, candidate, "ok");
                incrementDailyUsage(apiKey, candidate);
                return {
                    done: {
                        ok: true as const,
                        text: res.text,
                        model: candidate,
                        latencyMs: res.latencyMs,
                        usedFallback: candidate !== firstTried
                    }
                };
            }

            lastError = res.error;
            recordErrorOutcome(apiKey, candidate, res.error);

            if (res.error.kind === "auth" || res.error.kind === "safety") {
                return { done: { ok: false as const, error: res.error.message, model: candidate }, lastError };
            }

            if (res.error.kind === "network") {
                consecutiveNetworkErrors++;
                if (consecutiveNetworkErrors >= 2) {
                    return {
                        done: { ok: false as const, error: `Ошибка сети: ${res.error.message}`, model: candidate },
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
        const pool = await resolveCandidatePool(apiKey, apiBaseUrl, onProgress, isCancelled);
        if (isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };
        if (pool.error) return { ok: false, error: pool.error };

        const primaryAttempt = await tryList(pool.toTry, pool.toTry[0]);
        if (primaryAttempt.done) return primaryAttempt.done;

        const extraCandidates = await pool.extraFactory();
        if (isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

        if (extraCandidates.length > 0) {
            const extraAttempt = await tryList(extraCandidates, pool.toTry[0]);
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
    onProgress?.("Перевожу...", model);

    const primary = await generateGeminiText({
        apiKey,
        model,
        prompt,
        apiBaseUrl,
        fastMode,
        responseMimeType,
        timeoutMs
    });
    if (isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

    if (primary.ok) {
        persistModelOutcome(apiKey, model, "ok");
        incrementDailyUsage(apiKey, model);
        return { ok: true, text: primary.text, model, latencyMs: primary.latencyMs, usedFallback: false };
    }

    recordErrorOutcome(apiKey, model, primary.error);

    const shouldFallback = (
        primary.error.kind === "no_quota"
        || primary.error.kind === "rate_limited"
        || primary.error.kind === "overloaded"
    ) && Boolean(fallbackModel) && fallbackModel !== model;

    if (shouldFallback) {
        const reason = primary.error.kind === "overloaded"
            ? `${model} перегружена`
            : `Нет квоты у ${model}`;
        onProgress?.(`${reason}, пробую ${fallbackModel}...`, fallbackModel);

        const secondary = await generateGeminiText({
            apiKey,
            model: fallbackModel,
            prompt,
            apiBaseUrl,
            fastMode,
            responseMimeType,
            timeoutMs
        });
        if (isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

        if (secondary.ok) {
            persistModelOutcome(apiKey, fallbackModel, "ok");
            incrementDailyUsage(apiKey, fallbackModel);
            return {
                ok: true,
                text: secondary.text,
                model: fallbackModel,
                latencyMs: secondary.latencyMs,
                usedFallback: true
            };
        }

        recordErrorOutcome(apiKey, fallbackModel, secondary.error);
        return {
            ok: false,
            error: `${primary.error.message}\nЗапасная модель (${fallbackModel}): ${secondary.error.message}`,
            model: fallbackModel
        };
    }

    return { ok: false, error: primary.error.message, model };
}

export async function translateTextWithChain(
    text: string,
    opts?: {
        channelId?: string;
        messageId?: string;
        replyToMessageId?: string;
        dialogue?: DialogueContext;
        explicitTargetLang?: string;
        disableTwoWay?: boolean;
        bypassCache?: boolean;
        isOutgoing?: boolean;
        skipStats?: boolean;
        onProgress?: (statusText: string, model?: string) => void;
        isCancelled?: () => boolean;
    }
): Promise<ChainTranslateResult> {
    const trimmed = text.trim();
    if (!trimmed) return { ok: false, error: "Пустой текст" };

    const apiKey = cleanApiKey(settings.store.apiKey ?? "");
    if (!apiKey) {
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

    const customPrompt = settings.store.customPrompt ?? "";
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
            apiKey,
            apiBaseUrl: settings.store.apiBaseUrl ?? "",
            fastMode: Boolean(settings.store.fastMode),
            prompt,
            onProgress: opts?.onProgress,
            isCancelled: opts?.isCancelled
        });

        if (!res.ok) return res;

        const restored = restoreDiscordTokens(res.text, protectedText.tokens);
        setCachedTranslation(cacheKey, {
            translated: restored,
            usedModel: res.model,
            targetLang
        });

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
    }
): Promise<BatchTranslateResult> {
    const apiKey = cleanApiKey(settings.store.apiKey ?? "");
    if (!apiKey) {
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
            apiKey,
            apiBaseUrl: settings.store.apiBaseUrl ?? "",
            fastMode,
            prompt,
            responseMimeType: "application/json",
            timeoutMs
        });

        if (!res.ok) {
            if (isRetry && resultMap.size > 0) {
                continue;
            }
            throw new Error(res.error);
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

    if (!cleanApiKey(settings.store.apiKey ?? "")) {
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

    try {
        const res = await translateTextWithChain(extracted.text, {
            channelId: message.channel_id,
            messageId: message.id,
            explicitTargetLang: opts?.explicitTargetLang,
            bypassCache: opts?.bypassCache,
            onProgress: (statusText, model) => {
                setTranslation(message.id, {
                    status: "loading",
                    text: statusText,
                    model,
                    sourceText: extracted.text,
                    channelId: message.channel_id
                });
            },
            isCancelled: () => requestSeq.get(message.id) !== reqId
        });

        if ((!res.ok && res.cancelled) || requestSeq.get(message.id) !== reqId) return;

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
        loadingIds.delete(message.id);
    }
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

    try {
        await MessageActions.editMessage(message.channel_id, message.id, { content: res.text });
        showToast({ text: `Сообщение отредактировано (${res.model})`, variant: "success" });
    } catch (err) {
        showToast({
            text: `Не удалось отредактировать: ${err instanceof Error ? err.message : String(err)}`,
            variant: "critical"
        });
    }
}
