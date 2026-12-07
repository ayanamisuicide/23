/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Message } from "@vencord/discord-types";
import { MessageStore, showToast, UserStore } from "@webpack/common";

import { isAbortError } from "./api";
import {
    BatchInputItem,
    dismissTranslation,
    getTranslation,
    hasTranslation,
    setTranslation,
    translateBatchWithChain,
    translateTextWithChain
} from "./engine";
import { extractMessageText, isAlreadyInTargetScript } from "./outgoing";
import { getConfiguredApiKeys, isChannelAutoTranslateEnabled, settings } from "./settings";

interface QueueItem {
    channelId: string;
    messageId: string;
    content: string;
}

interface BatchJob {
    channelId: string;
    items: BatchInputItem[];
    force: boolean;
}

const MAX_CONCURRENT = 2;
const MAX_QUEUE = 12;
const MAX_ATTEMPTED_CACHE = 1200;
const MAX_EDIT_HISTORY = 400;

const queue: QueueItem[] = [];
const batchQueue: BatchJob[] = [];
const inFlight = new Set<string>();
const attemptedHistory = new Set<string>();
const lastHandledEdit = new Map<string, string>();
const activeQueueAborts = new Map<string, { channelId: string; controller: AbortController; }>();
const batchStateListeners = new Set<() => void>();

let activeCount = 0;
let batchRunning = false;
let activeBatchChannelId: string | null = null;
let activeBatchAbort: AbortController | null = null;
let runGeneration = 0;
let channelSelectTimer: ReturnType<typeof setTimeout> | undefined;

function notifyBatchState() {
    for (const cb of batchStateListeners) {
        cb();
    }
}

export function subscribeBatchState(cb: () => void): () => void {
    batchStateListeners.add(cb);
    return () => {
        batchStateListeners.delete(cb);
    };
}

export function isBatchRunning(channelId?: string): boolean {
    if (!batchRunning) return false;
    if (!channelId) return true;
    return activeBatchChannelId === channelId || batchQueue.some(job => job.channelId === channelId);
}

export function cancelActiveBatch(channelId?: string): boolean {
    let cancelled = false;

    for (let i = batchQueue.length - 1; i >= 0; i--) {
        if (!channelId || batchQueue[i].channelId === channelId) {
            for (const item of batchQueue[i].items) {
                inFlight.delete(item.id);
            }
            batchQueue.splice(i, 1);
            cancelled = true;
        }
    }

    if (activeBatchAbort && (!channelId || activeBatchChannelId === channelId)) {
        activeBatchAbort.abort();
        cancelled = true;
    }

    if (cancelled) {
        notifyBatchState();
    }
    return cancelled;
}

function getBatchLimit(): number {
    const parsed = Number.parseInt(String(settings.store.autoTranslateBatchSize ?? "20"), 10);
    if (!Number.isFinite(parsed)) return 20;
    return Math.min(30, Math.max(10, parsed));
}

function compareSnowflake(a: string, b: string): number {
    if (a.length !== b.length) return a.length - b.length;
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
}

function rememberAttempted(key: string) {
    if (attemptedHistory.size >= MAX_ATTEMPTED_CACHE) {
        const oldest = attemptedHistory.values().next().value;
        if (oldest !== undefined) attemptedHistory.delete(oldest);
    }

    attemptedHistory.add(key);
}

function rememberEditSignature(messageId: string, signature: string) {
    if (lastHandledEdit.has(messageId)) {
        lastHandledEdit.delete(messageId);
    } else if (lastHandledEdit.size >= MAX_EDIT_HISTORY) {
        const oldest = lastHandledEdit.keys().next().value;
        if (oldest !== undefined) lastHandledEdit.delete(oldest);
    }
    lastHandledEdit.set(messageId, signature);
}

function getCurrentUserId(): string | undefined {
    try {
        return UserStore.getCurrentUser()?.id;
    } catch {
        return undefined;
    }
}

export function purgeChannelAutoTranslate(channelId?: string) {
    for (let i = queue.length - 1; i >= 0; i--) {
        if (!channelId || queue[i].channelId === channelId) {
            inFlight.delete(queue[i].messageId);
            queue.splice(i, 1);
        }
    }

    for (const [messageId, entry] of activeQueueAborts.entries()) {
        if (!channelId || entry.channelId === channelId) {
            entry.controller.abort();
            activeQueueAborts.delete(messageId);
        }
    }

    cancelActiveBatch(channelId);
}

