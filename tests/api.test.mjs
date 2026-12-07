import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

import {
    applyPreferredModel,
    buildThinkingConfig,
    clearModelsCache,
    estimateFreeRpd,
    generateGeminiText,
    getAggregatedModelChecks,
    getKeyAuthCooldownRemainingMs,
    getKeyFingerprint,
    getMinModelCooldownRemainingMs,
    getModelCooldownRemainingMs,
    getModelTier,
    parseApiKeys,
    recordModelCheck,
    setKeyAuthCooldown,
    setModelCooldown,
    sortModelIdsByPower,
    testModel
} from "../api.ts";

describe("api: multi-key parsing & model ranking", () => {
    beforeEach(() => {
        clearModelsCache();
    });

    it("parses primary + multiline/comma extra API keys and deduplicates them", () => {
        const keys = parseApiKeys(' "AIza-key-1" ', "AIza-key-2, AIza-key-1\nAIza-key-3; 'AIza-key-4'");
        assert.deepEqual(keys, ["AIza-key-1", "AIza-key-2", "AIza-key-3", "AIza-key-4"]);
    });

    it("ranks Flash-latest > Flash > Lite > Pro > Gemma and prunes superseded dated previews", () => {
        const sorted = sortModelIdsByPower([
            "gemma-3-27b-it",
            "gemini-2.5-pro",
            "gemini-2.5-flash-lite",
            "gemini-2.5-flash",
            "gemini-2.5-flash-preview-05-20",
            "gemini-flash-latest",
            "gemini-2.5-flash-tts",
            "imagen-3.0-generate-002"
        ]);

        assert.deepEqual(sorted, [
            "gemini-flash-latest",
            "gemini-2.5-flash",
            "gemini-2.5-flash-lite",
            "gemini-2.5-pro",
            "gemma-3-27b-it"
        ]);
    });

    it("moves preferredModel to index 0 while preserving fallback order", () => {
        const chain = ["gemini-flash-latest", "gemini-2.5-flash", "gemini-2.5-pro", "gemma-3-27b-it"];
        assert.deepEqual(applyPreferredModel(chain, "models/gemini-2.5-pro"), [
            "gemini-2.5-pro",
            "gemini-flash-latest",
            "gemini-2.5-flash",
            "gemma-3-27b-it"
        ]);
        assert.deepEqual(applyPreferredModel(chain, "non-existent"), chain);
        assert.deepEqual(applyPreferredModel(chain, ""), chain);
    });

    it("builds thinkingConfig and tiers correctly", () => {
        assert.deepEqual(buildThinkingConfig("gemini-flash-latest", true), { thinkingBudget: 0 });
        assert.deepEqual(buildThinkingConfig("gemini-2.5-pro", true), { thinkingBudget: 128 });
        assert.deepEqual(buildThinkingConfig("gemini-3-flash-preview", true), { thinkingLevel: "MINIMAL" });
        assert.equal(buildThinkingConfig("gemma-3-27b-it", true), undefined);
        assert.equal(buildThinkingConfig("gemini-2.5-flash", false), undefined);

        assert.equal(getModelTier("gemini-2.5-pro"), "pro");
        assert.equal(getModelTier("gemini-2.5-flash"), "flash");
        assert.equal(getModelTier("gemini-2.5-flash-lite"), "lite");
        assert.equal(getModelTier("gemma-3-27b-it"), "gemma");

        assert.equal(estimateFreeRpd("gemini-2.5-flash"), 20);
        assert.equal(estimateFreeRpd("gemini-2.5-flash-lite"), 500);
        assert.equal(estimateFreeRpd("gemma-3-27b-it"), 14400);
        assert.notEqual(getKeyFingerprint("key-a"), getKeyFingerprint("key-b"));
    });

    it("aggregates multi-key cooldowns and model checks accurately", () => {
        const now = 1_700_000_000_000;
        setModelCooldown("key-1", "gemini-2.5-flash", now + 60_000);
        assert.equal(getMinModelCooldownRemainingMs(["key-1", "key-2"], "gemini-2.5-flash", now), 0);

        setModelCooldown("key-2", "gemini-2.5-flash", now + 15_000);
        assert.equal(getMinModelCooldownRemainingMs(["key-1", "key-2"], "gemini-2.5-flash", now), 15_000);

        recordModelCheck("key-1", "gemini-2.5-pro", { status: "no_quota", message: "limit: 0" });
        recordModelCheck("key-2", "gemini-2.5-pro", { status: "ok", message: "ok" });
        const agg = getAggregatedModelChecks(["key-1", "key-2"]);
        assert.equal(agg.get("gemini-2.5-pro")?.status, "ok");

        setKeyAuthCooldown("key-bad", 30_000, now);
        assert.equal(getKeyAuthCooldownRemainingMs("key-bad", now + 10_000), 20_000);
        assert.equal(getKeyAuthCooldownRemainingMs("key-bad", now + 40_000), 0);
    });

    it("returns aborted without putting a healthy model on cooldown", async () => {
        const controller = new AbortController();
        controller.abort();

        const genRes = await generateGeminiText({
            apiKey: "key-1",
            model: "gemini-2.5-flash",
            prompt: "Hello",
            signal: controller.signal
        });
        assert.equal(genRes.ok, false);
        if (!genRes.ok) {
            assert.equal(genRes.error.kind, "aborted");
        }
        assert.equal(getModelCooldownRemainingMs("key-1", "gemini-2.5-flash"), 0);

        const checkRes = await testModel("key-1", "gemini-2.5-flash", undefined, true, controller.signal);
        assert.equal(checkRes.status, "aborted");
        assert.equal(getModelCooldownRemainingMs("key-1", "gemini-2.5-flash"), 0);
    });
});
