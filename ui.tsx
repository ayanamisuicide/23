/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { ChatBarButton, ChatBarButtonFactory } from "@api/ChatButtons";
import { Button } from "@components/Button";
import { Switch } from "@components/Switch";
import { copyToClipboard } from "@utils/clipboard";
import type { Message, RenderModalProps } from "@vencord/discord-types";
import {
    Modal,
    openModal,
    Parser,
    Popout,
    React,
    showToast,
    useEffect,
    useMemo,
    useRef,
    useState
} from "@webpack/common";

import { purgeChannelAutoTranslate, translateChannelHistory } from "./autoTranslate";
import { getChannelDisplayInfo, getLatestDialogueContext } from "./context";
import {
    dismissTranslation,
    getTranslation,
    subscribeTranslation,
    translateMessage,
    translateTextWithChain
} from "./engine";
import {
    CheckIcon,
    CloseIcon,
    CopyIcon,
    GlobeIcon,
    RefreshIcon,
    SendIcon,
    SparklesIcon,
    TranslateIcon
} from "./icons";
import { SHORT_LANGUAGES } from "./prompt";
import {
    settings,
    toggleChannelAutoTranslate,
    toggleChannelOutgoing
} from "./settings";

export type PreviewModalResult =
    | { action: "send"; text: string; }
    | { action: "cancel"; };

