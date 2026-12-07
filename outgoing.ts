/*
 * Vencord, a Discord client mod
 * Copyright (c) 2026 Vendicated and contributors
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Message } from "@vencord/discord-types";

export const DISCORD_MAX_MESSAGE_LENGTH = 2000;
export const DISCORD_NITRO_MESSAGE_LENGTH = 4000;

const PROTECTED_TOKEN_RE =
    /```[\s\S]*?```|`[^`\n]+`|<a?:[\w~]+:\d{15,22}>|<(?:@!?|@&|#|t:|\/[\w -]+:)\d{1,22}(?::[tTdDfFR])?>|https?:\/\/(?:[^\s<>()]|\([^\s<>()]*\))+/g;

const LETTER_RE =
    /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;

const CYRILLIC_RE = /[\u0400-\u04ff]/g;
const CYRILLIC_WORD_RE = /[\u0400-\u04ff]+/g;
const NON_RUSSIAN_CYRILLIC_RE = /[єіїґўђјљњћџѓќѕЄІЇҐЎЂЈЉЊЋЏЃЌЅ]/;
const NON_UKRAINIAN_CYRILLIC_RE = /[ёъыэўђјљњћџѓќѕЁЪЫЭЎЂЈЉЊЋЏЃЌЅ]/;
const UKRAINIAN_SPECIFIC_RE = /[єіїґЄІЇҐ]/;
const JAPANESE_KANA_RE = /[\u3040-\u30ff]/g;
const HANZI_RE = /[\u3400-\u9fff]/g;
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/g;
const HANGUL_RE = /[\uac00-\ud7af]/g;
const ASCII_LATIN_RE = /[A-Za-z]/g;
const LATIN_EXTENDED_RE = /[A-Za-z\u00c0-\u024f]/g;
const LATIN_WORD_RE = /[A-Za-z\u00c0-\u024f']+/g;
const ENGLISH_WORD_RE =
    /\b(?:the|and|that|have|for|not|with|you|this|but|his|from|they|are|was|were|will|what|when|your|just|like|know|about|would|there|their|can|don't|it's|i'm|you're)\b/gi;

const GERMAN_SPECIAL_RE = /[äöüßÄÖÜ]/;
const GERMAN_WORDS = new Set([
    "ich", "nicht", "und", "das", "ist", "ein", "eine", "einen", "mit", "für",
    "auf", "aber", "auch", "wie", "wir", "sie", "haben", "sind", "kann", "schon",
    "noch", "oder", "wenn", "dass", "einfach", "bitte", "danke", "hallo", "warum",
    "heute", "hier", "sehr", "mehr", "alles", "nichts", "immer", "jetzt"
]);

const SPANISH_SPECIAL_RE = /[ñ¿¡Ñ]/;
const SPANISH_WORDS = new Set([
    "que", "para", "pero", "como", "está", "estoy", "están", "muy", "también",
    "porque", "cuando", "hola", "gracias", "bueno", "puede", "tengo", "tiene",
    "todo", "nada", "algo", "aquí", "ahora", "siempre", "nunca", "donde",
    "quien", "esto", "eso", "más", "por", "con", "una", "los", "las"
]);

const FRENCH_SPECIAL_RE = /[çœæàâèéêëîïôùûÇŒÆÀÂÈÉÊËÎÏÔÙÛ]/;
const FRENCH_WORDS = new Set([
    "mais", "avec", "pour", "dans", "sont", "c'est", "j'ai", "vous", "nous",
    "très", "aussi", "tout", "rien", "bien", "merci", "bonjour", "salut",
    "quoi", "pourquoi", "comment", "toujours", "jamais", "ici", "maintenant",
    "peut", "faire", "être", "avoir", "suis", "pas", "les", "des", "une", "est"
]);

const TURKISH_SPECIAL_RE = /[ğşıİĞŞ]/;
const TURKISH_WORDS = new Set([
    "bir", "ve", "bu", "için", "değil", "ama", "çok", "nasıl", "neden", "evet",
    "hayır", "teşekkür", "merhaba", "selam", "şimdi", "burada", "ben", "sen",
    "biz", "olan", "var", "yok", "gibi", "daha", "sonra", "kadar", "şey"
]);

const POLISH_SPECIAL_RE = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const POLISH_WORDS = new Set([
    "nie", "jest", "się", "tak", "jak", "ale", "czy", "tylko", "bardzo",
    "teraz", "tutaj", "dlaczego", "cześć", "dzięki", "proszę", "może",
    "będzie", "jestem", "masz", "mamy", "wszystko", "nic", "kiedy", "gdzie",
    "tego", "już"
]);

const NON_RUSSIAN_CYRILLIC_WORDS = new Set([
    "що", "щось", "дуже", "його", "вона", "вони", "треба", "зараз", "дякую",
    "який", "яка", "був", "була", "було", "також", "трохи", "мабуть", "звичайно",
    "чому", "куди", "можна", "як", "справи", "робиш", "робити", "бачу",
    "съм", "ще", "това", "какво", "защото", "няма", "къде", "всичко", "моля",
    "искам", "мога", "трябва", "вече", "когато",
    "шта", "нисам", "ово", "зашто", "хтео", "молим", "немам", "овде"
]);

const UKRAINIAN_MARKER_WORDS = new Set([
    "що", "щось", "дуже", "його", "вона", "вони", "треба", "зараз", "дякую",
    "який", "яка", "був", "була", "було", "також", "трохи", "мабуть", "звичайно",
    "чому", "куди", "можна", "як", "справи", "робиш", "робити", "бачу"
]);

const RUSSIAN_ONLY_WORDS = new Set([
    "привет", "как", "дела", "сегодня", "спасибо", "пожалуйста", "что", "очень",
    "сейчас", "хорошо", "нужно", "нет", "здесь", "почему", "когда", "чтобы",
    "который", "которая", "которые", "его", "она", "они", "тебя", "меня",
    "можно", "если", "тоже", "только", "ничего", "всегда", "потому"
]);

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

const MAX_EMBEDS = 3;
const MAX_SNAPSHOTS = 3;
const MAX_FIELDS_PER_EMBED = 8;
const MAX_EMBED_CHARS = 3200;

export interface ProtectedText {
    masked: string;
    tokens: string[];
    hasTranslatable: boolean;
}

export interface ExtractedMessage {
    text: string;
    isEmbedOnly: boolean;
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

function matchLatinLanguage(
    plain: string,
    letterCount: number,
    words: ReadonlySet<string>,
    specialRe: RegExp
): boolean {
    const latin = plain.match(LATIN_EXTENDED_RE)?.length ?? 0;
    if (latin / letterCount < 0.9) return false;

    const tokens = plain.toLowerCase().match(LATIN_WORD_RE) ?? [];
    let hits = 0;
    for (const token of tokens) {
        if (words.has(token)) hits += 1;
    }

    const hasSpecial = specialRe.test(plain);
    return hits >= 2 || (hasSpecial && hits >= 1);
}

export function isAlreadyInTargetScript(text: string, targetLang: string): boolean {
    const { masked } = protectDiscordTokens(text);
    const plain = masked.replace(/\[\[T\d+\]\]/g, "");
    const letters = plain.match(LETTER_RE);

    if (!letters || letters.length < 3) return false;

    const lang = targetLang.trim().toLowerCase();

    if (lang.includes("russian") || lang.includes("рус")) {
        const cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;
        if (cyrillic / letters.length < 0.8) return false;
        if (NON_RUSSIAN_CYRILLIC_RE.test(plain)) return false;

        const words = plain.toLowerCase().match(CYRILLIC_WORD_RE) ?? [];
        return !words.some(word => NON_RUSSIAN_CYRILLIC_WORDS.has(word));
    }

    if (lang.includes("ukrainian") || lang.includes("укр")) {
        const cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;
        if (cyrillic / letters.length < 0.8) return false;
        if (NON_UKRAINIAN_CYRILLIC_RE.test(plain)) return false;

        const words = plain.toLowerCase().match(CYRILLIC_WORD_RE) ?? [];
        if (words.some(word => RUSSIAN_ONLY_WORDS.has(word))) return false;

        return UKRAINIAN_SPECIFIC_RE.test(plain) || words.some(word => UKRAINIAN_MARKER_WORDS.has(word));
    }

    if (lang.includes("japanese") || lang.includes("япон") || lang.includes("日本") || lang === "ja" || lang === "jp") {
        const kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        const cjk = plain.match(CJK_RE)?.length ?? 0;
        return kana > 0 && cjk / letters.length >= 0.6;
    }

    if (lang.includes("chinese") || lang.includes("китай") || lang.includes("中文") || lang === "zh") {
        const kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        const hanzi = plain.match(HANZI_RE)?.length ?? 0;
        return kana === 0 && hanzi / letters.length >= 0.7;
    }

    if (lang.includes("korean") || lang.includes("корей") || lang.includes("한국") || lang === "ko" || lang === "kr") {
        const hangul = plain.match(HANGUL_RE)?.length ?? 0;
        return hangul / letters.length >= 0.7;
    }

    if (lang.includes("english") || lang.includes("англ")) {
        const ascii = plain.match(ASCII_LATIN_RE)?.length ?? 0;
        if (ascii / letters.length < 0.95) return false;

        const englishHits = plain.match(ENGLISH_WORD_RE)?.length ?? 0;
        return englishHits >= 2 || (englishHits >= 1 && letters.length <= 24);
    }

    if (lang.includes("german") || lang.includes("deutsch") || lang.includes("немец")) {
        return matchLatinLanguage(plain, letters.length, GERMAN_WORDS, GERMAN_SPECIAL_RE);
    }

    if (lang.includes("spanish") || lang.includes("español") || lang.includes("испан")) {
        return matchLatinLanguage(plain, letters.length, SPANISH_WORDS, SPANISH_SPECIAL_RE);
    }

    if (lang.includes("french") || lang.includes("français") || lang.includes("франц")) {
        return matchLatinLanguage(plain, letters.length, FRENCH_WORDS, FRENCH_SPECIAL_RE);
    }

    if (lang.includes("turkish") || lang.includes("türk") || lang.includes("турец")) {
        return matchLatinLanguage(plain, letters.length, TURKISH_WORDS, TURKISH_SPECIAL_RE);
    }

    if (lang.includes("polish") || lang.includes("polski") || lang.includes("польск")) {
        return matchLatinLanguage(plain, letters.length, POLISH_WORDS, POLISH_SPECIAL_RE);
    }

    return false;
}

export function resolveTargetLanguage(
    text: string,
    opts: {
        targetLang: string;
        secondaryLang: string;
        smartTwoWay: boolean;
        explicitTargetLang?: string;
        disableTwoWay?: boolean;
    }
): string {
    const explicit = opts.explicitTargetLang?.trim();
    if (explicit) return explicit;

    const primary = opts.targetLang.trim() || "русский";
    const secondary = opts.secondaryLang.trim();

    if (
        !opts.disableTwoWay
        && opts.smartTwoWay
        && secondary
        && secondary.toLowerCase() !== primary.toLowerCase()
        && isAlreadyInTargetScript(text, primary)
    ) {
        return secondary;
    }

    return primary;
}

export function extractEmbedText(embeds?: readonly any[]): string {
    if (!Array.isArray(embeds) || embeds.length === 0) return "";

    const blocks: string[] = [];

    for (const embed of embeds.slice(0, MAX_EMBEDS)) {
        if (!embed || typeof embed !== "object") continue;

        const lines: string[] = [];
        const title = String(embed.rawTitle ?? embed.title ?? "").trim();
        const description = String(embed.rawDescription ?? embed.description ?? "").trim();

        if (title) lines.push(title);
        if (description) lines.push(description);

        if (Array.isArray(embed.fields)) {
            for (const field of embed.fields.slice(0, MAX_FIELDS_PER_EMBED)) {
                const name = String(field?.rawName ?? field?.name ?? "").trim();
                const value = String(field?.rawValue ?? field?.value ?? "").trim();

                if (name && value) lines.push(`${name}: ${value}`);
                else if (value) lines.push(value);
                else if (name) lines.push(name);
            }
        }

        const footer = String(embed.footer?.text ?? "").trim();
        if (footer && lines.length === 0) {
            lines.push(footer);
        }

        if (lines.length > 0) {
            blocks.push(lines.join("\n"));
        }
    }

    const joined = blocks.join("\n\n").trim();
    return joined.length > MAX_EMBED_CHARS ? `${joined.slice(0, MAX_EMBED_CHARS)}…` : joined;
}

export function extractSnapshotText(snapshots?: readonly any[]): string {
    if (!Array.isArray(snapshots) || snapshots.length === 0) return "";

    const blocks: string[] = [];

    for (const snapshot of snapshots.slice(0, MAX_SNAPSHOTS)) {
        const snapMsg = snapshot?.message;
        if (!snapMsg || typeof snapMsg !== "object") continue;

        const content = String(snapMsg.content ?? "").trim();
        if (content && hasTranslatableText(content)) {
            blocks.push(content);
            continue;
        }

        const embedText = extractEmbedText(snapMsg.embeds);
        if (embedText && hasTranslatableText(embedText)) {
            blocks.push(embedText);
        }
    }

    const joined = blocks.join("\n\n").trim();
    return joined.length > MAX_EMBED_CHARS ? `${joined.slice(0, MAX_EMBED_CHARS)}…` : joined;
}

export function extractMessageText(message?: Partial<Message> | null): ExtractedMessage {
    if (!message) return { text: "", isEmbedOnly: false };

    const rawContent = (message.content ?? "").trim();
    if (rawContent && hasTranslatableText(rawContent)) {
        return { text: rawContent, isEmbedOnly: false };
    }

    const snapshots = (message as any).messageSnapshots ?? (message as any).message_snapshots;
    const snapshotText = extractSnapshotText(snapshots);
    if (snapshotText && hasTranslatableText(snapshotText)) {
        const hasDirectSnapshotContent = Array.isArray(snapshots) && snapshots.slice(0, MAX_SNAPSHOTS).some(snapshot => {
            const content = String(snapshot?.message?.content ?? "").trim();
            return Boolean(content && hasTranslatableText(content));
        });
        return { text: snapshotText, isEmbedOnly: !hasDirectSnapshotContent };
    }

    const embedText = extractEmbedText(message.embeds);
    if (embedText && hasTranslatableText(embedText)) {
        return { text: embedText, isEmbedOnly: true };
    }

    return { text: "", isEmbedOnly: false };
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