function drainQueue() {
    const generation = runGeneration;

    while (activeCount < MAX_CONCURRENT && queue.length > 0) {
        const item = queue.shift();
        if (!item) break;

        if (!isChannelAutoTranslateEnabled(item.channelId)) {
            inFlight.delete(item.messageId);
            continue;
        }

        activeCount += 1;
        const targetLang = settings.store.targetLanguage.trim() || "русский";
        const controller = new AbortController();
        activeQueueAborts.set(item.messageId, { channelId: item.channelId, controller });

        setTranslation(item.messageId, {
            status: "loading",
            text: "Перевожу...",
            sourceText: item.content,
            channelId: item.channelId
        });

        void translateTextWithChain(item.content, {
            channelId: item.channelId,
            messageId: item.messageId,
            explicitTargetLang: targetLang,
            disableTwoWay: true,
            signal: controller.signal
        })
            .then(res => {
                if (generation !== runGeneration || controller.signal.aborted) return;
                rememberAttempted(`${targetLang}:${item.messageId}`);

                if (res.ok && isChannelAutoTranslateEnabled(item.channelId)) {
                    setTranslation(item.messageId, {
                        status: "done",
                        text: res.text,
                        model: res.model,
                        targetLang: res.targetLang,
                        latencyMs: res.latencyMs,
                        cached: res.cached,
                        usedFallback: res.usedFallback,
                        sourceText: item.content,
                        channelId: item.channelId
                    });
                } else {
                    dismissTranslation(item.messageId);
                }
            })
            .catch(() => {
                if (generation !== runGeneration || controller.signal.aborted) return;
                dismissTranslation(item.messageId);
            })
            .finally(() => {
                const isCurrent = activeQueueAborts.get(item.messageId)?.controller === controller;
                if (isCurrent) {
                    activeQueueAborts.delete(item.messageId);
                }
                if (generation !== runGeneration) return;
                activeCount = Math.max(0, activeCount - 1);
                if (isCurrent && !queue.some(q => q.messageId === item.messageId)) {
                    inFlight.delete(item.messageId);
                }
                drainQueue();
            });
    }
}

function drainBatchQueue() {
    if (batchRunning || batchQueue.length === 0) return;

    const job = batchQueue.shift();
    if (!job) return;

    if ((!job.force && !isChannelAutoTranslateEnabled(job.channelId)) || getConfiguredApiKeys().length === 0) {
        for (const item of job.items) {
            inFlight.delete(item.id);
        }
        drainBatchQueue();
        return;
    }

    const generation = runGeneration;
    const targetLang = settings.store.targetLanguage.trim() || "русский";
    const sourceMap = new Map(job.items.map(i => [i.id, i.text]));
    const startedAt = Date.now();
    const controller = new AbortController();

    batchRunning = true;
    activeBatchChannelId = job.channelId;
    activeBatchAbort = controller;
    notifyBatchState();

    showToast({
        text: `Перевод чата (${job.items.length} сообщений)...`,
        variant: "default"
    });

    const isJobStillAllowed = () =>
        generation === runGeneration
        && !controller.signal.aborted
        && (job.force || isChannelAutoTranslateEnabled(job.channelId));

    void translateBatchWithChain(job.items, targetLang, {
        signal: controller.signal,
        onChunkTranslated: chunk => {
            if (!isJobStillAllowed()) return;

            for (const [messageId, entry] of chunk.entries()) {
                rememberAttempted(`${targetLang}:${messageId}`);
                setTranslation(messageId, {
                    status: "done",
                    text: entry.text,
                    model: entry.model,
                    targetLang: entry.targetLang,
                    latencyMs: entry.latencyMs,
                    cached: entry.cached,
                    sourceText: sourceMap.get(messageId),
                    channelId: job.channelId
                });
            }
        }
    })
        .then(res => {
            if (!isJobStillAllowed()) return;
            if (res.translations.size > 0) {
                const sec = ((Date.now() - startedAt) / 1000).toFixed(1);
                const modelLabel = res.usedModel ? ` · ${res.usedModel} · ${sec}с` : " · из кеша";
                showToast({
                    text: `Переведено сообщений: ${res.translations.size}${modelLabel}`,
                    variant: "success"
                });
            }
        })
        .catch((err: unknown) => {
            if (generation !== runGeneration) return;
            if (isAbortError(err) || controller.signal.aborted) {
                showToast({ text: "Перевод пачки остановлен", variant: "default" });
                return;
            }
            showToast({
                text: `Автоперевод чата: ${err instanceof Error ? err.message : String(err)}`,
                variant: "critical"
            });
        })
        .finally(() => {
            if (generation !== runGeneration) return;
            for (const item of job.items) {
                inFlight.delete(item.id);
            }
            if (activeBatchAbort === controller) {
                activeBatchAbort = null;
                activeBatchChannelId = null;
            }
            batchRunning = false;
            notifyBatchState();
            drainBatchQueue();
        });
}