export function TranslationAccessory({ message }: { message: Message; }) {
    const [, forceUpdate] = useState(0);
    const [copied, setCopied] = useState(false);
    const [langPickerOpen, setLangPickerOpen] = useState(false);
    const { showModelTag } = settings.use(["showModelTag"]);

    useEffect(() => {
        if ((message as any).vencordEmbeddedBy) return;
        return subscribeTranslation(message.id, () => forceUpdate(n => n + 1));
    }, [message.id]);

    useEffect(() => {
        if (!copied) return;
        const timer = setTimeout(() => setCopied(false), 1500);
        return () => clearTimeout(timer);
    }, [copied]);

    if ((message as any).vencordEmbeddedBy) return null;

    const entry = getTranslation(message.id);
    if (!entry) return null;

    const isLoading = entry.status === "loading";
    const isError = entry.status === "error";
    const isDone = entry.status === "done";

    const latencyLabel = entry.cached
        ? "кеш"
        : typeof entry.latencyMs === "number" && entry.latencyMs > 0
            ? `${(entry.latencyMs / 1000).toFixed(1)}с`
            : "";

    async function handleCopy() {
        if (!isDone || !entry?.text) return;
        await copyToClipboard(entry.text);
        setCopied(true);
    }

    function handleRetranslate(lang?: string) {
        setLangPickerOpen(false);
        void translateMessage(message, {
            overrideText: entry?.sourceText,
            explicitTargetLang: lang,
            bypassCache: !lang
        });
    }

    return (
        <div className={`vc-gt-card-msg${isError ? " vc-gt-card-msg-error" : ""}`}>
            <div className="vc-gt-msg-header">
                <div className="vc-gt-msg-meta">
                    <span className="vc-gt-msg-brand">
                        <SparklesIcon width={13} height={13} />
                        <span>Gemini</span>
                    </span>

                    {showModelTag && entry.targetLang && (
                        <span className="vc-gt-msg-badge vc-gt-msg-badge-lang">
                            {entry.targetLang}
                        </span>
                    )}

                    {showModelTag && entry.model && (
                        <span className="vc-gt-msg-badge">
                            {entry.model}
                            {entry.usedFallback ? " · fallback" : ""}
                            {latencyLabel ? ` · ${latencyLabel}` : ""}
                        </span>
                    )}
                </div>

                <div className="vc-gt-msg-actions">
                    {isDone && (
                        <>
                            <button
                                type="button"
                                className={`vc-gt-icon-btn${langPickerOpen ? " vc-gt-icon-btn-active" : ""}`}
                                title="Перевести на другой язык"
                                onClick={() => setLangPickerOpen(v => !v)}
                            >
                                <GlobeIcon width={14} height={14} />
                            </button>
                            <button
                                type="button"
                                className={`vc-gt-icon-btn${copied ? " vc-gt-icon-btn-ok" : ""}`}
                                title={copied ? "Скопировано" : "Скопировать перевод"}
                                onClick={() => void handleCopy()}
                            >
                                {copied ? <CheckIcon width={14} height={14} /> : <CopyIcon width={14} height={14} />}
                            </button>
                            <button
                                type="button"
                                className="vc-gt-icon-btn"
                                title="Перевести заново"
                                onClick={() => handleRetranslate()}
                            >
                                <RefreshIcon width={14} height={14} />
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        className="vc-gt-icon-btn"
                        title="Скрыть перевод"
                        onClick={() => dismissTranslation(message.id)}
                    >
                        <CloseIcon width={14} height={14} />
                    </button>
                </div>
            </div>

            {langPickerOpen && isDone && (
                <div className="vc-gt-msg-lang-bar">
                    {SHORT_LANGUAGES.map(lang => {
                        const active = (entry.targetLang ?? "").trim().toLowerCase() === lang.value.toLowerCase();
                        return (
                            <button
                                key={lang.value}
                                type="button"
                                className={`vc-gt-msg-lang-pill${active ? " vc-gt-msg-lang-pill-active" : ""}`}
                                onClick={() => handleRetranslate(lang.value)}
                            >
                                {lang.label}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="vc-gt-msg-body">
                {isLoading ? (
                    <div className="vc-gt-msg-loading">
                        <span className="vc-gt-spinner" />
                        <span>{entry.text}</span>
                    </div>
                ) : isError ? (
                    <div className="vc-gt-msg-error-row">
                        <span className="vc-gt-msg-error-text">{entry.text}</span>
                        {entry.sourceText && (
                            <button
                                type="button"
                                className="vc-gt-retry-pill"
                                onClick={() => handleRetranslate()}
                            >
                                <RefreshIcon width={12} height={12} />
                                <span>Повторить</span>
                            </button>
                        )}
                    </div>
                ) : (
                    Parser.parse(entry.text)
                )}
            </div>
        </div>
    );
}

function OutgoingPreviewModal({
    rootProps,
    channelId,
    originalText,
    initialTargetLang,
    replyToMessageId,
    onDone
}: {
    rootProps: RenderModalProps;
    channelId: string;
    originalText: string;
    initialTargetLang: string;
    replyToMessageId?: string;
    onDone: (result: PreviewModalResult) => void;
}) {
    const [targetLang, setTargetLang] = useState(initialTargetLang);
    const [retryTick, setRetryTick] = useState(0);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [statusText, setStatusText] = useState("Перевожу сообщение...");
    const [draft, setDraft] = useState("");
    const [usedModel, setUsedModel] = useState("");
    const [latencyMs, setLatencyMs] = useState<number | null>(null);
    const [wasCached, setWasCached] = useState(false);
    const [error, setError] = useState("");
    const submittedRef = useRef(false);

    const dialogueSnapshot = useMemo(
        () => settings.store.contextEnabled
            ? getLatestDialogueContext(channelId, { replyToMessageId })
            : { lines: [] },
        [channelId, replyToMessageId]
    );

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError("");
        setStatusText("Перевожу сообщение...");

        void translateTextWithChain(originalText, {
            channelId,
            replyToMessageId,
            dialogue: dialogueSnapshot,
            explicitTargetLang: targetLang,
            disableTwoWay: true,
            bypassCache: retryTick > 0,
            isOutgoing: true,
            onProgress: msg => {
                if (!cancelled) setStatusText(msg);
            },
            isCancelled: () => cancelled
        }).then(res => {
            if (cancelled) return;
            setLoading(false);

            if (res.ok) {
                setDraft(res.text);
                setUsedModel(res.model);
                setLatencyMs(res.latencyMs);
                setWasCached(Boolean(res.cached));
            } else {
                setError(res.error);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [channelId, replyToMessageId, dialogueSnapshot, originalText, targetLang, retryTick]);

    const finish = (result: PreviewModalResult) => {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setSubmitting(true);
        onDone(result);
        rootProps.onClose();
    };

    const metaSubtitle = loading
        ? statusText
        : error
            ? "Не удалось перевести"
            : usedModel
                ? `${usedModel} · ${wasCached ? "из кеша" : `${((latencyMs ?? 0) / 1000).toFixed(1)}с`}`
                : targetLang;

    const canSend = !loading && !submitting && !error && draft.trim().length > 0;
    const contextCount = dialogueSnapshot.lines.length;

    return (
        <Modal {...rootProps} title="Исходящий перевод">
            <div className="vc-gt-preview">
                <div className="vc-gt-preview-head">
                    <div className="vc-gt-preview-icon">
                        <TranslateIcon width={18} height={18} />
                    </div>
                    <div className="vc-gt-preview-meta">
                        <div className="vc-gt-preview-sub">{metaSubtitle}</div>
                    </div>
                    <span className="vc-gt-msg-badge vc-gt-msg-badge-lang">{targetLang}</span>
                </div>

                {(contextCount > 0 || dialogueSnapshot.replyLine) && (
                    <div className="vc-gt-preview-ctx">
                        {contextCount > 0 && (
                            <div className="vc-gt-preview-ctx-main">
                                💬 Контекст диалога: {contextCount} сообщ.
                            </div>
                        )}
                        {dialogueSnapshot.replyLine && (
                            <div className="vc-gt-preview-ctx-reply">
                                ↩ Ответ: {dialogueSnapshot.replyLine}
                            </div>
                        )}
                    </div>
                )}

                <div className="vc-gt-preview-box">
                    {loading ? (
                        <div className="vc-gt-preview-loading">
                            <span className="vc-gt-spinner" />
                            <span>{statusText}</span>
                        </div>
                    ) : error ? (
                        <div className="vc-gt-msg-error-text">{error}</div>
                    ) : (
                        <>
                            <div className="vc-gt-preview-label">Перевод (можно отредактировать перед отправкой)</div>
                            <textarea
                                className="vc-gt-preview-textarea"
                                rows={4}
                                value={draft}
                                autoFocus
                                onChange={e => setDraft(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && canSend) {
                                        e.preventDefault();
                                        finish({ action: "send", text: draft.trim() });
                                    }
                                }}
                            />
                        </>
                    )}

                    <div className="vc-gt-preview-orig">
                        <div className="vc-gt-preview-orig-label">Оригинал</div>
                        <div className="vc-gt-preview-orig-text">{originalText}</div>
                    </div>
                </div>

                <div className="vc-gt-pills">
                    {SHORT_LANGUAGES.map(lang => {
                        const active = targetLang.trim().toLowerCase() === lang.value.toLowerCase();
                        return (
                            <button
                                key={lang.value}
                                type="button"
                                disabled={loading || submitting}
                                className={`vc-gt-pill${active ? " vc-gt-pill-active" : ""}`}
                                onClick={() => {
                                    setRetryTick(0);
                                    setTargetLang(lang.value);
                                }}
                            >
                                {lang.label}
                            </button>
                        );
                    })}
                </div>

                <div className="vc-gt-preview-footer">
                    <div className="vc-gt-preview-footer-left">
                        <Button
                            size="small"
                            variant="secondary"
                            disabled={loading || submitting}
                            onClick={() => setRetryTick(n => n + 1)}
                        >
                            Перегенерировать
                        </Button>
                        <Button
                            size="small"
                            variant="secondary"
                            disabled={submitting}
                            onClick={() => finish({ action: "send", text: originalText })}
                        >
                            Оригинал
                        </Button>
                    </div>
                    <div className="vc-gt-preview-footer-right">
                        <Button
                            size="small"
                            variant="dangerSecondary"
                            disabled={submitting}
                            onClick={() => finish({ action: "cancel" })}
                        >
                            Отмена
                        </Button>
                        <Button
                            size="small"
                            variant="primary"
                            disabled={!canSend}
                            className="vc-gt-send-btn"
                            onClick={() => finish({ action: "send", text: draft.trim() })}
                        >
                            <SendIcon width={14} height={14} />
                            <span>Отправить</span>
                        </Button>
                    </div>
                </div>
            </div>
        </Modal>
    );
}

export function openOutgoingPreviewModal(
    channelId: string,
    originalText: string,
    initialTargetLang: string,
    replyToMessageId?: string
): Promise<PreviewModalResult> {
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
                channelId={channelId}
                originalText={originalText}
                initialTargetLang={initialTargetLang}
                replyToMessageId={replyToMessageId}
                onDone={resolveOnce}
            />
        ));
    });
}

function ChatBarQuickPopout({ channelId }: { channelId: string; }) {
    const store = settings.use([
        "outgoingChannels",
        "autoTranslateChannels",
        "outgoingLanguage",
        "outgoingConfirm",
        "autoTranslateHistory"
    ]);

    const outgoingEnabled = (store.outgoingChannels ?? []).includes(channelId);
    const incomingEnabled = (store.autoTranslateChannels ?? []).includes(channelId);
    const info = getChannelDisplayInfo(channelId);

    return (
        <div className="vc-gt-popout">
            <div className="vc-gt-popout-head">
                <div className="vc-gt-popout-icon">
                    <TranslateIcon width={16} height={16} />
                </div>
                <div className="vc-gt-popout-titles">
                    <div className="vc-gt-popout-title">Gemini Translate</div>
                    <div className="vc-gt-popout-sub">{info.title}</div>
                </div>
            </div>

            <div className="vc-gt-popout-rows">
                <div className="vc-gt-popout-row">
                    <div>
                        <div className="vc-gt-popout-row-title">Мои сообщения</div>
                        <div className="vc-gt-popout-row-desc">Перевод при отправке ({store.outgoingLanguage || "English"})</div>
                    </div>
                    <Switch
                        checked={outgoingEnabled}
                        onChange={() => {
                            const nowEnabled = toggleChannelOutgoing(channelId);
                            showToast({
                                text: nowEnabled
                                    ? `Перевод исходящих включён (${store.outgoingLanguage || "English"})`
                                    : "Перевод исходящих выключен",
                                variant: nowEnabled ? "success" : "default"
                            });
                        }}
                    />
                </div>

                <div className="vc-gt-popout-row">
                    <div>
                        <div className="vc-gt-popout-row-title">Автоперевод чата</div>
                        <div className="vc-gt-popout-row-desc">Переводить входящие в этом чате</div>
                    </div>
                    <Switch
                        checked={incomingEnabled}
                        onChange={() => {
                            const nowEnabled = toggleChannelAutoTranslate(channelId);
                            if (nowEnabled) {
                                const queued = store.autoTranslateHistory
                                    ? translateChannelHistory(channelId)
                                    : 0;
                                if (queued === 0) {
                                    showToast({ text: "Автоперевод чата включён", variant: "success" });
                                }
                            } else {
                                purgeChannelAutoTranslate(channelId);
                                showToast({ text: "Автоперевод чата выключен", variant: "default" });
                            }
                        }}
                    />
                </div>

                <div className="vc-gt-popout-row">
                    <div>
                        <div className="vc-gt-popout-row-title">Предпросмотр</div>
                        <div className="vc-gt-popout-row-desc">Окно проверки перед отправкой</div>
                    </div>
                    <Switch
                        checked={Boolean(store.outgoingConfirm)}
                        onChange={val => { settings.store.outgoingConfirm = val; }}
                    />
                </div>
            </div>

            <div className="vc-gt-popout-section">
                <div className="vc-gt-popout-lang-label">Язык исходящих</div>
                <div className="vc-gt-pills">
                    {SHORT_LANGUAGES.map(lang => {
                        const active = (store.outgoingLanguage ?? "").trim().toLowerCase() === lang.value.toLowerCase();
                        return (
                            <button
                                key={lang.value}
                                type="button"
                                className={`vc-gt-pill vc-gt-pill-sm${active ? " vc-gt-pill-active" : ""}`}
                                onClick={() => { settings.store.outgoingLanguage = lang.value; }}
                            >
                                {lang.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="vc-gt-popout-foot">
                ПКМ по иконке — быстрый вкл/выкл · <code>!en</code> · <code>!raw</code>
            </div>
        </div>
    );
}

export const GeminiChatBarButton: ChatBarButtonFactory = ({ channel, isMainChat }) => {
    const { outgoingChannels, autoTranslateChannels, outgoingLanguage } = settings.use([
        "outgoingChannels",
        "autoTranslateChannels",
        "outgoingLanguage"
    ]);
    const [open, setOpen] = useState(false);
    const anchorRef = useRef<HTMLDivElement>(null);

    if (!isMainChat || !channel?.id) return null;

    const outgoingEnabled = (outgoingChannels ?? []).includes(channel.id);
    const incomingEnabled = (autoTranslateChannels ?? []).includes(channel.id);
    const anyActive = outgoingEnabled || incomingEnabled;
    const target = (outgoingLanguage ?? "").trim() || "English";

    const tooltip = outgoingEnabled && incomingEnabled
        ? `Gemini: исходящие (${target}) + автоперевод чата ВКЛ`
        : outgoingEnabled
            ? `Gemini: исходящие (${target}) ВКЛ · ЛКМ: меню, ПКМ: выкл`
            : incomingEnabled
                ? "Gemini: автоперевод чата ВКЛ · ЛКМ: меню, ПКМ: исходящие"
                : "Gemini Translate · ЛКМ: быстрое меню, ПКМ: переводить мои сообщения";

    const quickToggleOutgoing = () => {
        const nowEnabled = toggleChannelOutgoing(channel.id);
        showToast({
            text: nowEnabled
                ? `Перевод исходящих включён (${target})`
                : "Перевод исходящих выключен",
            variant: nowEnabled ? "success" : "default"
        });
    };

    return (
        <Popout
            targetElementRef={anchorRef}
            shouldShow={open}
            onRequestClose={() => setOpen(false)}
            position="top"
            align="right"
            spacing={10}
            renderPopout={() => <ChatBarQuickPopout channelId={channel.id} />}
        >
            {() => (
                <div ref={anchorRef} className="vc-gt-chatbar-anchor">
                    <ChatBarButton
                        tooltip={tooltip}
                        onClick={e => {
                            if (e.shiftKey) {
                                quickToggleOutgoing();
                            } else {
                                setOpen(prev => !prev);
                            }
                        }}
                        onContextMenu={e => {
                            e.preventDefault();
                            setOpen(false);
                            quickToggleOutgoing();
                        }}
                    >
                        <div className={`vc-gt-chatbar-icon-wrap${anyActive ? " vc-gt-chatbar-active" : ""}`}>
                            <TranslateIcon />
                            {outgoingEnabled && <span className="vc-gt-chatbar-dot vc-gt-dot-out" />}
                            {!outgoingEnabled && incomingEnabled && <span className="vc-gt-chatbar-dot vc-gt-dot-in" />}
                        </div>
                    </ChatBarButton>
                </div>
            )}
        </Popout>
    );
};
