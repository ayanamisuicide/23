/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { copyToClipboard } from "@utils/clipboard";
import definePlugin from "@utils/types";
import type { Message } from "@vencord/discord-types";
import { Menu, React, showToast, UserStore } from "@webpack/common";

import { clearModelsCache } from "./api";
import {
    handleChannelSelect,
    handleLoadMessagesSuccess,
    handleMessageCreate,
    handleMessageDelete,
    handleMessageUpdate,
    purgeChannelAutoTranslate,
    stopAutoTranslate,
    translateChannelHistory
} from "./autoTranslate";
import {
    clearTranslations,
    translateAndEditOwnMessage,
    translateMessage,
    translateTextWithChain
} from "./engine";
import { EditIcon, SparklesIcon, TranslateIcon } from "./icons";
import { extractMessageText, parseOutgoingMessage } from "./outgoing";
import {
    ensureChecksHydratedForKeys,
    flushTranslationCache,
    getConfiguredApiKeys,
    getDiscordMaxMessageLength,
    hydratePersistedTranslationCache,
    isChannelAutoTranslateEnabled,
    isChannelOutgoingEnabled,
    settings,
    toggleChannelAutoTranslate,
    toggleChannelOutgoing
} from "./settings";
import {
    GeminiChatBarButton,
    openOutgoingPreviewModal,
    TranslationAccessory
} from "./ui";

const messageCtxPatch: NavContextMenuPatchCallback = (children, { message }: { message: Message; }) => {
    const selection = document.getSelection()?.toString().trim();
    const extracted = extractMessageText(message);
    const content = selection || extracted.text;
    const group = findGroupChildrenByChildId("copy-text", children);
    if (!group) return;

    const items: React.ReactElement[] = [];

    if (content) {
        items.push(
            <Menu.MenuItem
                id="vc-gemini-translate"
                label={!selection && extracted.isEmbedOnly ? "Перевести Embed через Gemini" : "Перевести через Gemini"}
                icon={TranslateIcon}
                leadingAccessory={{ type: "icon", icon: TranslateIcon }}
                action={() => void translateMessage(message, { overrideText: selection || undefined, manual: true })}
            />
        );
    }

    const currentUserId = UserStore.getCurrentUser()?.id;
    if (currentUserId && message.author?.id === currentUserId && message.content?.trim()) {
        items.push(
            <Menu.MenuItem
                id="vc-gemini-translate-edit"
                label="Перевести и отредактировать"
                icon={EditIcon}
                leadingAccessory={{ type: "icon", icon: EditIcon }}
                action={() => void translateAndEditOwnMessage(message)}
            />
        );
    }

    if (message.channel_id) {
        const autoEnabled = isChannelAutoTranslateEnabled(message.channel_id);
        const outgoingEnabled = isChannelOutgoingEnabled(message.channel_id);

        items.push(
            <Menu.MenuItem
                id="vc-gemini-translate-history"
                label="Перевести последние сообщения"
                icon={SparklesIcon}
                leadingAccessory={{ type: "icon", icon: SparklesIcon }}
                action={() => {
                    if (getConfiguredApiKeys().length === 0) {
                        showToast({ text: "Укажите Gemini API Key в настройках плагина.", variant: "critical" });
                        return;
                    }
                    const queued = translateChannelHistory(message.channel_id, undefined, { force: true });
                    if (queued === 0) {
                        showToast({ text: "Нет новых сообщений для перевода", variant: "default" });
                    }
                }}
            />,
            <Menu.MenuItem
                id="vc-gemini-auto-translate-toggle"
                label={autoEnabled ? "Выключить автоперевод чата" : "Автоперевод этого чата"}
                icon={SparklesIcon}
                leadingAccessory={{ type: "icon", icon: SparklesIcon }}
                action={() => {
                    const nowEnabled = toggleChannelAutoTranslate(message.channel_id);
                    if (nowEnabled) {
                        const queued = settings.store.autoTranslateHistory
                            ? translateChannelHistory(message.channel_id)
                            : 0;
                        if (queued === 0) {
                            showToast({ text: "Автоперевод включён для этого чата", variant: "success" });
                        }
                    } else {
                        purgeChannelAutoTranslate(message.channel_id);
                        showToast({ text: "Автоперевод выключен для этого чата", variant: "default" });
                    }
                }}
            />,
            <Menu.MenuItem
                id="vc-gemini-outgoing-toggle"
                label={outgoingEnabled ? "Отключить перевод моих сообщений" : "Переводить мои сообщения здесь"}
                icon={TranslateIcon}
                leadingAccessory={{ type: "icon", icon: TranslateIcon }}
                action={() => {
                    const nowEnabled = toggleChannelOutgoing(message.channel_id);
                    showToast({
                        text: nowEnabled
                            ? "Перевод исходящих включён для этого чата"
                            : "Перевод исходящих выключен для этого чата",
                        variant: nowEnabled ? "success" : "default"
                    });
                }}
            />
        );
    }

    if (items.length > 0) {
        group.splice(group.findIndex(c => c?.props?.id === "copy-text") + 1, 0, ...items);
    }
};

