/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { Button } from "@components/Button";
import { OpenExternalIcon } from "@components/Icons";
import { Switch } from "@components/Switch";
import {
    React,
    SearchableSelect,
    SelectedChannelStore,
    showToast,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState
} from "@webpack/common";
import type { ReactNode } from "react";

import {
    cleanApiKey,
    DEFAULT_GEMINI_API_BASE,
    estimateFreeRpd,
    fetchAvailableModels,
    formatCompactCount,
    formatDurationMs,
    GeminiModel,
    getCachedModels,
    getModelChecks,
    getModelCooldownRemainingMs,
    getModelTier,
    getMsUntilPacificMidnight,
    ModelCheckResult,
    ModelTier,
    sortModelIdsByPower,
    subscribeModelState,
    testModel
} from "./api";
import { purgeChannelAutoTranslate, translateChannelHistory } from "./autoTranslate";
import { getChannelDisplayInfo } from "./context";
import { ChainTranslateResult, runSpeedTest } from "./engine";
import {
    BoltIcon,
    EyeIcon,
    EyeOffIcon,
    RefreshIcon,
    SparklesIcon,
    TranslateIcon,
    TrashIcon
} from "./icons";
import {
    clearTranslationCache,
    getCacheSize,
    PROMPT_PRESETS,
    QUICK_LANGUAGES,
    subscribeCacheState
} from "./prompt";
import {
    clearDailyExhausted,
    DEFAULT_MODEL,
    disableAllAutoTranslateChannels,
    disableAllOutgoingChannels,
    enableAllModels,
    enableTopThreeModels,
    ensureChecksHydrated,
    getDailyUsageSnapshot,
    getPersistedNoQuotaModels,
    getPersistedWorkingChain,
    getTranslationStats,
    incrementDailyUsage,
    markModelDailyExhausted,
    persistModelOutcome,
    resetTranslationStats,
    settings,
    toggleChannelAutoTranslate,
    toggleChannelOutgoing,
    toggleModelDisabled
} from "./settings";

type SettingsTab = "general" | "outgoing" | "auto" | "models" | "style";

const NO_FALLBACK_VALUE = "__none__";
const SCAN_CONCURRENCY = 2;
const AI_STUDIO_RATE_LIMIT_URL = "https://aistudio.google.com/rate-limit";

function openAiStudioQuotas() {
    if (!IS_WEB) {
        void VencordNative.native.openExternal(AI_STUDIO_RATE_LIMIT_URL);
    } else {
        window.open(AI_STUDIO_RATE_LIMIT_URL, "_blank", "noopener,noreferrer");
    }
}

function tierBadgeInfo(tier: ModelTier): { label: string; className: string; } {
    switch (tier) {
        case "pro":
            return { label: "PRO", className: "vc-gt-tier vc-gt-tier-pro" };
        case "flash":
            return { label: "FLASH", className: "vc-gt-tier vc-gt-tier-flash" };
        case "lite":
            return { label: "LITE", className: "vc-gt-tier vc-gt-tier-lite" };
        case "gemma":
            return { label: "GEMMA", className: "vc-gt-tier vc-gt-tier-gemma" };
        default:
            return { label: "STD", className: "vc-gt-tier vc-gt-tier-other" };
    }
}

function formatUsageBadge(modelId: string, used: number): string {
    const est = estimateFreeRpd(modelId);
    if (est !== undefined && used <= est) {
        return `${used} / ~${formatCompactCount(est)}`;
    }
    return used > 0 ? `${used} за день` : "";
}

function formatModelSelectLabel(modelItem: GeminiModel, check: ModelCheckResult | undefined): string {
    const base = modelItem.displayName !== modelItem.id
        ? `${modelItem.displayName} (${modelItem.id})`
        : modelItem.id;
    if (!check) return base;

    switch (check.status) {
        case "ok":
            return `✓ ${base}`;
        case "rate_limited":
            return `⏳ ${base}`;
        case "no_quota":
            return `✕ ${base} — нет квоты`;
        case "error":
            return `✕ ${base} — ошибка`;
    }
}

function SettingSwitchRow({
    title,
    description,
    checked,
    disabled,
    onChange
}: {
    title: string;
    description?: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (value: boolean) => void;
}) {
    return (
        <div className={`vc-gt-row${disabled ? " vc-gt-row-disabled" : ""}`}>
            <div className="vc-gt-row-text">
                <div className="vc-gt-row-title">{title}</div>
                {description && <div className="vc-gt-row-desc">{description}</div>}
            </div>
            <Switch checked={checked} disabled={disabled} onChange={onChange} />
        </div>
    );
}

