/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import "./styles.css";

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import { findGroupChildrenByChildId, NavContextMenuPatchCallback } from "@api/ContextMenu";
import { Button } from "@components/Button";
import definePlugin, { IconComponent } from "@utils/types";
import { Message, RenderModalProps } from "@vencord/discord-types";
import {
    Menu,
    MessageActions,
    Modal,
    openModal,
    Parser,
    React,
    showToast,
    useEffect,
    UserStore,
    useState
} from "@webpack/common";

import {
    clearModelsCache,
    fetchAvailableModels,
    GeminiApiError,
    getCachedModels,
    getModelCooldownRemainingMs,
    sortModelIdsByPower,
    translateText
} from "./api";
import { parseOutgoingMessage } from "./outgoing";
import {
    ensureChecksHydrated,
    getPersistedNoQuotaModels,
    getPersistedWorkingChain,
    incrementDailyUsage,
    isChannelOutgoingEnabled,
    markModelDailyExhausted,
    persistModelOutcome,
    settings,
    toggleChannelOutgoing
} from "./settings";

interface TranslationEntry {
    status: "loading" | "done" | "error";
    text: string;
    model?: string;
    usedFallback?: boolean;
    sourceText?: string;
}

type ChainTranslateResult =
    | { ok: true; text: string; model: string; usedFallback?: boolean; }
    | { ok: false; error: string; model?: string; cancelled?: boolean; };

type PreviewModalResult =
    | { action: "send"; text: string; }
    | { action: "cancel"; };

const PREVIEW_LANGUAGES = [
    { value: "English", label: "EN" },
    { value: "Русский", label: "RU" },
    { value: "Українська", label: "UK" },
    { value: "Deutsch", label: "DE" },
    { value: "Español", label: "ES" },
    { value: "日本語", label: "JP" }
] as const;

const MAX_CACHED_TRANSLATIONS = 200;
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

function setTranslation(messageId: string, entry: TranslationEntry) {
    translations.delete(messageId);
    translations.set(messageId, entry);

    while (translations.size > MAX_CACHED_TRANSLATIONS) {
        const oldestKey = translations.keys().next().value;
        if (!oldestKey) break;
        translations.delete(oldestKey);
        notify(oldestKey);
    }

    notify(messageId);
}

function dismissTranslation(messageId: string) {
    requestSeq.set(messageId, (requestSeq.get(messageId) ?? 0) + 1);
    loadingIds.delete(messageId);
    translations.delete(messageId);
    notify(messageId);
}