export function translateChannelHistory(
    channelId: string,
    rawMessages?: readonly Message[],
    opts?: { force?: boolean; limit?: number; }
): number {
    const force = Boolean(opts?.force);
    if (!channelId || (!force && !isChannelAutoTranslateEnabled(channelId))) return 0;
    if (getConfiguredApiKeys().length === 0) return 0;

    const targetLang = settings.store.targetLanguage.trim() || "русский";
    const source = rawMessages ?? (MessageStore.getMessages(channelId)?._array ?? []);
    if (source.length === 0) return 0;

    const currentUserId = getCurrentUserId();
    const skipBots = Boolean(settings.store.skipBotMessages);
    const limit = typeof opts?.limit === "number" && Number.isFinite(opts.limit)
        ? Math.min(30, Math.max(1, Math.round(opts.limit)))
        : getBatchLimit();
    const seen = new Set<string>();
    const sorted = [...source].sort((a, b) => compareSnowflake(a.id ?? "", b.id ?? ""));
    const eligible: BatchInputItem[] = [];

    for (let i = sorted.length - 1; i >= 0; i--) {
        const msg = sorted[i];
        if (!msg?.id || seen.has(msg.id)) continue;
        seen.add(msg.id);

        if (currentUserId && msg.author?.id === currentUserId) continue;
        if (skipBots && msg.author?.bot) continue;
        if (hasTranslation(msg.id) || inFlight.has(msg.id)) continue;
        if (!force && attemptedHistory.has(`${targetLang}:${msg.id}`)) continue;

        const { text } = extractMessageText(msg);
        if (!text) continue;
        if (isAlreadyInTargetScript(text, targetLang)) continue;

        eligible.unshift({ id: msg.id, text });
        if (eligible.length >= limit) break;
    }

    if (eligible.length === 0) return 0;

    for (const item of eligible) {
        inFlight.add(item.id);
    }

    batchQueue.push({ channelId, items: eligible, force });
    drainBatchQueue();
    return eligible.length;
}

export function handleMessageCreate(event: { channelId?: string; message?: Message; optimistic?: boolean; }) {
    if (event.optimistic) return;
    const msg = event.message;
    const channelId = event.channelId ?? msg?.channel_id;
    if (!msg?.id || !channelId) return;
    if (!isChannelAutoTranslateEnabled(channelId)) return;
    if (getConfiguredApiKeys().length === 0) return;

    const currentUserId = getCurrentUserId();
    if (currentUserId && msg.author?.id === currentUserId) return;
    if (settings.store.skipBotMessages && msg.author?.bot) return;
    if (hasTranslation(msg.id) || inFlight.has(msg.id)) return;

    const targetLang = settings.store.targetLanguage.trim() || "русский";
    const { text } = extractMessageText(msg);
    if (!text) return;
    if (isAlreadyInTargetScript(text, targetLang)) return;

    if (queue.length >= MAX_QUEUE) {
        const dropped = queue.shift();
        if (dropped) inFlight.delete(dropped.messageId);
    }

    inFlight.add(msg.id);
    queue.push({ channelId, messageId: msg.id, content: text });
    drainQueue();
}

