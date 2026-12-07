/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import { IpcMainInvokeEvent, net } from "electron";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export interface NativeHttpResult {
    status: number;
    body: string;
}

function formatNetworkError(err: unknown): string {
    if (err instanceof Error) {
        if (err.name === "AbortError") {
            return "Превышено время ожидания ответа (таймаут)";
        }

        const { cause } = err as Error & { cause?: unknown; };
        if (cause instanceof Error) {
            const { code } = cause as Error & { code?: string; };
            const detail = code ? `${code}: ${cause.message}` : cause.message;
            if (detail) return detail;
        } else if (cause !== undefined) {
            return String(cause);
        }

        return err.message || String(err);
    }

    return String(err);
}

async function fetchOnce(url: string, init: RequestInit, timeoutMs: number) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
        if (typeof net?.fetch === "function") {
            return await net.fetch(url, { ...init, signal: controller.signal } as any);
        }

        return await fetch(url, { ...init, signal: controller.signal });
    } finally {
        clearTimeout(timer);
    }
}

async function fetchWithRetry(url: string, init: RequestInit, timeoutMs: number, retries = 1): Promise<NativeHttpResult> {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const res = await fetchOnce(url, init, timeoutMs);
            const body = await res.text();
            return { status: res.status, body };
        } catch (err) {
            if (attempt < retries) {
                await new Promise(resolve => setTimeout(resolve, 350));
                continue;
            }

            return { status: -1, body: formatNetworkError(err) };
        }
    }

    return { status: -1, body: "Неизвестная ошибка сети" };
}

export async function listModels(_: IpcMainInvokeEvent, apiKey: string, pageToken?: string): Promise<NativeHttpResult> {
    const params = new URLSearchParams({ pageSize: "1000" });
    if (pageToken) {
        params.set("pageToken", pageToken);
    }

    return fetchWithRetry(
        `${GEMINI_API_BASE}/models?${params.toString()}`,
        {
            method: "GET",
            headers: { "x-goog-api-key": apiKey }
        },
        15_000,
        1
    );
}

export async function generateContent(_: IpcMainInvokeEvent, apiKey: string, model: string, payload: string): Promise<NativeHttpResult> {
    const encodedModel = encodeURIComponent(model);

    return fetchWithRetry(
        `${GEMINI_API_BASE}/models/${encodedModel}:generateContent`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey
            },
            body: payload
        },
        30_000,
        1
    );
}
