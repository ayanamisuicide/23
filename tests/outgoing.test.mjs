import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
    DISCORD_MAX_MESSAGE_LENGTH,
    DISCORD_NITRO_MESSAGE_LENGTH,
    extractEmbedText,
    extractMessageText,
    extractSnapshotText,
    hasTranslatableText,
    isAlreadyInTargetScript,
    parseOutgoingMessage,
    protectDiscordTokens,
    resolveTargetLanguage,
    restoreDiscordTokens
} from "../outgoing.ts";

describe("outgoing: token protection & URLs", () => {
    it("preserves balanced parentheses inside URLs (e.g. Wikipedia)", () => {
        const input = "Check https://en.wikipedia.org/wiki/Rust_(programming_language) right now";
        const { masked, tokens, hasTranslatable } = protectDiscordTokens(input);

        assert.equal(hasTranslatable, true);
        assert.deepEqual(tokens, ["https://en.wikipedia.org/wiki/Rust_(programming_language)"]);
        assert.equal(masked, "Check [[T0]] right now");
        assert.equal(restoreDiscordTokens("Проверь [[T0]] прямо сейчас", tokens), "Проверь https://en.wikipedia.org/wiki/Rust_(programming_language) прямо сейчас");
    });

    it("keeps outer closing parenthesis outside a parenthesized URL", () => {
        const input = "(see https://example.com/path_(1)) hello";
        const { masked, tokens } = protectDiscordTokens(input);

        assert.deepEqual(tokens, ["https://example.com/path_(1)"]);
        assert.equal(masked, "(see [[T0]]) hello");
    });

    it("detects non-translatable token-only messages", () => {
        assert.equal(hasTranslatableText("<@123456789012345678> <:pepe:123456789012345678> https://discord.gg/abc"), false);
        assert.equal(hasTranslatableText("```js\nconst x = 1;\n```"), false);
        assert.equal(hasTranslatableText("`inline` hello"), true);
    });

    it("exports Discord message length constants", () => {
        assert.equal(DISCORD_MAX_MESSAGE_LENGTH, 2000);
        assert.equal(DISCORD_NITRO_MESSAGE_LENGTH, 4000);
    });
});

describe("outgoing: language/script detection", () => {
    it("distinguishes Russian and Ukrainian", () => {
        assert.equal(isAlreadyInTargetScript("Привет, как дела сегодня?", "Русский"), true);
        assert.equal(isAlreadyInTargetScript("Привіт, як справи сьогодні?", "Русский"), false);
        assert.equal(isAlreadyInTargetScript("Привіт, як справи сьогодні?", "Українська"), true);
        assert.equal(isAlreadyInTargetScript("Привет, как дела сегодня?", "Українська"), false);
    });

    it("distinguishes Japanese and Chinese", () => {
        assert.equal(isAlreadyInTargetScript("おはようございます", "日本語"), true);
        assert.equal(isAlreadyInTargetScript("おはようございます", "Chinese"), false);
        assert.equal(isAlreadyInTargetScript("今天天气真不错啊", "Chinese"), true);
        assert.equal(isAlreadyInTargetScript("今天天气真不错啊", "中文"), true);
        assert.equal(isAlreadyInTargetScript("今天天气真不错啊", "zh"), true);
        assert.equal(isAlreadyInTargetScript("今日はいい天気です", "Chinese"), false);
    });

    it("detects Korean and English conservatively", () => {
        assert.equal(isAlreadyInTargetScript("안녕하세요 오늘 어때요?", "Korean"), true);
        assert.equal(isAlreadyInTargetScript("What are you doing right now?", "English"), true);
    });

    it("detects German, Spanish, French, Turkish, and Polish without false positives on English", () => {
        assert.equal(isAlreadyInTargetScript("Ich bin heute nicht hier, danke!", "Deutsch"), true);
        assert.equal(isAlreadyInTargetScript("What are you doing today?", "Deutsch"), false);

        assert.equal(isAlreadyInTargetScript("¿Cómo estás? Muchas gracias por todo.", "Español"), true);
        assert.equal(isAlreadyInTargetScript("How are you doing today?", "Español"), false);

        assert.equal(isAlreadyInTargetScript("Bonjour, merci beaucoup pour votre aide!", "Français"), true);
        assert.equal(isAlreadyInTargetScript("Hello, thank you for your help!", "Français"), false);

        assert.equal(isAlreadyInTargetScript("Merhaba, bugün nasılsın? Çok teşekkür ederim.", "Turkish"), true);
        assert.equal(isAlreadyInTargetScript("Hello, how are you today?", "Turkish"), false);

        assert.equal(isAlreadyInTargetScript("Cześć, bardzo dziękuję za pomoc!", "Polski"), true);
        assert.equal(isAlreadyInTargetScript("Hi, thank you very much for help!", "Polski"), false);
    });

    it("handles smart two-way language switching", () => {
        const res = resolveTargetLanguage("Привет, как дела?", {
            targetLang: "Русский",
            secondaryLang: "English",
            smartTwoWay: true
        });
        assert.equal(res, "English");
    });
});

describe("outgoing: forwarded snapshots & embeds", () => {
    it("extracts text from camelCase messageSnapshots", () => {
        const extracted = extractMessageText({
            content: "",
            messageSnapshots: [{ message: { content: "Forwarded hello" } }]
        });
        assert.deepEqual(extracted, { text: "Forwarded hello", isEmbedOnly: false });
    });

    it("extracts text and embeds from snake_case message_snapshots", () => {
        const extracted = extractMessageText({
            content: "",
            message_snapshots: [
                {
                    message: {
                        content: "",
                        embeds: [{ title: "Release Notes", description: "Version 2.0 is live" }]
                    }
                }
            ]
        });
        assert.deepEqual(extracted, { text: "Release Notes\nVersion 2.0 is live", isEmbedOnly: true });
    });

    it("joins up to 3 forwarded snapshots", () => {
        const text = extractSnapshotText([
            { message: { content: "First snapshot" } },
            { message: { content: "Second snapshot" } }
        ]);
        assert.equal(text, "First snapshot\n\nSecond snapshot");
    });

    it("extracts regular embed fields cleanly", () => {
        const text = extractEmbedText([
            {
                title: "Server Status",
                fields: [{ name: "Region", value: "EU West" }]
            }
        ]);
        assert.equal(text, "Server Status\nRegion: EU West");
    });
});

describe("outgoing: prefix parser", () => {
    it("parses forced language prefixes and raw bypass", () => {
        assert.deepEqual(
            parseOutgoingMessage("!en привет всем", {
                channelEnabled: false,
                prefixEnabled: true,
                outgoingLang: "German"
            }),
            { action: "translate", text: "привет всем", targetLang: "English", forced: true }
        );

        assert.deepEqual(
            parseOutgoingMessage("!raw оставь как есть", {
                channelEnabled: true,
                prefixEnabled: true,
                outgoingLang: "English"
            }),
            { action: "raw", text: "оставь как есть" }
        );

        assert.deepEqual(
            parseOutgoingMessage("/status", {
                channelEnabled: true,
                prefixEnabled: true,
                outgoingLang: "English"
            }),
            { action: "passthrough", text: "/status" }
        );
    });
});
