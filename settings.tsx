/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { definePluginSettings } from "@api/Settings";
import { Button } from "@components/Button";
import { OpenExternalIcon } from "@components/Icons";
import { Paragraph } from "@components/Paragraph";
import { OptionType } from "@utils/types";
import { Checkbox, React, SearchableSelect, useCallback, useEffect, useMemo, useRef, useState } from "@webpack/common";
import type { ReactNode } from "react";

import {
    clearTemporaryCooldowns,
    estimateFreeRpd,
    fetchAvailableModels,
    formatCompactCount,
    formatDurationMs,
    GeminiModel,
    getCachedModels,
    getKeyFingerprint,
    getModelChecks,
    getModelCooldownRemainingMs,
    getMsUntilPacificMidnight,
    getPacificDayKey,
    hydrateModelChecks,
    ModelCheckResult,
    notifyModelState,
    setModelCooldown,
    sortModelIdsByPower,
    subscribeModelState,
    testModel
} from "./api";

const DEFAULT_MODEL = "gemini-2.5-flash";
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

function ensureDailyUsageFresh(apiKey: string): boolean {
    const fp = getKeyFingerprint(apiKey);
    const today = getPacificDayKey();
    if (!fp) return false;

    if (settings.store.dailyUsageDate !== today || settings.store.dailyUsageKeyFingerprint !== fp) {
        settings.store.dailyUsageDate = today;
        settings.store.dailyUsageKeyFingerprint = fp;
        settings.store.dailyUsageCounts = {};
        settings.store.dailyExhaustedModels = [];
    }

    return true;
}

