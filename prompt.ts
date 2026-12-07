/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

export const MAX_TRANSLATION_CACHE = 300;
export const CACHE_ENTRY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const BATCH_MAX_ITEMS = 15;
export const BATCH_MAX_CHARS = 4200;
export const MAX_PROMPT_CONTEXT_LINES = 7;

const MAX_PERSISTED_ENTRIES = 240;
const MAX_PERSISTED_VALUE_CHARS = 1800;
const MAX_PERSISTED_BYTES = 140_000;

export type TranslationDirection = "incoming" | "outgoing";

export const QUICK_LANGUAGES = [
    { value: "Русский", label: "Русский" },
    { value: "English", label: "English" },
    { value: "Українська", label: "Українська" },
    { value: "Deutsch", label: "Deutsch" },
    { value: "Español", label: "Español" },
    { value: "日本語", label: "日本語" }
] as const;

export const SHORT_LANGUAGES = [
    { value: "Русский", label: "RU" },
    { value: "English", label: "EN" },
    { value: "Українська", label: "UK" },
    { value: "Deutsch", label: "DE" },
    { value: "Español", label: "ES" },
    { value: "日本語", label: "JP" }
] as const;

export const DEFAULT_CUSTOM_PROMPT =
    "Translate the Discord chat message accurately preserving tone, slang, humor, and formatting. Adapt naturally for a native speaker. Return ONLY the translated text without quotes, prefixes, or explanations.";

export const PROMPT_PRESETS = [
    {
        key: "standard",
        label: "Стандартный",
        prompt: DEFAULT_CUSTOM_PROMPT
    },
    {
        key: "casual",
        label: "Живой / сленг",
        prompt:
            "Translate the message into natural, casual everyday language keeping Discord slang, irony, lowercase vibe, and emojis. Return ONLY the translated text."
    },
    {
        key: "formal",
        label: "Деловой",
        prompt:
            "Translate the message cleanly in a clear, polite, and natural style preserving formatting. Return ONLY the translated text."
    },
    {
        key: "concise",
        label: "Краткий",
        prompt:
            "Translate the message concisely and clearly, keeping the exact meaning without filler. Return ONLY the translated text."
    }
] as const;

export interface CachedTranslationEntry {
    translated: string;
    usedModel: string;
    targetLang: string;
    savedAt?: number;
}

interface PersistedCachePayload {
    v: 1;
    entries: Array<[string, CachedTranslationEntry]>;
}

export interface PreparedBatchItem {
    id: string;
    text: string;
    cacheKey: string;
    masked: string;
    tokens: string[];
}

const translationCache = new Map<string, CachedTranslationEntry>();
const cacheListeners = new Set<() => void>();

