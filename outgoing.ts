/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

const PROTECTED_TOKEN_RE =
    /```[\s\S]*?```|`[^`\n]+`|<a?:[\w~]+:\d{15,22}>|<(?:@!?|@&|#|t:|\/[\w -]+:)\d{1,22}(?::[tTdDfFR])?>|https?:\/\/[^\s<>()]+/g;

const LETTER_RE =
    /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;

const CYRILLIC_RE = /[\u0400-\u04ff]/g;
const JAPANESE_KANA_RE = /[\u3040-\u30ff]/g;
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/g;
const HANGUL_RE = /[\uac00-\ud7af]/g;
const ASCII_LATIN_RE = /[A-Za-z]/g;
const ENGLISH_WORD_RE =
    /\b(?:the|and|that|have|for|not|with|you|this|but|his|from|they|are|was|were|will|what|when|your|just|like|know|about|would|there|their|can|don't|it's|i'm|you're)\b/gi;

const PREFIX_LANG_MAP: Readonly<Record<string, string>> = {
    en: "English",
    ru: "Russian",
    uk: "Ukrainian",
    ua: "Ukrainian",
    de: "German",
    es: "Spanish",
    fr: "French",
    it: "Italian",
    pt: "Portuguese",
    pl: "Polish",
    ja: "Japanese",
    jp: "Japanese",
    ko: "Korean",
    kr: "Korean",
    zh: "Chinese",
    cn: "Chinese",
    tr: "Turkish",
    tur: "Turkish"
};

const RAW_PREFIX_RE = /^!(?:raw)?\s+([\s\S]+)$/i;
const LANG_PREFIX_RE = /^!([a-z]{2,4})\s+([\s\S]+)$/i;

export interface ProtectedText {
    masked: string;
    tokens: string[];
    hasTranslatable: boolean;
}

export interface OutgoingParseOptions {
    channelEnabled: boolean;
    prefixEnabled: boolean;
    outgoingLang: string;
}

export type OutgoingParseResult =
    | { action: "passthrough"; text: string; }
    | { action: "raw"; text: string; }
    | { action: "translate"; text: string; targetLang: string; forced: boolean; };

export function protectDiscordTokens(text: string): ProtectedText {
    const tokens: string[] = [];
    const masked = text.replace(PROTECTED_TOKEN_RE, match => {
        const index = tokens.length;
        tokens.push(match);
        return `[[T${index}]]`;
    });

    const plain = masked.replace(/\[\[T\d+\]\]/g, "");
    const letters = plain.match(LETTER_RE);

    return {
        masked,
        tokens,
        hasTranslatable: Boolean(letters && letters.length > 0)
    };
}

export function restoreDiscordTokens(text: string, tokens: readonly string[]): string {
    if (!tokens.length) return text;

    return text.replace(/\[\[\s*T(\d+)\s*\]\]/gi, (full, rawIndex: string) => {
        const index = Number(rawIndex);
        return index >= 0 && index < tokens.length ? tokens[index] : full;
    });
}

export function hasTranslatableText(text: string): boolean {
    return protectDiscordTokens(text).hasTranslatable;
}

export function isAlreadyInTargetScript(text: string, targetLang: string): boolean {
    const { masked } = protectDiscordTokens(text);
    const plain = masked.replace(/\[\[T\d+\]\]/g, "");
    const letters = plain.match(LETTER_RE);

    if (!letters || letters.length < 3) return false;

    const lang = targetLang.trim().toLowerCase();

    if (
        lang.includes("russian") ||
        lang.includes("рус") ||
        lang.includes("ukrainian") ||
        lang.includes("укр")
    ) {
        const cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;
        return cyrillic / letters.length >= 0.8;
    }

    if (lang.includes("japanese") || lang.includes("япон")) {
        const kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        const cjk = plain.match(CJK_RE)?.length ?? 0;
        return kana > 0 && cjk / letters.length >= 0.6;
    }

    if (lang.includes("korean") || lang.includes("корей")) {
        const hangul = plain.match(HANGUL_RE)?.length ?? 0;
        return hangul / letters.length >= 0.7;
    }

    if (lang.includes("english") || lang.includes("англ")) {
        const ascii = plain.match(ASCII_LATIN_RE)?.length ?? 0;
        if (ascii / letters.length < 0.95) return false;

        const englishHits = plain.match(ENGLISH_WORD_RE)?.length ?? 0;
        return englishHits >= 2 || (englishHits >= 1 && letters.length <= 24);
    }

    return false;
}

export function parseOutgoingMessage(
    rawContent: string,
    options: OutgoingParseOptions
): OutgoingParseResult {
    if (!rawContent || !rawContent.trim()) {
        return { action: "passthrough", text: rawContent };
    }

    const trimmedStart = rawContent.trimStart();
    if (trimmedStart.startsWith("/")) {
        return { action: "passthrough", text: rawContent };
    }

    const defaultLang = options.outgoingLang.trim() || "English";

    if (options.prefixEnabled) {
        if (options.channelEnabled) {
            const rawMatch = RAW_PREFIX_RE.exec(trimmedStart);
            if (rawMatch) {
                return { action: "raw", text: rawMatch[1] };
            }
        }

        const langMatch = LANG_PREFIX_RE.exec(trimmedStart);
        if (langMatch) {
            const code = langMatch[1].toLowerCase();
            const body = langMatch[2];
            const targetLang = code === "tr" ? defaultLang : PREFIX_LANG_MAP[code];

            if (targetLang) {
                if (hasTranslatableText(body)) {
                    return { action: "translate", text: body, targetLang, forced: true };
                }

                return { action: "raw", text: body };
            }
        }
    }

    if (options.channelEnabled) {
        if (!hasTranslatableText(rawContent) || isAlreadyInTargetScript(rawContent, defaultLang)) {
            return { action: "passthrough", text: rawContent };
        }

        return {
            action: "translate",
            text: rawContent,
            targetLang: defaultLang,
            forced: false
        };
    }

    return { action: "passthrough", text: rawContent };
}