export function handleMessageUpdate(event: { channelId?: string; message?: Partial<Message> & Record<string, any>; }) {
    const msg = event.message;
    const channelId = event.channelId ?? msg?.channel_id;
    if (!msg?.id || !channelId) return;
    if (!isChannelAutoTranslateEnabled(channelId)) return;
    if (getConfiguredApiKeys().length === 0) return;

    let stored: (Message & Record<string, any>) | undefined;
    try {
        stored = MessageStore.getMessage(channelId, msg.id) as (Message & Record<string, any>) | undefined;
    } catch {
        stored = undefined;
    }

    const effectiveMsg: Partial<Message> & Record<string, any> = {
        ...(stored ?? {}),
        ...msg,
        content: msg.content !== undefined ? msg.content : stored?.content,
        author: msg.author ?? stored?.author,
        embeds: msg.embeds ?? stored?.embeds,
        messageSnapshots: msg.messageSnapshots ?? stored?.messageSnapshots,
        message_snapshots: msg.message_snapshots ?? stored?.message_snapshots
    };

    const currentUserId = getCurrentUserId();
    if (currentUserId && effectiveMsg.author?.id === currentUserId) return;
    if (settings.store.skipBotMessages && effectiveMsg.author?.bot) return;

    const targetLang = settings.store.targetLanguage.trim() || "русский";
    const { text: newText } = extractMessageText(effectiveMsg);
    const existing = getTranslation(msg.id);
    const hasEditTimestamp = Boolean(
        msg.edited_timestamp
        || msg.editedTimestamp
        || stored?.edited_timestamp
        || stored?.editedTimestamp
    );

    if (existing) {
        if (existing.sourceText === newText) return;
        if (!newText || isAlreadyInTargetScript(newText, targetLang)) {
            dismissTranslation(msg.id);
            lastHandledEdit.delete(msg.id);
            return;
        }
    } else {
        // Ignore non-edit updates (e.g. embed unfurls or pin updates) for messages that were not translated.
        if (!hasEditTimestamp || msg.content === undefined) return;
        if (!newText || isAlreadyInTargetScript(newText, targetLang)) return;
    }

    const editSig = `${targetLang}:${newText}`;
    if (lastHandledEdit.get(msg.id) === editSig) return;
    rememberEditSignature(msg.id, editSig);

    // Abort any previous in-flight translation for this edited message.
    const prevActive = activeQueueAborts.get(msg.id);
    if (prevActive) {
        prevActive.controller.abort();
        activeQueueAborts.delete(msg.id);
    }
    for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].messageId === msg.id) {
            queue.splice(i, 1);
        }
    }
    attemptedHistory.delete(`${targetLang}:${msg.id}`);

    if (queue.length >= MAX_QUEUE) {
        const dropped = queue.shift();
        if (dropped) inFlight.delete(dropped.messageId);
    }

    inFlight.add(msg.id);
    queue.push({ channelId, messageId: msg.id, content: newText });
    drainQueue();
}

export function handleMessageDelete(event: { id?: string; channelId?: string; }) {
    const messageId = event.id;
    if (!messageId) return;

    const prevActive = activeQueueAborts.get(messageId);
    if (prevActive) {
        prevActive.controller.abort();
        activeQueueAborts.delete(messageId);
    }
    for (let i = queue.length - 1; i >= 0; i--) {
        if (queue[i].messageId === messageId) {
            queue.splice(i, 1);
        }
    }
    inFlight.delete(messageId);
    lastHandledEdit.delete(messageId);
    dismissTranslation(messageId);
}

export function handleChannelSelect(event: { channelId?: string | null; }) {
    if (channelSelectTimer) {
        clearTimeout(channelSelectTimer);
        channelSelectTimer = undefined;
    }

    const { channelId } = event;
    if (!channelId || !settings.store.autoTranslateHistory || !isChannelAutoTranslateEnabled(channelId)) {
        return;
    }

    channelSelectTimer = setTimeout(() => {
        channelSelectTimer = undefined;
        translateChannelHistory(channelId);
    }, 350);
}

export function handleLoadMessagesSuccess(event: { channelId?: string; messages?: Message[]; isBefore?: boolean; }) {
    const { channelId, messages, isBefore } = event;
    if (!channelId || !isChannelAutoTranslateEnabled(channelId)) return;

    if (isBefore && !settings.store.autoTranslateOnScroll) return;
    if (!isBefore && !settings.store.autoTranslateHistory) return;

    if (Array.isArray(messages) && messages.length > 0) {
        translateChannelHistory(channelId, messages);
    }
}

export function stopAutoTranslate() {
    runGeneration += 1;
    if (channelSelectTimer) {
        clearTimeout(channelSelectTimer);
        channelSelectTimer = undefined;
    }
    purgeChannelAutoTranslate();
    inFlight.clear();
    attemptedHistory.clear();
    lastHandledEdit.clear();
    activeCount = 0;
    batchRunning = false;
    activeBatchChannelId = null;
    activeBatchAbort = null;
    notifyBatchState();
}