function hashString32(input: string, seed: number): string {
    let hash = seed >>> 0;
    for (let i = 0; i < input.length; i++) {
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
}

export function compactCacheKey(key: string): string {
    if (key.length <= 64) return key;

    const h1 = hashString32(key, 2166136261);
    const h2 = hashString32(key, 0x9e3779b9);
    const h3 = hashString32(key.slice(-128), 0x85ebca6b);
    return `h:${key.length}:${h1}:${h2}:${h3}`;
}

function notifyCacheState() {
    for (const cb of cacheListeners) {
        cb();
    }
}

export function subscribeCacheState(cb: () => void): () => void {
    cacheListeners.add(cb);
    return () => {
        cacheListeners.delete(cb);
    };
}

export function getCacheSize(): number {
    return translationCache.size;
}

export function clearTranslationCache(): void {
    if (translationCache.size === 0) return;
    translationCache.clear();
    notifyCacheState();
}

export function getCachedTranslation(key: string, now = Date.now()): CachedTranslationEntry | undefined {
    const storageKey = compactCacheKey(key);
    const hit = translationCache.get(storageKey);
    if (!hit) return undefined;

    if (hit.savedAt !== undefined && now - hit.savedAt > CACHE_ENTRY_TTL_MS) {
        translationCache.delete(storageKey);
        notifyCacheState();
        return undefined;
    }

    translationCache.delete(storageKey);
    translationCache.set(storageKey, hit);
    return hit;
}

export function setCachedTranslation(
    key: string,
    value: CachedTranslationEntry,
    maxEntries = MAX_TRANSLATION_CACHE,
    now = Date.now()
): void {
    const storageKey = compactCacheKey(key);
    const entry: CachedTranslationEntry = {
        translated: value.translated,
        usedModel: value.usedModel,
        targetLang: value.targetLang,
        savedAt: value.savedAt ?? now
    };

    if (translationCache.has(storageKey)) {
        translationCache.delete(storageKey);
    } else if (translationCache.size >= maxEntries) {
        const oldestKey = translationCache.keys().next().value;
        if (oldestKey !== undefined) {
            translationCache.delete(oldestKey);
        }
    }

    translationCache.set(storageKey, entry);
    notifyCacheState();
}

export function exportTranslationCache(
    maxItems = MAX_PERSISTED_ENTRIES,
    now = Date.now()
): string {
    const all = Array.from(translationCache.entries());
    const kept: Array<[string, CachedTranslationEntry]> = [];
    let totalChars = 32;

    for (let i = all.length - 1; i >= 0 && kept.length < maxItems; i--) {
        const [key, entry] = all[i];

        if (entry.savedAt !== undefined && now - entry.savedAt > CACHE_ENTRY_TTL_MS) {
            continue;
        }
        if (entry.translated.length > MAX_PERSISTED_VALUE_CHARS) {
            continue;
        }

        const approxSize = key.length + entry.translated.length + entry.usedModel.length + 64;
        if (totalChars + approxSize > MAX_PERSISTED_BYTES) {
            break;
        }

        totalChars += approxSize;
        kept.push([key, entry]);
    }

    kept.reverse();

    const payload: PersistedCachePayload = { v: 1, entries: kept };
    return JSON.stringify(payload);
}

export function hydrateTranslationCache(
    raw: string,
    now = Date.now(),
    maxEntries = MAX_TRANSLATION_CACHE
): number {
    if (!raw) return 0;

    try {
        const parsed = JSON.parse(raw) as Partial<PersistedCachePayload>;
        if (!Array.isArray(parsed.entries)) return 0;

        let loaded = 0;

        for (const item of parsed.entries) {
            if (!Array.isArray(item) || item.length !== 2) continue;

            const [key, entry] = item;
            if (
                typeof key !== "string"
                || !key
                || !entry
                || typeof entry !== "object"
                || typeof entry.translated !== "string"
                || typeof entry.usedModel !== "string"
                || typeof entry.targetLang !== "string"
            ) {
                continue;
            }

            const savedAt = typeof entry.savedAt === "number" ? entry.savedAt : now;
            if (now - savedAt > CACHE_ENTRY_TTL_MS) continue;

            if (!translationCache.has(key)) {
                if (translationCache.size >= maxEntries) {
                    const oldestKey = translationCache.keys().next().value;
                    if (oldestKey !== undefined) {
                        translationCache.delete(oldestKey);
                    }
                }

                translationCache.set(key, {
                    translated: entry.translated,
                    usedModel: entry.usedModel,
                    targetLang: entry.targetLang,
                    savedAt
                });
                loaded += 1;
            }
        }

        if (loaded > 0) notifyCacheState();
        return loaded;
    } catch {
        return 0;
    }
}

export function buildGlossaryRules(rawGlossary: string, sourceText: string): string {
    if (!rawGlossary.trim()) return "";

    const textLower = sourceText.toLowerCase();
    const rules: string[] = [];

    for (const line of rawGlossary.split(/\r?\n/)) {
        const entry = line.trim();
        if (!entry || entry.startsWith("#") || entry.startsWith("//")) continue;

        const mapMatch = /^(.+?)\s*(?:=|->|=>)\s*(.+)$/.exec(entry);
        if (mapMatch) {
            const source = mapMatch[1].trim();
            const target = mapMatch[2].trim();
            if (source && target && textLower.includes(source.toLowerCase())) {
                rules.push(`- Translate "${source}" as "${target}"`);
            }
        } else if (textLower.includes(entry.toLowerCase())) {
            rules.push(`- Keep "${entry}" untranslated`);
        }

        if (rules.length >= 12) break;
    }

    return rules.length > 0 ? `\nGlossary rules:\n${rules.join("\n")}` : "";
}

export function buildTranslationCacheKey(
    targetLang: string,
    customPrompt: string,
    glossaryBlock: string,
    contextBlock: string,
    text: string
): string {
    return `${targetLang}\0${customPrompt}\0${glossaryBlock}\0${contextBlock}\0${text}`;
}

export function buildSingleTranslationPrompt(params: {
    customPrompt: string;
    targetLang: string;
    masked: string;
    hasPlaceholders: boolean;
    glossaryBlock: string;
    contextLines?: readonly string[];
    replyContext?: string;
    mode?: TranslationDirection;
}): { prompt: string; contextBlock: string; } {
    const mode: TranslationDirection = params.mode ?? "incoming";
    const contextLines = params.contextLines?.length
        ? params.contextLines.slice(-MAX_PROMPT_CONTEXT_LINES)
        : [];
    const replyContext = params.replyContext?.trim() || "";
    const hasDialogueContext = contextLines.length > 0 || Boolean(replyContext);

    const contextParts: string[] = [];

    if (contextLines.length > 0) {
        const header = mode === "outgoing"
            ? "Recent dialogue messages in chronological order (CONTEXT ONLY — DO NOT translate, summarize, or repeat them):"
            : "Previous chat messages (CONTEXT ONLY — DO NOT translate or repeat them; use them to understand references, pronouns, tone, and slang):";
        contextParts.push(`\n${header}\n${contextLines.join("\n")}`);
    }

    if (replyContext) {
        const replyHeader = mode === "outgoing"
            ? "Direct message being replied to (CONTEXT ONLY — make sure the translation directly answers or references it):"
            : "Message being replied to (CONTEXT ONLY):";
        contextParts.push(`\n${replyHeader}\n${replyContext}`);
    }

    const rawContextBlock = contextParts.join("");
    const placeholderRule = params.hasPlaceholders
        ? "\nKeep placeholders like [[T0]], [[T1]] strictly unchanged."
        : "";
    const directionRule = mode === "outgoing" && hasDialogueContext
        ? '\nYou are translating the user\'s ("You") NEXT outgoing reply so it fits naturally and accurately into the dialogue above. Match the conversation\'s tone, slang/formality, pronouns, names, and references to what was just said. Return ONLY the translated reply for Target Text below, with no speaker label, quotes, or explanations.'
        : hasDialogueContext
            ? "\nReturn ONLY the translation of the Target Text below, with no speaker label or explanations."
            : "";
    const basePrompt = params.customPrompt.trim() || DEFAULT_CUSTOM_PROMPT;
    const prompt = `${basePrompt}${placeholderRule}${params.glossaryBlock}${rawContextBlock}${directionRule}\nTarget language: ${params.targetLang}\n\nTarget Text:\n${params.masked}`;
    const cacheContextBlock = mode === "outgoing" ? `[outgoing]${rawContextBlock}` : rawContextBlock;

    return { prompt, contextBlock: cacheContextBlock };
}

export function buildBatchTranslationPrompt(params: {
    customPrompt: string;
    targetLang: string;
    chunk: readonly PreparedBatchItem[];
    rawGlossary: string;
}): string {
    const payload: Record<string, string> = {};
    let hasPlaceholders = false;

    for (let i = 0; i < params.chunk.length; i++) {
        payload[String(i)] = params.chunk[i].masked;
        if (params.chunk[i].tokens.length > 0) hasPlaceholders = true;
    }

    const glossaryBlock = buildGlossaryRules(
        params.rawGlossary,
        params.chunk.map(item => item.text).join("\n")
    );
    const placeholderRule = hasPlaceholders
        ? "Keep placeholders like [[T0]], [[T1]] strictly unchanged."
        : "";
    const basePrompt = params.customPrompt.trim() || DEFAULT_CUSTOM_PROMPT;

    return [
        basePrompt,
        `Translate EVERY value in the JSON object below into ${params.targetLang}.`,
        "Messages are ordered chronologically; use neighboring messages as context for slang or short replies, but translate each key independently.",
        'Return ONLY a valid JSON object with the exact same numeric string keys ("0", "1", ...) mapped to the translated strings. No markdown or extra text.',
        placeholderRule,
        glossaryBlock.trim(),
        "",
        JSON.stringify(payload)
    ]
        .filter(Boolean)
        .join("\n");
}

export function parseBatchJson(raw: string): Record<string, string> | null {
    let cleaned = raw.trim();

    if (cleaned.startsWith("```")) {
        cleaned = cleaned
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/, "")
            .trim();
    }

    const tryParse = (candidate: string): unknown => {
        try {
            return JSON.parse(candidate);
        } catch {
            return null;
        }
    };

    let parsed = tryParse(cleaned);

    if (!parsed) {
        const firstBrace = cleaned.indexOf("{");
        const lastBrace = cleaned.lastIndexOf("}");
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            parsed = tryParse(cleaned.slice(firstBrace, lastBrace + 1));
        }
    }

    if (!parsed) {
        const firstBracket = cleaned.indexOf("[");
        const lastBracket = cleaned.lastIndexOf("]");
        if (firstBracket !== -1 && lastBracket > firstBracket) {
            parsed = tryParse(cleaned.slice(firstBracket, lastBracket + 1));
        }
    }

    if (!parsed || typeof parsed !== "object") return null;

    const mapped: Record<string, string> = {};

    if (Array.isArray(parsed)) {
        for (let i = 0; i < parsed.length; i++) {
            const val = parsed[i];
            if (typeof val === "string" && val.trim()) {
                mapped[String(i)] = val.trim();
            }
        }
    } else {
        for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
            if (typeof val === "string" && val.trim()) {
                mapped[key] = val.trim();
            }
        }
    }

    return Object.keys(mapped).length > 0 ? mapped : null;
}

