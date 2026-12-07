/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Message } from "@vencord/discord-types";
import { MessageStore, showToast, UserStore } from "@webpack/common";

import { cleanApiKey } from "./api";
import {
    BatchInputItem,
    dismissTranslation,
    hasTranslation,
    setTranslation,
    translateBatchWithChain,
    translateTextWithChain
} from "./engine";
import { extractMessageText, isAlreadyInTargetScript } from "./outgoing";
import { isChannelAutoTranslateEnabled, settings } from "./settings";

interface QueueItem {
    channelId: string;
    messageId: string;
    content: string;
}

interface BatchJob {
    channelId: string;
    items: BatchInputItem[];
}

const MAX_CONCURRENT = 2;
const MAX_QUEUE = 12;
const MAX_ATTEMPTED_CACHE = 1200;

const queue: QueueItem[] = [];
const batchQueue: BatchJob[] = [];
const inFlight = new Set<string>();
const attemptedHistory = new Set<string>();

let activeCount = 0;
let batchRunning = false;
let runGeneration = 0;
let channelSelectTimer: ReturnType<typeof setTimeout> | undefined;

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

    for (let i = batchQueue.length - 1; i >= 0; i--) {
        if (!channelId || batchQueue[i].channelId === channelId) {
            for (const item of batchQueue[i].items) {
                inFlight.delete(item.id);
            }
            batchQueue.splice(i, 1);
        }
    }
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
            disableTwoWay: true
        })
            .then(res => {
                if (generation !== runGeneration) return;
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
                if (generation !== runGeneration) return;
                dismissTranslation(item.messageId);
            })
            .finally(() => {
                if (generation !== runGeneration) return;
                activeCount = Math.max(0, activeCount - 1);
                inFlight.delete(item.messageId);
                drainQueue();
            });
    }
}

function drainBatchQueue() {
    if (batchRunning || batchQueue.length === 0) return;

    const job = batchQueue.shift();
    if (!job) return;

    if (!isChannelAutoTranslateEnabled(job.channelId) || !cleanApiKey(settings.store.apiKey ?? "")) {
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
    batchRunning = true;

    showToast({
        text: `Автоперевод чата (${job.items.length} сообщений)...`,
        variant: "default"
    });

    void translateBatchWithChain(job.items, targetLang, {
        onChunkTranslated: chunk => {
            if (generation !== runGeneration || !isChannelAutoTranslateEnabled(job.channelId)) return;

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
            if (generation !== runGeneration || !isChannelAutoTranslateEnabled(job.channelId)) return;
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
            batchRunning = false;
            drainBatchQueue();
        });
}

export function translateChannelHistory(channelId: string, rawMessages?: readonly Message[]): number {
    if (!channelId || !isChannelAutoTranslateEnabled(channelId)) return 0;
    if (!cleanApiKey(settings.store.apiKey ?? "")) return 0;

    const targetLang = settings.store.targetLanguage.trim() || "русский";
    const source = rawMessages ?? (MessageStore.getMessages(channelId)?._array ?? []);
    if (source.length === 0) return 0;

    const currentUserId = getCurrentUserId();
    const skipBots = Boolean(settings.store.skipBotMessages);
    const limit = getBatchLimit();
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
        if (attemptedHistory.has(`${targetLang}:${msg.id}`)) continue;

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

    batchQueue.push({ channelId, items: eligible });
    drainBatchQueue();
    return eligible.length;
}

export function handleMessageCreate(event: { channelId?: string; message?: Message; optimistic?: boolean; }) {
    if (event.optimistic) return;
    const msg = event.message;
    const channelId = event.channelId ?? msg?.channel_id;
    if (!msg?.id || !channelId) return;
    if (!isChannelAutoTranslateEnabled(channelId)) return;
    if (!cleanApiKey(settings.store.apiKey ?? "")) return;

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
    activeCount = 0;
    batchRunning = false;
}
