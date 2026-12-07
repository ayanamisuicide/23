({__plugin:null,__load(){if(this.__plugin)return this.__plugin;this.__plugin=(function () {
'use strict';
function _array_with_holes(arr) {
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
    var tag = `(${result.usedModel} -> ${result.targetLang})`;
    if (!lines.length) return `${original}\n-# ${tag}`;
    lines[lines.length - 1] += ` ${tag}`;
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
}const locales = unbound.i18n.createLocales({"TRANSLATE":"Translate with Gemini","SHOW_ORIGINAL":"Show Original","TRANSLATING":"Gemini is translating...","TRANSLATED_TITLE":"Translated ({model})","TRANSLATE_ERROR":"Translation Error","COPIED":"Copied to clipboard","COPY":"Copy translation","RETRY":"Translate again","CLOSE":"Close","SECTION_AUTH":"API & Language","API_KEY":"Gemini API Key","API_KEY_PLACEHOLDER":"AIzaSy... (from Google AI Studio)","API_BASE_URL":"API Base URL (optional)","API_BASE_URL_SUB":"Leave empty for Google API, or enter your proxy / Worker URL","API_BASE_URL_PLACEHOLDER":"https://generativelanguage.googleapis.com/v1beta","TARGET_LANG":"Target Language","TARGET_LANG_PLACEHOLDER":"Russian","SECTION_DISPLAY":"Display Mode","DISPLAY_INLINE":"In the message","DISPLAY_INLINE_SUB":"Adds translation below the message with Show Original toggle","DISPLAY_SHEET":"Animated sheet","DISPLAY_SHEET_SUB":"Opens a bottom sheet with animation, model badge and copy button","DISPLAY_TOAST":"Toast & clipboard","DISPLAY_TOAST_SUB":"Copies translation and shows a notification","SECTION_MODELS":"Models & Quota Rotation","EXCLUDED_KEYWORDS":"Exclude models (comma-separated)","EXCLUDED_PLACEHOLDER":"hydrogen, embedding, imagen, image, veo, tts","AUTO_REFRESH":"Auto-refresh model list","AUTO_REFRESH_SUB":"Refresh available models from API every 6 hours","FAST_MODE":"Fast translation (minimal thinking)","FAST_MODE_SUB":"Reduces Gemini 2.5/3 thinking delay and rotates after 10s timeout","SYNC_MODELS":"Sync model pool now","SYNC_MODELS_LOADING":"Refreshing model list...","SYNC_MODELS_EMPTY":"Not loaded yet — tap to fetch","SYNC_MODELS_POOL":"Active pool ({count}): {models}","SYNC_MODELS_SUMMARY":"Enabled {enabled} of {total} • strongest to weakest","SYNC_MODELS_DONE":"Found models: {count}","SYNC_NO_KEY":"Enter your Gemini API Key first","MODELS_ENABLE_ALL":"Enable all models","MODELS_ENABLE_TOP":"Keep only top 3 strongest","MODELS_DISABLE_ALL":"Disable all models","SECTION_MODEL_LIST":"Models: strongest to weakest ({enabled}/{total})","SECTION_MODEL_LIST_EMPTY":"Models: strongest to weakest","MODEL_LIST_EMPTY_TITLE":"No models loaded yet","MODEL_LIST_EMPTY_SUB":"Tap here to fetch models from Gemini API","MODEL_COOLDOWN":"cooldown {sec}s","ALL_MODELS_DISABLED":"All models are disabled in plugin settings. Enable at least one model.","TIER_ULTRA":"Ultra","TIER_PRO":"Pro","TIER_THINKING":"Thinking","TIER_FLASH":"Flash","TIER_LITE":"Flash-Lite","TIER_NANO":"Nano","TIER_OTHER":"Standard","SECTION_PROMPT":"Prompt","CUSTOM_PROMPT":"System instruction","MODEL_BADGE":"Model: {model} • {lang}"});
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
defined.reset;var DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
var CACHE_TTL_MS = 6 * 60 * 60 * 1000;
var MODELS_KEY = '_cachedModels';
var MODELS_UPDATED_KEY = '_cachedModelsAt';
var MAX_MODEL_PAGES = 5;
var REQUEST_TIMEOUT_MS = 10000;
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
function getBucket() {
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
    var raw = getBucket().get(MODELS_KEY, '[]');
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
    var bucket = getBucket();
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
    var updatedAt = getBucket().get(MODELS_UPDATED_KEY, 0);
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
async function translateWithAutoQuota(text) {
    var apiKey = cleanApiKey(settings.apiKey);
    if (!apiKey) {
        throw new Error('Gemini API Key is not set in plugin settings.');
    }
    var apiBase = getApiBase();
    var targetLang = settings.targetLang.trim() || 'Russian';
    var prompt = `${settings.customPrompt}\nTarget language: ${targetLang}\n\nText:\n${text}`;
    var pool = await getAvailableModelPool(apiKey);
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
            var translated = parts.filter((part)=>!part.thought).map((part)=>part.text ?? '').join('').trim();
            if (!translated) {
                lastError = `${model.shortId}: empty response`;
                continue;
            }
            return {
                translated,
                usedModel: model.shortId,
                targetLang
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
}function TranslateSheet(param) {
    var text = param.text, onClose = param.onClose;
    useMessages();
    var _useState = _sliced_to_array(React.useState(true), 2), loading = _useState[0], setLoading = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(null), 2), result = _useState1[0], setResult = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(null), 2), error = _useState2[0], setError = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(0), 2), attempt = _useState3[0], setAttempt = _useState3[1];
    var opacity = React.useRef(new ReactNative.Animated.Value(0)).current;
    var translateY = React.useRef(new ReactNative.Animated.Value(14)).current;
    var pulse = React.useRef(new ReactNative.Animated.Value(0.45)).current;
    React.useEffect(()=>{
        if (!loading) return;
        var loop = ReactNative.Animated.loop(ReactNative.Animated.sequence([
            ReactNative.Animated.timing(pulse, {
                toValue: 1,
                duration: 650,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            }),
            ReactNative.Animated.timing(pulse, {
                toValue: 0.45,
                duration: 650,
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
        translateY.setValue(14);
        void translateWithAutoQuota(text).then((res)=>{
            if (cancelled) return;
            setResult(res);
            setLoading(false);
            ReactNative.Animated.parallel([
                ReactNative.Animated.timing(opacity, {
                    toValue: 1,
                    duration: 240,
                    easing: ReactNative.Easing.out(ReactNative.Easing.cubic),
                    useNativeDriver: true
                }),
                ReactNative.Animated.spring(translateY, {
                    toValue: 0,
                    tension: 90,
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
    var ActionSheetRow = unbound.metro.components.BottomSheets.ActionSheetRow;
    var copyIcon = unbound.assets.getIdByName('CopyIcon');
    var retryIcon = unbound.assets.getIdByName('RetryIcon');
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
            paddingTop: 10,
            paddingBottom: 16
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-lg/semibold"
    }, messages.TRANSLATE), loading ? /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            opacity: pulse,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 20
        }
    }, /*#__PURE__*/ React.createElement(ReactNative.ActivityIndicator, null), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/normal"
    }, messages.TRANSLATING)) : error ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            paddingVertical: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/semibold",
        style: {
            color: '#f23f42'
        }
    }, messages.TRANSLATE_ERROR), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        style: {
            marginTop: 4
        }
    }, error)) : result ? /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            opacity,
            transform: [
                {
                    translateY
                }
            ],
            paddingTop: 12,
            paddingBottom: 6
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        style: {
            opacity: 0.65
        }
    }, format('MODEL_BADGE', {
        model: result.usedModel,
        lang: result.targetLang
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/normal",
        style: {
            marginTop: 8
        }
    }, result.translated)) : null), /*#__PURE__*/ React.createElement(ActionSheetRow.Group, null, result ? /*#__PURE__*/ React.createElement(ActionSheetRow, {
        label: messages.COPY,
        icon: copyIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
            source: copyIcon
        }) : undefined,
        onPress: ()=>void handleCopy()
    }) : null, /*#__PURE__*/ React.createElement(ActionSheetRow, {
        label: messages.RETRY,
        icon: retryIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
            source: retryIcon
        }) : undefined,
        onPress: ()=>setAttempt((n)=>n + 1)
    })));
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
    unbound.toasts.show({
        title: messages.TRANSLATING
    });
    try {
        var result = await translateWithAutoQuota(message.content);
        await unbound.metro.common.Clipboard.setString(result.translated);
        if (settings.display === 'inline' && message.id && message.channel_id && isInlineAvailable()) {
            showInline(message.channel_id, message.id, message.content, result);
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
        if (!currentMessage?.content?.trim() || !Array.isArray(rows)) return result;
        if (rows.some((row)=>row?.key === 'gemini-translate-row')) return result;
        var ActionSheetRow = unbound.metro.components.BottomSheets.ActionSheetRow;
        var target = currentMessage;
        var translated = Boolean(target.id && isShownInline(target.id));
        var icon = unbound.assets.getIdByName('LanguageIcon');
        function onPress() {
            if (currentSheetKey) ActionSheets.hideActionSheet(currentSheetKey);
            if (translated && target.id) {
                hideInline(target.id);
            } else {
                void runTranslation(target);
            }
        }
        rows.splice(1, 0, /*#__PURE__*/ React.createElement(ActionSheetRow, {
            key: "gemini-translate-row",
            label: translated ? messages.SHOW_ORIGINAL : messages.TRANSLATE,
            icon: icon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                source: icon
            }) : undefined,
            onPress: onPress
        }));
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
}function tierLabel(tier) {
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
function SettingsPanel() {
    useMessages();
    var apiKey = useSetting('apiKey');
    var apiBaseUrl = useSetting('apiBaseUrl');
    var targetLang = useSetting('targetLang');
    var display = useSetting('display');
    var disabledModels = useSetting('disabledModels');
    var autoRefreshModels = useSetting('autoRefreshModels');
    var fastMode = useSetting('fastMode');
    var customPrompt = useSetting('customPrompt');
    var _useState = _sliced_to_array(React.useState(()=>getCachedModels()), 2), models = _useState[0], setModels = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(false), 2), syncing = _useState1[0], setSyncing = _useState1[1];
    var disabledSet = new Set(disabledModels);
    var enabledCount = models.filter((model)=>!disabledSet.has(model.shortId)).length;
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
    var syncSubtitle = models.length ? format('SYNC_MODELS_SUMMARY', {
        enabled: enabledCount,
        total: models.length
    }) : messages.SYNC_MODELS_EMPTY;
    var modelListTitle = models.length ? format('SECTION_MODEL_LIST', {
        enabled: enabledCount,
        total: models.length
    }) : messages.SECTION_MODEL_LIST_EMPTY;
    return /*#__PURE__*/ React.createElement(unbound.ui.Page, null, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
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
    }), /*#__PURE__*/ React.createElement(unbound.ui.InputRow, {
        label: messages.TARGET_LANG,
        placeholder: messages.TARGET_LANG_PLACEHOLDER,
        value: targetLang,
        onChange: (value)=>settings.targetLang = value
    })), /*#__PURE__*/ React.createElement(unbound.ui.RadioRow, {
        title: messages.SECTION_DISPLAY,
        value: display,
        options: [
            {
                value: 'inline',
                label: messages.DISPLAY_INLINE,
                subLabel: messages.DISPLAY_INLINE_SUB
            },
            {
                value: 'sheet',
                label: messages.DISPLAY_SHEET,
                subLabel: messages.DISPLAY_SHEET_SUB
            },
            {
                value: 'toast',
                label: messages.DISPLAY_TOAST,
                subLabel: messages.DISPLAY_TOAST_SUB
            }
        ],
        onChange: (value)=>settings.display = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_MODELS
    }, /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        label: messages.SYNC_MODELS,
        subLabel: syncSubtitle,
        disabled: syncing,
        onPress: ()=>void handleManualSync()
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        label: messages.FAST_MODE,
        subLabel: messages.FAST_MODE_SUB,
        value: fastMode,
        onValueChange: (value)=>settings.fastMode = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        label: messages.AUTO_REFRESH,
        subLabel: messages.AUTO_REFRESH_SUB,
        value: autoRefreshModels,
        onValueChange: (value)=>settings.autoRefreshModels = value
    })), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: modelListTitle
    }, models.length === 0 ? /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        label: messages.MODEL_LIST_EMPTY_TITLE,
        subLabel: messages.MODEL_LIST_EMPTY_SUB,
        disabled: syncing,
        onPress: ()=>void handleManualSync()
    }) : [
        /*#__PURE__*/ React.createElement(unbound.ui.Row, {
            key: "__enable_all",
            label: messages.MODELS_ENABLE_ALL,
            onPress: enableAllModels
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.Row, {
            key: "__enable_top",
            label: messages.MODELS_ENABLE_TOP,
            onPress: enableTopThreeModels
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.Row, {
            key: "__disable_all",
            label: messages.MODELS_DISABLE_ALL,
            onPress: disableAllModels
        }),
        ...models.map((model, index)=>{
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
                label: `#${index + 1} · ${model.displayName}`,
                subLabel: details,
                value: !disabledSet.has(model.shortId),
                onValueChange: (enabled)=>toggleModel(model.shortId, enabled)
            });
        })
    ]), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_PROMPT
    }, /*#__PURE__*/ React.createElement(unbound.ui.MultilineRow, {
        label: messages.CUSTOM_PROMPT,
        value: customPrompt,
        onChange: (value)=>settings.customPrompt = value
    })));
}function start() {
    patchActionSheets();
    patchMessageRows();
}
async function stop() {
    await redrawOriginalText();
    unbound.patcher.unpatchAll();
}
return {
  SettingsPanel: SettingsPanel,
  start: start,
  stop: stop
};
})();return this.__plugin;}})