export function incrementDailyUsage(apiKey: string, modelId: string) {
    if (!ensureDailyUsageFresh(apiKey)) return;

    const id = modelId.trim().replace(/^models\//, "");
    if (!id) return;

    const current = settings.store.dailyUsageCounts ?? {};
    settings.store.dailyUsageCounts = {
        ...current,
        [id]: (current[id] ?? 0) + 1
    };

    notifyModelState();
}

export function markModelDailyExhausted(apiKey: string, modelId: string) {
    if (!ensureDailyUsageFresh(apiKey)) return;

    const id = modelId.trim().replace(/^models\//, "");
    if (!id) return;

    const exhausted = new Set(settings.store.dailyExhaustedModels ?? []);
    if (!exhausted.has(id)) {
        exhausted.add(id);
        settings.store.dailyExhaustedModels = Array.from(exhausted);
    }

    notifyModelState();
}

export function getDailyUsageSnapshot(apiKey: string): {
    counts: Record<string, number>;
    exhausted: Set<string>;
    totalToday: number;
} {
    const fp = getKeyFingerprint(apiKey);
    const today = getPacificDayKey();

    if (!fp || settings.store.dailyUsageDate !== today || settings.store.dailyUsageKeyFingerprint !== fp) {
        return { counts: {}, exhausted: new Set(), totalToday: 0 };
    }

    const counts = settings.store.dailyUsageCounts ?? {};
    const exhausted = new Set(settings.store.dailyExhaustedModels ?? []);
    const totalToday = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return { counts, exhausted, totalToday };
}

export function clearDailyExhausted(apiKey: string) {
    const fp = getKeyFingerprint(apiKey);
    if (fp && settings.store.dailyUsageKeyFingerprint === fp) {
        settings.store.dailyExhaustedModels = [];
    }

    clearTemporaryCooldowns(apiKey);
}

export function ensureChecksHydrated(apiKey: string) {
    const fp = getKeyFingerprint(apiKey);
    if (!fp) return;

    if (settings.store.cachedKeyFingerprint === fp) {
        hydrateModelChecks(
            apiKey,
            settings.store.workingModels ?? [],
            settings.store.noQuotaModels ?? []
        );
    }

    const today = getPacificDayKey();
    if (settings.store.dailyUsageDate === today && settings.store.dailyUsageKeyFingerprint === fp) {
        const exhausted = settings.store.dailyExhaustedModels ?? [];
        if (exhausted.length > 0) {
            const until = Date.now() + getMsUntilPacificMidnight();
            for (const id of exhausted) {
                if (getModelCooldownRemainingMs(apiKey, id) === 0) {
                    setModelCooldown(apiKey, id, until);
                }
            }
        }
    }
}

export function persistModelOutcome(apiKey: string, modelId: string, outcome: "ok" | "no_quota") {
    const fp = getKeyFingerprint(apiKey);
    const normalizedId = modelId.trim().replace(/^models\//, "");
    if (!fp || !normalizedId) return;

    if (settings.store.cachedKeyFingerprint !== fp) {
        settings.store.cachedKeyFingerprint = fp;
        settings.store.workingModels = [];
        settings.store.noQuotaModels = [];
    }

    const working = new Set(settings.store.workingModels ?? []);
    const noQuota = new Set(settings.store.noQuotaModels ?? []);

    if (outcome === "ok") {
        working.add(normalizedId);
        noQuota.delete(normalizedId);
    } else {
        noQuota.add(normalizedId);
        working.delete(normalizedId);
    }

    settings.store.workingModels = sortModelIdsByPower(Array.from(working));
    settings.store.noQuotaModels = Array.from(noQuota);
}

export function getPersistedWorkingChain(apiKey: string): string[] {
    const fp = getKeyFingerprint(apiKey);
    if (!fp || settings.store.cachedKeyFingerprint !== fp) return [];
    return sortModelIdsByPower(settings.store.workingModels ?? []);
}

export function getPersistedNoQuotaModels(apiKey: string): string[] {
    const fp = getKeyFingerprint(apiKey);
    if (!fp || settings.store.cachedKeyFingerprint !== fp) return [];
    return settings.store.noQuotaModels ?? [];
}

function formatUsageBadge(modelId: string, used: number): string {
    const est = estimateFreeRpd(modelId);
    if (est !== undefined && used <= est) {
        return `${used} / ~${formatCompactCount(est)}`;
    }

    return used > 0 ? `${used} за день` : "";
}

function getCheckPriority(check: ModelCheckResult | undefined): number {
    if (!check) return 2;
    switch (check.status) {
        case "ok":
            return 0;
        case "rate_limited":
            return 1;
        case "no_quota":
        case "error":
            return 3;
    }
}

function formatModelLabel(modelItem: GeminiModel, check: ModelCheckResult | undefined): string {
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

function buildModelOptions(
    models: GeminiModel[],
    checks: ReadonlyMap<string, ModelCheckResult>,
    onlyWorking: boolean
) {
    const filtered = onlyWorking
        ? models.filter(m => checks.get(m.id)?.status === "ok")
        : models;

    return filtered
        .map((m, index) => ({
            model: m,
            index,
            priority: getCheckPriority(checks.get(m.id))
        }))
        .sort((a, b) => a.priority - b.priority || a.index - b.index)
        .map(({ model: m }) => ({
            value: m.id,
            label: formatModelLabel(m, checks.get(m.id))
        }));
}

function useCatalogLoader(trimmedKey: string, onLoaded?: (list: GeminiModel[]) => void) {
    const [models, setModels] = useState<GeminiModel[]>(() =>
        trimmedKey ? (getCachedModels(trimmedKey) ?? []) : []
    );
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const requestIdRef = useRef(0);
    const onLoadedRef = useRef(onLoaded);
    onLoadedRef.current = onLoaded;

    const loadModels = useCallback(async (key: string, force = false) => {
        if (!key) {
            setModels([]);
            setError(null);
            setLoading(false);
            return;
        }

        if (!force) {
            const cached = getCachedModels(key);
            if (cached) {
                setModels(cached);
                setError(null);
                setLoading(false);
                onLoadedRef.current?.(cached);
                return;
            }
        }

        const reqId = ++requestIdRef.current;
        setLoading(true);
        setError(null);

        try {
            const list = await fetchAvailableModels(key, force);
            if (reqId !== requestIdRef.current) return;

            setModels(list);
            onLoadedRef.current?.(list);
        } catch (err) {
            if (reqId !== requestIdRef.current) return;
            setModels([]);
            setError(err instanceof Error ? err.message : String(err));
        } finally {
            if (reqId === requestIdRef.current) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        if (!trimmedKey) {
            requestIdRef.current++;
            setModels([]);
            setError(null);
            setLoading(false);
            return;
        }

        ensureChecksHydrated(trimmedKey);

        if (getCachedModels(trimmedKey)) {
            void loadModels(trimmedKey, false);
            return;
        }

        const timer = setTimeout(() => {
            void loadModels(trimmedKey, false);
        }, 450);

        return () => {
            clearTimeout(timer);
            requestIdRef.current++;
        };
    }, [trimmedKey, loadModels]);

    return { models, loading, error, loadModels };
}

function AutoChainSetting(): ReactNode {
    const { apiKey } = settings.use(["apiKey"]);
    const trimmedKey = (apiKey ?? "").trim();

    const [, setSyncTick] = useState(0);
    const [scanning, setScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState<{ done: number; total: number; ok: number; } | null>(null);
    const scanRunIdRef = useRef(0);

    useEffect(() => subscribeModelState(() => setSyncTick(t => t + 1)), []);

    const { models, loading, error, loadModels } = useCatalogLoader(trimmedKey);

    useEffect(() => {
        scanRunIdRef.current++;
        setScanning(false);
        setScanProgress(null);

        return () => {
            scanRunIdRef.current++;
        };
    }, [trimmedKey]);

    async function handleScanModels() {
        if (scanning) {
            scanRunIdRef.current++;
            setScanning(false);
            return;
        }

        if (!trimmedKey || loading) return;

        let catalog = models;
        if (catalog.length === 0) {
            try {
                catalog = await fetchAvailableModels(trimmedKey, false);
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
                const result = await testModel(trimmedKey, target.id);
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
        }
    }

    const checks = getModelChecks(trimmedKey);
    const workingChain = trimmedKey ? getPersistedWorkingChain(trimmedKey) : [];
    const noQuotaSet = new Set(trimmedKey ? getPersistedNoQuotaModels(trimmedKey) : []);
    const usage = trimmedKey
        ? getDailyUsageSnapshot(trimmedKey)
        : { counts: {}, exhausted: new Set<string>(), totalToday: 0 };

    const previewIds = workingChain.length > 0
        ? workingChain
        : sortModelIdsByPower(models.map(m => m.id)).filter(id => !noQuotaSet.has(id));

    return (
        <div className="vc-plugins-setting-section">
            <div className="vc-plugins-setting-content">
                <div className="vc-plugins-setting-label">
                    <Paragraph size="md" weight="medium" className="vc-plugins-setting-title">
                        Цепочка приоритета моделей
                    </Paragraph>
                    <Paragraph className="vc-plugins-setting-description">
                        Запрос идёт сверху вниз: от самой мощной модели к более быстрым и массовым, пропуская модели на паузе или без квоты.
                    </Paragraph>
                </div>

                <div className="vc-gemini-model-actions">
                    <Button
                        variant={scanning ? "dangerSecondary" : "secondary"}
                        size="small"
                        disabled={!trimmedKey || loading}
                        onClick={() => void handleScanModels()}
                    >
                        {scanning ? "Стоп" : "Найти рабочие"}
                    </Button>

                    <Button
                        variant="secondary"
                        size="small"
                        disabled={!trimmedKey || scanning}
                        onClick={() => clearDailyExhausted(trimmedKey)}
                    >
                        Сбросить паузы
                    </Button>

                    <Button
                        variant="secondary"
                        size="small"
                        disabled={!trimmedKey || loading || scanning}
                        onClick={() => void loadModels(trimmedKey, true)}
                    >
                        {loading ? "Загрузка..." : "Обновить каталог"}
                    </Button>

                    <Button
                        variant="secondary"
                        size="small"
                        className="vc-gemini-external-btn"
                        onClick={openAiStudioQuotas}
                    >
                        <span>Квоты в AI Studio</span>
                        <OpenExternalIcon className="vc-gemini-external-icon" />
                    </Button>
                </div>

                {error ? (
                    <Paragraph className="vc-gemini-model-error">
                        Ошибка загрузки каталога: {error}
                    </Paragraph>
                ) : !trimmedKey ? (
                    <Paragraph className="vc-gemini-model-status">
                        Укажите API-ключ выше, чтобы загрузить каталог моделей.
                    </Paragraph>
                ) : loading ? (
                    <Paragraph className="vc-gemini-model-status">
                        Загружаю каталог моделей...
                    </Paragraph>
                ) : scanning && scanProgress ? (
                    <Paragraph className="vc-gemini-model-status">
                        Проверяю модели: {scanProgress.done}/{scanProgress.total} · рабочих: {scanProgress.ok}
                    </Paragraph>
                ) : workingChain.length > 0 ? (
                    <Paragraph className="vc-gemini-model-ok">
                        Активная цепочка: {workingChain.length} рабочих моделей (от мощных к быстрым)
                    </Paragraph>
                ) : previewIds.length > 0 ? (
                    <Paragraph className="vc-gemini-model-status">
                        В каталоге {previewIds.length} моделей. Нажмите «Найти рабочие», чтобы заранее отсеять модели с limit: 0 (или переводите сразу — цепочка подберёт рабочую сама).
                    </Paragraph>
                ) : (
                    <Paragraph className="vc-gemini-model-status">
                        Подходящих текстовых моделей не найдено.
                    </Paragraph>
                )}

                {trimmedKey && (
                    <Paragraph className="vc-gemini-model-status">
                        Запросов плагина сегодня: {usage.totalToday} · сброс квот через {formatDurationMs(getMsUntilPacificMidnight())} (00:00 PT)
                    </Paragraph>
                )}

                {trimmedKey && previewIds.length > 0 && (
                    <div className="vc-gemini-chain-list">
                        {previewIds.map((id, idx) => {
                            const remMs = getModelCooldownRemainingMs(trimmedKey, id);
                            const check = checks.get(id);
                            const used = usage.counts[id] ?? 0;
                            const usageLabel = formatUsageBadge(id, used);

                            let badgeClass = "vc-gemini-chain-badge-muted";
                            let badgeText = "не проверена";

                            if (remMs > 0 && Number.isFinite(remMs)) {
                                badgeClass = "vc-gemini-chain-badge-wait";
                                badgeText = usage.exhausted.has(id)
                                    ? `⏳ лимит дня (${formatDurationMs(remMs)})`
                                    : `⏳ пауза ${formatDurationMs(remMs)}`;
                            } else if (check?.status === "ok") {
                                badgeClass = "vc-gemini-chain-badge-ok";
                                badgeText = "✓ готова";
                            }

                            return (
                                <div key={id} className="vc-gemini-chain-item">
                                    <span className="vc-gemini-chain-index">{idx + 1}.</span>
                                    <span className="vc-gemini-chain-name">{id}</span>
                                    {usageLabel && <span className="vc-gemini-chain-usage">{usageLabel}</span>}
                                    <span className={badgeClass}>{badgeText}</span>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

function ModelSetting(): ReactNode {
    const { apiKey, model } = settings.use(["apiKey", "model"]);
    const trimmedKey = (apiKey ?? "").trim();
    const currentModel = (model ?? "").trim();

    const [, setSyncTick] = useState(0);
    const [testingSingle, setTestingSingle] = useState(false);
    const [singleResult, setSingleResult] = useState<{ modelId: string; result: ModelCheckResult; } | null>(null);
    const [scanning, setScanning] = useState(false);
    const [scanProgress, setScanProgress] = useState<{ done: number; total: number; ok: number; } | null>(null);
    const [onlyWorking, setOnlyWorking] = useState(false);

    const scanRunIdRef = useRef(0);

    useEffect(() => subscribeModelState(() => setSyncTick(t => t + 1)), []);

    const { models, loading, error, loadModels } = useCatalogLoader(trimmedKey, list => {
        if (list.length > 0 && !settings.store.model) {
            settings.store.model = list.find(m => m.id === DEFAULT_MODEL)?.id ?? list[0].id;
        }
    });

    useEffect(() => {
        scanRunIdRef.current++;
        setScanning(false);
        setScanProgress(null);
        setSingleResult(null);
        setOnlyWorking(false);

        return () => {
            scanRunIdRef.current++;
        };
    }, [trimmedKey]);

    const checks = getModelChecks(trimmedKey);
    const checkedCount = models.reduce((acc, m) => acc + (checks.has(m.id) ? 1 : 0), 0);
    const okCount = models.reduce((acc, m) => acc + (checks.get(m.id)?.status === "ok" ? 1 : 0), 0);
    const isCurrentAvailable = !currentModel || models.some(m => m.id === currentModel);

    const options = useMemo(() => {
        const list = buildModelOptions(models, checks, onlyWorking);

        if (currentModel && !list.some(o => o.value === currentModel)) {
            const currentItem = models.find(m => m.id === currentModel);
            list.unshift({
                value: currentModel,
                label: currentItem
                    ? formatModelLabel(currentItem, checks.get(currentModel))
                    : models.length > 0
                        ? `${currentModel} (недоступна для этого ключа)`
                        : currentModel
            });
        }

        return list;
    }, [models, checks, onlyWorking, currentModel]);

    async function handleTestCurrent() {
        if (!trimmedKey || !currentModel || testingSingle || scanning) return;

        setTestingSingle(true);
        try {
            const result = await testModel(trimmedKey, currentModel);
            if (result.status === "ok") {
                persistModelOutcome(trimmedKey, currentModel, "ok");
                incrementDailyUsage(trimmedKey, currentModel);
            } else if (result.status === "no_quota") {
                persistModelOutcome(trimmedKey, currentModel, "no_quota");
            } else if (result.status === "rate_limited" && result.isDailyLimit) {
                markModelDailyExhausted(trimmedKey, currentModel);
            }
            setSingleResult({ modelId: currentModel, result });
        } finally {
            setTestingSingle(false);
        }
    }

    async function handleScanModels() {
        if (scanning) {
            scanRunIdRef.current++;
            setScanning(false);
            return;
        }

        if (!trimmedKey || loading || models.length === 0) return;

        const runId = ++scanRunIdRef.current;
        const targets = models.slice();
        let nextIndex = 0;
        let done = 0;
        let ok = 0;

        setScanning(true);
        setSingleResult(null);
        setScanProgress({ done: 0, total: targets.length, ok: 0 });

        const worker = async () => {
            while (nextIndex < targets.length && scanRunIdRef.current === runId) {
                const target = targets[nextIndex++];
                const result = await testModel(trimmedKey, target.id);
                if (scanRunIdRef.current !== runId) return;

                done++;
                if (result.status === "ok") {
                    persistModelOutcome(trimmedKey, target.id, "ok");
                    incrementDailyUsage(trimmedKey, target.id);
                    ok++;
                } else if (result.status === "no_quota") {
                    persistModelOutcome(trimmedKey, target.id, "no_quota");
                } else if (result.status === "rate_limited" && result.isDailyLimit) {
                    markModelDailyExhausted(trimmedKey, target.id);
                }

                setScanProgress({ done, total: targets.length, ok });
            }
        };

        const workerCount = Math.min(SCAN_CONCURRENCY, targets.length);
        await Promise.all(Array.from({ length: workerCount }, () => worker()));

        if (scanRunIdRef.current === runId) {
            setScanning(false);
            if (ok > 0) {
                setOnlyWorking(true);
            }
        }
    }

    const currentCheck = singleResult?.modelId === currentModel
        ? singleResult.result
        : checks.get(currentModel);

    const usage = trimmedKey
        ? getDailyUsageSnapshot(trimmedKey)
        : { counts: {}, exhausted: new Set<string>(), totalToday: 0 };
    const selectedUsed = currentModel ? (usage.counts[currentModel] ?? 0) : 0;
    const selectedEst = currentModel ? estimateFreeRpd(currentModel) : undefined;

    const placeholder = !trimmedKey
        ? "Сначала введите API-ключ"
        : loading
            ? "Загрузка моделей..."
            : error
                ? "Не удалось загрузить модели"
                : "Выберите модель Gemini";

    return (
        <div className="vc-plugins-setting-section">
            <div className="vc-plugins-setting-content">
                <div className="vc-plugins-setting-label">
                    <Paragraph size="md" weight="medium" className="vc-plugins-setting-title">
                        Model
                    </Paragraph>
                    <Paragraph className="vc-plugins-setting-description">
                        Модель Gemini (список загружается для указанного API-ключа)
                    </Paragraph>
                </div>

                <div className="vc-gemini-model-row">
                    <div className="vc-gemini-model-select">
                        <SearchableSelect
                            options={options}
                            value={options.find(o => o.value === currentModel)?.value}
                            placeholder={placeholder}
                            maxVisibleItems={8}
                            closeOnSelect={true}
                            isDisabled={!trimmedKey || options.length === 0}
                            onChange={value => {
                                if (typeof value === "string") {
                                    settings.store.model = value;
                                }
                            }}
                        />
                    </div>

                    <Button
                        variant="secondary"
                        size="medium"
                        className="vc-gemini-model-refresh"
                        disabled={!trimmedKey || loading || scanning}
                        onClick={() => void loadModels(trimmedKey, true)}
                    >
                        {loading ? "Загрузка..." : "Обновить"}
                    </Button>
                </div>

                <div className="vc-gemini-model-actions">
                    <Button
                        variant="secondary"
                        size="small"
                        disabled={!trimmedKey || !currentModel || testingSingle || scanning}
                        onClick={() => void handleTestCurrent()}
                    >
                        {testingSingle ? "Проверяю..." : "Проверить модель"}
                    </Button>

                    <Button
                        variant={scanning ? "dangerSecondary" : "secondary"}
                        size="small"
                        disabled={!trimmedKey || loading || (!scanning && models.length === 0)}
                        onClick={() => void handleScanModels()}
                    >
                        {scanning ? "Стоп" : "Найти рабочие"}
                    </Button>

                    <Button
                        variant="secondary"
                        size="small"
                        className="vc-gemini-external-btn"
                        onClick={openAiStudioQuotas}
                    >
                        <span>Квоты в AI Studio</span>
                        <OpenExternalIcon className="vc-gemini-external-icon" />
                    </Button>

                    {checkedCount > 0 && (
                        <Checkbox
                            value={onlyWorking}
                            onChange={(_, value) => setOnlyWorking(value)}
                            size={18}
                        >
                            <span className="vc-gemini-filter-label">
                                Только рабочие ({okCount})
                            </span>
                        </Checkbox>
                    )}
                </div>

                {error ? (
                    <Paragraph className="vc-gemini-model-error">
                        Ошибка загрузки моделей: {error}
                    </Paragraph>
                ) : !trimmedKey ? (
                    <Paragraph className="vc-gemini-model-status">
                        Укажите API-ключ выше, чтобы загрузить доступные модели.
                    </Paragraph>
                ) : loading ? (
                    <Paragraph className="vc-gemini-model-status">
                        Загружаю список доступных моделей...
                    </Paragraph>
                ) : scanning && scanProgress ? (
                    <Paragraph className="vc-gemini-model-status">
                        Проверяю модели: {scanProgress.done}/{scanProgress.total} · рабочих: {scanProgress.ok}
                    </Paragraph>
                ) : currentCheck ? (
                    currentCheck.status === "ok" ? (
                        <Paragraph className="vc-gemini-model-ok">
                            ✓ Модель «{currentModel}» работает (всего в каталоге: {models.length})
                        </Paragraph>
                    ) : (
                        <Paragraph className="vc-gemini-model-error">
                            ✕ {currentCheck.message}
                        </Paragraph>
                    )
                ) : models.length > 0 ? (
                    currentModel && !isCurrentAvailable ? (
                        <Paragraph className="vc-gemini-model-error">
                            Модель «{currentModel}» недоступна для этого ключа — выберите модель из списка (доступно: {models.length}).
                        </Paragraph>
                    ) : checkedCount > 0 ? (
                        <Paragraph className="vc-gemini-model-status">
                            В каталоге: {models.length} · проверено рабочих: {okCount}
                        </Paragraph>
                    ) : (
                        <Paragraph className="vc-gemini-model-status">
                            В каталоге моделей: {models.length}. Нажмите «Проверить модель» или «Найти рабочие», чтобы проверить квоты ключа.
                        </Paragraph>
                    )
                ) : (
                    <Paragraph className="vc-gemini-model-status">
                        Для этого API-ключа не найдено текстовых моделей.
                    </Paragraph>
                )}

                {trimmedKey && currentModel && (
                    <Paragraph className="vc-gemini-model-status">
                        Запросов плагина сегодня ({currentModel}): {selectedUsed}
                        {selectedEst !== undefined && selectedUsed <= selectedEst ? ` / ~${formatCompactCount(selectedEst)}` : ""}
                        {" "}· всего: {usage.totalToday} · сброс через {formatDurationMs(getMsUntilPacificMidnight())}
                    </Paragraph>
                )}
            </div>
        </div>
    );
}

function FallbackModelSetting(): ReactNode {
    const { apiKey, model, fallbackModel } = settings.use(["apiKey", "model", "fallbackModel"]);
    const trimmedKey = (apiKey ?? "").trim();
    const currentModel = (model ?? "").trim();
    const currentFallback = (fallbackModel ?? "").trim();

    const [, setSyncTick] = useState(0);
    useEffect(() => subscribeModelState(() => setSyncTick(t => t + 1)), []);

    const models = trimmedKey ? (getCachedModels(trimmedKey) ?? []) : [];
    const checks = getModelChecks(trimmedKey);

    const options = useMemo(() => {
        const filtered = models.filter(m => m.id !== currentModel);
        const list = [
            { value: NO_FALLBACK_VALUE, label: "Не использовать" },
            ...buildModelOptions(filtered, checks, false)
        ];

        if (currentFallback && !list.some(o => o.value === currentFallback)) {
            list.splice(1, 0, {
                value: currentFallback,
                label: models.length > 0
                    ? `${currentFallback} (недоступна для этого ключа)`
                    : currentFallback
            });
        }

        return list;
    }, [models, checks, currentModel, currentFallback]);

    const selectedValue = currentFallback || NO_FALLBACK_VALUE;

    return (
        <div className="vc-plugins-setting-section">
            <div className="vc-plugins-setting-content">
                <div className="vc-plugins-setting-label">
                    <Paragraph size="md" weight="medium" className="vc-plugins-setting-title">
                        Fallback Model
                    </Paragraph>
                    <Paragraph className="vc-plugins-setting-description">
                        Запасная модель, если основная вернёт ошибку квоты или перегрузки (429 / 503 / limit: 0)
                    </Paragraph>
                </div>

                <SearchableSelect
                    options={options}
                    value={options.find(o => o.value === selectedValue)?.value}
                    placeholder="Не использовать"
                    maxVisibleItems={8}
                    closeOnSelect={true}
                    isDisabled={!trimmedKey && !currentFallback}
                    onChange={value => {
                        if (typeof value === "string") {
                            settings.store.fallbackModel = value === NO_FALLBACK_VALUE ? "" : value;
                        }
                    }}
                />
            </div>
        </div>
    );
}

export const settings = definePluginSettings({
    apiKey: {
        type: OptionType.STRING,
        displayName: "API Key",
        description: "API-ключ из Google AI Studio (AIza... или AQ....)",
        placeholder: "AIza... или AQ....",
        default: ""
    },
    autoChain: {
        type: OptionType.BOOLEAN,
        displayName: "Авто-цепочка моделей (от мощных к быстрым)",
        description: "Сначала использует самые мощные доступные модели, а при лимите (429) или перегрузке (503) автоматически спускается по цепочке ниже, чтобы перевод работал всегда",
        default: true
    },
    autoChainConfig: {
        type: OptionType.COMPONENT,
        component: () => <AutoChainSetting />
    },
    model: {
        type: OptionType.COMPONENT,
        default: DEFAULT_MODEL,
        component: () => <ModelSetting />
    },
    fallbackModel: {
        type: OptionType.COMPONENT,
        default: "",
        component: () => <FallbackModelSetting />
    },
    targetLanguage: {
        type: OptionType.STRING,
        displayName: "Target Language",
        description: "Язык перевода входящих сообщений",
        default: "русский"
    },
    outgoingLanguage: {
        type: OptionType.STRING,
        displayName: "Язык исходящих сообщений",
        description: "Язык, на который переводятся твои исходящие сообщения",
        default: "английский"
    },
    outgoingConfirm: {
        type: OptionType.BOOLEAN,
        displayName: "Подтверждать перевод перед отправкой",
        description: "Открывать окно предпросмотра перед отправкой переведённого сообщения",
        default: false
    },
    outgoingPrefixEnabled: {
        type: OptionType.BOOLEAN,
        displayName: "Префиксы перевода (!en, !tr, !raw)",
        description: "Разовый перевод через !en / !tr / !jp или отправка оригинала через !raw",
        default: true
    }
}, {
    autoChainConfig: {
        hidden() { return !this.store.autoChain; }
    },
    model: {
        hidden() { return this.store.autoChain; }
    },
    fallbackModel: {
        hidden() { return this.store.autoChain; }
    }
}).withPrivateSettings<{
    cachedKeyFingerprint?: string;
    workingModels?: string[];
    noQuotaModels?: string[];
    dailyUsageDate?: string;
    dailyUsageKeyFingerprint?: string;
    dailyUsageCounts?: Record<string, number>;
    dailyExhaustedModels?: string[];
    outgoingChannels?: string[];
}>();

export function isChannelOutgoingEnabled(channelId?: string | null): boolean {
    if (!channelId) return false;
    return (settings.store.outgoingChannels ?? []).includes(channelId);
}

export function toggleChannelOutgoing(channelId: string): boolean {
    const next = new Set(settings.store.outgoingChannels ?? []);
    let enabled: boolean;

    if (next.has(channelId)) {
        next.delete(channelId);
        enabled = false;
    } else {
        next.add(channelId);
        enabled = true;
    }

    settings.store.outgoingChannels = Array.from(next);
    return enabled;
}
