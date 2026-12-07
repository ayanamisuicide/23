({__plugin:null,__load(){if(this.__plugin)return this.__plugin;this.__plugin=(function () {
'use strict';
const locales = unbound.i18n.createLocales({"TRANSLATE":"Translate with Gemini","SHOW_ORIGINAL":"Show Original","TRANSLATING":"Gemini is translating...","TRANSLATED_TITLE":"Translated ({model})","TRANSLATE_ERROR":"Translation Error","COPIED":"Copied to clipboard","COPY":"Copy translation","RETRY":"Translate again","CLOSE":"Close","HIDE_ORIGINAL":"Hide original","ORIGINAL_LABEL":"Original","TAB_GENERAL":"General","TAB_MODELS":"Models ({enabled})","TAB_MODELS_SHORT":"Models","TAB_MORE":"More","HERO_READY":"Ready • {enabled}/{total} models • {top}","HERO_NO_KEY":"Add your Gemini API Key to get started","HERO_NO_MODELS":"Tap «Sync» to load available models","HERO_ALL_DISABLED":"All models are disabled — enable at least one","HERO_SYNC_BTN":"Sync models","HERO_UPDATE_BTN":"Updates","HERO_INSTALL_UPDATE_BTN":"Update → v{version}","UPDATE_BADGE_NEW":"NEW","QUICK_LANG_TITLE":"Quick target language","SECTION_APPEARANCE":"Display & Output","DISPLAY_INLINE_SHORT":"Inline","DISPLAY_SHEET_SHORT":"Sheet","DISPLAY_TOAST_SHORT":"Toast","MODELS_QUICK_ALL":"All","MODELS_QUICK_TOP3":"Top 3","MODELS_QUICK_NONE":"None","SECTION_PROMPT_PRESETS":"Translation style","PROMPT_PRESET_STANDARD":"Standard","PROMPT_PRESET_CASUAL":"Casual & slang","PROMPT_PRESET_FORMAL":"Formal","PROMPT_PRESET_CONCISE":"Concise","SECTION_UPDATES":"Plugin Updates","AUTO_UPDATE":"Auto-update on startup","AUTO_UPDATE_SUB":"Automatically check GitHub and install newer plugin versions","CHECK_UPDATE":"Check for updates","INSTALL_UPDATE":"Install update v{version}","UPDATE_STATUS_IDLE":"Installed v{version} • tap to check GitHub","UPDATE_STATUS_LATEST":"Up to date (v{version})","UPDATE_STATUS_AVAILABLE":"v{version} available — tap to update now","UPDATE_CHECKING":"Checking for updates...","UPDATE_INSTALLING":"Installing Gemini Translate v{version}...","UPDATE_DONE":"Updated to v{version}!","UPDATE_UP_TO_DATE":"Already on the latest version (v{version})","UPDATE_ERROR":"Update check failed","AUTO_COPY":"Auto-copy inline translations","AUTO_COPY_SUB":"Also copy text to clipboard when translating inline in chat","SHOW_MODEL_TAG":"Show model & language tag","SHOW_MODEL_TAG_SUB":"Append (model -> lang) footer under inline translations","SPEED_TEST":"Run speed test","SPEED_TEST_SUB":"Check latency and active model with a short sample","SPEED_TEST_RUNNING":"Testing translation speed...","SPEED_TEST_RESULT":"{model} • {ms} ms","SPEED_TEST_TOAST":"{model} • {ms} ms — {text}","CLEAR_CACHE":"Clear translation cache","CLEAR_CACHE_SUB":"Cached translations: {count}","CACHE_CLEARED":"Translation cache cleared","MODEL_BADGE_CACHED":"Model: {model} • {lang} • cached","MODEL_BADGE_TIMED":"Model: {model} • {lang} • {sec}s","NOTHING_TO_TRANSLATE":"Nothing to translate (only links, mentions, or emojis)","AUTO_TRANSLATE_ENABLE_CHAT":"Auto-translate this chat","AUTO_TRANSLATE_DISABLE_CHAT":"Stop auto-translating chat","AUTO_TRANSLATE_ON_TOAST":"Auto-translate enabled for this chat","AUTO_TRANSLATE_OFF_TOAST":"Auto-translate disabled for this chat","SECTION_AUTO_TRANSLATE":"Auto-Translate Channels","SKIP_BOTS":"Skip bot messages","SKIP_BOTS_SUB":"Avoid wasting quota on bots during channel auto-translate","ADD_CURRENT_CHANNEL":"Enable for current chat","ADD_CURRENT_CHANNEL_SUB":"Add the chat currently open in Discord","NO_ACTIVE_CHANNEL":"Open a chat first","CHANNEL_ALREADY_ADDED":"Auto-translate is already enabled for this chat","DISABLE_ALL_CHANNELS":"Disable auto-translate everywhere","AUTO_TRANSLATE_EMPTY":"No chats enabled — long-press any message to toggle","SECTION_AUTH":"API & Language","API_KEY":"Gemini API Key","API_KEY_PLACEHOLDER":"AIzaSy... (from Google AI Studio)","API_BASE_URL":"API Base URL (optional)","API_BASE_URL_SUB":"Leave empty for Google API, or enter your proxy / Worker URL","API_BASE_URL_PLACEHOLDER":"https://generativelanguage.googleapis.com/v1beta","TARGET_LANG":"Target Language","TARGET_LANG_PLACEHOLDER":"Russian","SECTION_DISPLAY":"Display Mode","DISPLAY_INLINE":"In the message","DISPLAY_INLINE_SUB":"Adds translation below the message with Show Original toggle","DISPLAY_SHEET":"Animated sheet","DISPLAY_SHEET_SUB":"Opens a bottom sheet with animation, model badge and copy button","DISPLAY_TOAST":"Toast & clipboard","DISPLAY_TOAST_SUB":"Copies translation and shows a notification","SECTION_MODELS":"Models & Quota Rotation","EXCLUDED_KEYWORDS":"Exclude models (comma-separated)","EXCLUDED_PLACEHOLDER":"hydrogen, embedding, imagen, image, veo, tts","AUTO_REFRESH":"Auto-refresh model list","AUTO_REFRESH_SUB":"Refresh available models from API every 6 hours","FAST_MODE":"Fast translation (minimal thinking)","FAST_MODE_SUB":"Reduces Gemini 2.5/3 thinking delay and rotates after 10s timeout","SYNC_MODELS":"Sync model pool now","SYNC_MODELS_LOADING":"Refreshing model list...","SYNC_MODELS_EMPTY":"Not loaded yet — tap to fetch","SYNC_MODELS_POOL":"Active pool ({count}): {models}","SYNC_MODELS_SUMMARY":"Enabled {enabled} of {total} • strongest to weakest","SYNC_MODELS_DONE":"Found models: {count}","SYNC_NO_KEY":"Enter your Gemini API Key first","MODELS_ENABLE_ALL":"Enable all models","MODELS_ENABLE_TOP":"Keep only top 3 strongest","MODELS_DISABLE_ALL":"Disable all models","SECTION_MODEL_LIST":"Models: strongest to weakest ({enabled}/{total})","SECTION_MODEL_LIST_EMPTY":"Models: strongest to weakest","MODEL_LIST_EMPTY_TITLE":"No models loaded yet","MODEL_LIST_EMPTY_SUB":"Tap here to fetch models from Gemini API","MODEL_COOLDOWN":"cooldown {sec}s","ALL_MODELS_DISABLED":"All models are disabled in plugin settings. Enable at least one model.","TIER_ULTRA":"Ultra","TIER_PRO":"Pro","TIER_THINKING":"Thinking","TIER_FLASH":"Flash","TIER_LITE":"Flash-Lite","TIER_NANO":"Nano","TIER_OTHER":"Standard","SECTION_PROMPT":"Prompt","CUSTOM_PROMPT":"System instruction","MODEL_BADGE":"Model: {model} • {lang}"});
const messages = locales.messages;
const format = locales.format;
const useMessages = locales.useMessages;const defined = unbound.storage.define({
	"kind": "settings",
	"properties": {
		"apiKey": {
			"kind": "string",
			"displayAs": "secret",
			"hidden": true,
			"default": ""
		},
		"apiBaseUrl": {
			"kind": "string",
			"displayAs": "url",
			"hidden": true,
			"default": ""
		},
		"targetLang": {
			"kind": "string",
			"displayAs": "input",
			"hidden": true,
			"default": "Russian"
		},
		"display": {
			"kind": "choice",
			"displayAs": "radio",
			"hidden": true,
			"default": "inline",
			"options": [
				{
					"const": "inline",
					"title": "DISPLAY_INLINE"
				},
				{
					"const": "sheet",
					"title": "DISPLAY_SHEET"
				},
				{
					"const": "toast",
					"title": "DISPLAY_TOAST"
				}
			]
		},
		"excludedKeywords": {
			"kind": "string",
			"displayAs": "input",
			"hidden": true,
			"default": "hydrogen, embedding, imagen, image, veo, tts, audio, robotics, computer-use, aqa"
		},
		"disabledModels": {
			"kind": "array",
			"displayAs": "list",
			"hidden": true,
			"default": [],
			"of": {
				"kind": "string",
				"displayAs": "input"
			}
		},
		"autoRefreshModels": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"fastMode": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"autoUpdate": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"autoCopy": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": false
		},
		"showModelTag": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"autoTranslateChannels": {
			"kind": "array",
			"displayAs": "list",
			"hidden": true,
			"default": [],
			"of": {
				"kind": "string",
				"displayAs": "input"
			}
		},
		"skipBotMessages": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"customPrompt": {
			"kind": "string",
			"displayAs": "multiline",
			"hidden": true,
			"default": "Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations."
		}
	}
});
const settings = defined.values;
const useSetting = defined.useSetting;
defined.reset;// Matches Discord markdown code blocks, inline code, custom emojis, mentions/timestamps, and URLs.
var PROTECTED_TOKEN_RE = /```[\s\S]*?```|`[^`\n]+`|<a?:[\w~]+:\d{15,22}>|<(?:@!?|@&|#|t:|\/[\w -]+:)\d{1,22}(?::[tTdDfFR])?>|https?:\/\/[^\s<>()]+/g;
var LETTER_RE = /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;
var CYRILLIC_RE = /[\u0400-\u04ff]/g;
var JAPANESE_KANA_RE = /[\u3040-\u30ff]/g;
var CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/g;
var HANGUL_RE = /[\uac00-\ud7af]/g;
function protectDiscordTokens(text) {
    var tokens = [];
    var masked = text.replace(PROTECTED_TOKEN_RE, (match)=>{
        var index = tokens.length;
        tokens.push(match);
        return `[[T${index}]]`;
    });
    var plain = masked.replace(/\[\[T\d+\]\]/g, '');
    var letters = plain.match(LETTER_RE);
    return {
        masked,
        tokens,
        hasTranslatable: Boolean(letters && letters.length > 0)
    };
}
function restoreDiscordTokens(text, tokens) {
    if (!tokens.length) return text;
    return text.replace(/\[\[\s*T(\d+)\s*\]\]/gi, (full, rawIndex)=>{
        var index = Number(rawIndex);
        return index >= 0 && index < tokens.length ? tokens[index] : full;
    });
}
function hasTranslatableText(text) {
    return protectDiscordTokens(text).hasTranslatable;
}
/**
 * Conservative script check for auto-translate so messages already written in the target
 * non-Latin script (Russian/Ukrainian Cyrillic, Japanese, Korean) don't waste API quota.
 */ function isAlreadyInTargetScript(text, targetLang) {
    var masked = protectDiscordTokens(text).masked;
    var plain = masked.replace(/\[\[T\d+\]\]/g, '');
    var letters = plain.match(LETTER_RE);
    if (!letters || letters.length < 3) return false;
    var lang = targetLang.trim().toLowerCase();
    if (lang.includes('russian') || lang.includes('рус') || lang.includes('ukrainian') || lang.includes('укр')) {
        var cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;
        return cyrillic / letters.length >= 0.8;
    }
    if (lang.includes('japanese') || lang.includes('япон')) {
        var kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        var cjk = plain.match(CJK_RE)?.length ?? 0;
        return kana > 0 && cjk / letters.length >= 0.6;
    }
    if (lang.includes('korean') || lang.includes('корей')) {
        var hangul = plain.match(HANGUL_RE)?.length ?? 0;
        return hangul / letters.length >= 0.7;
    }
    return false;
}var DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
var CACHE_TTL_MS = 6 * 60 * 60 * 1000;
var MODELS_KEY = '_cachedModels';
var MODELS_UPDATED_KEY = '_cachedModelsAt';
var MAX_MODEL_PAGES = 5;
var REQUEST_TIMEOUT_MS = 10000;
var MAX_TRANSLATION_CACHE = 120;
var SPEED_TEST_SAMPLE = 'Hello! Everything works smoothly and fast.';
var BLOCKED_VARIANT_TOKENS = [
    'image',
    'imagen',
    'tts',
    'audio',
    'live',
    'veo',
    'embedding',
    'robotics',
    'computer-use',
    'aqa',
    'hydrogen'
];
// Ordered strictly from strongest to weakest as requested.
var ALLOWED_MODEL_SLOTS = [
    {
        key: '3.8-flash',
        match: (id)=>!id.includes('lite') && /^gemini-3\.8-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    },
    {
        key: 'flash-latest',
        preferLatest: true,
        match: (id)=>id === 'gemini-flash-latest'
    },
    {
        key: '3.7-latest',
        preferLatest: true,
        match: (id)=>!id.includes('lite') && !id.includes('pro') && (/^gemini-3\.7-(?:flash-)?(?:latest|preview|exp)(?:-[\w-]+)?$/.test(id) || id === 'gemini-3.7-flash')
    },
    {
        key: 'flash-lite-latest',
        preferLatest: true,
        match: (id)=>id === 'gemini-flash-lite-latest'
    },
    {
        key: '3.6-flash',
        match: (id)=>!id.includes('lite') && /^gemini-3\.6-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    },
    {
        key: '3.5-flash',
        match: (id)=>!id.includes('lite') && /^gemini-3\.5-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    },
    {
        key: '3.5-flash-lite',
        match: (id)=>/^gemini-3\.5-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    },
    {
        key: '3.1-flash-lite',
        match: (id)=>/^gemini-3\.1-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    },
    {
        key: '2.5-flash',
        match: (id)=>!id.includes('lite') && /^gemini-2\.5-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    },
    {
        key: '2.5-flash-lite',
        match: (id)=>/^gemini-2\.5-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id)
    }
];
var cooldownMap = {};
var translationCache = new Map();
function getCacheSize() {
    return translationCache.size;
}
function clearTranslationCache() {
    translationCache.clear();
}
function getCachedTranslation(key) {
    var hit = translationCache.get(key);
    if (!hit) return undefined;
    // Refresh LRU recency.
    translationCache.delete(key);
    translationCache.set(key, hit);
    return hit;
}
function setCachedTranslation(key, value) {
    if (translationCache.has(key)) {
        translationCache.delete(key);
    } else if (translationCache.size >= MAX_TRANSLATION_CACHE) {
        var oldestKey = translationCache.keys().next().value;
        if (oldestKey !== undefined) {
            translationCache.delete(oldestKey);
        }
    }
    translationCache.set(key, value);
}
function getBucket$1() {
    return unbound.storage.getBucket();
}
function cleanApiKey(raw) {
    return raw.trim().replace(/^["']+|["']+$/g, '');
}
function getApiBase() {
    var custom = settings.apiBaseUrl.trim().replace(/\/+$/, '');
    return custom || DEFAULT_API_BASE;
}
function getModelTier(shortId) {
    var id = shortId.toLowerCase();
    if (id.includes('ultra')) return 'ultra';
    if (id.includes('pro')) return 'pro';
    if (id.includes('thinking')) return 'thinking';
    if (id.includes('flash-lite') || id.includes('flash-8b') || id.includes('-lite')) return 'lite';
    if (id.includes('flash')) return 'flash';
    if (id.includes('nano') || id.includes('mini')) return 'nano';
    return 'other';
}
function isCleanTextModel(shortId) {
    var id = shortId.toLowerCase();
    return !BLOCKED_VARIANT_TOKENS.some((token)=>id.includes(token));
}
function extractVersion(shortId) {
    var match = shortId.toLowerCase().match(/gemini-(\d+)(?:\.(\d+))?/);
    if (!match) return null;
    return Number.parseFloat(`${match[1]}.${match[2] ?? '0'}`);
}
function extractSnapshotBonus(shortId) {
    var id = shortId.toLowerCase();
    var monthYear = id.match(/-(\d{2})-(\d{4})$/);
    if (monthYear) {
        return (Number(monthYear[2]) * 100 + Number(monthYear[1])) / 1000000;
    }
    var monthDay = id.match(/-(\d{2})-(\d{2})$/);
    if (monthDay) {
        return (Number(monthDay[1]) * 100 + Number(monthDay[2])) / 100000;
    }
    var rev = id.match(/-(\d{3})$/);
    if (rev) {
        return Number(rev[1]) / 10000;
    }
    return 0;
}
function scoreCandidateInSlot(shortId) {
    var preferLatest = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : false;
    var id = shortId.toLowerCase();
    var isPreview = id.includes('preview');
    var isExp = id.includes('exp');
    var isLatest = id.includes('latest');
    var hasDateOrRev = /-(?:\d{2}-\d{2}|\d{2}-\d{4}|\d{4}|\d{3})$/.test(id);
    var score = 0;
    if (preferLatest && isLatest) score = 20;
    else if (!isPreview && !isExp && !hasDateOrRev && !isLatest) score = 15;
    else if (isLatest) score = 12;
    else if (!isPreview && !isExp) score = 10;
    else if (isPreview) score = 5;
    else score = 1;
    return score + extractSnapshotBonus(id);
}
function rankModels(models) {
    var _loop = function(slot) {
        var candidates = clean.filter((model)=>{
            var id = model.shortId.toLowerCase();
            return !usedIds.has(id) && slot.match(id);
        });
        if (!candidates.length) return "continue";
        candidates.sort((a, b)=>{
            var diff = scoreCandidateInSlot(b.shortId, slot.preferLatest) - scoreCandidateInSlot(a.shortId, slot.preferLatest);
            if (Math.abs(diff) > 1e-9) return diff;
            return a.shortId.localeCompare(b.shortId);
        });
        var best = candidates[0];
        usedIds.add(best.shortId.toLowerCase());
        picked.push({
            ...best,
            tier: getModelTier(best.shortId)
        });
    };
    var clean = models.filter((model)=>isCleanTextModel(model.shortId));
    var picked = [];
    var usedIds = new Set();
    for (var slot of ALLOWED_MODEL_SLOTS)_loop(slot);
    return picked;
}
function getModelCooldownSeconds(shortId) {
    var until = cooldownMap[shortId];
    if (!until) return 0;
    var remainingMs = until - Date.now();
    if (remainingMs <= 0) {
        delete cooldownMap[shortId];
        return 0;
    }
    return Math.ceil(remainingMs / 1000);
}
function getCachedModels() {
    var raw = getBucket$1().get(MODELS_KEY, '[]');
    try {
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) return [];
        var valid = parsed.filter((item)=>typeof item === 'object' && item !== null && typeof item.shortId === 'string' && typeof item.name === 'string');
        return rankModels(valid.map((item)=>({
                name: item.name,
                shortId: item.shortId,
                displayName: item.displayName || item.shortId
            })));
    } catch (unused) {
        return [];
    }
}
function saveCachedModels(models) {
    var bucket = getBucket$1();
    bucket.set(MODELS_KEY, JSON.stringify(models));
    bucket.set(MODELS_UPDATED_KEY, Date.now());
}
async function readApiError(res) {
    var raw = (await res.text()).trim();
    var message = '';
    var status = '';
    var reason = '';
    if (raw) {
        try {
            var parsed = JSON.parse(raw);
            message = parsed.error?.message?.trim() ?? '';
            status = parsed.error?.status?.trim() ?? '';
            reason = parsed.error?.details?.find((d)=>typeof d.reason === 'string')?.reason ?? '';
        } catch (unused) {
            message = raw.slice(0, 140);
        }
    }
    var tag = reason || status;
    var prefix = tag ? `HTTP ${res.status} ${tag}` : `HTTP ${res.status}`;
    var detail = message ? `${prefix}: ${message}` : prefix;
    var lowered = detail.toLowerCase();
    var fatal = res.status === 401 || res.status === 403 || lowered.includes('api_key_invalid') || lowered.includes('api key not valid') || lowered.includes('user location is not supported') || lowered.includes('permission_denied');
    return {
        detail,
        fatal
    };
}
async function fetchWithTimeout(url, init, timeoutMs) {
    if (typeof AbortController === 'undefined') {
        return fetch(url, init);
    }
    var controller = new AbortController();
    var timer = setTimeout(()=>controller.abort(), timeoutMs);
    try {
        return await fetch(url, {
            ...init,
            signal: controller.signal
        });
    } finally{
        clearTimeout(timer);
    }
}
function isAbortError(error) {
    return error instanceof Error && (error.name === 'AbortError' || error.message.toLowerCase().includes('abort'));
}
function buildThinkingConfig(shortId) {
    if (!settings.fastMode) return undefined;
    var id = shortId.toLowerCase();
    var version = extractVersion(id);
    if (id === 'gemini-flash-latest') return {
        thinkingLevel: 'LOW'
    };
    if (id === 'gemini-flash-lite-latest') return {
        thinkingLevel: 'MINIMAL'
    };
    if (version === null) return undefined;
    if (version >= 3) {
        return {
            thinkingLevel: id.includes('lite') ? 'MINIMAL' : 'LOW'
        };
    }
    if (version >= 2.5) {
        if (id.includes('pro')) return {
            thinkingBudget: 128
        };
        if (id.includes('flash')) return {
            thinkingBudget: 0
        };
    }
    return undefined;
}
function isThinkingConfigError(detail) {
    var lowered = detail.toLowerCase();
    return lowered.includes('thinking') && (lowered.includes('budget') || lowered.includes('level') || lowered.includes('config') || lowered.includes('not supported') || lowered.includes('invalid'));
}
async function fetchAndFilterModels(rawApiKey, options) {
    var apiKey = cleanApiKey(rawApiKey);
    var apiBase = getApiBase();
    var rawModels = [];
    var pageToken;
    for(var page = 0; page < MAX_MODEL_PAGES; page++){
        var query = pageToken ? `pageSize=100&pageToken=${encodeURIComponent(pageToken)}` : 'pageSize=100';
        var res = await fetchWithTimeout(`${apiBase}/models?${query}`, {
            headers: {
                'x-goog-api-key': apiKey
            }
        }, 15000);
        if (!res.ok) {
            var detail = (await readApiError(res)).detail;
            throw new Error(`Failed to fetch models (${detail})`);
        }
        var data = await res.json();
        if (Array.isArray(data.models)) {
            rawModels.push(...data.models);
        }
        if (!data.nextPageToken) break;
        pageToken = data.nextPageToken;
    }
    var seen = new Set();
    var filtered = rawModels.filter((m)=>{
        if (!m.supportedGenerationMethods?.includes('generateContent')) return false;
        return (m.name ?? '').toLowerCase().includes('gemini');
    }).map((m)=>{
        var name = m.name ?? '';
        var shortId = name.replace(/^models\//, '');
        return {
            name,
            shortId,
            displayName: m.displayName || shortId
        };
    }).filter((m)=>{
        if (!m.shortId || seen.has(m.shortId)) return false;
        seen.add(m.shortId);
        return true;
    });
    var ranked = rankModels(filtered);
    if (options?.resetCooldowns) {
        for (var key of Object.keys(cooldownMap)){
            delete cooldownMap[key];
        }
    }
    saveCachedModels(ranked);
    return ranked;
}
async function getAvailableModelPool(apiKey) {
    var pool = getCachedModels();
    var updatedAt = getBucket$1().get(MODELS_UPDATED_KEY, 0);
    var stale = Date.now() - updatedAt > CACHE_TTL_MS;
    if (!pool.length) {
        pool = await fetchAndFilterModels(apiKey);
    } else if (settings.autoRefreshModels && stale) {
        void fetchAndFilterModels(apiKey).catch(()=>undefined);
    }
    if (!pool.length) {
        throw new Error('No suitable Gemini models left after filtering.');
    }
    var disabledSet = new Set(settings.disabledModels ?? []);
    var enabled = pool.filter((model)=>!disabledSet.has(model.shortId));
    if (!enabled.length) {
        throw new Error(messages.ALL_MODELS_DISABLED);
    }
    var now = Date.now();
    var ready = enabled.filter((model)=>!cooldownMap[model.shortId] || cooldownMap[model.shortId] <= now);
    if (!ready.length) {
        var earliest = [
            ...enabled
        ].sort((a, b)=>(cooldownMap[a.shortId] || 0) - (cooldownMap[b.shortId] || 0))[0];
        delete cooldownMap[earliest.shortId];
        return [
            earliest
        ];
    }
    return ready;
}
async function requestGenerateContent(apiBase, apiKey, shortId, prompt, thinkingConfig) {
    var generationConfig = {
        temperature: 0.15
    };
    if (thinkingConfig) {
        generationConfig.thinkingConfig = thinkingConfig;
    }
    var timeoutMs = settings.fastMode ? REQUEST_TIMEOUT_MS : 30000;
    return fetchWithTimeout(`${apiBase}/models/${shortId}:generateContent`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
            contents: [
                {
                    parts: [
                        {
                            text: prompt
                        }
                    ]
                }
            ],
            generationConfig
        })
    }, timeoutMs);
}
async function translateWithAutoQuota(text, options) {
    var apiKey = cleanApiKey(settings.apiKey);
    if (!apiKey) {
        throw new Error('Gemini API Key is not set in plugin settings.');
    }
    var targetLang = settings.targetLang.trim() || 'Russian';
    var protectedText = protectDiscordTokens(text);
    if (!protectedText.hasTranslatable) {
        throw new Error(messages.NOTHING_TO_TRANSLATE);
    }
    var cacheKey = `${targetLang}\0${settings.customPrompt}\0${text}`;
    if (!options?.bypassCache) {
        var cached = getCachedTranslation(cacheKey);
        if (cached) {
            return {
                ...cached,
                latencyMs: 0,
                cached: true
            };
        }
    }
    var apiBase = getApiBase();
    var placeholderRule = protectedText.tokens.length ? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.' : '';
    var prompt = `${settings.customPrompt}${placeholderRule}\nTarget language: ${targetLang}\n\nText:\n${protectedText.masked}`;
    var pool = await getAvailableModelPool(apiKey);
    var startedAt = Date.now();
    var lastError = 'Translation failed';
    var networkFailures = 0;
    for (var model of pool){
        try {
            var thinkingConfig = buildThinkingConfig(model.shortId);
            var res = await requestGenerateContent(apiBase, apiKey, model.shortId, prompt, thinkingConfig);
            if (res.status === 429 || res.status === 503) {
                var errBody = (await res.text()).toLowerCase();
                var isDaily = errBody.includes('perday') || errBody.includes('daily');
                cooldownMap[model.shortId] = Date.now() + (isDaily ? 30 * 60 * 1000 : 65 * 1000);
                lastError = `Quota exceeded for ${model.shortId} (${res.status})`;
                continue;
            }
            if (!res.ok) {
                var _ref = await readApiError(res), detail = _ref.detail, fatal = _ref.fatal;
                if (res.status === 400 && thinkingConfig && isThinkingConfigError(detail)) {
                    res = await requestGenerateContent(apiBase, apiKey, model.shortId, prompt);
                    if (!res.ok) {
                        var ref;
                        ref = await readApiError(res), detail = ref.detail, fatal = ref.fatal, ref;
                    }
                }
                if (!res.ok) {
                    if (fatal) {
                        throw new Error(detail);
                    }
                    cooldownMap[model.shortId] = Date.now() + 10 * 60 * 1000;
                    lastError = `${model.shortId}: ${detail}`;
                    continue;
                }
            }
            var data = await res.json();
            var parts = data.candidates?.[0]?.content?.parts ?? [];
            var rawTranslated = parts.filter((part)=>!part.thought).map((part)=>part.text ?? '').join('').trim();
            if (!rawTranslated) {
                lastError = `${model.shortId}: empty response`;
                continue;
            }
            var translated = restoreDiscordTokens(rawTranslated, protectedText.tokens);
            var latencyMs = Math.max(1, Date.now() - startedAt);
            var entry = {
                translated,
                usedModel: model.shortId,
                targetLang
            };
            setCachedTranslation(cacheKey, entry);
            return {
                ...entry,
                latencyMs,
                cached: false
            };
        } catch (error) {
            if (error instanceof Error && error.message.startsWith('HTTP ')) {
                throw error;
            }
            if (isAbortError(error)) {
                cooldownMap[model.shortId] = Date.now() + 60 * 1000;
                lastError = `${model.shortId}: timeout`;
                continue;
            }
            lastError = error instanceof Error ? error.message : String(error);
            networkFailures += 1;
            if (networkFailures >= 2) {
                throw new Error(`Network error: ${lastError}`);
            }
        }
    }
    throw new Error(`All enabled models failed or hit quota. Last error: ${lastError}`);
}
async function runSpeedTest() {
    return translateWithAutoQuota(SPEED_TEST_SAMPLE, {
        bypassCache: true
    });
}function _array_with_holes(arr) {
    if (Array.isArray(arr)) return arr;
}function _iterable_to_array_limit(arr, i) {
    var _i = arr == null ? null : typeof Symbol !== "undefined" && arr[Symbol.iterator] || arr["@@iterator"];

    if (_i == null) return;

    var _arr = [];
    var _n = true;
    var _d = false;
    var _s, _e;

    try {
        for (_i = _i.call(arr); !(_n = (_s = _i.next()).done); _n = true) {
            _arr.push(_s.value);
            if (i && _arr.length === i) break;
        }
    } catch (err) {
        _d = true;
        _e = err;
    } finally {
        try {
            if (!_n && _i["return"] != null) _i["return"]();
        } finally {
            if (_d) throw _e;
        }
    }

    return _arr;
}function _non_iterable_rest() {
    throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}function _array_like_to_array(arr, len) {
    if (len == null || len > arr.length) len = arr.length;

    for (var i = 0, arr2 = new Array(len); i < len; i++) arr2[i] = arr[i];

    return arr2;
}function _unsupported_iterable_to_array(o, minLen) {
    if (!o) return;
    if (typeof o === "string") return _array_like_to_array(o, minLen);

    var n = Object.prototype.toString.call(o).slice(8, -1);

    if (n === "Object" && o.constructor) n = o.constructor.name;
    if (n === "Map" || n === "Set") return Array.from(o);
    if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return _array_like_to_array(o, minLen);
}function _sliced_to_array(arr, i) {
    return _array_with_holes(arr) || _iterable_to_array_limit(arr, i) || _unsupported_iterable_to_array(arr, i) || _non_iterable_rest();
}var REDRAW_TIMEOUT_MS = 1000;
var MessageStore = unbound.flux.getStore('Message');
var translations = new Map();
var pendingRenders = new Set();
var active = false;
var onRendersHandled;
function rendersHandled() {
    if (!pendingRenders.size) return Promise.resolve();
    return new Promise((resolve)=>{
        var timer = setTimeout(finish, REDRAW_TIMEOUT_MS);
        function finish() {
            clearTimeout(timer);
            onRendersHandled = undefined;
            resolve();
        }
        onRendersHandled = finish;
    });
}
function handleRender(messageId) {
    if (!pendingRenders.delete(messageId)) return false;
    if (!pendingRenders.size) onRendersHandled?.();
    return true;
}
function redraw(channelId, messageId) {
    var message = MessageStore.getMessage(channelId, messageId);
    if (!message) return Promise.resolve();
    pendingRenders.add(messageId);
    return unbound.flux.dispatch({
        type: 'MESSAGE_UPDATE',
        message: {
            id: messageId,
            channel_id: channelId,
            content: message.content,
            author: message.author
        }
    });
}
function isInlineAvailable() {
    return active;
}
function markInlineAvailable() {
    active = true;
}
function getTranslation(messageId) {
    return translations.get(messageId);
}
function forgetTranslation(messageId) {
    translations.delete(messageId);
}
function isShownInline(messageId) {
    return translations.has(messageId);
}
function formatInline(original, result) {
    var lines = result.translated.split('\n').map((line)=>line.trim()).filter(Boolean).map((line)=>`-# *${line}*`);
    var tag = settings.showModelTag ? `(${result.usedModel} -> ${result.targetLang})` : '';
    if (!lines.length) return tag ? `${original}\n-# ${tag}` : original;
    if (tag) {
        lines[lines.length - 1] += ` ${tag}`;
    }
    return `${original}\n${lines.join('\n')}`;
}
function showInline(channelId, messageId, original, result) {
    translations.set(messageId, {
        channelId,
        original,
        shown: formatInline(original, result)
    });
    void redraw(channelId, messageId);
}
function hideInline(messageId) {
    var item = translations.get(messageId);
    if (!item) return;
    translations.delete(messageId);
    void redraw(item.channelId, messageId);
}
function redrawOriginalText() {
    if (!active) return Promise.resolve();
    active = false;
    var shown = [
        ...translations
    ];
    translations.clear();
    return Promise.allSettled(shown.map((param)=>{
        var _param = _sliced_to_array(param, 2), messageId = _param[0], channelId = _param[1].channelId;
        return redraw(channelId, messageId);
    })).then(rendersHandled).then(()=>pendingRenders.clear());
}var MAX_CONCURRENT = 2;
var MAX_QUEUE = 10;
var unsubscribe;
var activeCount = 0;
var queue = [];
var inFlight = new Set();
function isChannelAutoTranslated(channelId) {
    return (settings.autoTranslateChannels ?? []).includes(channelId);
}
function toggleChannelAutoTranslate(channelId) {
    var next = new Set(settings.autoTranslateChannels ?? []);
    var enabled;
    if (next.has(channelId)) {
        next.delete(channelId);
        enabled = false;
    } else {
        next.add(channelId);
        enabled = true;
    }
    settings.autoTranslateChannels = [
        ...next
    ];
    return enabled;
}
function getCurrentChannelId() {
    try {
        return unbound.flux.getStore('SelectedChannel').getChannelId();
    } catch (unused) {
        return undefined;
    }
}
function getChannelLabel(channelId) {
    try {
        var channel = unbound.flux.getStore('Channel').getChannel(channelId);
        if (channel) {
            if (channel.guild_id) {
                var guild = unbound.flux.getStore('Guild').getGuild(channel.guild_id);
                var name = channel.name ? `#${channel.name}` : `Channel ${channelId}`;
                return {
                    title: name,
                    subtitle: guild?.name ? `${guild.name} • ${channelId}` : channelId
                };
            }
            return {
                title: channel.name || `DM (${channelId})`,
                subtitle: channelId
            };
        }
    } catch (unused) {
    // Fallback to raw channel ID below.
    }
    return {
        title: `Channel ${channelId}`,
        subtitle: channelId
    };
}
function drainQueue() {
    var _loop = function() {
        var item = queue.shift();
        if (!item) return "break";
        activeCount += 1;
        void translateWithAutoQuota(item.content).then((result)=>{
            if (isInlineAvailable() && isChannelAutoTranslated(item.channelId)) {
                showInline(item.channelId, item.messageId, item.content, result);
            }
        }).catch((error)=>{
            logger.warn(`Auto-translate skipped for ${item.messageId}: ${error instanceof Error ? error.message : String(error)}`);
        }).finally(()=>{
            activeCount -= 1;
            inFlight.delete(item.messageId);
            drainQueue();
        });
    };
    while(activeCount < MAX_CONCURRENT && queue.length > 0){
        var _ret = _loop();
        if (_ret === "break") break;
    }
}
function enqueue(item) {
    if (inFlight.has(item.messageId)) return;
    if (queue.length >= MAX_QUEUE) {
        var dropped = queue.shift();
        if (dropped) inFlight.delete(dropped.messageId);
    }
    inFlight.add(item.messageId);
    queue.push(item);
    drainQueue();
}
function startAutoTranslate() {
    if (unsubscribe) return;
    unsubscribe = unbound.flux.onAction('MESSAGE_CREATE', (param)=>{
        var channelId = param.channelId, message = param.message, optimistic = param.optimistic;
        if (optimistic || !channelId || !isChannelAutoTranslated(channelId)) return;
        if (!isInlineAvailable() || !cleanApiKey(settings.apiKey)) return;
        var messageId = message?.id;
        var content = message?.content?.trim();
        if (!messageId || !content) return;
        if (isShownInline(messageId) || inFlight.has(messageId)) return;
        if (settings.skipBotMessages && message.author?.bot) return;
        try {
            var me = unbound.flux.getStore('User').getCurrentUser();
            if (me?.id && message.author?.id === me.id) return;
        } catch (unused) {
        // Ignore if UserStore is unavailable.
        }
        if (!hasTranslatableText(content)) return;
        var targetLang = settings.targetLang.trim() || 'Russian';
        if (isAlreadyInTargetScript(content, targetLang)) return;
        enqueue({
            channelId,
            messageId,
            content
        });
    });
}
function stopAutoTranslate() {
    unsubscribe?.();
    unsubscribe = undefined;
    queue.length = 0;
    inFlight.clear();
}var DIST_BASE_URL = 'https://raw.githubusercontent.com/ayanamisuicide/23/dist';
var MANIFEST_URL = `${DIST_BASE_URL}/manifest.json`;
var FALLBACK_ID = 'ayanami.gemini-translate';
var FALLBACK_VERSION = '1.4.0';
var LAST_CHECK_KEY = '_lastUpdateCheckAt';
var REMOTE_VERSION_KEY = '_remoteVersion';
var AUTO_CHECK_INTERVAL_MS = 30 * 60 * 1000;
var START_DELAY_MS = 6000;
var FETCH_TIMEOUT_MS = 10000;
function getBucket() {
    return unbound.storage.getBucket();
}
function getAddonId() {
    return typeof addon !== 'undefined' && addon?.id ? addon.id : FALLBACK_ID;
}
function getCurrentVersion() {
    return typeof addon !== 'undefined' && addon?.version ? addon.version : FALLBACK_VERSION;
}
function compareSemver(a, b) {
    var parse = (version)=>version.replace(/^v/i, '').split('-')[0].split('.').map((part)=>Number.parseInt(part, 10) || 0);
    var left = parse(a);
    var right = parse(b);
    var length = Math.max(left.length, right.length, 3);
    for(var i = 0; i < length; i++){
        var diff = (left[i] ?? 0) - (right[i] ?? 0);
        if (diff !== 0) return diff;
    }
    return 0;
}
async function fetchNoCache(url) {
    var separator = url.includes('?') ? '&' : '?';
    var target = `${url}${separator}t=${Date.now()}`;
    var init = {
        cache: 'no-store'
    };
    if (typeof AbortController === 'undefined') {
        return fetch(target, init);
    }
    var controller = new AbortController();
    var timer = setTimeout(()=>controller.abort(), FETCH_TIMEOUT_MS);
    try {
        return await fetch(target, {
            ...init,
            signal: controller.signal
        });
    } finally{
        clearTimeout(timer);
    }
}
function getCachedUpdateInfo() {
    var currentVersion = getCurrentVersion();
    var remoteVersion = getBucket().get(REMOTE_VERSION_KEY, '');
    if (!remoteVersion) return null;
    return {
        currentVersion,
        remoteVersion,
        hasUpdate: compareSemver(remoteVersion, currentVersion) > 0
    };
}
async function checkForUpdate() {
    var res = await fetchNoCache(MANIFEST_URL);
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
    var remoteManifest = await res.json();
    var currentVersion = getCurrentVersion();
    var remoteVersion = (remoteManifest.version ?? '').trim();
    if (!remoteVersion) {
        throw new Error('Remote manifest has no version');
    }
    var bucket = getBucket();
    bucket.set(LAST_CHECK_KEY, Date.now());
    bucket.set(REMOTE_VERSION_KEY, remoteVersion);
    return {
        currentVersion,
        remoteVersion,
        hasUpdate: compareSemver(remoteVersion, currentVersion) > 0,
        remoteManifest
    };
}
async function applyRemoteUpdate(remoteManifest) {
    var addonId = getAddonId();
    var targetVersion = (remoteManifest.version ?? '').trim();
    // 1. Try Unbound's native plugin updater first (persists to disk & reloads cleanly).
    try {
        var nativeUpdated = await unbound.plugins.update(addonId);
        if (nativeUpdated) {
            return true;
        }
    } catch (unused) {
    // Fall through to direct install from manifest URL.
    }
    // 2. Try reinstalling directly from the dist manifest URL (persists to disk).
    try {
        var installed = await unbound.plugins.install(MANIFEST_URL);
        var runningVersion = installed?.version ?? unbound.plugins.get(addonId)?.version ?? '';
        if (runningVersion && targetVersion && compareSemver(runningVersion, targetVersion) >= 0) {
            return true;
        }
    } catch (unused) {
    // Fall through to live bundle reload.
    }
    // 3. Fallback: fetch the new bundle and hot-reload in place.
    var mainFile = (remoteManifest.main ?? 'index.js').replace(/^\/+/, '');
    var bundleRes = await fetchNoCache(`${DIST_BASE_URL}/${mainFile}`);
    if (!bundleRes.ok) {
        throw new Error(`Failed to download ${mainFile} (HTTP ${bundleRes.status})`);
    }
    var bundleCode = await bundleRes.text();
    if (!bundleCode || bundleCode.length < 100) {
        throw new Error('Downloaded bundle is empty');
    }
    var reloadResult = await unbound.plugins.reload(addonId, bundleCode, {
        id: addonId,
        main: mainFile
    });
    if (!reloadResult.ok) {
        throw reloadResult.error;
    }
    return true;
}
async function checkAndApplyUpdate() {
    var checked = await checkForUpdate();
    if (!checked.hasUpdate) {
        return {
            updated: false,
            info: checked
        };
    }
    await applyRemoteUpdate(checked.remoteManifest);
    return {
        updated: true,
        info: checked
    };
}
function scheduleAutoUpdate() {
    if (!settings.autoUpdate) return;
    setTimeout(()=>{
        if (!settings.autoUpdate) return;
        var bucket = getBucket();
        var lastCheck = bucket.get(LAST_CHECK_KEY, 0);
        var cached = getCachedUpdateInfo();
        if (!cached?.hasUpdate && Date.now() - lastCheck < AUTO_CHECK_INTERVAL_MS) {
            return;
        }
        void checkAndApplyUpdate().then((param)=>{
            var updated = param.updated, info = param.info;
            if (updated) {
                unbound.toasts.show({
                    title: format('UPDATE_DONE', {
                        version: info.remoteVersion
                    })
                });
            }
        }).catch(()=>undefined);
    }, START_DELAY_MS);
}function TranslateSheet(param) {
    var text = param.text, onClose = param.onClose;
    useMessages();
    var _useState = _sliced_to_array(React.useState(true), 2), loading = _useState[0], setLoading = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(null), 2), result = _useState1[0], setResult = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(null), 2), error = _useState2[0], setError = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(0), 2), attempt = _useState3[0], setAttempt = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(false), 2), showOriginal = _useState4[0], setShowOriginal = _useState4[1];
    var opacity = React.useRef(new ReactNative.Animated.Value(0)).current;
    var translateY = React.useRef(new ReactNative.Animated.Value(12)).current;
    var pulse = React.useRef(new ReactNative.Animated.Value(0.45)).current;
    React.useEffect(()=>{
        if (!loading) return;
        var loop = ReactNative.Animated.loop(ReactNative.Animated.sequence([
            ReactNative.Animated.timing(pulse, {
                toValue: 1,
                duration: 600,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            }),
            ReactNative.Animated.timing(pulse, {
                toValue: 0.45,
                duration: 600,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            })
        ]));
        loop.start();
        return ()=>loop.stop();
    }, [
        loading,
        pulse
    ]);
    React.useEffect(()=>{
        var cancelled = false;
        setLoading(true);
        setError(null);
        opacity.setValue(0);
        translateY.setValue(12);
        void translateWithAutoQuota(text, {
            bypassCache: attempt > 0
        }).then((res)=>{
            if (cancelled) return;
            setResult(res);
            setLoading(false);
            ReactNative.Animated.parallel([
                ReactNative.Animated.timing(opacity, {
                    toValue: 1,
                    duration: 220,
                    easing: ReactNative.Easing.out(ReactNative.Easing.cubic),
                    useNativeDriver: true
                }),
                ReactNative.Animated.spring(translateY, {
                    toValue: 0,
                    tension: 95,
                    friction: 11,
                    useNativeDriver: true
                })
            ]).start();
        }).catch((err)=>{
            if (cancelled) return;
            setError(err instanceof Error ? err.message : String(err));
            setLoading(false);
        });
        return ()=>{
            cancelled = true;
        };
    }, [
        text,
        attempt,
        opacity,
        translateY
    ]);
    var languageIcon = unbound.assets.getIdByName('LanguageIcon');
    async function handleCopy() {
        if (!result) return;
        await unbound.metro.common.Clipboard.setString(result.translated);
        unbound.toasts.show({
            title: messages.COPIED
        });
        onClose();
    }
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.ActionSheet, null, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: 20
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        spacing: 12
    }, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            width: 36,
            height: 36,
            borderRadius: 10,
            backgroundColor: '#5865F2',
            alignItems: 'center',
            justifyContent: 'center'
        }
    }, languageIcon ? /*#__PURE__*/ React.createElement(ReactNative.Image, {
        source: languageIcon,
        style: {
            width: 20,
            height: 20,
            tintColor: '#ffffff'
        }
    }) : null), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-md/bold",
        color: "mobile-text-heading-primary"
    }, "Gemini Translate"), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, result ? result.cached ? format('MODEL_BADGE_CACHED', {
        model: result.usedModel,
        lang: result.targetLang
    }) : format('MODEL_BADGE_TIMED', {
        model: result.usedModel,
        lang: result.targetLang,
        sec: (result.latencyMs / 1000).toFixed(1)
    }) : messages.TRANSLATING)), result ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: result.targetLang
        },
        variant: "primary"
    }) : null), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 14,
        style: {
            padding: 14,
            marginTop: 14
        }
    }, loading ? /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            opacity: pulse,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 12
        }
    }, /*#__PURE__*/ React.createElement(ReactNative.ActivityIndicator, null), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/normal",
        color: "text-muted"
    }, messages.TRANSLATING)) : error ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 4
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/semibold",
        color: "text-feedback-critical"
    }, messages.TRANSLATE_ERROR), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        color: "text-muted"
    }, error)) : result ? /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            opacity,
            transform: [
                {
                    translateY
                }
            ]
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/normal",
        color: "text-default"
    }, result.translated), showOriginal ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            marginTop: 12,
            paddingTop: 10,
            borderTopWidth: 1,
            borderTopColor: 'rgba(128, 132, 142, 0.25)'
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted",
        style: {
            marginBottom: 4
        }
    }, messages.ORIGINAL_LABEL), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        color: "text-muted"
    }, text)) : null) : null), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8,
        style: {
            marginTop: 14
        }
    }, result ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "primary",
        size: "md",
        text: messages.COPY,
        onPress: ()=>void handleCopy(),
        style: {
            flex: 1
        }
    }) : null, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "md",
        text: messages.RETRY,
        disabled: loading,
        onPress: ()=>setAttempt((n)=>n + 1),
        style: {
            flex: 1
        }
    })), result ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "tertiary",
        size: "sm",
        text: showOriginal ? messages.HIDE_ORIGINAL : messages.SHOW_ORIGINAL,
        onPress: ()=>setShowOriginal((prev)=>!prev),
        style: {
            marginTop: 8
        }
    }) : null));
}
function openTranslateSheet(text) {
    var ActionSheets = unbound.metro.api.ActionSheets;
    var key = `gemini-translate-sheet-${Date.now()}`;
    ActionSheets.openLazy(Promise.resolve({
        default: TranslateSheet
    }), key, {
        text,
        onClose: ()=>ActionSheets.hideActionSheet(key)
    });
}var MAX_DEPTH = 15;
var DIRECT_SHEETS = [
    [
        'modules/messages/native/long_press/LongPressMessageActionSheet.tsx',
        'MessageLongPressActionSheet'
    ]
];
function isElementNode(value) {
    return typeof value === 'object' && value !== null;
}
function getElementName(element) {
    var type = element.type;
    if (typeof type === 'string') return type;
    if (typeof type === 'function') {
        return type.displayName ?? type.name;
    }
    if (typeof type === 'object' && type !== null) {
        var obj = type;
        return obj.displayName ?? obj.name ?? obj.render?.displayName ?? obj.render?.name ?? obj.type?.displayName ?? obj.type?.name;
    }
    return undefined;
}
function findElement(node, predicate) {
    var depth = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 0;
    if (depth > MAX_DEPTH || !isElementNode(node)) return undefined;
    if (Array.isArray(node)) {
        for (var child of node){
            var match = findElement(child, predicate, depth + 1);
            if (match) return match;
        }
        return undefined;
    }
    if (predicate(node)) return node;
    return findElement(node.props?.children, predicate, depth + 1);
}
function isRow(value) {
    if (!isElementNode(value) || !isElementNode(value.props) || Array.isArray(value.props)) {
        return false;
    }
    return typeof value.props.label === 'string' && typeof value.props.onPress === 'function';
}
function isActionSheetRowGroup(value) {
    if (!isElementNode(value) || Array.isArray(value)) return false;
    if (getElementName(value) === 'ActionSheetRowGroup') return true;
    var children = value.props?.children;
    if (typeof value.props?.hasIcons !== 'boolean' || !Array.isArray(children)) return false;
    return children.length > 0 && children.every(isRow);
}
function findRenderTarget(owner) {
    var key = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 'default';
    var holder = owner;
    var prop = key;
    var current = owner[key];
    while(current && typeof current === 'object'){
        var record = current;
        var next = record.type ? 'type' : record.render ? 'render' : null;
        if (!next) break;
        holder = record;
        prop = next;
        current = record[next];
    }
    return typeof current === 'function' ? {
        holder,
        key: prop
    } : null;
}
function patchLazySheets(Patcher, ActionSheets, onOpen) {
    var _loop = function(ref) {
        var _ref = _sliced_to_array(ref, 2), path = _ref[0], key = _ref[1];
        unpatches.push(unbound.metro.onModuleLoaded(unbound.metro.filters.byFilePath(path), (module)=>{
            var target = findRenderTarget(module);
            if (disposed || !target || patchedModules.has(module)) return;
            patchedModules.add(module);
            unpatches.push(Patcher.after(target.holder, target.key, (param)=>{
                var _param_args = _sliced_to_array(param.args, 1), props = _param_args[0], result = param.result;
                var render = props ? onOpen(key, props) : undefined;
                return render ? render(result) : result;
            }));
        }));
    };
    var patchedModules = new WeakSet();
    var unpatches = [];
    var disposed = false;
    function patchModule(module, render) {
        if (disposed || !module || patchedModules.has(module)) return;
        patchedModules.add(module);
        var target = findRenderTarget(module);
        if (!target) return;
        unpatches.push(Patcher.after(target.holder, target.key, (param)=>{
            var result = param.result;
            return render(result);
        }));
    }
    for (var ref of DIRECT_SHEETS)_loop(ref);
    unpatches.push(Patcher.before(ActionSheets, 'openLazy', (param)=>{
        var _param_args = _sliced_to_array(param.args, 3), sheet = _param_args[0], key = _param_args[1], props = _param_args[2];
        if (typeof key !== 'string' || !sheet?.then || !props) return;
        var render = onOpen(key, props);
        if (!render) return;
        sheet.then((module)=>patchModule(module, render)).catch(()=>undefined);
    }));
    return ()=>{
        disposed = true;
        for (var unpatch of unpatches.splice(0))unpatch();
    };
}async function runTranslation(message) {
    if (settings.display === 'sheet') {
        openTranslateSheet(message.content);
        return;
    }
    var canInline = Boolean(settings.display === 'inline' && message.id && message.channel_id && isInlineAvailable());
    unbound.toasts.show({
        title: messages.TRANSLATING
    });
    try {
        var result = await translateWithAutoQuota(message.content);
        if (settings.display === 'toast' || settings.autoCopy || !canInline) {
            await unbound.metro.common.Clipboard.setString(result.translated);
        }
        if (canInline && message.id && message.channel_id) {
            showInline(message.channel_id, message.id, message.content, result);
            if (settings.autoCopy) {
                unbound.toasts.show({
                    title: messages.COPIED
                });
            }
            return;
        }
        unbound.toasts.show({
            title: format('TRANSLATED_TITLE', {
                model: result.usedModel
            }),
            content: result.translated
        });
    } catch (error) {
        unbound.toasts.show({
            title: messages.TRANSLATE_ERROR,
            content: error instanceof Error ? error.message : String(error)
        });
    }
}
function patchActionSheets() {
    var ActionSheets = unbound.metro.api.ActionSheets;
    if (!ActionSheets) {
        logger.warn('Gemini Translate skipped: ActionSheets module not found.');
        return;
    }
    var currentMessage;
    var currentSheetKey;
    function addTranslateRow(result) {
        var rows = findElement(result, isActionSheetRowGroup)?.props?.children;
        if (!currentMessage || !Array.isArray(rows)) return result;
        if (rows.some((row)=>row?.key === 'gemini-translate-row' || row?.key === 'gemini-auto-translate-row')) {
            return result;
        }
        var ActionSheetRow = unbound.metro.components.BottomSheets.ActionSheetRow;
        var target = currentMessage;
        var hasText = Boolean(target.content?.trim());
        var translated = Boolean(target.id && isShownInline(target.id));
        var autoEnabled = Boolean(target.channel_id && isChannelAutoTranslated(target.channel_id));
        var languageIcon = unbound.assets.getIdByName('LanguageIcon');
        var sparklesIcon = unbound.assets.getIdByName('SparklesIcon');
        var inserted = [];
        if (hasText) {
            inserted.push(/*#__PURE__*/ React.createElement(ActionSheetRow, {
                key: "gemini-translate-row",
                label: translated ? messages.SHOW_ORIGINAL : messages.TRANSLATE,
                icon: languageIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                    source: languageIcon
                }) : undefined,
                onPress: ()=>{
                    if (currentSheetKey) ActionSheets.hideActionSheet(currentSheetKey);
                    if (translated && target.id) {
                        hideInline(target.id);
                    } else {
                        void runTranslation(target);
                    }
                }
            }));
        }
        if (target.channel_id) {
            var channelId = target.channel_id;
            inserted.push(/*#__PURE__*/ React.createElement(ActionSheetRow, {
                key: "gemini-auto-translate-row",
                label: autoEnabled ? messages.AUTO_TRANSLATE_DISABLE_CHAT : messages.AUTO_TRANSLATE_ENABLE_CHAT,
                icon: sparklesIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                    source: sparklesIcon
                }) : undefined,
                onPress: ()=>{
                    if (currentSheetKey) ActionSheets.hideActionSheet(currentSheetKey);
                    var nowEnabled = toggleChannelAutoTranslate(channelId);
                    unbound.toasts.show({
                        title: nowEnabled ? messages.AUTO_TRANSLATE_ON_TOAST : messages.AUTO_TRANSLATE_OFF_TOAST
                    });
                }
            }));
        }
        if (inserted.length) {
            rows.splice(1, 0, ...inserted);
        }
        return result;
    }
    patchLazySheets(unbound.patcher, ActionSheets, (key, props)=>{
        if (!key.endsWith('MessageLongPressActionSheet')) return;
        if (props.message) currentMessage = props.message;
        currentSheetKey = key;
        return addTranslateRow;
    });
}var CHANGE_TYPE_NONE = 0;
var CHANGE_TYPE_UPDATE = 2;
var generatingTranslation = false;
function translatedContent(generator, input, text) {
    if (typeof input.message?.set !== 'function') return null;
    generatingTranslation = true;
    try {
        var row = generator.generate({
            ...input,
            message: input.message.set('content', text)
        });
        return Array.isArray(row?.message?.content) ? row.message.content : null;
    } catch (unused) {
        return null;
    } finally{
        generatingTranslation = false;
    }
}
function patchMessageRows() {
    var RowManager = unbound.metro.findByName('RowManager');
    var ChatManager = unbound.metro.findByName('ChatManager');
    if (!RowManager || !ChatManager) {
        logger.warn('Inline translation skipped: RowManager or ChatManager not found.');
        return;
    }
    unbound.patcher.after(RowManager.prototype, 'generate', (param)=>{
        var _param_args = _sliced_to_array(param.args, 1), input = _param_args[0], result = param.result, self = param.this;
        var row = result;
        var messageId = row?.message?.id;
        var translation = messageId ? getTranslation(messageId) : undefined;
        if (generatingTranslation || !row?.message || !messageId || !translation) return;
        if (input.message?.content !== translation.original) {
            forgetTranslation(messageId);
            return;
        }
        var content = translatedContent(self, input, translation.shown);
        if (content) row.message.content = content;
    });
    unbound.patcher.after(ChatManager.prototype, 'determineChangeType', (param)=>{
        var _param_args = _sliced_to_array(param.args, 1), input = _param_args[0], result = param.result;
        var messageId = input?.message?.id;
        if (!messageId || !handleRender(messageId) || result !== CHANGE_TYPE_NONE) return;
        return CHANGE_TYPE_UPDATE;
    });
    markInlineAvailable();
}var QUICK_LANGUAGES = [
    {
        value: 'Russian',
        label: 'Русский'
    },
    {
        value: 'English',
        label: 'English'
    },
    {
        value: 'Ukrainian',
        label: 'Українська'
    },
    {
        value: 'German',
        label: 'Deutsch'
    },
    {
        value: 'Spanish',
        label: 'Español'
    },
    {
        value: 'Japanese',
        label: '日本語'
    }
];
var PROMPT_PRESETS = [
    {
        key: 'standard',
        prompt: 'Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations.'
    },
    {
        key: 'casual',
        prompt: 'Translate the message into natural, casual everyday language keeping Discord slang, humor, and emojis. Return ONLY the translated text.'
    },
    {
        key: 'formal',
        prompt: 'Translate the message cleanly in a clear, polite, and natural style preserving formatting. Return ONLY the translated text.'
    },
    {
        key: 'concise',
        prompt: 'Translate the message concisely and clearly, keeping the exact meaning without filler. Return ONLY the translated text.'
    }
];
function tierLabel(tier) {
    switch(tier){
        case 'ultra':
            return messages.TIER_ULTRA;
        case 'pro':
            return messages.TIER_PRO;
        case 'thinking':
            return messages.TIER_THINKING;
        case 'flash':
            return messages.TIER_FLASH;
        case 'lite':
            return messages.TIER_LITE;
        case 'nano':
            return messages.TIER_NANO;
        default:
            return messages.TIER_OTHER;
    }
}
function promptPresetLabel(key) {
    switch(key){
        case 'casual':
            return messages.PROMPT_PRESET_CASUAL;
        case 'formal':
            return messages.PROMPT_PRESET_FORMAL;
        case 'concise':
            return messages.PROMPT_PRESET_CONCISE;
        default:
            return messages.PROMPT_PRESET_STANDARD;
    }
}
function SettingsPanel() {
    useMessages();
    var apiKey = useSetting('apiKey');
    var apiBaseUrl = useSetting('apiBaseUrl');
    var targetLang = useSetting('targetLang');
    var display = useSetting('display');
    var disabledModels = useSetting('disabledModels');
    var autoRefreshModels = useSetting('autoRefreshModels');
    var fastMode = useSetting('fastMode');
    var autoUpdate = useSetting('autoUpdate');
    var autoCopy = useSetting('autoCopy');
    var showModelTag = useSetting('showModelTag');
    var autoTranslateChannels = useSetting('autoTranslateChannels');
    var skipBotMessages = useSetting('skipBotMessages');
    var customPrompt = useSetting('customPrompt');
    var _useState = _sliced_to_array(React.useState('general'), 2), tab = _useState[0], setTab = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(()=>getCachedModels()), 2), models = _useState1[0], setModels = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(false), 2), syncing = _useState2[0], setSyncing = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(false), 2), updating = _useState3[0], setUpdating = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(false), 2), testing = _useState4[0], setTesting = _useState4[1];
    var _useState5 = _sliced_to_array(React.useState(null), 2), speedResult = _useState5[0], setSpeedResult = _useState5[1];
    var _useState6 = _sliced_to_array(React.useState(()=>getCacheSize()), 2), cacheCount = _useState6[0], setCacheCount = _useState6[1];
    var _useState7 = _sliced_to_array(React.useState(()=>getCachedUpdateInfo()), 2), updateInfo = _useState7[0], setUpdateInfo = _useState7[1];
    var currentVersion = getCurrentVersion();
    var disabledSet = new Set(disabledModels);
    var enabledModels = models.filter((model)=>!disabledSet.has(model.shortId));
    var enabledCount = enabledModels.length;
    var hasKey = Boolean(cleanApiKey(apiKey));
    var languageIcon = unbound.assets.getIdByName('LanguageIcon');
    var sparklesIcon = unbound.assets.getIdByName('SparklesIcon');
    var wandIcon = unbound.assets.getIdByName('MagicWandIcon');
    var clockIcon = unbound.assets.getIdByName('ClockIcon');
    var refreshIcon = unbound.assets.getIdByName('RefreshIcon');
    var downloadIcon = unbound.assets.getIdByName('DownloadIcon');
    var copyIcon = unbound.assets.getIdByName('CopyIcon');
    var pencilIcon = unbound.assets.getIdByName('PencilIcon');
    var trashIcon = unbound.assets.getIdByName('TrashIcon');
    var robotIcon = unbound.assets.getIdByName('RobotIcon');
    React.useEffect(()=>{
        var cancelled = false;
        void checkForUpdate().then((info)=>{
            if (!cancelled) setUpdateInfo(info);
        }).catch(()=>undefined);
        return ()=>{
            cancelled = true;
        };
    }, []);
    async function handleManualSync() {
        var key = cleanApiKey(settings.apiKey);
        if (!key) {
            unbound.toasts.show({
                title: messages.SYNC_NO_KEY
            });
            return;
        }
        setSyncing(true);
        unbound.toasts.show({
            title: messages.SYNC_MODELS_LOADING
        });
        try {
            var fresh = await fetchAndFilterModels(key, {
                resetCooldowns: true
            });
            setModels(fresh);
            unbound.toasts.show({
                title: format('SYNC_MODELS_DONE', {
                    count: fresh.length
                })
            });
        } catch (error) {
            unbound.toasts.show({
                title: messages.TRANSLATE_ERROR,
                content: error instanceof Error ? error.message : String(error)
            });
        } finally{
            setSyncing(false);
        }
    }
    async function handleSpeedTest() {
        if (!cleanApiKey(settings.apiKey)) {
            unbound.toasts.show({
                title: messages.SYNC_NO_KEY
            });
            return;
        }
        setTesting(true);
        unbound.toasts.show({
            title: messages.SPEED_TEST_RUNNING
        });
        try {
            var res = await runSpeedTest();
            setSpeedResult(res);
            setCacheCount(getCacheSize());
            unbound.toasts.show({
                title: format('SPEED_TEST_RESULT', {
                    model: res.usedModel,
                    ms: res.latencyMs
                }),
                content: res.translated
            });
        } catch (error) {
            unbound.toasts.show({
                title: messages.TRANSLATE_ERROR,
                content: error instanceof Error ? error.message : String(error)
            });
        } finally{
            setTesting(false);
        }
    }
    function handleClearCache() {
        clearTranslationCache();
        setCacheCount(0);
        unbound.toasts.show({
            title: messages.CACHE_CLEARED
        });
    }
    function handleAddCurrentChannel() {
        var channelId = getCurrentChannelId();
        if (!channelId) {
            unbound.toasts.show({
                title: messages.NO_ACTIVE_CHANNEL
            });
            return;
        }
        if (autoTranslateChannels.includes(channelId)) {
            unbound.toasts.show({
                title: messages.CHANNEL_ALREADY_ADDED
            });
            return;
        }
        toggleChannelAutoTranslate(channelId);
        unbound.toasts.show({
            title: messages.AUTO_TRANSLATE_ON_TOAST
        });
    }
    async function handleUpdatePress() {
        setUpdating(true);
        unbound.toasts.show({
            title: updateInfo?.hasUpdate ? format('UPDATE_INSTALLING', {
                version: updateInfo.remoteVersion
            }) : messages.UPDATE_CHECKING
        });
        try {
            var result = await checkAndApplyUpdate();
            setUpdateInfo(result.info);
            if (result.updated) {
                unbound.toasts.show({
                    title: format('UPDATE_DONE', {
                        version: result.info.remoteVersion
                    })
                });
            } else {
                unbound.toasts.show({
                    title: format('UPDATE_UP_TO_DATE', {
                        version: result.info.currentVersion
                    })
                });
            }
        } catch (error) {
            unbound.toasts.show({
                title: messages.UPDATE_ERROR,
                content: error instanceof Error ? error.message : String(error)
            });
        } finally{
            setUpdating(false);
        }
    }
    function toggleModel(shortId, enabled) {
        var next = new Set(settings.disabledModels);
        if (enabled) next.delete(shortId);
        else next.add(shortId);
        settings.disabledModels = [
            ...next
        ];
    }
    function enableAllModels() {
        settings.disabledModels = [];
    }
    function enableTopThreeModels() {
        settings.disabledModels = models.slice(3).map((model)=>model.shortId);
    }
    function disableAllModels() {
        settings.disabledModels = models.map((model)=>model.shortId);
    }
    var statusColor = !hasKey || !models.length ? 'text-feedback-warning' : enabledCount === 0 ? 'text-feedback-critical' : 'text-feedback-positive';
    var statusText = !hasKey ? messages.HERO_NO_KEY : !models.length ? messages.HERO_NO_MODELS : enabledCount === 0 ? messages.HERO_ALL_DISABLED : format('HERO_READY', {
        enabled: enabledCount,
        total: models.length,
        top: enabledModels[0].shortId
    });
    var displayDescription = display === 'sheet' ? messages.DISPLAY_SHEET_SUB : display === 'toast' ? messages.DISPLAY_TOAST_SUB : messages.DISPLAY_INLINE_SUB;
    var syncSubtitle = models.length ? format('SYNC_MODELS_SUMMARY', {
        enabled: enabledCount,
        total: models.length
    }) : messages.SYNC_MODELS_EMPTY;
    var speedSubLabel = speedResult ? format('SPEED_TEST_TOAST', {
        model: speedResult.usedModel,
        ms: speedResult.latencyMs,
        text: speedResult.translated
    }) : messages.SPEED_TEST_SUB;
    var modelListTitle = models.length ? format('SECTION_MODEL_LIST', {
        enabled: enabledCount,
        total: models.length
    }) : messages.SECTION_MODEL_LIST_EMPTY;
    var updateSubLabel = updateInfo ? updateInfo.hasUpdate ? format('UPDATE_STATUS_AVAILABLE', {
        version: updateInfo.remoteVersion
    }) : format('UPDATE_STATUS_LATEST', {
        version: updateInfo.currentVersion
    }) : format('UPDATE_STATUS_IDLE', {
        version: currentVersion
    });
    return /*#__PURE__*/ React.createElement(unbound.ui.Page, null, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 12
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 12
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        spacing: 12
    }, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            width: 44,
            height: 44,
            borderRadius: 12,
            backgroundColor: '#5865F2',
            alignItems: 'center',
            justifyContent: 'center'
        }
    }, languageIcon ? /*#__PURE__*/ React.createElement(ReactNative.Image, {
        source: languageIcon,
        style: {
            width: 24,
            height: 24,
            tintColor: '#ffffff'
        }
    }) : null), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        spacing: 6
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-md/bold",
        color: "mobile-text-heading-primary"
    }, "Gemini Translate"), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: `v${currentVersion}`
        },
        variant: "primary"
    }), updateInfo?.hasUpdate ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: messages.UPDATE_BADGE_NEW
        },
        variant: "expressive"
    }) : null), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        color: statusColor,
        style: {
            marginTop: 2
        }
    }, statusText))), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "primary",
        size: "sm",
        text: messages.HERO_SYNC_BTN,
        loading: syncing,
        disabled: syncing,
        onPress: ()=>void handleManualSync(),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: updateInfo?.hasUpdate ? 'active' : 'secondary',
        size: "sm",
        text: updateInfo?.hasUpdate ? format('HERO_INSTALL_UPDATE_BTN', {
            version: updateInfo.remoteVersion
        }) : messages.HERO_UPDATE_BTN,
        loading: updating,
        disabled: updating,
        onPress: ()=>void handleUpdatePress(),
        style: {
            flex: 1
        }
    })))), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'general' ? 'primary' : 'secondary',
        size: "sm",
        text: messages.TAB_GENERAL,
        onPress: ()=>setTab('general'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'models' ? 'primary' : 'secondary',
        size: "sm",
        text: models.length ? format('TAB_MODELS', {
            enabled: enabledCount
        }) : messages.TAB_MODELS_SHORT,
        onPress: ()=>setTab('models'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'more' ? 'primary' : 'secondary',
        size: "sm",
        text: updateInfo?.hasUpdate ? `${messages.TAB_MORE} •` : messages.TAB_MORE,
        onPress: ()=>setTab('more'),
        style: {
            flex: 1
        }
    }))), tab === 'general' ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 20
    }, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_AUTH
    }, /*#__PURE__*/ React.createElement(unbound.ui.SecretRow, {
        label: messages.API_KEY,
        placeholder: messages.API_KEY_PLACEHOLDER,
        value: apiKey,
        onChange: (value)=>settings.apiKey = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.UrlRow, {
        label: messages.API_BASE_URL,
        subLabel: messages.API_BASE_URL_SUB,
        placeholder: messages.API_BASE_URL_PLACEHOLDER,
        value: apiBaseUrl,
        onChange: (value)=>settings.apiBaseUrl = value
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 10
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/semibold",
        color: "text-muted",
        style: {
            marginBottom: 10
        }
    }, messages.QUICK_LANG_TITLE), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8
        }
    }, QUICK_LANGUAGES.map((lang)=>{
        var selected = targetLang.trim().toLowerCase() === lang.value.toLowerCase();
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: lang.value,
            variant: selected ? 'primary' : 'secondary',
            size: "sm",
            text: lang.label,
            onPress: ()=>settings.targetLang = lang.value
        });
    }))), /*#__PURE__*/ React.createElement(unbound.ui.Section, null, /*#__PURE__*/ React.createElement(unbound.ui.InputRow, {
        label: messages.TARGET_LANG,
        placeholder: messages.TARGET_LANG_PLACEHOLDER,
        value: targetLang,
        onChange: (value)=>settings.targetLang = value
    }))), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_APPEARANCE
    }, /*#__PURE__*/ React.createElement(unbound.ui.SegmentedRow, {
        label: messages.SECTION_DISPLAY,
        subLabel: displayDescription,
        value: display,
        options: [
            {
                value: 'inline',
                label: messages.DISPLAY_INLINE_SHORT
            },
            {
                value: 'sheet',
                label: messages.DISPLAY_SHEET_SHORT
            },
            {
                value: 'toast',
                label: messages.DISPLAY_TOAST_SHORT
            }
        ],
        onChange: (value)=>settings.display = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: copyIcon,
        label: messages.AUTO_COPY,
        subLabel: messages.AUTO_COPY_SUB,
        value: autoCopy,
        onValueChange: (value)=>settings.autoCopy = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: pencilIcon,
        label: messages.SHOW_MODEL_TAG,
        subLabel: messages.SHOW_MODEL_TAG_SUB,
        value: showModelTag,
        onValueChange: (value)=>settings.showModelTag = value
    }))) : null, tab === 'models' ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 16
    }, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_MODELS
    }, /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: sparklesIcon,
        label: messages.FAST_MODE,
        subLabel: messages.FAST_MODE_SUB,
        value: fastMode,
        onValueChange: (value)=>settings.fastMode = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: clockIcon,
        label: messages.AUTO_REFRESH,
        subLabel: messages.AUTO_REFRESH_SUB,
        value: autoRefreshModels,
        onValueChange: (value)=>settings.autoRefreshModels = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: refreshIcon,
        label: messages.SYNC_MODELS,
        subLabel: syncSubtitle,
        disabled: syncing,
        onPress: ()=>void handleManualSync()
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: wandIcon,
        label: messages.SPEED_TEST,
        subLabel: speedSubLabel,
        trailing: speedResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
            type: {
                text: `${speedResult.latencyMs}ms`
            },
            variant: "primary"
        }) : undefined,
        disabled: testing,
        onPress: ()=>void handleSpeedTest()
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: trashIcon,
        label: messages.CLEAR_CACHE,
        subLabel: format('CLEAR_CACHE_SUB', {
            count: cacheCount
        }),
        disabled: cacheCount === 0,
        onPress: handleClearCache
    })), models.length > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.MODELS_QUICK_ALL,
        onPress: enableAllModels,
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.MODELS_QUICK_TOP3,
        onPress: enableTopThreeModels,
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.MODELS_QUICK_NONE,
        onPress: disableAllModels,
        style: {
            flex: 1
        }
    })) : null, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: modelListTitle
    }, models.length === 0 ? /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: refreshIcon,
        label: messages.MODEL_LIST_EMPTY_TITLE,
        subLabel: messages.MODEL_LIST_EMPTY_SUB,
        disabled: syncing,
        onPress: ()=>void handleManualSync()
    }) : models.map((model, index)=>{
        var cooldownSec = getModelCooldownSeconds(model.shortId);
        var details = [
            model.shortId,
            tierLabel(model.tier),
            cooldownSec > 0 ? format('MODEL_COOLDOWN', {
                sec: cooldownSec
            }) : null
        ].filter(Boolean).join(' • ');
        return /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: model.shortId,
            icon: model.tier === 'lite' ? wandIcon : sparklesIcon,
            label: `#${index + 1} · ${model.displayName}`,
            subLabel: details,
            value: !disabledSet.has(model.shortId),
            onValueChange: (enabled)=>toggleModel(model.shortId, enabled)
        });
    }))) : null, tab === 'more' ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 20
    }, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_AUTO_TRANSLATE
    }, [
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__skip_bots",
            icon: robotIcon,
            label: messages.SKIP_BOTS,
            subLabel: messages.SKIP_BOTS_SUB,
            value: skipBotMessages,
            onValueChange: (value)=>settings.skipBotMessages = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.Row, {
            key: "__add_current",
            icon: sparklesIcon,
            label: messages.ADD_CURRENT_CHANNEL,
            subLabel: messages.ADD_CURRENT_CHANNEL_SUB,
            onPress: handleAddCurrentChannel
        }),
        ...autoTranslateChannels.length === 0 ? [
            /*#__PURE__*/ React.createElement(unbound.ui.Row, {
                key: "__empty",
                label: messages.AUTO_TRANSLATE_EMPTY,
                disabled: true
            })
        ] : [
            ...autoTranslateChannels.map((channelId)=>{
                var info = getChannelLabel(channelId);
                return /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
                    key: channelId,
                    icon: languageIcon,
                    label: info.title,
                    subLabel: info.subtitle,
                    value: true,
                    onValueChange: ()=>toggleChannelAutoTranslate(channelId)
                });
            }),
            /*#__PURE__*/ React.createElement(unbound.ui.Row, {
                key: "__disable_all_channels",
                icon: trashIcon,
                label: messages.DISABLE_ALL_CHANNELS,
                variant: "danger",
                onPress: ()=>settings.autoTranslateChannels = []
            })
        ]
    ]), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 10
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/semibold",
        color: "text-muted",
        style: {
            marginBottom: 10
        }
    }, messages.SECTION_PROMPT_PRESETS), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8
        }
    }, PROMPT_PRESETS.map((preset)=>{
        var selected = customPrompt.trim() === preset.prompt;
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: preset.key,
            variant: selected ? 'primary' : 'secondary',
            size: "sm",
            text: promptPresetLabel(preset.key),
            onPress: ()=>settings.customPrompt = preset.prompt
        });
    }))), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_PROMPT
    }, /*#__PURE__*/ React.createElement(unbound.ui.MultilineRow, {
        label: messages.CUSTOM_PROMPT,
        value: customPrompt,
        onChange: (value)=>settings.customPrompt = value
    }))), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_UPDATES
    }, /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: downloadIcon,
        label: messages.AUTO_UPDATE,
        subLabel: messages.AUTO_UPDATE_SUB,
        value: autoUpdate,
        onValueChange: (value)=>settings.autoUpdate = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: refreshIcon,
        label: updateInfo?.hasUpdate ? format('INSTALL_UPDATE', {
            version: updateInfo.remoteVersion
        }) : messages.CHECK_UPDATE,
        subLabel: updateSubLabel,
        trailing: /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
            type: {
                text: updateInfo?.hasUpdate ? `v${updateInfo.remoteVersion}` : `v${currentVersion}`
            },
            variant: updateInfo?.hasUpdate ? 'expressive' : 'secondary'
        }),
        disabled: updating,
        onPress: ()=>void handleUpdatePress()
    }))) : null);
}function start() {
    patchActionSheets();
    patchMessageRows();
    startAutoTranslate();
    scheduleAutoUpdate();
}
async function stop() {
    stopAutoTranslate();
    await redrawOriginalText();
    unbound.patcher.unpatchAll();
}
return {
  SettingsPanel: SettingsPanel,
  start: start,
  stop: stop
};
})();return this.__plugin;}})