export function collectBatchMatches(
    chunk: readonly PreparedBatchItem[],
    parsed: Readonly<Record<string, string>>
): {
    matched: Array<{ item: PreparedBatchItem; rawTranslated: string; }>;
    missing: PreparedBatchItem[];
} {
    const matched: Array<{ item: PreparedBatchItem; rawTranslated: string; }> = [];
    const missing: PreparedBatchItem[] = [];

    for (let i = 0; i < chunk.length; i++) {
        const item = chunk[i];
        const rawTranslated = parsed[String(i)];
        if (rawTranslated) {
            matched.push({ item, rawTranslated });
        } else {
            missing.push(item);
        }
    }

    return { matched, missing };
}

export function chunkBatchItems(
    items: readonly PreparedBatchItem[],
    maxItems = BATCH_MAX_ITEMS,
    maxChars = BATCH_MAX_CHARS
): PreparedBatchItem[][] {
    const chunks: PreparedBatchItem[][] = [];
    let current: PreparedBatchItem[] = [];
    let currentChars = 0;

    for (const item of items) {
        const itemChars = item.masked.length + 12;

        if (
            current.length > 0
            && (current.length >= maxItems || currentChars + itemChars > maxChars)
        ) {
            chunks.push(current);
            current = [];
            currentChars = 0;
        }

        current.push(item);
        currentChars += itemChars;
    }

    if (current.length > 0) chunks.push(current);
    return chunks;
}
