var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.tsc
var index_exports = {};
__export(index_exports, {
  default: () => index_default
});
module.exports = __toCommonJS(index_exports);
var rootEnv = typeof globalThis !== "undefined" ? globalThis : window;
var unboundApi = rootEnv?.unbound || rootEnv?.__UNBOUND__ || {};
var React = rootEnv?.React || unboundApi?.metro?.findByProps?.("createElement", "useState") || {
  useState: (v) => [v, () => {
  }]
};
var memoryStorage = {};
function getStorageApi() {
  if (unboundApi?.storage?.createStorage) {
    return unboundApi.storage.createStorage("gemini-translate");
  }
  return {
    get: (k, def) => k in memoryStorage ? memoryStorage[k] : def,
    set: (k, v) => {
      memoryStorage[k] = v;
    }
  };
}
var storage = getStorageApi();
var DEFAULTS = {
  apiKey: "",
  targetLang: "Russian",
  excludedKeywords: "hydrogen, embedding, imagen, veo, tts, audio, robotics, computer-use, aqa",
  autoRefreshModels: true,
  cachedModels: [],
  customPrompt: "Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations."
};
function readSetting(key) {
  const val = storage.get(key);
  return val === void 0 || val === null ? DEFAULTS[key] : val;
}
function writeSetting(key, value) {
  storage.set(key, value);
}
function notify(title, content) {
  if (unboundApi?.toasts?.showToast) {
    unboundApi.toasts.showToast({ title, content });
  } else if (unboundApi?.ui?.showToast) {
    unboundApi.ui.showToast({ title, content });
  } else {
    console.log("[GeminiTranslate]", title, content || "");
  }
}
function findMetroProps(...props) {
  return unboundApi?.metro?.findByProps?.(...props) || null;
}
var cooldownMap = {};
async function fetchAndFilterModels(apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
    apiKey
  )}&pageSize=100`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u043B\u0443\u0447\u0438\u0442\u044C \u0441\u043F\u0438\u0441\u043E\u043A \u043C\u043E\u0434\u0435\u043B\u0435\u0439 (${res.status})`);
  }
  const data = await res.json();
  const rawModels = data?.models || [];
  const excludedRaw = String(readSetting("excludedKeywords") || "hydrogen");
  const excluded = excludedRaw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const filtered = rawModels.filter((m) => {
    const methods = m.supportedGenerationMethods || [];
    if (!methods.includes("generateContent")) return false;
    const idLower = String(m.name || "").toLowerCase();
    const displayLower = String(m.displayName || "").toLowerCase();
    const isExcluded = excluded.some(
      (kw) => idLower.includes(kw) || displayLower.includes(kw)
    );
    if (isExcluded) return false;
    return idLower.includes("gemini");
  }).map((m) => ({
    name: m.name,
    shortId: String(m.name).replace(/^models\//, ""),
    displayName: m.displayName || String(m.name).replace(/^models\//, "")
  }));
  filtered.sort((a, b) => {
    const score = (id) => {
      let s = 0;
      if (id.includes("flash-lite")) s += 30;
      else if (id.includes("flash")) s += 40;
      else if (id.includes("pro")) s += 20;
      if (id.includes("2.5") || id.includes("3.") || id.includes("4.")) s += 15;
      if (id.includes("latest")) s += 5;
      if (id.includes("exp") || id.includes("preview")) s -= 3;
      return s;
    };
    return score(b.shortId) - score(a.shortId);
  });
  writeSetting("cachedModels", filtered);
  return filtered;
}
async function getAvailableModelPool(apiKey) {
  let pool = readSetting("cachedModels") || [];
  if (!pool.length || readSetting("autoRefreshModels")) {
    try {
      pool = await fetchAndFilterModels(apiKey);
    } catch (e) {
      if (!pool.length) throw e;
    }
  }
  if (!pool.length) {
    throw new Error("\u041F\u043E\u0441\u043B\u0435 \u0444\u0438\u043B\u044C\u0442\u0440\u0430\u0446\u0438\u0438 \u043D\u0435 \u043E\u0441\u0442\u0430\u043B\u043E\u0441\u044C \u043D\u0438 \u043E\u0434\u043D\u043E\u0439 \u043F\u043E\u0434\u0445\u043E\u0434\u044F\u0449\u0435\u0439 \u043C\u043E\u0434\u0435\u043B\u0438");
  }
  const now = Date.now();
  const ready = pool.filter(
    (m) => !cooldownMap[m.shortId] || cooldownMap[m.shortId] <= now
  );
  if (!ready.length) {
    const sortedByUnlock = [...pool].sort(
      (a, b) => (cooldownMap[a.shortId] || 0) - (cooldownMap[b.shortId] || 0)
    );
    delete cooldownMap[sortedByUnlock[0].shortId];
    return [sortedByUnlock[0]];
  }
  return ready;
}
async function translateWithAutoQuota(text) {
  const apiKey = String(readSetting("apiKey") || "").trim();
  if (!apiKey) {
    throw new Error("\u041D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D Gemini API Key \u0432 \u043D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0430\u0445 \u043F\u043B\u0430\u0433\u0438\u043D\u0430");
  }
  const targetLang = String(readSetting("targetLang") || "Russian");
  const customPrompt = String(readSetting("customPrompt") || DEFAULTS.customPrompt);
  const prompt = `${customPrompt}
Target language: ${targetLang}

Text:
${text}`;
  const pool = await getAvailableModelPool(apiKey);
  let lastError = "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u043F\u0435\u0440\u0435\u0432\u043E\u0434";
  for (const model of pool) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model.shortId}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.15 }
        })
      });
      if (res.status === 429 || res.status === 503) {
        const errBody = await res.text();
        const isDaily = errBody.toLowerCase().includes("perday") || errBody.toLowerCase().includes("daily");
        cooldownMap[model.shortId] = Date.now() + (isDaily ? 30 * 60 * 1e3 : 65 * 1e3);
        lastError = `\u041A\u0432\u043E\u0442\u0430 ${model.shortId} \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D\u0430 (${res.status}), \u043F\u0435\u0440\u0435\u043A\u043B\u044E\u0447\u0430\u044E\u0441\u044C...`;
        continue;
      }
      if (!res.ok) {
        const errText = await res.text();
        lastError = `${model.shortId}: HTTP ${res.status} (${errText.slice(0, 60)})`;
        cooldownMap[model.shortId] = Date.now() + 10 * 60 * 1e3;
        continue;
      }
      const data = await res.json();
      const translated = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (!translated) {
        lastError = `${model.shortId}: \u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442`;
        continue;
      }
      return { translated, usedModel: model.shortId };
    } catch (e) {
      lastError = e?.message || "\u0421\u0435\u0442\u0435\u0432\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430";
    }
  }
  throw new Error(`\u0412\u0441\u0435 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B\u0435 \u043C\u043E\u0434\u0435\u043B\u0438 \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043B\u0438 \u043A\u0432\u043E\u0442\u0443. \u041F\u043E\u0441\u043B\u0435\u0434\u043D\u044F\u044F \u043E\u0448\u0438\u0431\u043A\u0430: ${lastError}`);
}
var Settings = () => {
  const Forms = unboundApi?.ui?.components?.Forms || {};
  const FormSection = Forms.FormSection || ((p) => React.createElement("div", null, p.children));
  const FormInput = Forms.FormInput || ((p) => React.createElement("div", null, p.title));
  const FormRow = Forms.FormRow || ((p) => React.createElement("div", null, p.label));
  const FormSwitch = Forms.FormSwitch || ((p) => React.createElement("div", null, p.label));
  const [apiKey, setApiKey] = React.useState(String(readSetting("apiKey") || ""));
  const [targetLang, setTargetLang] = React.useState(String(readSetting("targetLang") || "Russian"));
  const [excluded, setExcluded] = React.useState(String(readSetting("excludedKeywords") || ""));
  const [autoRefresh, setAutoRefresh] = React.useState(Boolean(readSetting("autoRefreshModels")));
  const [models, setModels] = React.useState(readSetting("cachedModels") || []);
  const [customPrompt, setCustomPrompt] = React.useState(String(readSetting("customPrompt") || ""));
  const handleManualSync = async () => {
    if (!apiKey.trim()) {
      notify("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u0441\u0442\u0430\u0432\u044C\u0442\u0435 API Key");
      return;
    }
    try {
      notify("\u041E\u0431\u043D\u043E\u0432\u043B\u044F\u044E \u0441\u043F\u0438\u0441\u043E\u043A \u043C\u043E\u0434\u0435\u043B\u0435\u0439...");
      const fresh = await fetchAndFilterModels(apiKey.trim());
      setModels(fresh);
      notify(`\u041D\u0430\u0439\u0434\u0435\u043D\u043E \u043C\u043E\u0434\u0435\u043B\u0435\u0439: ${fresh.length}`);
    } catch (e) {
      notify("\u041E\u0448\u0438\u0431\u043A\u0430 \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438 \u043C\u043E\u0434\u0435\u043B\u0435\u0439", e?.message);
    }
  };
  return React.createElement(
    React.Fragment,
    null,
    React.createElement(
      FormSection,
      { title: "\u0410\u0432\u0442\u043E\u0440\u0438\u0437\u0430\u0446\u0438\u044F \u0438 \u044F\u0437\u044B\u043A" },
      React.createElement(FormInput, {
        title: "Gemini API Key (AIzaSy...)",
        placeholder: "\u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0438\u0437 Google AI Studio",
        value: apiKey,
        onChange: (v) => {
          setApiKey(v);
          writeSetting("apiKey", v);
        }
      }),
      React.createElement(FormInput, {
        title: "\u042F\u0437\u044B\u043A \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0430",
        placeholder: "Russian",
        value: targetLang,
        onChange: (v) => {
          setTargetLang(v);
          writeSetting("targetLang", v);
        }
      })
    ),
    React.createElement(
      FormSection,
      { title: "\u0424\u0438\u043B\u044C\u0442\u0440\u0430\u0446\u0438\u044F \u043C\u043E\u0434\u0435\u043B\u0435\u0439 \u0438 \u0440\u043E\u0442\u0430\u0446\u0438\u044F \u043A\u0432\u043E\u0442" },
      React.createElement(FormInput, {
        title: "\u0418\u0441\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u0438 (\u0447\u0435\u0440\u0435\u0437 \u0437\u0430\u043F\u044F\u0442\u0443\u044E)",
        placeholder: "hydrogen, embedding, imagen, veo, tts",
        value: excluded,
        onChange: (v) => {
          setExcluded(v);
          writeSetting("excludedKeywords", v);
        }
      }),
      React.createElement(FormSwitch, {
        label: "\u0410\u0432\u0442\u043E\u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435 \u0441\u043F\u0438\u0441\u043A\u0430 \u043C\u043E\u0434\u0435\u043B\u0435\u0439",
        subLabel: "\u0417\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u0442\u044C \u0430\u043A\u0442\u0443\u0430\u043B\u044C\u043D\u044B\u0439 \u0441\u043F\u0438\u0441\u043E\u043A \u0438\u0437 API \u043F\u0435\u0440\u0435\u0434 \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u043E\u043C",
        value: autoRefresh,
        onValueChange: (v) => {
          setAutoRefresh(v);
          writeSetting("autoRefreshModels", v);
        }
      }),
      React.createElement(FormRow, {
        label: "\u041E\u0431\u043D\u043E\u0432\u0438\u0442\u044C \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u0438\u0442\u044C \u043F\u0443\u043B \u043C\u043E\u0434\u0435\u043B\u0435\u0439 \u0441\u0435\u0439\u0447\u0430\u0441",
        subLabel: models.length ? `\u0410\u043A\u0442\u0438\u0432\u043D\u044B\u0439 \u043F\u0443\u043B (${models.length}): ${models.map((m) => m.shortId).join(", ")}` : "\u0421\u043F\u0438\u0441\u043E\u043A \u0435\u0449\u0451 \u043D\u0435 \u0437\u0430\u0433\u0440\u0443\u0436\u0435\u043D \u2014 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 \u0434\u043B\u044F \u0437\u0430\u0433\u0440\u0443\u0437\u043A\u0438",
        onPress: handleManualSync
      })
    ),
    React.createElement(
      FormSection,
      { title: "\u041F\u0440\u043E\u043C\u043F\u0442" },
      React.createElement(FormInput, {
        title: "\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u0430\u044F \u0438\u043D\u0441\u0442\u0440\u0443\u043A\u0446\u0438\u044F",
        value: customPrompt,
        onChange: (v) => {
          setCustomPrompt(v);
          writeSetting("customPrompt", v);
        }
      })
    )
  );
};
var unpatch = null;
var plugin = {
  onStart() {
    const ActionSheet = findMetroProps("openLazy", "hideActionSheet");
    const FluxDispatcher = findMetroProps("dispatch", "subscribe");
    const Clipboard = findMetroProps("setString");
    const beforePatch = unboundApi?.patcher?.before;
    if (!ActionSheet || !beforePatch) return;
    unpatch = beforePatch(ActionSheet, "openLazy", ([component, key, context]) => {
      if (key !== "MessageLongPressActionSheet" || !context?.message?.content) return;
      const message = context.message;
      component?.then?.((instance) => {
        const origDefault = instance.default;
        instance.default = function(...args) {
          const res = origDefault.apply(this, args);
          try {
            const buttons = res?.props?.children?.props?.children?.props?.children;
            if (Array.isArray(buttons)) {
              const exists = buttons.some((b) => b?.key === "gemini-translate-btn");
              if (!exists) {
                const ActionSheetRow = unboundApi?.ui?.components?.Forms?.FormRow || unboundApi?.ui?.components?.ActionSheetRow;
                if (ActionSheetRow) {
                  buttons.unshift(
                    React.createElement(ActionSheetRow, {
                      key: "gemini-translate-btn",
                      label: "Translate with Gemini",
                      onPress: async () => {
                        ActionSheet.hideActionSheet?.();
                        notify("Gemini \u043F\u043E\u0434\u0431\u0438\u0440\u0430\u0435\u0442 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u0443\u044E \u043C\u043E\u0434\u0435\u043B\u044C...");
                        try {
                          const { translated, usedModel } = await translateWithAutoQuota(
                            message.content
                          );
                          Clipboard?.setString?.(translated);
                          FluxDispatcher?.dispatch?.({
                            type: "MESSAGE_UPDATE",
                            message: {
                              ...message,
                              content: `${message.content}

**Gemini [${usedModel}] (${readSetting(
                                "targetLang"
                              )}):**
${translated}`
                            }
                          });
                          notify(`\u041F\u0435\u0440\u0435\u0432\u0435\u0434\u0435\u043D\u043E (${usedModel})`, translated);
                        } catch (e) {
                          notify("\u041E\u0448\u0438\u0431\u043A\u0430 \u043F\u0435\u0440\u0435\u0432\u043E\u0434\u0430", e?.message || "\u041D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430");
                        }
                      }
                    })
                  );
                }
              }
            }
          } catch (err) {
            console.error("[GeminiTranslate]", err);
          }
          return res;
        };
      });
    });
  },
  onStop() {
    if (unpatch) {
      unpatch();
      unpatch = null;
    }
  },
  settings: Settings
};
var index_default = plugin;
