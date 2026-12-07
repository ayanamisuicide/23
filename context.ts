/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Message } from "@vencord/discord-types";
import { findStoreLazy } from "@webpack";
import { ChannelStore, GuildStore, MessageStore, UserStore } from "@webpack/common";

import { extractMessageText } from "./outgoing";

export interface DialogueContext {
    lines: string[];
    replyLine?: string;
}

const DEFAULT_CONTEXT_MESSAGES = 7;
const MAX_CONTEXT_LOOKBACK = 16;
const MAX_LINE_CHARS = 240;
const MAX_AGE_MS = 60 * 60 * 1000;

const PendingReplyStore = findStoreLazy("PendingReplyStore");

function parseTimestampMs(raw: unknown): number | null {
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (typeof raw === "string") {
        const ms = Date.parse(raw);
        return Number.isNaN(ms) ? null : ms;
    }
    if (typeof raw === "object" && raw !== null && "valueOf" in raw) {
        const val = Number((raw as { valueOf: () => unknown; }).valueOf());
        return Number.isFinite(val) ? val : null;
    }
    return null;
}

function getCurrentUserId(): string | undefined {
    try {
        return UserStore.getCurrentUser()?.id;
    } catch {
        return undefined;
    }
}

function formatContextLine(item: Partial<Message> | null | undefined, currentUserId?: string): string | null {
    if (!item) return null;

    const { text } = extractMessageText(item);
    if (!text) return null;

    const compact = text.replace(/\s+/g, " ").trim();
    if (!compact) return null;

    const clipped = compact.length > MAX_LINE_CHARS
        ? `${compact.slice(0, MAX_LINE_CHARS)}…`
        : compact;
    const isSelf = Boolean(currentUserId && item.author?.id && item.author.id === currentUserId);
    const speaker = isSelf ? "You" : (item.author?.globalName || item.author?.username || "User");

    return `${speaker}: ${clipped}`;
}

function collectContextLines(
    list: readonly Message[],
    startIndex: number,
    targetTs: number | null,
    maxMessages: number,
    currentUserId?: string
): string[] {
    const lines: string[] = [];

    for (let i = startIndex; i >= Math.max(0, startIndex - MAX_CONTEXT_LOOKBACK + 1); i--) {
        const item = list[i];
        if (!item) continue;

        if (targetTs !== null) {
            const itemTs = parseTimestampMs(item.timestamp);
            if (itemTs !== null && targetTs - itemTs > MAX_AGE_MS) break;
        }

        const line = formatContextLine(item, currentUserId);
        if (!line) continue;

        lines.unshift(line);
        if (lines.length >= maxMessages) break;
    }

    return lines;
}

function getPendingReplyMessage(channelId: string): Partial<Message> | undefined {
    try {
        return PendingReplyStore?.getPendingReply?.(channelId)?.message;
    } catch {
        return undefined;
    }
}

function resolveReplyMessage(
    list: readonly Message[],
    channelId: string,
    target?: Message,
    explicitReplyId?: string
): Partial<Message> | undefined {
    const targetAny = target as (Message & {
        referenced_message?: Partial<Message> | null;
        messageReference?: { message_id?: string; } | null;
    }) | undefined;

    if (targetAny?.referenced_message) {
        return targetAny.referenced_message;
    }

    const replyId = explicitReplyId || targetAny?.messageReference?.message_id;
    if (replyId) {
        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i]?.id === replyId) return list[i];
        }

        try {
            const stored = MessageStore.getMessage(channelId, replyId);
            if (stored) return stored;
        } catch {
            // Ignore missing store lookup.
        }
    }

    if (!target) {
        return getPendingReplyMessage(channelId);
    }

    return undefined;
}

export function getRecentDialogueContext(
    channelId?: string,
    messageId?: string,
    opts?: { maxMessages?: number; replyToMessageId?: string; }
): DialogueContext {
    if (!channelId || !messageId) return { lines: [] };

    try {
        const list = MessageStore.getMessages(channelId)?._array ?? [];
        if (list.length === 0) return { lines: [] };

        let index = -1;
        for (let i = list.length - 1; i >= 0; i--) {
            if (list[i]?.id === messageId) {
                index = i;
                break;
            }
        }
        if (index < 0) return { lines: [] };

        const target = list[index];
        const targetTs = parseTimestampMs(target?.timestamp);
        const currentUserId = getCurrentUserId();
        const lines = collectContextLines(
            list,
            index - 1,
            targetTs,
            opts?.maxMessages ?? DEFAULT_CONTEXT_MESSAGES,
            currentUserId
        );
        const replyMsg = resolveReplyMessage(list, channelId, target, opts?.replyToMessageId);
        const replyLine = formatContextLine(replyMsg, currentUserId) ?? undefined;

        return { lines, replyLine };
    } catch {
        return { lines: [] };
    }
}

export function getLatestDialogueContext(
    channelId?: string,
    opts?: { maxMessages?: number; replyToMessageId?: string; }
): DialogueContext {
    if (!channelId) return { lines: [] };

    try {
        const list = MessageStore.getMessages(channelId)?._array ?? [];
        const currentUserId = getCurrentUserId();
        const replyMsg = resolveReplyMessage(list, channelId, undefined, opts?.replyToMessageId);
        const replyLine = formatContextLine(replyMsg, currentUserId) ?? undefined;

        if (list.length === 0) return { lines: [], replyLine };

        const lines = collectContextLines(
            list,
            list.length - 1,
            Date.now(),
            opts?.maxMessages ?? DEFAULT_CONTEXT_MESSAGES,
            currentUserId
        );

        return { lines, replyLine };
    } catch {
        return { lines: [] };
    }
}

export function getRecentContext(
    channelId?: string,
    messageId?: string,
    maxMessages = DEFAULT_CONTEXT_MESSAGES
): string[] {
    return getRecentDialogueContext(channelId, messageId, { maxMessages }).lines;
}

export function getLatestChannelContext(
    channelId?: string,
    maxMessages = DEFAULT_CONTEXT_MESSAGES
): string[] {
    return getLatestDialogueContext(channelId, { maxMessages }).lines;
}

export function getChannelDisplayInfo(channelId: string): { title: string; subtitle: string; } {
    try {
        const channel = ChannelStore.getChannel(channelId);
        if (!channel) {
            return { title: `Канал ${channelId.slice(-6)}`, subtitle: channelId };
        }

        if (channel.guild_id) {
            const guild = GuildStore.getGuild(channel.guild_id);
            return {
                title: channel.name ? `#${channel.name}` : `Канал ${channelId.slice(-6)}`,
                subtitle: guild?.name || "Сервер"
            };
        }

        if (channel.name) {
            return { title: channel.name, subtitle: "Групповой чат" };
        }

        const recipients = Array.isArray((channel as any).recipients)
            ? (channel as any).recipients as string[]
            : [];
        if (recipients.length === 1) {
            const user = UserStore.getUser(recipients[0]);
            const name = user?.globalName || user?.username;
            if (name) {
                return { title: `@${name}`, subtitle: "Личные сообщения" };
            }
        } else if (recipients.length > 1) {
            const names = recipients
                .slice(0, 3)
                .map(id => {
                    const u = UserStore.getUser(id);
                    return u?.globalName || u?.username || id.slice(-4);
                })
                .join(", ");
            return { title: names, subtitle: "Групповой чат" };
        }

        return { title: `Чат ${channelId.slice(-6)}`, subtitle: "Личные сообщения" };
    } catch {
        return { title: `Канал ${channelId.slice(-6)}`, subtitle: channelId };
    }
}