export default definePlugin({
    name: "GeminiTranslate",
    description: "Перевод входящих и исходящих сообщений с контекстом, глоссарием, автопереводом чатов и ротацией моделей через Gemini API",
    authors: [{ name: "ayanami", id: 0n }],
    settings,
    contextMenus: {
        message: messageCtxPatch
    },

    chatBarButton: {
        icon: TranslateIcon,
        render: GeminiChatBarButton
    },

    renderMessageAccessory: props =>
        !props.isMessageSnapshot
            ? <TranslationAccessory message={props.message} />
            : null,

    messagePopoverButton: {
        icon: TranslateIcon,
        render(message: Message) {
            const extracted = extractMessageText(message);
            if (!extracted.text) return null;

            return {
                label: extracted.isEmbedOnly ? "Перевести Embed через Gemini" : "Перевести через Gemini",
                icon: TranslateIcon,
                onClick: () => void translateMessage(message, { manual: true })
            };
        }
    },

    flux: {
        MESSAGE_CREATE: handleMessageCreate,
        MESSAGE_UPDATE: handleMessageUpdate,
        MESSAGE_DELETE: handleMessageDelete,
        CHANNEL_SELECT: handleChannelSelect,
        LOAD_MESSAGES_SUCCESS: handleLoadMessagesSuccess
    },

    async onBeforeMessageSend(channelId, messageObj, extra) {
        if (!messageObj.content) return;

        const parsed = parseOutgoingMessage(messageObj.content, {
            channelEnabled: isChannelOutgoingEnabled(channelId),
            prefixEnabled: Boolean(settings.store.outgoingPrefixEnabled),
            outgoingLang: settings.store.outgoingLanguage || "English"
        });

        if (parsed.action === "passthrough") return;

        if (parsed.action === "raw") {
            messageObj.content = parsed.text;
            return;
        }

        const replyToMessageId = (extra as {
            replyOptions?: { messageReference?: { message_id?: string; }; };
        } | undefined)?.replyOptions?.messageReference?.message_id;

        if (getConfiguredApiKeys().length === 0) {
            void copyToClipboard(parsed.text);
            showToast({
                text: "Укажите Gemini API Key в настройках плагина (оригинал скопирован в буфер).",
                variant: "critical"
            });
            return { cancel: true };
        }

        if (settings.store.outgoingConfirm) {
            const preview = await openOutgoingPreviewModal(
                channelId,
                parsed.text,
                parsed.targetLang,
                replyToMessageId
            );
            if (preview.action === "send") {
                messageObj.content = preview.text;
                return;
            }
            return { cancel: true };
        }

        showToast({ text: `Перевожу → ${parsed.targetLang}...`, variant: "default" });
        const res = await translateTextWithChain(parsed.text, {
            channelId,
            replyToMessageId,
            explicitTargetLang: parsed.targetLang,
            disableTwoWay: true,
            isOutgoing: true
        });

        if (!res.ok) {
            void copyToClipboard(parsed.text);
            showToast({
                text: `${res.error} (оригинал скопирован в буфер)`,
                variant: "critical"
            });
            return { cancel: true };
        }

        const maxLen = getDiscordMaxMessageLength();
        if (res.text.length > maxLen) {
            showToast({
                text: `Перевод длиннее лимита Discord (${res.text.length}/${maxLen}) — открываю предпросмотр`,
                variant: "default"
            });
            const preview = await openOutgoingPreviewModal(
                channelId,
                parsed.text,
                parsed.targetLang,
                replyToMessageId,
                res
            );
            if (preview.action === "send") {
                messageObj.content = preview.text;
                return;
            }
            return { cancel: true };
        }

        messageObj.content = res.text;
    },

    start() {
        hydratePersistedTranslationCache();
        const keys = getConfiguredApiKeys();
        if (keys.length > 0) {
            ensureChecksHydratedForKeys(keys);
        }
    },

    stop() {
        flushTranslationCache();
        stopAutoTranslate();
        clearTranslations();
        clearModelsCache();
    }
});
