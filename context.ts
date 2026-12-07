/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Message } from "@vencord/discord-types";
import { ChannelStore, GuildStore, MessageStore, UserStore } from "@webpack/common";

import { extractMessageText } from "./outgoing";

const MAX_CONTEXT_LOOKBACK = 6;
const MAX_LINE_CHARS = 180;
const MAX_AGE_MS = 15 * 60 * 1000;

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

function collectContextLines(
    list: readonly Message[],
    startIndex: number,
    targetTs: number | null,
    maxMessages: number
): string[] {
    const lines: string[] = [];

    for (let i = startIndex; i >= Math.max(0, startIndex - MAX_CONTEXT_LOOKBACK + 1); i--) {
        const item = list[i];
        if (!item) continue;

        if (targetTs !== null) {
            const itemTs = parseTimestampMs(item.timestamp);
            if (itemTs !== null && targetTs - itemTs > MAX_AGE_MS) break;
        }

        const { text } = extractMessageText(item);
        if (!text) continue;

        const compact = text.replace(/\s+/g, " ").trim();
        const clipped = compact.length > MAX_LINE_CHARS
            ? `${compact.slice(0, MAX_LINE_CHARS)}…`
            : compact;
        const author = item.author?.globalName || item.author?.username || "User";

        lines.unshift(`${author}: ${clipped}`);
        if (lines.length >= maxMessages) break;
    }

    return lines;
}

export function getRecentContext(channelId?: string, messageId?: string, maxMessages = 3): string[] {
    if (!channelId || !messageId) return [];

    try {
        const list = MessageStore.getMessages(channelId)?._array ?? [];
        if (list.length === 0) return [];

        const index = list.findIndex(item => item?.id === messageId);
        if (index <= 0) return [];

        const targetTs = parseTimestampMs(list[index]?.timestamp);
        return collectContextLines(list, index - 1, targetTs, maxMessages);
    } catch {
        return [];
    }
}

export function getLatestChannelContext(channelId?: string, maxMessages = 3): string[] {
    if (!channelId) return [];

    try {
        const list = MessageStore.getMessages(channelId)?._array ?? [];
        if (list.length === 0) return [];

        return collectContextLines(list, list.length - 1, Date.now(), maxMessages);
    } catch {
        return [];
    }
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
