import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import {
    buildBatchTranslationPrompt,
    buildGlossaryRules,
    buildSingleTranslationPrompt,
    buildTranslationCacheKey,
    CACHE_ENTRY_TTL_MS,
    chunkBatchItems,
    clearTranslationCache,
    collectBatchMatches,
    compactCacheKey,
    exportTranslationCache,
    getCachedTranslation,
    getCacheSize,
    hydrateTranslationCache,
    MAX_TRANSLATION_CACHE,
    parseBatchJson,
    setCachedTranslation
} from "../prompt.ts";

describe("prompt: persistent LRU translation cache", () => {
    beforeEach(() => {
        clearTranslationCache();
    });

    it("uses 300 as default max cache size and compacts long keys deterministically", () => {
        assert.equal(MAX_TRANSLATION_CACHE, 300);

        const shortKey = "ru\0short";
        assert.equal(compactCacheKey(shortKey), shortKey);

        const longKey = "a".repeat(120);
        const compacted = compactCacheKey(longKey);
        assert.ok(compacted.startsWith("h:120:"));
        assert.ok(compacted.length < 48);
        assert.equal(compacted, compactCacheKey(longKey));
        assert.notEqual(compacted, compactCacheKey(`${"a".repeat(119)}b`));
    });

    it("expires entries older than 7 days", () => {
        const t0 = 1_700_000_000_000;
        const key = buildTranslationCacheKey("English", "", "", "", "Привет");

        setCachedTranslation(key, { translated: "Hello", usedModel: "gemini-flash-latest", targetLang: "English" }, 300, t0);
        assert.equal(getCachedTranslation(key, t0 + CACHE_ENTRY_TTL_MS - 1000)?.translated, "Hello");
        assert.equal(getCachedTranslation(key, t0 + CACHE_ENTRY_TTL_MS + 1000), undefined);
        assert.equal(getCacheSize(), 0);
    });

    it("exports and hydrates cache entries while filtering expired items", () => {
        const t0 = 1_700_000_000_000;
        const freshKey = buildTranslationCacheKey("English", "p", "", "", "Свежее сообщение ".repeat(6));
        const staleKey = buildTranslationCacheKey("English", "p", "", "", "Старое сообщение ".repeat(6));

        setCachedTranslation(
            staleKey,
            { translated: "Old message", usedModel: "gemini-2.5-flash", targetLang: "English" },
            300,
            t0 - CACHE_ENTRY_TTL_MS - 5000
        );
        setCachedTranslation(
            freshKey,
            { translated: "Fresh message", usedModel: "gemini-2.5-flash", targetLang: "English" },
            300,
            t0
        );

        const serialized = exportTranslationCache(240, t0);
        clearTranslationCache();
        assert.equal(getCacheSize(), 0);

        const loaded = hydrateTranslationCache(serialized, t0);
        assert.equal(loaded, 1);
        assert.equal(getCachedTranslation(freshKey, t0)?.translated, "Fresh message");
        assert.equal(getCachedTranslation(staleKey, t0), undefined);
    });
});

describe("prompt: glossary, dialogue prompt, and batch JSON", () => {
    it("applies matching glossary rules and ignores comments", () => {
        const rules = buildGlossaryRules(
            "# comment\nAyanami\nbuff = бафф\nunrelated = пропущено",
            "Ayanami got a huge buff!"
        );
        assert.match(rules, /Keep "Ayanami" untranslated/);
        assert.match(rules, /Translate "buff" as "бафф"/);
        assert.doesNotMatch(rules, /unrelated/);
    });

    it("builds outgoing prompt with chronological context and reply line", () => {
        const { prompt, contextBlock } = buildSingleTranslationPrompt({
            customPrompt: "",
            targetLang: "English",
            masked: "да, согласен",
            hasPlaceholders: false,
            glossaryBlock: "",
            contextLines: ["Alex: Are we pushing tonight?", "You: maybe in 10 mins"],
            replyContext: "Alex: Are we pushing tonight?",
            mode: "outgoing"
        });

        assert.match(prompt, /Recent dialogue messages in chronological order/);
        assert.match(prompt, /Direct message being replied to/);
        assert.match(prompt, /Target language: English/);
        assert.ok(contextBlock.startsWith("[outgoing]"));
    });

    it("parses fenced JSON, arrays, and collects missing batch keys", () => {
        const parsed = parseBatchJson('```json\n{"0": "Привет", "2": "Пока"}\n```');
        assert.deepEqual(parsed, { "0": "Привет", "2": "Пока" });

        const parsedArray = parseBatchJson('["One", "Two"]');
        assert.deepEqual(parsedArray, { "0": "One", "1": "Two" });

        const items = [
            { id: "m1", text: "Hi", cacheKey: "k1", masked: "Hi", tokens: [] },
            { id: "m2", text: "Wait", cacheKey: "k2", masked: "Wait", tokens: [] },
            { id: "m3", text: "Bye", cacheKey: "k3", masked: "Bye", tokens: [] }
        ];
        const { matched, missing } = collectBatchMatches(items, parsed);
        assert.equal(matched.length, 2);
        assert.deepEqual(missing.map(i => i.id), ["m2"]);

        const chunks = chunkBatchItems(items, 2, 1000);
        assert.equal(chunks.length, 2);
        assert.equal(chunks[0].length, 2);
        assert.equal(chunks[1].length, 1);

        const batchPrompt = buildBatchTranslationPrompt({
            customPrompt: "",
            targetLang: "Русский",
            chunk: chunks[0],
            rawGlossary: ""
        });
        assert.match(batchPrompt, /"0":"Hi"/);
    });
});