function subscribeTranslation(messageId: string, cb: () => void) {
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

function getMessageContent(message: Message): string {
    return message.content
        || message.messageSnapshots?.[0]?.message.content
        || message.embeds?.find(embed => embed.type === "auto_moderation_message")?.rawDescription
        || "";
}

async function tryCandidateChain(
    apiKey: string,
    targetLanguage: string,
    text: string,
    candidates: string[],
    firstTriedModel: string,
    onProgress?: (statusText: string, model?: string) => void,
    isCancelled?: () => boolean
): Promise<{
    result?: ChainTranslateResult;
    lastError?: GeminiApiError;
}> {
    let consecutiveNetworkErrors = 0;
    let lastError: GeminiApiError | undefined;

    for (let i = 0; i < candidates.length; i++) {
        if (isCancelled?.()) return { result: { ok: false, error: "Отменено", cancelled: true } };

        const candidate = candidates[i];
        onProgress?.(
            i === 0 && candidate === firstTriedModel
                ? "Перевожу..."
                : `Переключаюсь на ${candidate}...`,
            candidate
        );

        const res = await translateText(apiKey, candidate, targetLanguage, text);
        if (isCancelled?.()) return { result: { ok: false, error: "Отменено", cancelled: true } };

        if (res.ok) {
            persistModelOutcome(apiKey, candidate, "ok");
            incrementDailyUsage(apiKey, candidate);
            return {
                result: {
                    ok: true,
                    text: res.text,
                    model: candidate,
                    usedFallback: candidate !== firstTriedModel
                }
            };
        }

        lastError = res.error;
        if (res.error.kind === "no_quota") {
            persistModelOutcome(apiKey, candidate, "no_quota");
        } else if (res.error.kind === "rate_limited" && res.error.isDailyLimit) {
            markModelDailyExhausted(apiKey, candidate);
        }

        if (res.error.kind === "auth") {
            return {
                result: { ok: false, error: res.error.message, model: candidate },
                lastError
            };
        }

        if (res.error.kind === "network") {
            consecutiveNetworkErrors++;
            if (consecutiveNetworkErrors >= 2) {
                return {
                    result: { ok: false, error: `Ошибка сети: ${res.error.message}`, model: candidate },
                    lastError
                };
            }
        } else {
            consecutiveNetworkErrors = 0;
        }
    }

    return { lastError };
}

async function runAutoChain(
    apiKey: string,
    targetLanguage: string,
    text: string,
    onProgress?: (statusText: string, model?: string) => void,
    isCancelled?: () => boolean
): Promise<ChainTranslateResult> {
    ensureChecksHydrated(apiKey);

    let candidates = getPersistedWorkingChain(apiKey);
    if (candidates.length === 0) {
        if (!getCachedModels(apiKey)) {
            onProgress?.("Загружаю список моделей...");
        }

        const catalog = await fetchAvailableModels(apiKey);
        if (isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

        const noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
        candidates = sortModelIdsByPower(catalog.map(m => m.id)).filter(id => !noQuotaSet.has(id));
    }

    if (candidates.length === 0) {
        return {
            ok: false,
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

    if (toTry.length > 0) {
        const attempt = await tryCandidateChain(
            apiKey,
            targetLanguage,
            text,
            toTry,
            toTry[0],
            onProgress,
            isCancelled
        );
        if (attempt.result) return attempt.result;

        // If persisted working models all failed, try remaining unchecked catalog models once
        const triedSet = new Set(toTry);
        const noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
        const catalog = await fetchAvailableModels(apiKey).catch(() => []);
        if (isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

        const extraCandidates = sortModelIdsByPower(catalog.map(m => m.id)).filter(id =>
            !triedSet.has(id)
            && !noQuotaSet.has(id)
            && getModelCooldownRemainingMs(apiKey, id) === 0
        );

        if (extraCandidates.length > 0) {
            const extraAttempt = await tryCandidateChain(
                apiKey,
                targetLanguage,
                text,
                extraCandidates,
                toTry[0],
                onProgress,
                isCancelled
            );
            if (extraAttempt.result) return extraAttempt.result;

            const finalError = extraAttempt.lastError ?? attempt.lastError;
            return {
                ok: false,
                error: finalError
                    ? `Не удалось перевести ни одной моделью. Последняя ошибка: ${finalError.message}`
                    : "Не удалось перевести сообщение."
            };
        }

        return {
            ok: false,
            error: attempt.lastError
                ? `Не удалось перевести ни одной моделью. Последняя ошибка: ${attempt.lastError.message}`
                : "Не удалось перевести сообщение."
        };
    }

    return {
        ok: false,
        error: "Для всех моделей в цепочке квота исчерпана (limit: 0). Нажмите «Найти рабочие» в настройках."
    };
}

async function translateWithConfiguredChain(
    text: string,
    targetLanguage: string,
    opts?: {
        onProgress?: (statusText: string, model?: string) => void;
        isCancelled?: () => boolean;
    }
): Promise<ChainTranslateResult> {
    const trimmed = text.trim();
    if (!trimmed) return { ok: false, error: "Пустой текст" };

    const apiKey = settings.store.apiKey.trim();
    if (!apiKey) {
        return { ok: false, error: "Укажите Gemini API Key в настройках плагина." };
    }

    try {
        if (settings.store.autoChain) {
            return await runAutoChain(apiKey, targetLanguage, trimmed, opts?.onProgress, opts?.isCancelled);
        }

        const model = settings.store.model.trim();
        if (!model) {
            return { ok: false, error: "Выберите модель Gemini в настройках плагина." };
        }

        const fallbackModel = settings.store.fallbackModel.trim();
        opts?.onProgress?.("Перевожу...", model);

        const primary = await translateText(apiKey, model, targetLanguage, trimmed);
        if (opts?.isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

        if (primary.ok) {
            persistModelOutcome(apiKey, model, "ok");
            incrementDailyUsage(apiKey, model);
            return { ok: true, text: primary.text, model };
        }

        if (primary.error.kind === "no_quota") {
            persistModelOutcome(apiKey, model, "no_quota");
        } else if (primary.error.kind === "rate_limited" && primary.error.isDailyLimit) {
            markModelDailyExhausted(apiKey, model);
        }

        const shouldFallback = (
            primary.error.kind === "no_quota"
            || primary.error.kind === "rate_limited"
            || primary.error.kind === "overloaded"
        ) && Boolean(fallbackModel) && fallbackModel !== model;

        if (shouldFallback) {
            const fallbackReason = primary.error.kind === "overloaded"
                ? `${model} перегружена`
                : `Нет квоты у ${model}`;

            opts?.onProgress?.(`${fallbackReason}, пробую ${fallbackModel}...`, fallbackModel);

            const secondary = await translateText(apiKey, fallbackModel, targetLanguage, trimmed);
            if (opts?.isCancelled?.()) return { ok: false, error: "Отменено", cancelled: true };

            if (secondary.ok) {
                persistModelOutcome(apiKey, fallbackModel, "ok");
                incrementDailyUsage(apiKey, fallbackModel);
                return { ok: true, text: secondary.text, model: fallbackModel, usedFallback: true };
            }

            if (secondary.error.kind === "no_quota") {
                persistModelOutcome(apiKey, fallbackModel, "no_quota");
            } else if (secondary.error.kind === "rate_limited" && secondary.error.isDailyLimit) {
                markModelDailyExhausted(apiKey, fallbackModel);
            }

            return {
                ok: false,
                error: `${primary.error.message}\nЗапасная модель (${fallbackModel}): ${secondary.error.message}`,
                model: fallbackModel
            };
        }

        return { ok: false, error: primary.error.message, model };
    } catch (err) {
        return {
            ok: false,
            error: `Ошибка API: ${err instanceof Error ? err.message : String(err)}`
        };
    }
}

async function translateMessage(messageId: string, text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (!settings.store.apiKey.trim()) {
        setTranslation(messageId, {
            status: "error",
            text: "Укажите Gemini API Key в настройках плагина.",
            sourceText: trimmed
        });
        return;
    }

    if (loadingIds.has(messageId)) return;

    loadingIds.add(messageId);
    const reqId = (requestSeq.get(messageId) ?? 0) + 1;
    requestSeq.set(messageId, reqId);

    const targetLanguage = settings.store.targetLanguage.trim() || "русский";

    try {
        const res = await translateWithConfiguredChain(trimmed, targetLanguage, {
            onProgress: (statusText, model) => {
                setTranslation(messageId, {
                    status: "loading",
                    text: statusText,
                    model
                });
            },
            isCancelled: () => requestSeq.get(messageId) !== reqId
        });

        if ((!res.ok && res.cancelled) || requestSeq.get(messageId) !== reqId) return;

        if (res.ok) {
            setTranslation(messageId, {
                status: "done",
                text: res.text,
                model: res.model,
                usedFallback: res.usedFallback,
                sourceText: trimmed
            });
        } else {
            setTranslation(messageId, {
                status: "error",
                text: res.error,
                model: res.model,
                sourceText: trimmed
            });
        }
    } finally {
        loadingIds.delete(messageId);
    }
}

async function translateAndEditOwnMessage(message: Message) {
    const content = message.content?.trim();
    if (!content) return;

    const targetLanguage = settings.store.outgoingLanguage.trim() || "английский";
    showToast({ text: "Перевожу сообщение для редактирования...", variant: "default" });

    const res = await translateWithConfiguredChain(content, targetLanguage);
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

function OutgoingPreviewModal({
    rootProps,
    originalText,
    initialTargetLang,
    onDone
}: {
    rootProps: RenderModalProps;
    originalText: string;
    initialTargetLang: string;
    onDone: (result: PreviewModalResult) => void;
}) {
    const [targetLang, setTargetLang] = useState(initialTargetLang);
    const [retryTick, setRetryTick] = useState(0);
    const [loading, setLoading] = useState(true);
    const [statusText, setStatusText] = useState("Перевожу...");
    const [translated, setTranslated] = useState("");
    const [usedModel, setUsedModel] = useState("");
    const [error, setError] = useState("");

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        setStatusText("Перевожу...");

        void translateWithConfiguredChain(originalText, targetLang, {
            onProgress: msg => {
                if (!cancelled) setStatusText(msg);
            },
            isCancelled: () => cancelled
        }).then(res => {
            if (cancelled) return;
            setLoading(false);

            if (res.ok) {
                setTranslated(res.text);
                setUsedModel(res.model);
            } else {
                setError(res.error);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [originalText, targetLang, retryTick]);

    const finish = (result: PreviewModalResult) => {
        onDone(result);
        rootProps.onClose();
    };

    return (
        <Modal
            {...rootProps}
            title={`Предпросмотр перевода (${targetLang}${usedModel ? ` · ${usedModel}` : ""})`}
        >
            <div className="vc-gemini-preview-wrap">
                <div className="vc-gemini-preview-card">
                    {loading ? (
                        <span className="vc-gemini-translate-loading">{statusText}</span>
                    ) : error ? (
                        <span className="vc-gemini-translate-error">{error}</span>
                    ) : (
                        <div>{Parser.parse(translated)}</div>
                    )}

                    <div className="vc-gemini-preview-original">
                        Оригинал: {originalText}
                    </div>
                </div>

                <div className="vc-gemini-preview-langs">
                    {PREVIEW_LANGUAGES.map(lang => (
                        <Button
                            key={lang.value}
                            size="xs"
                            variant={targetLang.toLowerCase() === lang.value.toLowerCase() ? "primary" : "secondary"}
                            disabled={loading}
                            onClick={() => setTargetLang(lang.value)}
                        >
                            {lang.label}
                        </Button>
                    ))}
                </div>

                <div className="vc-gemini-preview-actions">
                    <Button
                        variant="primary"
                        disabled={loading || Boolean(error) || !translated}
                        onClick={() => finish({ action: "send", text: translated })}
                    >
                        Отправить перевод
                    </Button>
                    <Button
                        variant="secondary"
                        disabled={loading}
                        onClick={() => setRetryTick(n => n + 1)}
                    >
                        Перегенерировать
                    </Button>
                    <Button
                        variant="secondary"
                        onClick={() => finish({ action: "send", text: originalText })}
                    >
                        Отправить оригинал
                    </Button>
                    <Button
                        variant="dangerSecondary"
                        onClick={() => finish({ action: "cancel" })}
                    >
                        Отмена
                    </Button>
                </div>
            </div>
        </Modal>
    );
}

function openOutgoingPreviewModal(originalText: string, initialTargetLang: string): Promise<PreviewModalResult> {
    return new Promise(resolve => {
        let settled = false;
        const resolveOnce = (result: PreviewModalResult) => {
            if (settled) return;
            settled = true;
            resolve(result);
        };

        openModal(props => (
            <OutgoingPreviewModal
                rootProps={{
                    ...props,
                    onClose: () => {
                        resolveOnce({ action: "cancel" });
                        props.onClose();
                    }
                }}
                originalText={originalText}
                initialTargetLang={initialTargetLang}
                onDone={resolveOnce}
            />
        ));
    });
}

const TranslateIcon: IconComponent = ({ height = 20, width = 20, className }) => {
    return (
        <svg width={width} height={height} viewBox="0 0 24 24" fill="currentColor" className={className}>
            <path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" />
        </svg>
    );
};

const GeminiChatBarButton: ChatBarButtonFactory = ({ channel, isMainChat }) => {
    const { outgoingChannels, outgoingLanguage, outgoingConfirm } = settings.use([
        "outgoingChannels",
        "outgoingLanguage",
        "outgoingConfirm"
    ]);

    if (!isMainChat || !channel?.id) return null;

    const enabled = (outgoingChannels ?? []).includes(channel.id);
    const target = outgoingLanguage.trim() || "английский";
    const tooltip = enabled
        ? `Перевод исходящих в ${target} ВКЛ (ПКМ: предпросмотр ${outgoingConfirm ? "ВКЛ" : "ВЫКЛ"})`
        : `Перевод исходящих в этом чате ВЫКЛ (ЛКМ: включить, ПКМ: предпросмотр ${outgoingConfirm ? "ВКЛ" : "ВЫКЛ"})`;

    return (
        <ChatBarButton
            tooltip={tooltip}
            onClick={() => {
                const nowEnabled = toggleChannelOutgoing(channel.id);
                showToast({
                    text: nowEnabled
                        ? `Перевод исходящих включён (${target})`
                        : "Перевод исходящих выключен",
                    variant: nowEnabled ? "success" : "default"
                });
            }}
            onContextMenu={e => {
                e.preventDefault();
                const next = !settings.store.outgoingConfirm;
                settings.store.outgoingConfirm = next;
                showToast({
                    text: next
                        ? "Предпросмотр перед отправкой включён"
                        : "Предпросмотр перед отправкой выключен",
                    variant: "default"
                });
            }}
        >
            <TranslateIcon className={enabled ? "vc-gemini-chat-btn-active" : undefined} />
        </ChatBarButton>
    );
};

function TranslationAccessory({ message }: { message: Message; }) {
    const [, forceUpdate] = useState(0);

    useEffect(() => {
        if ((message as any).vencordEmbeddedBy) return;
        return subscribeTranslation(message.id, () => forceUpdate(n => n + 1));
    }, [message.id]);

    if ((message as any).vencordEmbeddedBy) return null;

    const entry = translations.get(message.id);
    if (!entry) return null;

    const bodyClass = entry.status === "loading"
        ? "vc-gemini-translate-body vc-gemini-translate-loading"
        : entry.status === "error"
            ? "vc-gemini-translate-body vc-gemini-translate-error"
            : "vc-gemini-translate-body";

    return (
        <div className="vc-gemini-translate-box">
            <div className="vc-gemini-translate-header">
                <span>
                    Gemini перевод{entry.model ? ` · ${entry.model}` : ""}{entry.usedFallback ? " (fallback)" : ""}
                </span>
                <div className="vc-gemini-translate-controls">
                    {entry.status === "error" && entry.sourceText && (
                        <button
                            type="button"
                            className="vc-gemini-translate-close"
                            title="Повторить перевод"
                            aria-label="Повторить перевод"
                            onClick={() => void translateMessage(message.id, entry.sourceText!)}
                        >
                            ↻
                        </button>
                    )}
                    <button
                        type="button"
                        className="vc-gemini-translate-close"
                        title="Скрыть перевод"
                        aria-label="Скрыть перевод"
                        onClick={() => dismissTranslation(message.id)}
                    >
                        ✕
                    </button>
                </div>
            </div>
            <div className={bodyClass}>
                {entry.status === "done" ? Parser.parse(entry.text) : entry.text}
            </div>
        </div>
    );
}

const messageCtxPatch: NavContextMenuPatchCallback = (children, { message }: { message: Message; }) => {
    const content = document.getSelection()?.toString().trim() || getMessageContent(message);
    const group = findGroupChildrenByChildId("copy-text", children);
    if (!group) return;

    const items: React.ReactElement[] = [];
    if (content) {
        items.push(
            <Menu.MenuItem
                id="vc-gemini-translate"
                label="Перевести через Gemini"
                icon={TranslateIcon}
                leadingAccessory={{ type: "icon", icon: TranslateIcon }}
                action={() => void translateMessage(message.id, content)}
            />
        );
    }

    const currentUserId = UserStore.getCurrentUser()?.id;
    if (currentUserId && message.author?.id === currentUserId && message.content?.trim()) {
        items.push(
            <Menu.MenuItem
                id="vc-gemini-translate-edit"
                label="Перевести и отредактировать"
                icon={TranslateIcon}
                leadingAccessory={{ type: "icon", icon: TranslateIcon }}
                action={() => void translateAndEditOwnMessage(message)}
            />
        );
    }

    if (message.channel_id) {
        const outgoingEnabled = isChannelOutgoingEnabled(message.channel_id);
        items.push(
            <Menu.MenuItem
                id="vc-gemini-outgoing-toggle"
                label={outgoingEnabled ? "Отключить перевод моих сообщений" : "Переводить мои сообщения в этом чате"}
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
    description: "Перевод входящих и исходящих сообщений с сохранением сленга и контекста через Gemini API",
    authors: [{ name: "Custom", id: 0n }],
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
            const content = getMessageContent(message);
            if (!content) return null;

            return {
                label: "Перевести через Gemini",
                icon: TranslateIcon,
                onClick: () => void translateMessage(message.id, content)
            };
        }
    },

    async onBeforeMessageSend(channelId, messageObj) {
        if (!messageObj.content) return;

        const parsed = parseOutgoingMessage(messageObj.content, {
            channelEnabled: isChannelOutgoingEnabled(channelId),
            prefixEnabled: settings.store.outgoingPrefixEnabled,
            outgoingLang: settings.store.outgoingLanguage
        });

        if (parsed.action === "passthrough") return;

        if (parsed.action === "raw") {
            messageObj.content = parsed.text;
            return;
        }

        if (!settings.store.apiKey.trim()) {
            showToast({
                text: "Укажите Gemini API Key в настройках плагина.",
                variant: "critical"
            });
            return { cancel: true };
        }

        if (settings.store.outgoingConfirm) {
            const preview = await openOutgoingPreviewModal(parsed.text, parsed.targetLang);
            if (preview.action === "send") {
                messageObj.content = preview.text;
                return;
            }
            return { cancel: true };
        }

        showToast({ text: "Перевожу сообщение...", variant: "default" });
        const res = await translateWithConfiguredChain(parsed.text, parsed.targetLang);
        if (!res.ok) {
            showToast({ text: res.error, variant: "critical" });
            return { cancel: true };
        }

        messageObj.content = res.text;
    },

    start() {
        if (settings.store.apiKey) {
            ensureChecksHydrated(settings.store.apiKey);
        }
    },

    stop() {
        translations.clear();
        loadingIds.clear();
        requestSeq.clear();
        listeners.clear();
        clearModelsCache();
    }
});