export function SettingsPanel(): ReactNode {
    const store = settings.use([
        "apiKey",
        "apiBaseUrl",
        "autoChain",
        "model",
        "fallbackModel",
        "targetLanguage",
        "smartTwoWay",
        "secondaryLanguage",
        "contextEnabled",
        "glossary",
        "customPrompt",
        "fastMode",
        "autoCopy",
        "showModelTag",
        "outgoingLanguage",
        "outgoingConfirm",
        "outgoingPrefixEnabled",
        "skipBotMessages",
        "autoTranslateHistory",
        "autoTranslateOnScroll",
        "autoTranslateBatchSize",
        "disabledModels",
        "outgoingChannels",
        "autoTranslateChannels",
        "workingModels",
        "noQuotaModels",
        "stats"
    ]);

    const trimmedKey = cleanApiKey(store.apiKey ?? "");
    const apiBaseUrl = (store.apiBaseUrl ?? "").trim();

    const [tab, setTab] = useState<SettingsTab>("general");
    const [showKey, setShowKey] = useState(false);
    const [models, setModels] = useState<GeminiModel[]>(() =>
        trimmedKey ? (getCachedModels(trimmedKey, apiBaseUrl) ?? []) : []
    );
    const [loadingCatalog, setLoadingCatalog] = useState(false);
    const [catalogError, setCatalogError] = useState<string | null>(null);
    const [scanning, setScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState<{ done: number; total: number; ok: number; } | null>(null);
    const [testingSingle, setTestingSingle] = useState(false);
    const [onlyWorking, setOnlyWorking] = useState(false);
    const [speedTesting, setSpeedTesting] = useState(false);
    const [speedResult, setSpeedResult] = useState<ChainTranslateResult | null>(null);
    const [cacheCount, setCacheCount] = useState(() => getCacheSize());
    const [, setModelTick] = useState(0);

    const requestIdRef = useRef(0);
    const scanRunIdRef = useRef(0);

    useEffect(() => subscribeModelState(() => setModelTick(t => t + 1)), []);
    useEffect(() => subscribeCacheState(() => setCacheCount(getCacheSize())), []);

    const loadModels = useCallback(async (key: string, baseUrl: string, force = false) => {
        if (!key) {
            setModels([]);
            setCatalogError(null);
            setLoadingCatalog(false);
            return;
        }

        if (!force) {
            const cached = getCachedModels(key, baseUrl);
            if (cached) {
                setModels(cached);
                setCatalogError(null);
                setLoadingCatalog(false);
                return;
            }
        }

        const reqId = ++requestIdRef.current;
        setLoadingCatalog(true);
        setCatalogError(null);

        try {
            const list = await fetchAvailableModels(key, force, baseUrl);
            if (reqId !== requestIdRef.current) return;
            setModels(list);
            if (list.length > 0 && !settings.store.model) {
                settings.store.model = list.find(m => m.id === DEFAULT_MODEL)?.id ?? list[0].id;
            }
        } catch (err) {
            if (reqId !== requestIdRef.current) return;
            setModels([]);
            setCatalogError(err instanceof Error ? err.message : String(err));
        } finally {
            if (reqId === requestIdRef.current) {
                setLoadingCatalog(false);
            }
        }
    }, []);

    useEffect(() => {
        scanRunIdRef.current++;
        setScanning(false);
        setScanProgress(null);

        if (!trimmedKey) {
            requestIdRef.current++;
            setModels([]);
            setCatalogError(null);
            setLoadingCatalog(false);
            return;
        }

        ensureChecksHydrated(trimmedKey);
        if (getCachedModels(trimmedKey, apiBaseUrl)) {
            void loadModels(trimmedKey, apiBaseUrl, false);
            return;
        }

        const timer = setTimeout(() => {
            void loadModels(trimmedKey, apiBaseUrl, false);
        }, 450);

        return () => {
            clearTimeout(timer);
            requestIdRef.current++;
            scanRunIdRef.current++;
        };
    }, [trimmedKey, apiBaseUrl, loadModels]);

    const checks = getModelChecks(trimmedKey);
    const workingChain = trimmedKey ? getPersistedWorkingChain(trimmedKey) : [];
    const noQuotaSet = new Set(trimmedKey ? getPersistedNoQuotaModels(trimmedKey) : []);
    const disabledSet = new Set(store.disabledModels ?? []);
    const usage = trimmedKey
        ? getDailyUsageSnapshot(trimmedKey)
        : { counts: {}, exhausted: new Set<string>(), totalToday: 0 };

    const chainIds = useMemo(() => {
        const catalogSorted = sortModelIdsByPower(models.map(m => m.id)).filter(id => !noQuotaSet.has(id));
        if (catalogSorted.length > 0) return catalogSorted;
        return workingChain.filter(id => !noQuotaSet.has(id));
    }, [workingChain, models, noQuotaSet]);

    const enabledChainIds = chainIds.filter(id => !disabledSet.has(id));
    const activeTopModel = store.autoChain
        ? (enabledChainIds.find(
            id => !usage.exhausted.has(id) && getModelCooldownRemainingMs(trimmedKey, id) === 0
        ) ?? enabledChainIds[0])
        : (store.model || "").trim();

    const stats = getTranslationStats();
    const outgoingChannels = store.outgoingChannels ?? [];
    const autoTranslateChannels = store.autoTranslateChannels ?? [];

    async function handleScanModels() {
        if (scanning) {
            scanRunIdRef.current++;
            setScanning(false);
            return;
        }

        if (!trimmedKey || loadingCatalog) return;

        let catalog = models;
        if (catalog.length === 0) {
            try {
                catalog = await fetchAvailableModels(trimmedKey, false, apiBaseUrl);
                setModels(catalog);
            } catch {
                return;
            }
        }
        if (catalog.length === 0) return;

        const runId = ++scanRunIdRef.current;
        const targets = catalog.slice();
        let nextIndex = 0;
        let done = 0;
        let ok = 0;

        setScanning(true);
        setScanProgress({ done: 0, total: targets.length, ok: 0 });

        const worker = async () => {
            while (nextIndex < targets.length && scanRunIdRef.current === runId) {
                const target = targets[nextIndex++];
                const result = await testModel(trimmedKey, target.id, apiBaseUrl, Boolean(store.fastMode));
                if (scanRunIdRef.current !== runId) return;

                if (result.status === "ok") {
                    persistModelOutcome(trimmedKey, target.id, "ok");
                    incrementDailyUsage(trimmedKey, target.id);
                    ok++;
                } else if (result.status === "no_quota") {
                    persistModelOutcome(trimmedKey, target.id, "no_quota");
                } else if (result.status === "rate_limited" && result.isDailyLimit) {
                    markModelDailyExhausted(trimmedKey, target.id);
                }

                done++;
                setScanProgress({ done, total: targets.length, ok });
            }
        };

        const workerCount = Math.min(SCAN_CONCURRENCY, targets.length);
        await Promise.all(Array.from({ length: workerCount }, () => worker()));

        if (scanRunIdRef.current === runId) {
            setScanning(false);
            showToast({ text: `Проверка завершена: рабочих моделей ${ok} из ${targets.length}`, variant: "success" });
        }
    }

    async function handleTestSingleModel() {
        const currentModel = (store.model ?? "").trim();
        if (!trimmedKey || !currentModel || testingSingle) return;

        setTestingSingle(true);
        try {
            const result = await testModel(trimmedKey, currentModel, apiBaseUrl, Boolean(store.fastMode));
            if (result.status === "ok") {
                persistModelOutcome(trimmedKey, currentModel, "ok");
                incrementDailyUsage(trimmedKey, currentModel);
                showToast({ text: `Модель ${currentModel} работает`, variant: "success" });
            } else {
                if (result.status === "no_quota") {
                    persistModelOutcome(trimmedKey, currentModel, "no_quota");
                } else if (result.status === "rate_limited" && result.isDailyLimit) {
                    markModelDailyExhausted(trimmedKey, currentModel);
                }
                showToast({ text: result.message, variant: "critical" });
            }
        } finally {
            setTestingSingle(false);
        }
    }

    async function handleSpeedTest() {
        if (!trimmedKey) {
            showToast({ text: "Сначала укажите Gemini API Key", variant: "critical" });
            return;
        }

        setSpeedTesting(true);
        try {
            const res = await runSpeedTest();
            setSpeedResult(res);
            if (res.ok) {
                showToast({
                    text: `${res.model} · ${res.latencyMs} мс — ${res.text}`,
                    variant: "success"
                });
            } else {
                showToast({ text: res.error, variant: "critical" });
            }
        } finally {
            setSpeedTesting(false);
        }
    }

    function handleAddCurrentOutgoing() {
        const channelId = SelectedChannelStore.getChannelId();
        if (!channelId) {
            showToast({ text: "Сначала откройте любой чат в Discord", variant: "default" });
            return;
        }
        if (outgoingChannels.includes(channelId)) {
            showToast({ text: "Этот чат уже добавлен", variant: "default" });
            return;
        }
        toggleChannelOutgoing(channelId);
        showToast({ text: "Перевод исходящих включён для текущего чата", variant: "success" });
    }

    function handleAddCurrentAutoChat() {
        const channelId = SelectedChannelStore.getChannelId();
        if (!channelId) {
            showToast({ text: "Сначала откройте любой чат в Discord", variant: "default" });
            return;
        }
        if (autoTranslateChannels.includes(channelId)) {
            showToast({ text: "Автоперевод уже включён для этого чата", variant: "default" });
            return;
        }
        toggleChannelAutoTranslate(channelId);
        const queued = settings.store.autoTranslateHistory
            ? translateChannelHistory(channelId)
            : 0;
        if (queued === 0) {
            showToast({ text: "Автоперевод включён для текущего чата", variant: "success" });
        }
    }

    const manualModelOptions = useMemo(() => {
        const filtered = onlyWorking
            ? models.filter(m => checks.get(m.id)?.status === "ok")
            : models;
        const list = filtered.map(m => ({
            value: m.id,
            label: formatModelSelectLabel(m, checks.get(m.id))
        }));
        const current = (store.model ?? "").trim();
        if (current && !list.some(o => o.value === current)) {
            list.unshift({ value: current, label: current });
        }
        return list;
    }, [models, checks, onlyWorking, store.model]);

    const fallbackOptions = useMemo(() => {
        const current = (store.model ?? "").trim();
        const list = [
            { value: NO_FALLBACK_VALUE, label: "Не использовать" },
            ...models
                .filter(m => m.id !== current)
                .map(m => ({ value: m.id, label: formatModelSelectLabel(m, checks.get(m.id)) }))
        ];
        const fb = (store.fallbackModel ?? "").trim();
        if (fb && !list.some(o => o.value === fb)) {
            list.splice(1, 0, { value: fb, label: fb });
        }
        return list;
    }, [models, checks, store.model, store.fallbackModel]);

    const heroStatus = !trimmedKey
        ? { tone: "warn", text: "Укажите Gemini API Key, чтобы начать" }
        : store.autoChain && chainIds.length > 0 && enabledChainIds.length === 0
            ? { tone: "err", text: "Все модели выключены — включите хотя бы одну" }
            : activeTopModel
                ? {
                    tone: "ok",
                    text: store.autoChain
                        ? `Готов · ${enabledChainIds.length}/${chainIds.length} моделей · ${activeTopModel}`
                        : `Готов · ${activeTopModel}`
                }
                : { tone: "muted", text: "Нажмите «Обновить» для загрузки каталога моделей" };

    return (
        <div className="vc-gt-panel">
            <div className="vc-gt-hero">
                <div className="vc-gt-hero-left">
                    <div className="vc-gt-hero-icon">
                        <TranslateIcon width={22} height={22} />
                    </div>
                    <div className="vc-gt-hero-info">
                        <div className="vc-gt-hero-title-row">
                            <span className="vc-gt-hero-title">Gemini Translate</span>
                            <span className={`vc-gt-status-pill vc-gt-status-${heroStatus.tone}`}>
                                {heroStatus.tone === "ok" ? "Активен" : heroStatus.tone === "warn" ? "Нужен ключ" : "Внимание"}
                            </span>
                        </div>
                        <div className="vc-gt-hero-sub">{heroStatus.text}</div>
                        {trimmedKey && (
                            <div className="vc-gt-hero-meta">
                                Сегодня: <strong>{usage.totalToday}</strong> запросов · сброс через {formatDurationMs(getMsUntilPacificMidnight())} (00:00 PT)
                            </div>
                        )}
                    </div>
                </div>
                <div className="vc-gt-hero-actions">
                    <button
                        type="button"
                        className="vc-gt-chip-btn"
                        disabled={!trimmedKey || loadingCatalog || scanning}
                        onClick={() => void loadModels(trimmedKey, apiBaseUrl, true)}
                    >
                        <RefreshIcon width={14} height={14} className={loadingCatalog ? "vc-gt-spin" : undefined} />
                        <span>{loadingCatalog ? "Загрузка..." : "Обновить"}</span>
                    </button>
                    <button
                        type="button"
                        className="vc-gt-chip-btn vc-gt-chip-btn-brand"
                        disabled={!trimmedKey || speedTesting}
                        onClick={() => void handleSpeedTest()}
                    >
                        <BoltIcon width={14} height={14} />
                        <span>{speedTesting ? "Тест..." : "Тест"}</span>
                    </button>
                </div>
            </div>

            {speedResult && (
                <div className={`vc-gt-banner ${speedResult.ok ? "vc-gt-banner-ok" : "vc-gt-banner-err"}`}>
                    {speedResult.ok
                        ? `Тест скорости: ${speedResult.model} · ${speedResult.latencyMs} мс — «${speedResult.text}»`
                        : `Ошибка теста: ${speedResult.error}`}
                </div>
            )}

            <div className="vc-gt-tabs">
                {(
                    [
                        { id: "general", label: "Основные" },
                        { id: "outgoing", label: `Исходящие${outgoingChannels.length ? ` (${outgoingChannels.length})` : ""}` },
                        { id: "auto", label: `Авто-чаты${autoTranslateChannels.length ? ` (${autoTranslateChannels.length})` : ""}` },
                        { id: "models", label: `Модели${chainIds.length ? ` (${enabledChainIds.length})` : ""}` },
                        { id: "style", label: "Стиль" }
                    ] as const
                ).map(item => (
                    <button
                        key={item.id}
                        type="button"
                        className={`vc-gt-tab${tab === item.id ? " vc-gt-tab-active" : ""}`}
                        onClick={() => setTab(item.id)}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            {tab === "general" && (
                <div className="vc-gt-tab-content">
                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Подключение Gemini API</div>

                        <div className="vc-gt-field">
                            <label className="vc-gt-label">API Key (Google AI Studio)</label>
                            <div className="vc-gt-input-group">
                                <input
                                    type={showKey ? "text" : "password"}
                                    className="vc-gt-input"
                                    placeholder="AIzaSy... или AQ...."
                                    value={store.apiKey ?? ""}
                                    onChange={e => { settings.store.apiKey = e.target.value; }}
                                />
                                <button
                                    type="button"
                                    className="vc-gt-input-icon-btn"
                                    title={showKey ? "Скрыть ключ" : "Показать ключ"}
                                    onClick={() => setShowKey(s => !s)}
                                >
                                    {showKey ? <EyeOffIcon width={16} height={16} /> : <EyeIcon width={16} height={16} />}
                                </button>
                            </div>
                        </div>

                        <div className="vc-gt-field">
                            <label className="vc-gt-label">API Base URL (опционально — прокси / Worker)</label>
                            <input
                                type="url"
                                className="vc-gt-input"
                                placeholder={DEFAULT_GEMINI_API_BASE}
                                value={store.apiBaseUrl ?? ""}
                                onChange={e => { settings.store.apiBaseUrl = e.target.value; }}
                            />
                            <div className="vc-gt-hint">Оставьте пустым для прямого Google Gemini API.</div>
                        </div>
                    </div>

                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Языки входящего перевода</div>

                        <div className="vc-gt-pills">
                            {QUICK_LANGUAGES.map(lang => {
                                const selected = (store.targetLanguage ?? "").trim().toLowerCase() === lang.value.toLowerCase();
                                return (
                                    <button
                                        key={lang.value}
                                        type="button"
                                        className={`vc-gt-pill${selected ? " vc-gt-pill-active" : ""}`}
                                        onClick={() => { settings.store.targetLanguage = lang.value; }}
                                    >
                                        {lang.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="vc-gt-field-grid">
                            <div className="vc-gt-field">
                                <label className="vc-gt-label">Основной язык</label>
                                <input
                                    type="text"
                                    className="vc-gt-input"
                                    placeholder="Русский"
                                    value={store.targetLanguage ?? ""}
                                    onChange={e => { settings.store.targetLanguage = e.target.value; }}
                                />
                            </div>
                            <div className="vc-gt-field">
                                <label className="vc-gt-label">Второй язык (для двустороннего)</label>
                                <input
                                    type="text"
                                    className="vc-gt-input"
                                    placeholder="English"
                                    disabled={!store.smartTwoWay}
                                    value={store.secondaryLanguage ?? ""}
                                    onChange={e => { settings.store.secondaryLanguage = e.target.value; }}
                                />
                            </div>
                        </div>

                        <SettingSwitchRow
                            title="Умный перевод в обе стороны"
                            description="Если сообщение уже на основном языке — переводит на второй язык"
                            checked={Boolean(store.smartTwoWay)}
                            onChange={v => { settings.store.smartTwoWay = v; }}
                        />
                        <SettingSwitchRow
                            title="Контекстный перевод"
                            description="Учитывать последние 5–7 сообщений и ответы (Reply) в диалоге для точного тона, сленга и контекста"
                            checked={Boolean(store.contextEnabled)}
                            onChange={v => { settings.store.contextEnabled = v; }}
                        />
                    </div>

                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Интерфейс и скорость</div>
                        <SettingSwitchRow
                            title="Быстрый режим (минимум размышлений)"
                            description="Снижает thinking-задержку Gemini 2.5 / 3 и переключает модель при таймауте 12с"
                            checked={Boolean(store.fastMode)}
                            onChange={v => { settings.store.fastMode = v; }}
                        />
                        <SettingSwitchRow
                            title="Автокопирование при ручном переводе"
                            description="Сразу копировать готовый перевод в буфер обмена"
                            checked={Boolean(store.autoCopy)}
                            onChange={v => { settings.store.autoCopy = v; }}
                        />
                        <SettingSwitchRow
                            title="Показывать бейдж модели и времени"
                            description="Отображать тег языка, модель и скорость ответа в карточке перевода"
                            checked={Boolean(store.showModelTag)}
                            onChange={v => { settings.store.showModelTag = v; }}
                        />
                    </div>
                </div>
            )}

            {tab === "outgoing" && (
                <div className="vc-gt-tab-content">
                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Исходящие сообщения</div>

                        <div className="vc-gt-pills">
                            {QUICK_LANGUAGES.map(lang => {
                                const selected = (store.outgoingLanguage ?? "").trim().toLowerCase() === lang.value.toLowerCase();
                                return (
                                    <button
                                        key={lang.value}
                                        type="button"
                                        className={`vc-gt-pill${selected ? " vc-gt-pill-active" : ""}`}
                                        onClick={() => { settings.store.outgoingLanguage = lang.value; }}
                                    >
                                        {lang.label}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="vc-gt-field">
                            <label className="vc-gt-label">Язык исходящих по умолчанию</label>
                            <input
                                type="text"
                                className="vc-gt-input"
                                placeholder="English"
                                value={store.outgoingLanguage ?? ""}
                                onChange={e => { settings.store.outgoingLanguage = e.target.value; }}
                            />
                        </div>

                        <SettingSwitchRow
                            title="Подтверждать перед отправкой"
                            description="Открывать окно предпросмотра с редактированием перевода перед отправкой"
                            checked={Boolean(store.outgoingConfirm)}
                            onChange={v => { settings.store.outgoingConfirm = v; }}
                        />
                        <SettingSwitchRow
                            title="Префиксы перевода (!en, !tr, !raw)"
                            description="Разовый перевод в любом чате или пропуск автоперевода через !raw / ! "
                            checked={Boolean(store.outgoingPrefixEnabled)}
                            onChange={v => { settings.store.outgoingPrefixEnabled = v; }}
                        />

                        <div className="vc-gt-cheatsheet">
                            <code>!en привет</code>
                            <code>!jp доброе утро</code>
                            <code>!tr текст</code>
                            <code>!raw без перевода</code>
                        </div>
                    </div>

                    <div className="vc-gt-card">
                        <div className="vc-gt-card-header">
                            <div>
                                <div className="vc-gt-card-title">Чаты с автопереводом исходящих</div>
                                <div className="vc-gt-row-desc">Твои сообщения в этих чатах переводятся автоматически при отправке</div>
                            </div>
                            <Button size="small" variant="secondary" onClick={handleAddCurrentOutgoing}>
                                + Текущий чат
                            </Button>
                        </div>

                        {outgoingChannels.length === 0 ? (
                            <div className="vc-gt-empty">
                                Нет активных чатов — нажми иконку перевода в строке ввода чата или используй префикс <code>!en</code>.
                            </div>
                        ) : (
                            <div className="vc-gt-channel-list">
                                {outgoingChannels.map(channelId => {
                                    const info = getChannelDisplayInfo(channelId);
                                    return (
                                        <div key={channelId} className="vc-gt-channel-item">
                                            <div className="vc-gt-row-text">
                                                <div className="vc-gt-row-title">{info.title}</div>
                                                <div className="vc-gt-row-desc">{info.subtitle}</div>
                                            </div>
                                            <Switch
                                                checked={true}
                                                onChange={() => { toggleChannelOutgoing(channelId); }}
                                            />
                                        </div>
                                    );
                                })}
                                <div className="vc-gt-danger-footer">
                                    <Button size="small" variant="dangerSecondary" onClick={disableAllOutgoingChannels}>
                                        Отключить везде
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {tab === "auto" && (
                <div className="vc-gt-tab-content">
                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Автоперевод входящих чатов</div>
                        <SettingSwitchRow
                            title="Переводить историю при открытии"
                            description="Сразу переводить последние сообщения одной пачкой при включении или входе в чат"
                            checked={Boolean(store.autoTranslateHistory)}
                            onChange={v => { settings.store.autoTranslateHistory = v; }}
                        />
                        <SettingSwitchRow
                            title="Переводить при прокрутке вверх"
                            description="Автоматически переводить подгруженные старые сообщения пачками"
                            checked={Boolean(store.autoTranslateOnScroll)}
                            onChange={v => { settings.store.autoTranslateOnScroll = v; }}
                        />
                        <SettingSwitchRow
                            title="Пропускать сообщения ботов"
                            description="Не тратить квоту Gemini на ботов при автопереводе канала"
                            checked={Boolean(store.skipBotMessages)}
                            onChange={v => { settings.store.skipBotMessages = v; }}
                        />

                        <div className="vc-gt-row">
                            <div className="vc-gt-row-text">
                                <div className="vc-gt-row-title">Сообщений в одной пачке</div>
                                <div className="vc-gt-row-desc">Сколько сообщений переводить за один JSON-запрос</div>
                            </div>
                            <div className="vc-gt-segmented">
                                {(["10", "20", "30"] as const).map(size => (
                                    <button
                                        key={size}
                                        type="button"
                                        className={`vc-gt-seg-btn${String(store.autoTranslateBatchSize) === size ? " vc-gt-seg-active" : ""}`}
                                        onClick={() => { settings.store.autoTranslateBatchSize = size; }}
                                    >
                                        {size}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="vc-gt-card">
                        <div className="vc-gt-card-header">
                            <div>
                                <div className="vc-gt-card-title">Активные чаты</div>
                                <div className="vc-gt-row-desc">Входящие сообщения переводятся автоматически в этих каналах</div>
                            </div>
                            <Button size="small" variant="secondary" onClick={handleAddCurrentAutoChat}>
                                + Текущий чат
                            </Button>
                        </div>

                        {autoTranslateChannels.length === 0 ? (
                            <div className="vc-gt-empty">
                                Нет активных чатов — включи через иконку в строке ввода или ПКМ по любому сообщению.
                            </div>
                        ) : (
                            <div className="vc-gt-channel-list">
                                {autoTranslateChannels.map(channelId => {
                                    const info = getChannelDisplayInfo(channelId);
                                    return (
                                        <div key={channelId} className="vc-gt-channel-item">
                                            <div className="vc-gt-row-text">
                                                <div className="vc-gt-row-title">{info.title}</div>
                                                <div className="vc-gt-row-desc">{info.subtitle}</div>
                                            </div>
                                            <Switch
                                                checked={true}
                                                onChange={() => {
                                                    toggleChannelAutoTranslate(channelId);
                                                    purgeChannelAutoTranslate(channelId);
                                                }}
                                            />
                                        </div>
                                    );
                                })}
                                <div className="vc-gt-danger-footer">
                                    <Button
                                        size="small"
                                        variant="dangerSecondary"
                                        onClick={() => {
                                            disableAllAutoTranslateChannels();
                                            purgeChannelAutoTranslate();
                                        }}
                                    >
                                        Отключить везде
                                    </Button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {tab === "models" && (
                <div className="vc-gt-tab-content">
                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Управление моделями и квотами</div>
                        <SettingSwitchRow
                            title="Авто-цепочка моделей (от быстрых к запасным)"
                            description="Начинает с самых быстрых Flash-моделей и при 429 / 503 автоматически переходит к запасным"
                            checked={Boolean(store.autoChain)}
                            onChange={v => { settings.store.autoChain = v; }}
                        />

                        <div className="vc-gt-toolbar">
                            <Button
                                size="small"
                                variant={scanning ? "dangerSecondary" : "primary"}
                                disabled={!trimmedKey || loadingCatalog || scanning}
                                onClick={() => void handleScanModels()}
                            >
                                {scanning ? "Стоп" : "Найти рабочие"}
                            </Button>
                            <Button
                                size="small"
                                variant="secondary"
                                disabled={!trimmedKey || scanning}
                                onClick={() => {
                                    clearDailyExhausted(trimmedKey);
                                    showToast({ text: "Временные паузы сброшены", variant: "default" });
                                }}
                            >
                                Сбросить паузы
                            </Button>
                            <Button
                                size="small"
                                variant="secondary"
                                disabled={cacheCount === 0}
                                onClick={() => {
                                    clearTranslationCache();
                                    showToast({ text: "Кеш переводов очищен", variant: "default" });
                                }}
                            >
                                Кеш ({cacheCount})
                            </Button>
                            <Button
                                size="small"
                                variant="secondary"
                                className="vc-gt-ext-btn"
                                onClick={openAiStudioQuotas}
                            >
                                <span>AI Studio</span>
                                <OpenExternalIcon className="vc-gt-ext-icon" />
                            </Button>
                        </div>

                        {scanning && scanProgress && (
                            <div className="vc-gt-progress-wrap">
                                <div className="vc-gt-progress-bar">
                                    <div
                                        className="vc-gt-progress-fill"
                                        style={{
                                            width: `${Math.round((scanProgress.done / Math.max(1, scanProgress.total)) * 100)}%`
                                        }}
                                    />
                                </div>
                                <div className="vc-gt-hint">
                                    Проверка: {scanProgress.done}/{scanProgress.total} · рабочих: {scanProgress.ok}
                                </div>
                            </div>
                        )}

                        {catalogError && (
                            <div className="vc-gt-banner vc-gt-banner-err">Ошибка каталога: {catalogError}</div>
                        )}
                    </div>

                    {store.autoChain ? (
                        <div className="vc-gt-card">
                            <div className="vc-gt-card-header">
                                <div>
                                    <div className="vc-gt-card-title">
                                        Цепочка приоритета ({enabledChainIds.length}/{chainIds.length})
                                    </div>
                                    <div className="vc-gt-row-desc">
                                        Отключай ненужные модели тумблером справа — остальные работают сверху вниз
                                    </div>
                                </div>
                                {chainIds.length > 0 && (
                                    <div className="vc-gt-pills">
                                        <button type="button" className="vc-gt-pill" onClick={enableAllModels}>Все</button>
                                        <button type="button" className="vc-gt-pill" onClick={() => enableTopThreeModels(chainIds)}>Топ-3</button>
                                    </div>
                                )}
                            </div>

                            {!trimmedKey ? (
                                <div className="vc-gt-empty">Укажите API Key на вкладке «Основные».</div>
                            ) : chainIds.length === 0 ? (
                                <div className="vc-gt-empty">
                                    {loadingCatalog ? "Загружаю список моделей..." : "Модели не найдены — нажмите «Обновить» выше."}
                                </div>
                            ) : (
                                <div className="vc-gt-model-list">
                                    {chainIds.map((id, idx) => {
                                        const enabled = !disabledSet.has(id);
                                        const remMs = getModelCooldownRemainingMs(trimmedKey, id);
                                        const check = checks.get(id);
                                        const used = usage.counts[id] ?? 0;
                                        const usageLabel = formatUsageBadge(id, used);
                                        const tier = tierBadgeInfo(getModelTier(id));

                                        let statusClass = "vc-gt-model-badge-muted";
                                        let statusText = "не проверена";

                                        if (remMs > 0 && Number.isFinite(remMs)) {
                                            statusClass = "vc-gt-model-badge-wait";
                                            statusText = usage.exhausted.has(id)
                                                ? `лимит дня (${formatDurationMs(remMs)})`
                                                : `пауза ${formatDurationMs(remMs)}`;
                                        } else if (check?.status === "ok") {
                                            statusClass = "vc-gt-model-badge-ok";
                                            statusText = "готова";
                                        }

                                        return (
                                            <div key={id} className={`vc-gt-model-row${enabled ? "" : " vc-gt-model-row-off"}`}>
                                                <span className="vc-gt-model-rank">{idx + 1}</span>
                                                <div className="vc-gt-model-main">
                                                    <div className="vc-gt-model-name-row">
                                                        <span className="vc-gt-model-name" title={id}>{id}</span>
                                                        <span className={tier.className}>{tier.label}</span>
                                                    </div>
                                                    <div className="vc-gt-model-meta">
                                                        <span className={statusClass}>{statusText}</span>
                                                        {usageLabel && <span className="vc-gt-model-usage">· {usageLabel}</span>}
                                                    </div>
                                                </div>
                                                <Switch
                                                    checked={enabled}
                                                    onChange={val => toggleModelDisabled(id, val)}
                                                />
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="vc-gt-card">
                            <div className="vc-gt-card-title">Ручной выбор модели</div>

                            <div className="vc-gt-field">
                                <label className="vc-gt-label">Основная модель</label>
                                <SearchableSelect
                                    options={manualModelOptions}
                                    value={manualModelOptions.find(o => o.value === store.model)?.value}
                                    placeholder="Выберите модель..."
                                    maxVisibleItems={8}
                                    closeOnSelect={true}
                                    isDisabled={!trimmedKey}
                                    onChange={value => {
                                        if (typeof value === "string") settings.store.model = value;
                                    }}
                                />
                            </div>

                            <div className="vc-gt-toolbar">
                                <Button
                                    size="small"
                                    variant="secondary"
                                    disabled={!trimmedKey || !store.model || testingSingle}
                                    onClick={() => void handleTestSingleModel()}
                                >
                                    {testingSingle ? "Проверка..." : "Проверить модель"}
                                </Button>
                                <button
                                    type="button"
                                    className={`vc-gt-pill${onlyWorking ? " vc-gt-pill-active" : ""}`}
                                    onClick={() => setOnlyWorking(v => !v)}
                                >
                                    Только рабочие
                                </button>
                            </div>

                            <div className="vc-gt-field">
                                <label className="vc-gt-label">Запасная модель (Fallback при 429 / 503)</label>
                                <SearchableSelect
                                    options={fallbackOptions}
                                    value={fallbackOptions.find(o => o.value === (store.fallbackModel || NO_FALLBACK_VALUE))?.value}
                                    placeholder="Не использовать"
                                    maxVisibleItems={8}
                                    closeOnSelect={true}
                                    isDisabled={!trimmedKey}
                                    onChange={value => {
                                        if (typeof value === "string") {
                                            settings.store.fallbackModel = value === NO_FALLBACK_VALUE ? "" : value;
                                        }
                                    }}
                                />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {tab === "style" && (
                <div className="vc-gt-tab-content">
                    <div className="vc-gt-card">
                        <div className="vc-gt-card-header">
                            <div className="vc-gt-card-title">Статистика переводов</div>
                            <button
                                type="button"
                                className="vc-gt-chip-btn"
                                disabled={stats.total === 0}
                                onClick={() => {
                                    resetTranslationStats();
                                    showToast({ text: "Статистика сброшена", variant: "default" });
                                }}
                            >
                                <TrashIcon width={13} height={13} />
                                <span>Сбросить</span>
                            </button>
                        </div>

                        <div className="vc-gt-stats-grid">
                            <div className="vc-gt-stat-tile">
                                <div className="vc-gt-stat-value">{stats.total}</div>
                                <div className="vc-gt-stat-label">Переведено</div>
                            </div>
                            <div className="vc-gt-stat-tile">
                                <div className="vc-gt-stat-value vc-gt-stat-pos">{stats.cacheHits}</div>
                                <div className="vc-gt-stat-label">Из кеша</div>
                            </div>
                            <div className="vc-gt-stat-tile">
                                <div className="vc-gt-stat-value vc-gt-stat-brand">
                                    {stats.avgLatencyMs > 0 ? `${(stats.avgLatencyMs / 1000).toFixed(1)}с` : "—"}
                                </div>
                                <div className="vc-gt-stat-label">Средняя</div>
                            </div>
                        </div>

                        <div className="vc-gt-hint">
                            {stats.topModel
                                ? `Чаще всего: ${stats.topModel.name} (${stats.topModel.count})`
                                : "Переводов пока нет"}
                        </div>
                    </div>

                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">Глоссарий</div>
                        <div className="vc-gt-row-desc">
                            По одному правилу на строку: оставить как есть (<code>Ayanami</code>) или задать перевод (<code>buff = бафф</code>).
                        </div>
                        <textarea
                            className="vc-gt-textarea"
                            rows={4}
                            placeholder={"Vencord\nAyanami\nbuff = бафф"}
                            value={store.glossary ?? ""}
                            onChange={e => { settings.store.glossary = e.target.value; }}
                        />
                    </div>

                    <div className="vc-gt-card">
                        <div className="vc-gt-card-title">
                            <SparklesIcon width={14} height={14} className="vc-gt-inline-icon" /> Стиль перевода и системный промпт
                        </div>

                        <div className="vc-gt-pills">
                            {PROMPT_PRESETS.map(preset => {
                                const active = (store.customPrompt ?? "").trim() === preset.prompt;
                                return (
                                    <button
                                        key={preset.key}
                                        type="button"
                                        className={`vc-gt-pill${active ? " vc-gt-pill-active" : ""}`}
                                        onClick={() => { settings.store.customPrompt = preset.prompt; }}
                                    >
                                        {preset.label}
                                    </button>
                                );
                            })}
                        </div>

                        <textarea
                            className="vc-gt-textarea"
                            rows={4}
                            value={store.customPrompt ?? ""}
                            onChange={e => { settings.store.customPrompt = e.target.value; }}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}
