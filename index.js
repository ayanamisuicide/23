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
}const locales = unbound.i18n.createLocales({"TRANSLATE":"Translate with Gemini","TRANSLATE_EMBED":"Translate embed with Gemini","SHOW_ORIGINAL":"Show Original","TRANSLATING":"Gemini is translating...","TRANSLATED_TITLE":"Translated ({model})","TRANSLATE_ERROR":"Translation Error","COPIED":"Copied to clipboard","COPY":"Copy translation","RETRY":"Translate again","HIDE_ORIGINAL":"Hide original","ORIGINAL_LABEL":"Original","TAB_GENERAL":"General","TAB_MODELS":"Models ({enabled})","TAB_MODELS_SHORT":"Models","TAB_MORE":"More","HERO_READY":"Ready • {enabled}/{total} models • {top}","HERO_NO_KEY":"Add your Gemini API Key to get started","HERO_NO_MODELS":"Tap «Sync» to load available models","HERO_ALL_DISABLED":"All models are disabled — enable at least one","HERO_SYNC_BTN":"Sync models","HERO_UPDATE_BTN":"Updates","HERO_INSTALL_UPDATE_BTN":"Update → v{version}","UPDATE_BADGE_NEW":"NEW","QUICK_LANG_TITLE":"Quick target language","SECTION_APPEARANCE":"Display & Output","DISPLAY_INLINE_SHORT":"Inline","DISPLAY_SHEET_SHORT":"Sheet","DISPLAY_TOAST_SHORT":"Toast","MODELS_QUICK_ALL":"All","MODELS_QUICK_TOP3":"Top 3","MODELS_QUICK_NONE":"None","SECTION_PROMPT_PRESETS":"Translation style","PROMPT_PRESET_STANDARD":"Standard","PROMPT_PRESET_CASUAL":"Casual & slang","PROMPT_PRESET_FORMAL":"Formal","PROMPT_PRESET_CONCISE":"Concise","SECTION_UPDATES":"Plugin Updates","AUTO_UPDATE":"Auto-update on startup","AUTO_UPDATE_SUB":"Automatically check GitHub and install newer plugin versions","CHECK_UPDATE":"Check for updates","INSTALL_UPDATE":"Install update v{version}","UPDATE_STATUS_IDLE":"Installed v{version} • tap to check GitHub","UPDATE_STATUS_LATEST":"Up to date (v{version})","UPDATE_STATUS_AVAILABLE":"v{version} available — tap to update now","UPDATE_CHECKING":"Checking for updates...","UPDATE_INSTALLING":"Installing Gemini Translate v{version}...","UPDATE_DONE":"Updated to v{version}!","UPDATE_UP_TO_DATE":"Already on the latest version (v{version})","UPDATE_ERROR":"Update check failed","AUTO_COPY":"Auto-copy inline translations","AUTO_COPY_SUB":"Also copy text to clipboard when translating inline in chat","SHOW_MODEL_TAG":"Show model & language tag","SHOW_MODEL_TAG_SUB":"Append ✦ model → lang footer under inline translations","ANIMATIONS_ENABLED":"Animations & haptics","ANIMATIONS_ENABLED_SUB":"Smooth UI transitions, shimmer loading, live chat indicator, and subtle vibration","SPEED_TEST":"Run speed test","SPEED_TEST_SUB":"Check latency and active model with a short sample","SPEED_TEST_RUNNING":"Testing translation speed...","SPEED_TEST_RESULT":"{model} • {ms} ms","SPEED_TEST_TOAST":"{model} • {ms} ms — {text}","CLEAR_CACHE":"Clear translation cache","CLEAR_CACHE_SUB":"Cached translations: {count}","CACHE_CLEARED":"Translation cache cleared","MODEL_BADGE_CACHED":"Model: {model} • {lang} • cached","MODEL_BADGE_TIMED":"Model: {model} • {lang} • {sec}s","NOTHING_TO_TRANSLATE":"Nothing to translate (only links, mentions, or emojis)","AUTO_TRANSLATE_ENABLE_CHAT":"Auto-translate this chat","AUTO_TRANSLATE_DISABLE_CHAT":"Stop auto-translating chat","AUTO_TRANSLATE_ON_TOAST":"Auto-translate enabled for this chat","AUTO_TRANSLATE_OFF_TOAST":"Auto-translate disabled for this chat","SECTION_AUTO_TRANSLATE":"Auto-Translate Channels","SKIP_BOTS":"Skip bot messages","SKIP_BOTS_SUB":"Avoid wasting quota on bots during channel auto-translate","AUTO_TRANSLATE_HISTORY":"Translate existing messages","AUTO_TRANSLATE_HISTORY_SUB":"Batch-translate recent messages immediately when enabling or opening a chat","AUTO_TRANSLATE_ON_SCROLL":"Translate when scrolling up","AUTO_TRANSLATE_ON_SCROLL_SUB":"Auto-translate older messages in batches as you scroll up","AUTO_TRANSLATE_BATCH_SIZE":"Messages per batch","AUTO_TRANSLATE_BATCH_SIZE_SUB":"How many recent messages to translate in one API request","BATCH_10":"10","BATCH_20":"20","BATCH_30":"30","AUTO_TRANSLATE_BATCH_DONE":"Translated {count} messages ({model})","AUTO_TRANSLATE_PROGRESS_TITLE":"Translating chat ({done}/{total})...","AUTO_TRANSLATE_PICKING_MODEL":"Selecting Gemini model...","AUTO_TRANSLATE_USING_MODEL":"Model: {model}","AUTO_TRANSLATE_RETRY_MODEL":"Switching to {model}...","AUTO_TRANSLATE_BATCH_TIME":"Done in {sec}s","AUTO_TRANSLATE_FROM_CACHE":"Loaded instantly from cache","AUTO_TRANSLATE_STOP_BTN":"Stop","INLINE_TRANSLATING":"⏳ Translating...","ADD_CURRENT_CHANNEL":"Enable for current chat","ADD_CURRENT_CHANNEL_SUB":"Add the chat currently open in Discord","NO_ACTIVE_CHANNEL":"Open a chat first","CHANNEL_ALREADY_ADDED":"Auto-translate is already enabled for this chat","DISABLE_ALL_CHANNELS":"Disable auto-translate everywhere","AUTO_TRANSLATE_EMPTY":"No chats enabled — long-press any message to toggle","SMART_TWO_WAY":"Smart two-way translation","SMART_TWO_WAY_SUB":"If text is already in target language, translate to secondary language","SECONDARY_LANG":"Secondary language","SECONDARY_LANG_PLACEHOLDER":"English","CONTEXT_ENABLED":"Context-aware translation","CONTEXT_ENABLED_SUB":"Use the last 5–7 messages and replies to match dialogue tone, slang, and references","SECTION_GLOSSARY":"Glossary","GLOSSARY_LABEL":"Terms & rules (one per line)","GLOSSARY_SUB":"Keep untouched (e.g. Ayanami) or map (e.g. buff = бафф)","GLOSSARY_PLACEHOLDER":"Unbound\nAyanami\nbuff = бафф","SECTION_STATS":"Translation Statistics","STATS_TOTAL":"Translated","STATS_CACHED":"From cache","STATS_AVG_SPEED":"Avg speed","STATS_TOP_MODEL":"Most used: {model} ({count})","STATS_EMPTY":"No translations recorded yet","STATS_RESET":"Reset statistics","STATS_RESET_DONE":"Statistics reset","STATS_CACHE_EFFICIENCY":"Quota saved by cache","SECTION_AUTH":"API & Language","API_KEY":"Gemini API Key","API_KEY_PLACEHOLDER":"AIzaSy... (from Google AI Studio)","API_BASE_URL":"API Base URL (optional)","API_BASE_URL_SUB":"Leave empty for Google API, or enter your proxy / Worker URL","API_BASE_URL_PLACEHOLDER":"https://generativelanguage.googleapis.com/v1beta","TARGET_LANG":"Target Language","TARGET_LANG_PLACEHOLDER":"Russian","SECTION_DISPLAY":"Display Mode","DISPLAY_INLINE":"In the message","DISPLAY_INLINE_SUB":"Adds translation below the message with Show Original toggle","DISPLAY_SHEET":"Animated sheet","DISPLAY_SHEET_SUB":"Opens a bottom sheet with animation, model badge and copy button","DISPLAY_TOAST":"Toast & clipboard","DISPLAY_TOAST_SUB":"Copies translation and shows a notification","SECTION_MODELS":"Models & Quota Rotation","AUTO_REFRESH":"Auto-refresh model list","AUTO_REFRESH_SUB":"Refresh available models from API every 6 hours","FAST_MODE":"Fast translation (minimal thinking)","FAST_MODE_SUB":"Reduces Gemini 2.5/3 thinking delay and rotates after 10s timeout","SYNC_MODELS":"Sync model pool now","SYNC_MODELS_LOADING":"Refreshing model list...","SYNC_MODELS_EMPTY":"Not loaded yet — tap to fetch","SYNC_MODELS_SUMMARY":"Enabled {enabled} of {total} • fastest to fallback","SYNC_MODELS_DONE":"Found models: {count}","SYNC_NO_KEY":"Enter your Gemini API Key first","SECTION_MODEL_LIST":"Models: fastest to fallback ({enabled}/{total})","SECTION_MODEL_LIST_EMPTY":"Models: fastest to fallback","MODEL_LIST_EMPTY_TITLE":"No models loaded yet","MODEL_LIST_EMPTY_SUB":"Tap here to fetch models from Gemini API","MODEL_COOLDOWN":"cooldown {sec}s","ALL_MODELS_DISABLED":"All models are disabled in plugin settings. Enable at least one model.","TIER_ULTRA":"Ultra","TIER_PRO":"Pro","TIER_THINKING":"Thinking","TIER_FLASH":"Flash","TIER_LITE":"Flash-Lite","TIER_NANO":"Nano","TIER_OTHER":"Standard","SECTION_PROMPT":"Prompt","CUSTOM_PROMPT":"System instruction","SECTION_OUTGOING":"Outgoing Translation","OUTGOING_LANG":"Outgoing target language","OUTGOING_LANG_PLACEHOLDER":"English","OUTGOING_QUICK_LANG_TITLE":"Quick outgoing language","OUTGOING_CONFIRM":"Confirm before sending","OUTGOING_CONFIRM_SUB":"Open a preview sheet before sending translated messages","OUTGOING_PREFIX_ENABLED":"Prefix triggers (!en, !tr, !raw)","OUTGOING_PREFIX_ENABLED_SUB":"Translate once with !en / !tr / !jp, or bypass auto-send with !raw","OUTGOING_ADD_CURRENT_CHANNEL":"Enable outgoing translation for current chat","OUTGOING_ADD_CURRENT_CHANNEL_SUB":"Translate your messages in the currently open chat","OUTGOING_CHANNEL_ALREADY_ADDED":"Outgoing translation is already enabled for this chat","OUTGOING_DISABLE_ALL_CHANNELS":"Disable outgoing translation everywhere","OUTGOING_EMPTY":"No chats enabled — long-press a message to toggle or use !en","OUTGOING_ENABLE_CHAT":"Translate my messages in this chat","OUTGOING_DISABLE_CHAT":"Stop translating my messages","OUTGOING_ON_TOAST":"Outgoing translation enabled for this chat","OUTGOING_OFF_TOAST":"Outgoing translation disabled for this chat","OUTGOING_TRANSLATING":"Translating outgoing message...","OUTGOING_TRANSLATING_TO":"Translating → {lang}","OUTGOING_TOAST_CONTEXT":"Dialogue context: {count} msgs","OUTGOING_TOAST_CONTEXT_REPLY":"Context: {count} msgs • ↩ reply","OUTGOING_TOAST_REPLY_ONLY":"↩ Replying in context","OUTGOING_SENT_CACHED":"Sent • {model} • ⚡","OUTGOING_SENT_TIMED":"Sent • {model} • {sec}s","SHEET_CONTEXT_BADGE":"💬 Dialogue context: {count} msgs","SHEET_REPLY_BADGE":"↩ Reply: {reply}","OUTGOING_PREVIEW_TITLE":"Outgoing Translation","OUTGOING_SEND":"Send translation","OUTGOING_SEND_ORIGINAL":"Send original","OUTGOING_COPIED_BACKUP":"Original copied to clipboard","OUTGOING_TRANSLATE_EDIT":"Translate & Edit","OUTGOING_EDITING":"Translating and editing message...","OUTGOING_EDITED":"Message edited ({model})","OUTGOING_EDITED_SIMPLE":"Message edited","OUTGOING_EDIT_UNAVAILABLE":"Message edit API is unavailable in this Discord build","OUTGOING_EDITABLE_HINT":"Translation (tap to edit before confirming)","OUTGOING_SAVE_EDIT":"Save edit","TAB_CHATS":"Chats","HERO_METRIC_MODELS":"Models","HERO_METRIC_TODAY":"Today","HERO_METRIC_ACTIVE":"Active","TIER_GEMMA":"Gemma","ALL_MODELS_NO_QUOTA":"All enabled models have zero quota (limit: 0). Run «Find working» in Models.","INLINE_STYLE_TITLE":"Inline translation style","INLINE_STYLE_BELOW":"Below original","INLINE_STYLE_BELOW_SUB":"Shows translation in small italic text under the original message","INLINE_STYLE_REPLACE":"Replace text","INLINE_STYLE_REPLACE_SUB":"Replaces message text cleanly (long-press → Show Original to revert)","OPEN_IN_SHEET":"Open in sheet","SLASH_COMMANDS_HINT_TITLE":"Quick slash commands","SLASH_COMMANDS_HINT_BODY":"Use /gt out, /gt auto, /gt history, /gt confirm, /gt lang, /gt status or /tr right from any chat.","SCAN_WORKING_BTN":"Find working models","SCAN_STOP_BTN":"Stop scanning","SCAN_WORKING_SUB":"Test models on your key to skip zero-quota ones automatically","SCAN_PROGRESS":"Checking {done}/{total} • working: {ok}","SCAN_FOUND_SUMMARY":"Verified working: {working} • zero quota: {noQuota}","SCAN_DONE_TOAST":"Scan complete: {ok}/{total} working","RESET_COOLDOWNS":"Reset temporary pauses","RESET_COOLDOWNS_DONE":"Temporary pauses cleared","QUOTA_TODAY_SUMMARY":"Today: {used} requests • daily reset in {reset} (00:00 PT)","OPEN_AI_STUDIO":"Quotas in AI Studio","OPEN_AI_STUDIO_SUB":"Open Google AI Studio rate limits page in browser","MODEL_STATUS_OK":"✓ ready","MODEL_STATUS_NO_QUOTA":"✕ limit: 0","MODEL_STATUS_DAILY_LIMIT":"⏳ daily limit","USAGE_TODAY_UNIT":"today","CMD_TR_DESC":"Translate a message with Gemini","CMD_TR_TEXT_DESC":"Text to translate","CMD_TR_LANG_DESC":"Target language (defaults to outgoing language)","CMD_TR_SEND_DESC":"Send immediately without opening the preview sheet","CMD_GT_DESC":"Quick Gemini Translate controls for this chat","CMD_GT_OUT_DESC":"Toggle outgoing translation in this chat","CMD_GT_AUTO_DESC":"Toggle incoming auto-translation in this chat","CMD_GT_HISTORY_DESC":"One-off batch translate recent messages in this chat","CMD_GT_HISTORY_COUNT_DESC":"How many recent messages to translate (1–30)","CMD_HISTORY_UNAVAILABLE":"Inline translation is unavailable in this Discord build","CMD_HISTORY_EMPTY":"No untranslated messages found in recent chat history","CMD_HISTORY_QUEUED":"Translating {count} recent messages...","CMD_GT_CONFIRM_DESC":"Toggle preview confirmation before sending","CMD_GT_LANG_DESC":"Set default outgoing translation language","CMD_GT_LANG_OPT_DESC":"Language name (e.g. English, German, Japanese)","CMD_GT_STATUS_DESC":"Show current chat status, active model, and daily quota","CMD_CONFIRM_ON":"Preview confirmation before sending enabled","CMD_CONFIRM_OFF":"Preview confirmation before sending disabled","CMD_LANG_UPDATED":"Outgoing language set to: {lang}","CMD_STATUS_OUTGOING":"Outgoing","CMD_STATUS_AUTO":"Auto-translate","CMD_STATUS_CONFIRM":"Preview sheet","CMD_STATUS_MODEL":"Top model","CMD_STATUS_QUOTA":"Today's quota","CMD_STATUS_QUOTA_VAL":"{used} req (resets in {reset})","CMD_STATUS_KEYS":"API keys","EXTRA_API_KEYS":"Backup API keys (pool)","EXTRA_API_KEYS_SUB":"One key per line — rotates keys on quota limits before downgrading models","EXTRA_API_KEYS_ACTIVE":"{count} API keys active — auto-rotating on 429 & daily limits","EXTRA_API_KEYS_PLACEHOLDER":"AIzaSy...\nAIzaSy...","HERO_KEYS_BADGE":"{count} keys","PINNED_MODEL_TITLE":"Pinned primary model","PINNED_MODEL_SUB":"Tried first while keeping all other enabled models as automatic fallback","PINNED_MODEL_AUTO":"Auto","OUTGOING_TONE_DEFAULT":"Default","OUTGOING_BACK_TRANSLATE_BTN":"Check meaning","OUTGOING_BACK_TRANSLATE_TITLE":"Back-translation ({lang})","OUTGOING_BACK_TRANSLATING":"Checking meaning...","OUTGOING_OVER_LIMIT_HINT":"Exceeds Discord limit ({count}/{max}) — trim text or tap «Concise»","OUTGOING_OVER_LIMIT_TOAST":"Translation exceeds Discord {max}-char limit — opened preview"});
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
		"extraApiKeys": {
			"kind": "string",
			"displayAs": "multiline",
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
		"smartTwoWay": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"secondaryLang": {
			"kind": "string",
			"displayAs": "input",
			"hidden": true,
			"default": "English"
		},
		"contextEnabled": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"glossary": {
			"kind": "string",
			"displayAs": "multiline",
			"hidden": true,
			"default": ""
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
		"inlineStyle": {
			"kind": "choice",
			"displayAs": "radio",
			"hidden": true,
			"default": "below",
			"options": [{
				"const": "below",
				"title": "INLINE_STYLE_BELOW"
			}, {
				"const": "replace",
				"title": "INLINE_STYLE_REPLACE"
			}]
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
		"preferredModel": {
			"kind": "string",
			"displayAs": "input",
			"hidden": true,
			"default": ""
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
		"animationsEnabled": {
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
		"outgoingLang": {
			"kind": "string",
			"displayAs": "input",
			"hidden": true,
			"default": "English"
		},
		"outgoingChannels": {
			"kind": "array",
			"displayAs": "list",
			"hidden": true,
			"default": [],
			"of": {
				"kind": "string",
				"displayAs": "input"
			}
		},
		"outgoingConfirm": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": false
		},
		"outgoingPrefixEnabled": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"skipBotMessages": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"autoTranslateHistory": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"autoTranslateOnScroll": {
			"kind": "boolean",
			"displayAs": "switch",
			"hidden": true,
			"default": true
		},
		"autoTranslateBatchSize": {
			"kind": "choice",
			"displayAs": "radio",
			"hidden": true,
			"default": "20",
			"options": [
				{
					"const": "10",
					"title": "BATCH_10"
				},
				{
					"const": "20",
					"title": "BATCH_20"
				},
				{
					"const": "30",
					"title": "BATCH_30"
				}
			]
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
defined.reset;var BRAND_COLOR = '#5865F2';
var POSITIVE_COLOR = '#23A55A';
var WARNING_COLOR = '#F0B232';
var CRITICAL_COLOR = '#F23F43';
var SURFACE_TINT = 'rgba(128, 132, 142, 0.12)';
var SURFACE_BORDER = 'rgba(128, 132, 142, 0.22)';
function areAnimationsAllowed(explicit) {
    if (explicit !== undefined) return explicit;
    return settings.animationsEnabled !== false;
}
function PulsingIconBadge(param) {
    var icon = param.icon, _param_size = param.size, size = _param_size === void 0 ? 40 : _param_size, _param_iconSize = param.iconSize, iconSize = _param_iconSize === void 0 ? 22 : _param_iconSize, _param_radius = param.radius, radius = _param_radius === void 0 ? 12 : _param_radius, _param_active = param.active, active = _param_active === void 0 ? false : _param_active, _param_accentColor = param.accentColor, accentColor = _param_accentColor === void 0 ? BRAND_COLOR : _param_accentColor, animated = param.animated;
    var pulse = React.useRef(new ReactNative.Animated.Value(0)).current;
    var allowAnim = areAnimationsAllowed(animated);
    React.useEffect(()=>{
        if (!active || !allowAnim) {
            pulse.setValue(0);
            return;
        }
        var loop = ReactNative.Animated.loop(ReactNative.Animated.sequence([
            ReactNative.Animated.timing(pulse, {
                toValue: 1,
                duration: 780,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            }),
            ReactNative.Animated.timing(pulse, {
                toValue: 0,
                duration: 780,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            })
        ]));
        loop.start();
        return ()=>loop.stop();
    }, [
        active,
        allowAnim,
        pulse
    ]);
    var iconScale = pulse.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            1,
            1.07
        ]
    });
    var ringScale = pulse.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            1,
            1.24
        ]
    });
    var ringOpacity = pulse.interpolate({
        inputRange: [
            0,
            0.6,
            1
        ],
        outputRange: [
            0.42,
            0.16,
            0
        ]
    });
    return /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            width: size,
            height: size,
            alignItems: 'center',
            justifyContent: 'center'
        }
    }, active && allowAnim ? /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        pointerEvents: "none",
        style: {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: accentColor,
            opacity: ringOpacity,
            transform: [
                {
                    scale: ringScale
                }
            ]
        }
    }) : null, /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: accentColor,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.2)',
            alignItems: 'center',
            justifyContent: 'center',
            transform: [
                {
                    scale: iconScale
                }
            ]
        }
    }, icon ? /*#__PURE__*/ React.createElement(ReactNative.Image, {
        source: icon,
        style: {
            width: iconSize,
            height: iconSize,
            tintColor: '#ffffff'
        }
    }) : null));
}
function LiveStatusDot(param) {
    var color = param.color, _param_pulse = param.pulse, pulse = _param_pulse === void 0 ? true : _param_pulse, _param_size = param.size, size = _param_size === void 0 ? 8 : _param_size, animated = param.animated;
    var anim = React.useRef(new ReactNative.Animated.Value(0)).current;
    var allowAnim = areAnimationsAllowed(animated);
    React.useEffect(()=>{
        if (!pulse || !allowAnim) {
            anim.setValue(0);
            return;
        }
        var loop = ReactNative.Animated.loop(ReactNative.Animated.sequence([
            ReactNative.Animated.timing(anim, {
                toValue: 1,
                duration: 1200,
                easing: ReactNative.Easing.out(ReactNative.Easing.cubic),
                useNativeDriver: true
            }),
            ReactNative.Animated.timing(anim, {
                toValue: 0,
                duration: 0,
                useNativeDriver: true
            }),
            ReactNative.Animated.delay(450)
        ]));
        loop.start();
        return ()=>loop.stop();
    }, [
        pulse,
        allowAnim,
        anim
    ]);
    var ringScale = anim.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            1,
            2.2
        ]
    });
    var ringOpacity = anim.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            0.65,
            0
        ]
    });
    return /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            width: size + 6,
            height: size + 6,
            alignItems: 'center',
            justifyContent: 'center'
        }
    }, pulse && allowAnim ? /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        pointerEvents: "none",
        style: {
            position: 'absolute',
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color,
            opacity: ringOpacity,
            transform: [
                {
                    scale: ringScale
                }
            ]
        }
    }) : null, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: color
        }
    }));
}
var SKELETON_WIDTHS = [
    '92%',
    '78%',
    '56%',
    '84%'
];
function ShimmerSkeleton(param) {
    var label = param.label, _param_lines = param.lines, lines = _param_lines === void 0 ? 3 : _param_lines, animated = param.animated;
    var shimmer = React.useRef(new ReactNative.Animated.Value(0)).current;
    var allowAnim = areAnimationsAllowed(animated);
    React.useEffect(()=>{
        if (!allowAnim) {
            shimmer.setValue(0.5);
            return;
        }
        var loop = ReactNative.Animated.loop(ReactNative.Animated.sequence([
            ReactNative.Animated.timing(shimmer, {
                toValue: 1,
                duration: 680,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            }),
            ReactNative.Animated.timing(shimmer, {
                toValue: 0,
                duration: 680,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            })
        ]));
        loop.start();
        return ()=>loop.stop();
    }, [
        allowAnim,
        shimmer
    ]);
    var barCount = Math.max(1, Math.min(SKELETON_WIDTHS.length, lines));
    return /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            gap: 10,
            paddingVertical: 4
        }
    }, label ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8
        }
    }, /*#__PURE__*/ React.createElement(LiveStatusDot, {
        color: BRAND_COLOR,
        pulse: allowAnim,
        size: 7,
        animated: allowAnim
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted"
    }, label)) : null, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            gap: 8
        }
    }, Array.from({
        length: barCount
    }, (_, idx)=>{
        var opacity = shimmer.interpolate({
            inputRange: [
                0,
                1
            ],
            outputRange: idx % 2 === 0 ? [
                0.22,
                0.56
            ] : [
                0.5,
                0.2
            ]
        });
        return /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
            key: idx,
            style: {
                height: idx === 0 ? 13 : 11,
                width: SKELETON_WIDTHS[idx],
                borderRadius: 6,
                backgroundColor: 'rgba(138, 146, 178, 0.45)',
                opacity
            }
        });
    })));
}
function AnimatedProgressBar(param) {
    var progress = param.progress, _param_color = param.color, color = _param_color === void 0 ? BRAND_COLOR : _param_color, _param_height = param.height, height = _param_height === void 0 ? 6 : _param_height, animated = param.animated;
    var clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
    var widthAnim = React.useRef(new ReactNative.Animated.Value(clamped)).current;
    var allowAnim = areAnimationsAllowed(animated);
    React.useEffect(()=>{
        if (!allowAnim) {
            widthAnim.setValue(clamped);
            return;
        }
        ReactNative.Animated.timing(widthAnim, {
            toValue: clamped,
            duration: 280,
            easing: ReactNative.Easing.out(ReactNative.Easing.cubic),
            useNativeDriver: false
        }).start();
    }, [
        clamped,
        allowAnim,
        widthAnim
    ]);
    var widthPercent = widthAnim.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            '0%',
            '100%'
        ]
    });
    return /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            height,
            borderRadius: height / 2,
            backgroundColor: 'rgba(128, 132, 142, 0.22)',
            overflow: 'hidden'
        }
    }, /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            height,
            borderRadius: height / 2,
            backgroundColor: color,
            width: widthPercent
        }
    }));
}
function FadeSlideView(param) {
    var triggerKey = param.triggerKey, children = param.children, _param_distance = param.distance, distance = _param_distance === void 0 ? 8 : _param_distance, _param_duration = param.duration, duration = _param_duration === void 0 ? 210 : _param_duration, animated = param.animated;
    var opacity = React.useRef(new ReactNative.Animated.Value(1)).current;
    var translateY = React.useRef(new ReactNative.Animated.Value(0)).current;
    var isFirstRender = React.useRef(true);
    var allowAnim = areAnimationsAllowed(animated);
    React.useEffect(()=>{
        if (!allowAnim) {
            opacity.setValue(1);
            translateY.setValue(0);
            return;
        }
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return;
        }
        opacity.setValue(0);
        translateY.setValue(distance);
        ReactNative.Animated.parallel([
            ReactNative.Animated.timing(opacity, {
                toValue: 1,
                duration,
                easing: ReactNative.Easing.out(ReactNative.Easing.cubic),
                useNativeDriver: true
            }),
            ReactNative.Animated.spring(translateY, {
                toValue: 0,
                tension: 110,
                friction: 13,
                useNativeDriver: true
            })
        ]).start();
    }, [
        triggerKey,
        allowAnim,
        distance,
        duration,
        opacity,
        translateY
    ]);
    return /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            opacity,
            transform: [
                {
                    translateY
                }
            ]
        }
    }, children);
}
function ToastSparkleIcon() {
    var pulse = React.useRef(new ReactNative.Animated.Value(0)).current;
    var allowAnim = areAnimationsAllowed();
    var icon = unbound.assets.getIdByName('SparklesIcon') ?? unbound.assets.getIdByName('LanguageIcon');
    React.useEffect(()=>{
        if (!allowAnim) return;
        var loop = ReactNative.Animated.loop(ReactNative.Animated.sequence([
            ReactNative.Animated.timing(pulse, {
                toValue: 1,
                duration: 620,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            }),
            ReactNative.Animated.timing(pulse, {
                toValue: 0,
                duration: 620,
                easing: ReactNative.Easing.inOut(ReactNative.Easing.ease),
                useNativeDriver: true
            })
        ]));
        loop.start();
        return ()=>loop.stop();
    }, [
        allowAnim,
        pulse
    ]);
    var scale = pulse.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            0.92,
            1.12
        ]
    });
    var opacity = pulse.interpolate({
        inputRange: [
            0,
            1
        ],
        outputRange: [
            0.72,
            1
        ]
    });
    return /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            width: 24,
            height: 24,
            borderRadius: 7,
            backgroundColor: BRAND_COLOR,
            alignItems: 'center',
            justifyContent: 'center',
            opacity,
            transform: [
                {
                    scale
                }
            ]
        }
    }, icon ? /*#__PURE__*/ React.createElement(ReactNative.Image, {
        source: icon,
        style: {
            width: 14,
            height: 14,
            tintColor: '#ffffff'
        }
    }) : null);
}// Matches Discord markdown code blocks, inline code, custom emojis, mentions/timestamps, and URLs (including balanced parentheses).
var PROTECTED_TOKEN_RE = /```[\s\S]*?```|`[^`\n]+`|<a?:[\w~]+:\d{15,22}>|<(?:@!?|@&|#|t:|\/[\w -]+:)\d{1,22}(?::[tTdDfFR])?>|https?:\/\/(?:[^\s<>()]|\([^\s<>()]*\))+/g;
var LETTER_RE = /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;
var CYRILLIC_RE = /[\u0400-\u04ff]/g;
var CYRILLIC_WORD_RE = /[\u0400-\u04ff]+/g;
var NON_RUSSIAN_CYRILLIC_RE = /[єіїґўђјљњћџѓќѕЄІЇҐЎЂЈЉЊЋЏЃЌЅ]/;
var NON_UKRAINIAN_CYRILLIC_RE = /[ёъыэўђјљњћџѓќѕЁЪЫЭЎЂЈЉЊЋЏЃЌЅ]/;
var UKRAINIAN_SPECIFIC_RE = /[єіїґЄІЇҐ]/;
var JAPANESE_KANA_RE = /[\u3040-\u30ff]/g;
var HANZI_RE = /[\u3400-\u9fff]/g;
var CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/g;
var HANGUL_RE = /[\uac00-\ud7af]/g;
var ASCII_LATIN_RE = /[A-Za-z]/g;
var LATIN_EXTENDED_RE = /[A-Za-z\u00c0-\u024f]/g;
var LATIN_WORD_RE = /[A-Za-z\u00c0-\u024f']+/g;
var ENGLISH_WORD_RE = /\b(?:the|and|that|have|for|not|with|you|this|but|his|from|they|are|was|were|will|what|when|your|just|like|know|about|would|there|their|can|don't|it's|i'm|you're)\b/gi;
var GERMAN_SPECIAL_RE = /[äöüßÄÖÜ]/;
var GERMAN_WORDS = new Set([
    'ich',
    'nicht',
    'und',
    'das',
    'ist',
    'ein',
    'eine',
    'einen',
    'mit',
    'für',
    'auf',
    'aber',
    'auch',
    'wie',
    'wir',
    'sie',
    'haben',
    'sind',
    'kann',
    'schon',
    'noch',
    'oder',
    'wenn',
    'dass',
    'einfach',
    'bitte',
    'danke',
    'hallo',
    'warum',
    'heute',
    'hier',
    'sehr',
    'mehr',
    'alles',
    'nichts',
    'immer',
    'jetzt'
]);
var SPANISH_SPECIAL_RE = /[ñ¿¡Ñ]/;
var SPANISH_WORDS = new Set([
    'que',
    'para',
    'pero',
    'como',
    'está',
    'estoy',
    'están',
    'muy',
    'también',
    'porque',
    'cuando',
    'hola',
    'gracias',
    'bueno',
    'puede',
    'tengo',
    'tiene',
    'todo',
    'nada',
    'algo',
    'aquí',
    'ahora',
    'siempre',
    'nunca',
    'donde',
    'quien',
    'esto',
    'eso',
    'más',
    'por',
    'con',
    'una',
    'los',
    'las'
]);
var FRENCH_SPECIAL_RE = /[çœæàâèéêëîïôùûÇŒÆÀÂÈÉÊËÎÏÔÙÛ]/;
var FRENCH_WORDS = new Set([
    'mais',
    'avec',
    'pour',
    'dans',
    'sont',
    "c'est",
    "j'ai",
    'vous',
    'nous',
    'très',
    'aussi',
    'tout',
    'rien',
    'bien',
    'merci',
    'bonjour',
    'salut',
    'quoi',
    'pourquoi',
    'comment',
    'toujours',
    'jamais',
    'ici',
    'maintenant',
    'peut',
    'faire',
    'être',
    'avoir',
    'suis',
    'pas',
    'les',
    'des',
    'une',
    'est'
]);
var TURKISH_SPECIAL_RE = /[ğşıİĞŞ]/;
var TURKISH_WORDS = new Set([
    'bir',
    've',
    'bu',
    'için',
    'değil',
    'ama',
    'çok',
    'nasıl',
    'neden',
    'evet',
    'hayır',
    'teşekkür',
    'merhaba',
    'selam',
    'şimdi',
    'burada',
    'ben',
    'sen',
    'biz',
    'olan',
    'var',
    'yok',
    'gibi',
    'daha',
    'sonra',
    'kadar',
    'şey'
]);
var POLISH_SPECIAL_RE = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
var POLISH_WORDS = new Set([
    'nie',
    'jest',
    'się',
    'tak',
    'jak',
    'ale',
    'czy',
    'tylko',
    'bardzo',
    'teraz',
    'tutaj',
    'dlaczego',
    'cześć',
    'dzięki',
    'proszę',
    'może',
    'będzie',
    'jestem',
    'masz',
    'mamy',
    'wszystko',
    'nic',
    'kiedy',
    'gdzie',
    'tego',
    'już'
]);
// Distinct Ukrainian (without unique letters), Bulgarian, and Serbian words that are not standard Russian.
var NON_RUSSIAN_CYRILLIC_WORDS = new Set([
    'що',
    'щось',
    'дуже',
    'його',
    'вона',
    'вони',
    'треба',
    'зараз',
    'дякую',
    'який',
    'яка',
    'був',
    'була',
    'було',
    'також',
    'трохи',
    'мабуть',
    'звичайно',
    'чому',
    'куди',
    'можна',
    'як',
    'справи',
    'робиш',
    'робити',
    'бачу',
    'съм',
    'ще',
    'това',
    'какво',
    'защото',
    'няма',
    'къде',
    'всичко',
    'моля',
    'искам',
    'мога',
    'трябва',
    'вече',
    'когато',
    'шта',
    'нисам',
    'ово',
    'зашто',
    'хтео',
    'молим',
    'немам',
    'овде'
]);
var UKRAINIAN_MARKER_WORDS = new Set([
    'що',
    'щось',
    'дуже',
    'його',
    'вона',
    'вони',
    'треба',
    'зараз',
    'дякую',
    'який',
    'яка',
    'був',
    'була',
    'було',
    'також',
    'трохи',
    'мабуть',
    'звичайно',
    'чому',
    'куди',
    'можна',
    'як',
    'справи',
    'робиш',
    'робити',
    'бачу'
]);
var RUSSIAN_ONLY_WORDS = new Set([
    'привет',
    'как',
    'дела',
    'сегодня',
    'спасибо',
    'пожалуйста',
    'что',
    'очень',
    'сейчас',
    'хорошо',
    'нужно',
    'нет',
    'здесь',
    'почему',
    'когда',
    'чтобы',
    'который',
    'которая',
    'которые',
    'его',
    'она',
    'они',
    'тебя',
    'меня',
    'можно',
    'если',
    'тоже',
    'только',
    'ничего',
    'всегда',
    'потому'
]);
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
function matchLatinLanguage(plain, letterCount, words, specialRe) {
    var latin = plain.match(LATIN_EXTENDED_RE)?.length ?? 0;
    if (latin / letterCount < 0.9) return false;
    var tokens = plain.toLowerCase().match(LATIN_WORD_RE) ?? [];
    var hits = 0;
    for (var token of tokens){
        if (words.has(token)) hits += 1;
    }
    var hasSpecial = specialRe.test(plain);
    return hits >= 2 || hasSpecial && hits >= 1;
}
/**
 * Conservative script/language check for auto-translate so messages already written
 * in the target language don't waste API quota.
 */ function isAlreadyInTargetScript(text, targetLang) {
    var masked = protectDiscordTokens(text).masked;
    var plain = masked.replace(/\[\[T\d+\]\]/g, '');
    var letters = plain.match(LETTER_RE);
    if (!letters || letters.length < 3) return false;
    var lang = targetLang.trim().toLowerCase();
    if (lang.includes('russian') || lang.includes('рус')) {
        var cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;
        if (cyrillic / letters.length < 0.8) return false;
        if (NON_RUSSIAN_CYRILLIC_RE.test(plain)) return false;
        var words = plain.toLowerCase().match(CYRILLIC_WORD_RE) ?? [];
        return !words.some((word)=>NON_RUSSIAN_CYRILLIC_WORDS.has(word));
    }
    if (lang.includes('ukrainian') || lang.includes('укр')) {
        var cyrillic1 = plain.match(CYRILLIC_RE)?.length ?? 0;
        if (cyrillic1 / letters.length < 0.8) return false;
        if (NON_UKRAINIAN_CYRILLIC_RE.test(plain)) return false;
        var words1 = plain.toLowerCase().match(CYRILLIC_WORD_RE) ?? [];
        if (words1.some((word)=>RUSSIAN_ONLY_WORDS.has(word))) return false;
        return UKRAINIAN_SPECIFIC_RE.test(plain) || words1.some((word)=>UKRAINIAN_MARKER_WORDS.has(word));
    }
    if (lang.includes('japanese') || lang.includes('япон') || lang.includes('日本') || lang === 'ja' || lang === 'jp') {
        var kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        var cjk = plain.match(CJK_RE)?.length ?? 0;
        return kana > 0 && cjk / letters.length >= 0.6;
    }
    if (lang.includes('chinese') || lang.includes('китай') || lang.includes('中文') || lang === 'zh') {
        var kana1 = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        var hanzi = plain.match(HANZI_RE)?.length ?? 0;
        return kana1 === 0 && hanzi / letters.length >= 0.7;
    }
    if (lang.includes('korean') || lang.includes('корей') || lang.includes('한국') || lang === 'ko' || lang === 'kr') {
        var hangul = plain.match(HANGUL_RE)?.length ?? 0;
        return hangul / letters.length >= 0.7;
    }
    if (lang.includes('english') || lang.includes('англ')) {
        var ascii = plain.match(ASCII_LATIN_RE)?.length ?? 0;
        if (ascii / letters.length < 0.95) return false;
        var englishHits = plain.match(ENGLISH_WORD_RE)?.length ?? 0;
        return englishHits >= 2 || englishHits >= 1 && letters.length <= 24;
    }
    if (lang.includes('german') || lang.includes('deutsch') || lang.includes('немец')) {
        return matchLatinLanguage(plain, letters.length, GERMAN_WORDS, GERMAN_SPECIAL_RE);
    }
    if (lang.includes('spanish') || lang.includes('español') || lang.includes('испан')) {
        return matchLatinLanguage(plain, letters.length, SPANISH_WORDS, SPANISH_SPECIAL_RE);
    }
    if (lang.includes('french') || lang.includes('français') || lang.includes('франц')) {
        return matchLatinLanguage(plain, letters.length, FRENCH_WORDS, FRENCH_SPECIAL_RE);
    }
    if (lang.includes('turkish') || lang.includes('türk') || lang.includes('турец')) {
        return matchLatinLanguage(plain, letters.length, TURKISH_WORDS, TURKISH_SPECIAL_RE);
    }
    if (lang.includes('polish') || lang.includes('polski') || lang.includes('польск')) {
        return matchLatinLanguage(plain, letters.length, POLISH_WORDS, POLISH_SPECIAL_RE);
    }
    return false;
}var MAX_EMBEDS = 3;
var MAX_SNAPSHOTS = 3;
var MAX_FIELDS_PER_EMBED = 8;
var MAX_EMBED_CHARS = 3200;
function extractEmbedText(embeds) {
    if (!Array.isArray(embeds) || !embeds.length) return '';
    var blocks = [];
    for (var embed of embeds.slice(0, MAX_EMBEDS)){
        if (!embed || typeof embed !== 'object') continue;
        var lines = [];
        var title = (embed.rawTitle ?? embed.title ?? '').trim();
        var description = (embed.rawDescription ?? embed.description ?? '').trim();
        if (title) lines.push(title);
        if (description) lines.push(description);
        if (Array.isArray(embed.fields)) {
            for (var field of embed.fields.slice(0, MAX_FIELDS_PER_EMBED)){
                var name = (field?.name ?? '').trim();
                var value = (field?.value ?? '').trim();
                if (name && value) lines.push(`${name}: ${value}`);
                else if (value) lines.push(value);
                else if (name) lines.push(name);
            }
        }
        var footer = (embed.footer?.text ?? '').trim();
        if (footer && lines.length === 0) {
            lines.push(footer);
        }
        if (lines.length) {
            blocks.push(lines.join('\n'));
        }
    }
    var joined = blocks.join('\n\n').trim();
    return joined.length > MAX_EMBED_CHARS ? `${joined.slice(0, MAX_EMBED_CHARS)}…` : joined;
}
function extractSnapshotText(snapshots) {
    if (!Array.isArray(snapshots) || !snapshots.length) return '';
    var blocks = [];
    for (var snapshot of snapshots.slice(0, MAX_SNAPSHOTS)){
        var snapMsg = snapshot?.message;
        if (!snapMsg || typeof snapMsg !== 'object') continue;
        var content = (snapMsg.content ?? '').trim();
        if (content && hasTranslatableText(content)) {
            blocks.push(content);
            continue;
        }
        var embedText = extractEmbedText(snapMsg.embeds);
        if (embedText && hasTranslatableText(embedText)) {
            blocks.push(embedText);
        }
    }
    var joined = blocks.join('\n\n').trim();
    return joined.length > MAX_EMBED_CHARS ? `${joined.slice(0, MAX_EMBED_CHARS)}…` : joined;
}
function extractMessageText(message) {
    if (!message) return {
        text: '',
        isEmbedOnly: false
    };
    var content = (message.content ?? '').trim();
    if (content && hasTranslatableText(content)) {
        return {
            text: content,
            isEmbedOnly: false
        };
    }
    var snapshots = message.messageSnapshots ?? message.message_snapshots;
    var snapshotText = extractSnapshotText(snapshots);
    if (snapshotText && hasTranslatableText(snapshotText)) {
        return {
            text: snapshotText,
            isEmbedOnly: true
        };
    }
    var embedText = extractEmbedText(message.embeds);
    if (embedText && hasTranslatableText(embedText)) {
        return {
            text: embedText,
            isEmbedOnly: true
        };
    }
    return {
        text: '',
        isEmbedOnly: false
    };
}var DEFAULT_CONTEXT_MESSAGES = 7;
var MAX_CONTEXT_LOOKBACK = 16;
var MAX_CONTEXT_LINE_CHARS = 240;
var MAX_CONTEXT_AGE_MS = 60 * 60 * 1000;
function parseTimestampMs(raw) {
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    if (typeof raw === 'string') {
        var ms = Date.parse(raw);
        return Number.isNaN(ms) ? null : ms;
    }
    if (typeof raw === 'object' && raw !== null && 'valueOf' in raw) {
        var val = Number(raw.valueOf());
        return Number.isFinite(val) ? val : null;
    }
    return null;
}
function formatSpeaker(author, currentUserId) {
    var displayName = author?.globalName || author?.username || 'User';
    if (currentUserId && author?.id && author.id === currentUserId) {
        return 'You';
    }
    return displayName;
}
function formatContextLine(item, currentUserId) {
    var maxChars = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : MAX_CONTEXT_LINE_CHARS;
    var text = extractMessageText(item).text;
    if (!text) return null;
    var compact = text.replace(/\s+/g, ' ').trim();
    if (!compact) return null;
    var clipped = compact.length > maxChars ? `${compact.slice(0, maxChars)}…` : compact;
    var speaker = formatSpeaker(item.author, currentUserId);
    return `${speaker}: ${clipped}`;
}
function buildDialogueContext(params) {
    var messages = params.messages, startIndex = params.startIndex, targetTimestampMs = params.targetTimestampMs, _params_maxMessages = params.maxMessages, maxMessages = _params_maxMessages === void 0 ? DEFAULT_CONTEXT_MESSAGES : _params_maxMessages, currentUserId = params.currentUserId, replyMessage = params.replyMessage;
    var lines = [];
    var lowerBound = Math.max(0, startIndex - MAX_CONTEXT_LOOKBACK + 1);
    for(var i = startIndex; i >= lowerBound; i--){
        var item = messages[i];
        if (!item) continue;
        if (targetTimestampMs !== null) {
            var itemTs = parseTimestampMs(item.timestamp);
            if (itemTs !== null && targetTimestampMs - itemTs > MAX_CONTEXT_AGE_MS) {
                break;
            }
        }
        var line = formatContextLine(item, currentUserId);
        if (!line) continue;
        lines.unshift(line);
        if (lines.length >= maxMessages) break;
    }
    var replyLine = replyMessage ? formatContextLine(replyMessage, currentUserId) ?? undefined : undefined;
    return {
        lines,
        replyLine
    };
}function asReadonlyMessageList(collection) {
    if (!collection) return [];
    if (Array.isArray(collection)) return collection;
    if ('_array' in collection && Array.isArray(collection._array)) return collection._array;
    if ('toArray' in collection && typeof collection.toArray === 'function') {
        var arr = collection.toArray();
        return Array.isArray(arr) ? arr : [];
    }
    return [];
}
function toMessageArray(collection) {
    return [
        ...asReadonlyMessageList(collection)
    ];
}function getCurrentUserId$1() {
    try {
        return unbound.flux.getStore('User').getCurrentUser()?.id;
    } catch (unused) {
        return undefined;
    }
}
function getMessageStore$1() {
    try {
        return unbound.flux.getStore('Message');
    } catch (unused) {
        return undefined;
    }
}
function getPendingReplyMessage(channelId) {
    try {
        var store = unbound.flux.getStore('PendingReply');
        return store?.getPendingReply?.(channelId)?.message;
    } catch (unused) {
        return undefined;
    }
}
function resolveReplyMessage(store, list, channelId, target, explicitReplyId) {
    if (target?.referenced_message) {
        return target.referenced_message;
    }
    var replyId = explicitReplyId || target?.messageReference?.message_id;
    if (replyId) {
        var fromList = list.find((item)=>item?.id === replyId);
        if (fromList) return fromList;
        var fromStore = store?.getMessage?.(channelId, replyId);
        if (fromStore) return fromStore;
    }
    if (!target) {
        return getPendingReplyMessage(channelId);
    }
    return undefined;
}
function getRecentDialogueContext(channelId, messageId, options) {
    if (!settings.contextEnabled || !channelId || !messageId) return {
        lines: []
    };
    try {
        var store = getMessageStore$1();
        var list = asReadonlyMessageList(store?.getMessages?.(channelId));
        if (!list.length) return {
            lines: []
        };
        var index = -1;
        for(var i = list.length - 1; i >= 0; i--){
            if (list[i]?.id === messageId) {
                index = i;
                break;
            }
        }
        if (index < 0) return {
            lines: []
        };
        var target = list[index];
        var targetTimestampMs = parseTimestampMs(target?.timestamp);
        var replyMessage = resolveReplyMessage(store, list, channelId, target, options?.replyToMessageId);
        return buildDialogueContext({
            messages: list,
            startIndex: index - 1,
            targetTimestampMs,
            maxMessages: options?.maxMessages ?? DEFAULT_CONTEXT_MESSAGES,
            currentUserId: getCurrentUserId$1(),
            replyMessage
        });
    } catch (unused) {
        return {
            lines: []
        };
    }
}
function getLatestDialogueContext(channelId, options) {
    if (!settings.contextEnabled || !channelId) return {
        lines: []
    };
    try {
        var store = getMessageStore$1();
        var list = asReadonlyMessageList(store?.getMessages?.(channelId));
        var replyMessage = resolveReplyMessage(store, list, channelId, undefined, options?.replyToMessageId);
        if (!list.length && !replyMessage) return {
            lines: []
        };
        return buildDialogueContext({
            messages: list,
            startIndex: list.length - 1,
            targetTimestampMs: Date.now(),
            maxMessages: options?.maxMessages ?? DEFAULT_CONTEXT_MESSAGES,
            currentUserId: getCurrentUserId$1(),
            replyMessage
        });
    } catch (unused) {
        return {
            lines: []
        };
    }
}var MAX_TRANSLATION_CACHE = 300;
var CACHE_ENTRY_TTL_MS = 7 * 24 * 60 * 60 * 1000;
var MAX_PERSISTED_ENTRIES = 240;
var MAX_PERSISTED_VALUE_CHARS = 1800;
var MAX_PERSISTED_BYTES = 140000;
var cooldownMap = {};
var translationCache = new Map();
function hashString32(input, seed) {
    var hash = seed >>> 0;
    for(var i = 0; i < input.length; i++){
        hash ^= input.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(36);
}
function compactCacheKey(key) {
    if (key.length <= 64) return key;
    var h1 = hashString32(key, 2166136261);
    var h2 = hashString32(key, 0x9e3779b9);
    var h3 = hashString32(key.slice(-128), 0x85ebca6b);
    return `h:${key.length}:${h1}:${h2}:${h3}`;
}
function getCacheSize$1() {
    return translationCache.size;
}
function clearTranslationCache$1() {
    translationCache.clear();
}
function getCachedTranslation(key) {
    var now = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : Date.now();
    var storageKey = compactCacheKey(key);
    var hit = translationCache.get(storageKey);
    if (!hit) return undefined;
    if (hit.savedAt !== undefined && now - hit.savedAt > CACHE_ENTRY_TTL_MS) {
        translationCache.delete(storageKey);
        return undefined;
    }
    // Refresh LRU recency.
    translationCache.delete(storageKey);
    translationCache.set(storageKey, hit);
    return hit;
}
function setCachedTranslation(key, value) {
    var maxEntries = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : MAX_TRANSLATION_CACHE, now = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : Date.now();
    var storageKey = compactCacheKey(key);
    var entry = {
        translated: value.translated,
        usedModel: value.usedModel,
        targetLang: value.targetLang,
        savedAt: value.savedAt ?? now
    };
    if (translationCache.has(storageKey)) {
        translationCache.delete(storageKey);
    } else if (translationCache.size >= maxEntries) {
        var oldestKey = translationCache.keys().next().value;
        if (oldestKey !== undefined) {
            translationCache.delete(oldestKey);
        }
    }
    translationCache.set(storageKey, entry);
}
function exportTranslationCache() {
    var maxItems = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : MAX_PERSISTED_ENTRIES, now = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : Date.now();
    var all = [
        ...translationCache.entries()
    ];
    var kept = [];
    var totalChars = 32;
    // Iterate from newest to oldest so we persist the most recently used entries within budget.
    for(var i = all.length - 1; i >= 0 && kept.length < maxItems; i--){
        var _all_i = _sliced_to_array(all[i], 2), key = _all_i[0], entry = _all_i[1];
        if (entry.savedAt !== undefined && now - entry.savedAt > CACHE_ENTRY_TTL_MS) {
            continue;
        }
        if (entry.translated.length > MAX_PERSISTED_VALUE_CHARS) {
            continue;
        }
        var approxSize = key.length + entry.translated.length + entry.usedModel.length + 64;
        if (totalChars + approxSize > MAX_PERSISTED_BYTES) {
            break;
        }
        totalChars += approxSize;
        kept.push([
            key,
            entry
        ]);
    }
    // Preserve oldest -> newest LRU order in the persisted array.
    kept.reverse();
    var payload = {
        v: 1,
        entries: kept
    };
    return JSON.stringify(payload);
}
function hydrateTranslationCache(raw) {
    var now = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : Date.now(), maxEntries = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : MAX_TRANSLATION_CACHE;
    if (!raw) return 0;
    try {
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.entries)) return 0;
        var loaded = 0;
        for (var item of parsed.entries){
            if (!Array.isArray(item) || item.length !== 2) continue;
            var _item = _sliced_to_array(item, 2), key = _item[0], entry = _item[1];
            if (typeof key !== 'string' || !key || !entry || typeof entry !== 'object' || typeof entry.translated !== 'string' || typeof entry.usedModel !== 'string' || typeof entry.targetLang !== 'string') {
                continue;
            }
            var savedAt = typeof entry.savedAt === 'number' ? entry.savedAt : now;
            if (now - savedAt > CACHE_ENTRY_TTL_MS) continue;
            if (!translationCache.has(key)) {
                if (translationCache.size >= maxEntries) {
                    var oldestKey = translationCache.keys().next().value;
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
        return loaded;
    } catch (unused) {
        return 0;
    }
}
function makeScopedCooldownKey(shortId, keyFingerprint) {
    return keyFingerprint ? `${keyFingerprint}:${shortId}` : shortId;
}
function getModelCooldownSeconds(shortId) {
    var now = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : Date.now();
    var until = cooldownMap[shortId];
    if (!until) return 0;
    var remainingMs = until - now;
    if (remainingMs <= 0) {
        delete cooldownMap[shortId];
        return 0;
    }
    return Math.ceil(remainingMs / 1000);
}
function getModelCooldownUntil(shortId) {
    return cooldownMap[shortId] ?? 0;
}
function isModelOnCooldown(shortId) {
    var now = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : Date.now();
    var until = cooldownMap[shortId];
    if (!until) return false;
    if (until <= now) {
        delete cooldownMap[shortId];
        return false;
    }
    return true;
}
function setModelCooldown(shortId, durationMs) {
    var now = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : Date.now();
    cooldownMap[shortId] = now + durationMs;
}
function clearModelCooldown(shortId) {
    delete cooldownMap[shortId];
}
function getMinModelCooldownSeconds(shortId, keyFingerprints) {
    var now = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : Date.now();
    if (!keyFingerprints || keyFingerprints.length === 0) {
        return getModelCooldownSeconds(shortId, now);
    }
    var minSec = Number.POSITIVE_INFINITY;
    for (var fp of keyFingerprints){
        var sec = getModelCooldownSeconds(makeScopedCooldownKey(shortId, fp), now);
        if (sec === 0) return 0;
        if (sec < minSec) minSec = sec;
    }
    return Number.isFinite(minSec) ? minSec : 0;
}
function getMinModelCooldownUntil(shortId, keyFingerprints) {
    if (!keyFingerprints || keyFingerprints.length === 0) {
        return getModelCooldownUntil(shortId);
    }
    var minUntil = Number.POSITIVE_INFINITY;
    for (var fp of keyFingerprints){
        var until = getModelCooldownUntil(makeScopedCooldownKey(shortId, fp));
        if (until === 0) return 0;
        if (until < minUntil) minUntil = until;
    }
    return Number.isFinite(minUntil) ? minUntil : 0;
}
function resetAllCooldowns() {
    for (var key of Object.keys(cooldownMap)){
        delete cooldownMap[key];
    }
}var EXCLUDED_MODEL_RE = /(?:^|-)(?:tts|image|imagen|veo|lyria|embedding|aqa|robotics|transcribe|audio|live|computer-use|deep-research|hydrogen|thinking)(?:-|$)/i;
var DATED_PREVIEW_RE = /-(?:preview|exp)-\d{2}-\d{2,4}$/i;
function cleanApiKey(raw) {
    return raw.trim().replace(/^["']+|["']+$/g, '');
}
function parseApiKeys(primary, extra) {
    var seen = new Set();
    var keys = [];
    for (var source of [
        primary,
        extra ?? ''
    ]){
        if (!source) continue;
        for (var part of source.split(/[\r\n,;]+/)){
            var cleaned = cleanApiKey(part);
            if (!cleaned || seen.has(cleaned)) continue;
            seen.add(cleaned);
            keys.push(cleaned);
        }
    }
    return keys;
}
function isTextChatModel(shortId) {
    var id = shortId.toLowerCase();
    if (!id.startsWith('gemini-') && !id.startsWith('gemma-')) return false;
    return !EXCLUDED_MODEL_RE.test(id);
}
function getModelTier(shortId) {
    var id = shortId.toLowerCase();
    if (id.startsWith('gemma-')) return 'gemma';
    if (id.includes('ultra')) return 'ultra';
    if (id.includes('pro')) return 'pro';
    if (id.includes('thinking')) return 'thinking';
    if (id.includes('flash-lite') || id.includes('flash-8b') || id.includes('-lite')) return 'lite';
    if (id.includes('flash')) return 'flash';
    if (id.includes('nano') || /(?:^|[-_])mini(?:$|[-_])/.test(id)) return 'nano';
    return 'other';
}
function extractVersion(shortId) {
    var match = shortId.toLowerCase().match(/(?:gemini|gemma)-(\d+)(?:\.(\d+))?/);
    if (!match) return null;
    return Number.parseFloat(`${match[1]}.${match[2] ?? '0'}`);
}
// Fast chat translation order: Flash (latest + newest) > Flash-Lite (latest + newest) > Pro > Gemma.
function getModelRank(shortId) {
    var lower = shortId.toLowerCase();
    if (lower === 'gemini-flash-latest') return 65000;
    if (lower === 'gemini-flash-lite-latest') return 55000;
    if (lower === 'gemini-pro-latest') return 35000;
    var isPreview = /(?:^|-)(?:preview|exp|experimental)(?:-|$)/.test(lower);
    var isLatestAlias = /-latest$/.test(lower);
    var isDated = /-(?:\d{2}-\d{2}|\d{2}-\d{4}|\d{3})$/.test(lower);
    var stabilityBonus = (isPreview ? -8 : 0) + (isDated ? -4 : 0) + (isLatestAlias ? -2 : 0);
    if (lower.startsWith('gemini-')) {
        var verMatch = /^gemini-(\d+(?:\.\d+)?)/.exec(lower);
        var version = verMatch ? Number.parseFloat(verMatch[1]) : 0;
        var isLite = /(?:^|-)lite(?:-|$)|flash-8b/.test(lower);
        var isFlash = /(?:^|-)flash(?:-|$)/.test(lower);
        var isPro = /(?:^|-)(?:pro|ultra)(?:-|$)/.test(lower);
        if (isFlash && !isLite) {
            return 60000 + Math.round(version * 100) + stabilityBonus;
        }
        if (isLite) {
            return 50000 + Math.round(version * 100) + stabilityBonus;
        }
        if (isPro || version >= 4) {
            var tierBonus = /(?:ultra|argon|carbon|neon)/.test(lower) ? 30 : isPro ? 20 : 10;
            return 30000 + Math.round(version * 100) + tierBonus + stabilityBonus;
        }
        return 25000 + Math.round(version * 100) + stabilityBonus;
    }
    if (lower.startsWith('gemma-')) {
        var verMatch1 = /^gemma-(\d+(?:\.\d+)?)/.exec(lower);
        var version1 = verMatch1 ? Number.parseFloat(verMatch1[1]) : 0;
        var paramMatch = /-(\d+)b(?:-|$)/.exec(lower);
        var params = paramMatch ? Number.parseInt(paramMatch[1], 10) : 0;
        return 10000 + Math.round(version1 * 1000) + params + stabilityBonus;
    }
    return 1000 + stabilityBonus;
}
function rankModels(models) {
    var seen = new Set();
    var unique = [];
    for (var model of models){
        var shortId = model.shortId.trim().replace(/^models\//, '');
        if (!shortId || seen.has(shortId) || !isTextChatModel(shortId)) continue;
        seen.add(shortId);
        unique.push({
            ...model,
            shortId,
            tier: getModelTier(shortId)
        });
    }
    // Drop noisy dated preview snapshots when a stable base model of the same family already exists.
    var stableSet = new Set(unique.filter((m)=>!DATED_PREVIEW_RE.test(m.shortId)).map((m)=>m.shortId.toLowerCase()));
    var pruned = unique.filter((m)=>{
        if (!DATED_PREVIEW_RE.test(m.shortId)) return true;
        var baseId = m.shortId.toLowerCase().replace(DATED_PREVIEW_RE, '');
        return !stableSet.has(baseId);
    });
    return pruned.sort((a, b)=>getModelRank(b.shortId) - getModelRank(a.shortId) || b.shortId.localeCompare(a.shortId, undefined, {
            numeric: true
        }));
}
function filterRawGeminiModels(rawModels) {
    var mapped = rawModels.filter((m)=>m.supportedGenerationMethods?.includes('generateContent')).map((m)=>{
        var name = m.name ?? '';
        var shortId = name.replace(/^models\//, '');
        return {
            name,
            shortId,
            displayName: m.displayName || shortId
        };
    });
    return rankModels(mapped);
}
function applyPreferredModel(models, preferredModel) {
    var target = (preferredModel ?? '').trim().replace(/^models\//, '');
    if (!target || models.length <= 1) return [
        ...models
    ];
    var index = models.findIndex((model)=>model.shortId === target);
    if (index <= 0) return [
        ...models
    ];
    return [
        models[index],
        ...models.slice(0, index),
        ...models.slice(index + 1)
    ];
}
function buildThinkingConfig(shortId, fastMode) {
    var id = shortId.toLowerCase();
    if (id.startsWith('gemma-')) return undefined;
    if (id === 'gemini-flash-latest' || id === 'gemini-flash-lite-latest') {
        return {
            thinkingBudget: 0
        };
    }
    var version = extractVersion(id);
    if (version === null) return undefined;
    if (version >= 3) {
        return {
            thinkingLevel: 'MINIMAL'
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
}var BATCH_MAX_ITEMS = 20;
var BATCH_MAX_CHARS = 4500;
function buildGlossaryRules(rawGlossary, text) {
    var raw = rawGlossary.trim();
    if (!raw) return '';
    var textLower = text.toLowerCase();
    var entries = raw.split(/[\n;]+/).map((line)=>line.trim()).filter(Boolean);
    var rules = [];
    for (var entry of entries){
        var mapMatch = entry.match(/^(.+?)\s*(?:=|->|=>)\s*(.+)$/);
        if (mapMatch) {
            var source = mapMatch[1].trim();
            var target = mapMatch[2].trim();
            if (source && target && textLower.includes(source.toLowerCase())) {
                rules.push(`- Translate "${source}" as "${target}"`);
            }
        } else if (textLower.includes(entry.toLowerCase())) {
            rules.push(`- Keep "${entry}" untranslated`);
        }
        if (rules.length >= 12) break;
    }
    return rules.length ? `\nGlossary rules:\n${rules.join('\n')}` : '';
}
function buildTranslationCacheKey(targetLang, customPrompt, glossaryBlock, contextBlock, text) {
    return `${targetLang}\0${customPrompt}\0${glossaryBlock}\0${contextBlock}\0${text}`;
}
function buildSingleTranslationPrompt(params) {
    var mode = params.mode ?? 'incoming';
    var contextLines = params.contextLines?.length ? params.contextLines.slice(-7) : [];
    var replyContext = params.replyContext?.trim() || '';
    var hasDialogueContext = contextLines.length > 0 || Boolean(replyContext);
    var contextParts = [];
    if (contextLines.length) {
        var header = mode === 'outgoing' ? 'Recent dialogue messages in chronological order (CONTEXT ONLY — DO NOT translate, summarize, or repeat them):' : 'Previous chat messages (CONTEXT ONLY — DO NOT translate or repeat them; use them to understand references, pronouns, tone, and slang):';
        contextParts.push(`\n${header}\n${contextLines.join('\n')}`);
    }
    if (replyContext) {
        var replyHeader = mode === 'outgoing' ? 'Direct message being replied to (CONTEXT ONLY — make sure the translation directly answers or references it):' : 'Message being replied to (CONTEXT ONLY):';
        contextParts.push(`\n${replyHeader}\n${replyContext}`);
    }
    var rawContextBlock = contextParts.join('');
    var placeholderRule = params.hasPlaceholders ? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.' : '';
    var directionRule = mode === 'outgoing' && hasDialogueContext ? '\nYou are translating the user\'s ("You") NEXT outgoing reply so it fits naturally and accurately into the dialogue above. Match the conversation\'s tone, slang/formality, pronouns, names, and references to what was just said. Return ONLY the translated reply for Target Text below, with no speaker label, quotes, or explanations.' : hasDialogueContext ? '\nReturn ONLY the translation of the Target Text below, with no speaker label or explanations.' : '';
    var prompt = `${params.customPrompt}${placeholderRule}${params.glossaryBlock}${rawContextBlock}${directionRule}\nTarget language: ${params.targetLang}\n\nTarget Text:\n${params.masked}`;
    var cacheContextBlock = mode === 'outgoing' ? `[outgoing]${rawContextBlock}` : rawContextBlock;
    return {
        prompt,
        contextBlock: cacheContextBlock
    };
}
function buildBatchTranslationPrompt(params) {
    var payload = {};
    var hasPlaceholders = false;
    for(var i = 0; i < params.chunk.length; i++){
        payload[String(i)] = params.chunk[i].masked;
        if (params.chunk[i].tokens.length) hasPlaceholders = true;
    }
    var glossaryBlock = buildGlossaryRules(params.rawGlossary, params.chunk.map((item)=>item.text).join('\n'));
    var placeholderRule = hasPlaceholders ? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.' : '';
    return [
        params.customPrompt,
        `Translate EVERY value in the JSON object below into ${params.targetLang}.`,
        'Messages are ordered chronologically; use neighboring messages as context for slang or short replies, but translate each key independently.',
        'Return ONLY a valid JSON object with the exact same numeric string keys ("0", "1", ...) mapped to the translated strings. No markdown or extra text.',
        placeholderRule.trim(),
        glossaryBlock.trim(),
        '',
        JSON.stringify(payload)
    ].filter(Boolean).join('\n');
}
function parseBatchJson(raw) {
    var cleaned = raw.trim();
    if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
    }
    var tryParse = (candidate)=>{
        try {
            return JSON.parse(candidate);
        } catch (unused) {
            return null;
        }
    };
    var parsed = tryParse(cleaned);
    if (!parsed) {
        var firstBrace = cleaned.indexOf('{');
        var lastBrace = cleaned.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            parsed = tryParse(cleaned.slice(firstBrace, lastBrace + 1));
        }
    }
    if (!parsed) {
        var firstBracket = cleaned.indexOf('[');
        var lastBracket = cleaned.lastIndexOf(']');
        if (firstBracket !== -1 && lastBracket > firstBracket) {
            parsed = tryParse(cleaned.slice(firstBracket, lastBracket + 1));
        }
    }
    if (!parsed || typeof parsed !== 'object') return null;
    var mapped = {};
    if (Array.isArray(parsed)) {
        for(var i = 0; i < parsed.length; i++){
            var val = parsed[i];
            if (typeof val === 'string' && val.trim()) {
                mapped[String(i)] = val.trim();
            }
        }
    } else {
        for (var ref of Object.entries(parsed)){
            var _ref = _sliced_to_array(ref, 2), key = _ref[0], val1 = _ref[1];
            if (typeof val1 === 'string' && val1.trim()) {
                mapped[key] = val1.trim();
            }
        }
    }
    return Object.keys(mapped).length > 0 ? mapped : null;
}
function collectBatchMatches(chunk, parsed) {
    var matched = [];
    var missing = [];
    for(var i = 0; i < chunk.length; i++){
        var item = chunk[i];
        var rawTranslated = parsed[String(i)];
        if (rawTranslated) {
            matched.push({
                item,
                rawTranslated
            });
        } else {
            missing.push(item);
        }
    }
    return {
        matched,
        missing
    };
}
function chunkBatchItems(items) {
    var maxItems = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : BATCH_MAX_ITEMS, maxChars = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : BATCH_MAX_CHARS;
    var chunks = [];
    var current = [];
    var currentChars = 0;
    for (var item of items){
        var itemChars = item.masked.length + 12;
        if (current.length > 0 && (current.length >= maxItems || currentChars + itemChars > maxChars)) {
            chunks.push(current);
            current = [];
            currentChars = 0;
        }
        current.push(item);
        currentChars += itemChars;
    }
    if (current.length) chunks.push(current);
    return chunks;
}function getKeyFingerprint(apiKey) {
    var trimmed = cleanApiKey(apiKey);
    if (!trimmed) return '';
    var hash = 2166136261;
    for(var i = 0; i < trimmed.length; i++){
        hash ^= trimmed.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }
    return `${trimmed.length}:${(hash >>> 0).toString(36)}`;
}
function getPacificDayKey() {
    var now = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : new Date();
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Los_Angeles',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(now);
    } catch (unused) {
        return now.toISOString().slice(0, 10);
    }
}
function getMsUntilPacificMidnight() {
    var now = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : new Date();
    try {
        var parts = new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles',
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        }).formatToParts(now);
        var hour = Number(parts.find((p)=>p.type === 'hour')?.value ?? 0) % 24;
        var minute = Number(parts.find((p)=>p.type === 'minute')?.value ?? 0);
        var second = Number(parts.find((p)=>p.type === 'second')?.value ?? 0);
        var elapsedSec = hour * 3600 + minute * 60 + second;
        return Math.max(60000, (86400 - elapsedSec) * 1000);
    } catch (unused) {
        return 12 * 3600 * 1000;
    }
}
function estimateFreeRpd(modelId) {
    var lower = modelId.toLowerCase();
    if (lower.startsWith('gemma-')) return 14400;
    if (lower.startsWith('gemini-')) {
        if (/(?:^|-)lite(?:-|$)/.test(lower)) return 500;
        if (/(?:^|-)flash(?:-|$)/.test(lower)) return 20;
    }
    return undefined;
}
function formatCompactCount(count) {
    if (count >= 1000) {
        var k = count / 1000;
        return `${Number.isInteger(k) ? k : k.toFixed(1)}K`;
    }
    return String(count);
}
function formatDurationMs(ms) {
    var totalSec = Math.max(1, Math.ceil(ms / 1000));
    if (totalSec >= 3600) {
        var hours = Math.floor(totalSec / 3600);
        var minutes = Math.floor(totalSec % 3600 / 60);
        return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
    }
    if (totalSec >= 60) {
        var minutes1 = Math.floor(totalSec / 60);
        var seconds = totalSec % 60;
        return seconds > 0 ? `${minutes1}m ${seconds}s` : `${minutes1}m`;
    }
    return `${totalSec}s`;
}
function formatUsageBadge(modelId, used) {
    var todayLabel = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 'today';
    var est = estimateFreeRpd(modelId);
    if (est !== undefined && used <= est) {
        return `${used}/~${formatCompactCount(est)}`;
    }
    return used > 0 ? `${used} ${todayLabel}` : '';
}
function parseRetryDelayMs(raw) {
    var match = /^(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s$/i.exec(raw.trim());
    if (!match) return undefined;
    var hours = Number(match[1] ?? 0);
    var minutes = Number(match[2] ?? 0);
    var seconds = Number(match[3] ?? 0);
    var totalMs = Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);
    return Number.isFinite(totalMs) && totalMs > 0 ? totalMs : undefined;
}
function extractRetryAfterMs(details, rawMessage) {
    if (Array.isArray(details)) {
        for (var detail of details){
            if (typeof detail?.retryDelay === 'string' && detail.retryDelay) {
                var parsed = parseRetryDelayMs(detail.retryDelay);
                if (parsed !== undefined) return parsed;
            }
        }
    }
    var match = /Please retry in ([0-9a-z.]+s)/i.exec(rawMessage);
    return match ? parseRetryDelayMs(match[1]) : undefined;
}var QUOTA_STATE_KEY = '_quotaState';
var MAX_STORED_KEYS = 12;
function createEmptyKeyState() {
    var today = arguments.length > 0 && arguments[0] !== void 0 ? arguments[0] : '';
    return {
        workingModels: [],
        noQuotaModels: [],
        dailyDate: today,
        dailyCounts: {},
        dailyExhausted: []
    };
}
function normalizeKeyState(raw) {
    return {
        workingModels: Array.isArray(raw?.workingModels) ? [
            ...raw.workingModels
        ] : [],
        noQuotaModels: Array.isArray(raw?.noQuotaModels) ? [
            ...raw.noQuotaModels
        ] : [],
        dailyDate: typeof raw?.dailyDate === 'string' ? raw.dailyDate : '',
        dailyCounts: raw?.dailyCounts && typeof raw.dailyCounts === 'object' ? {
            ...raw.dailyCounts
        } : {},
        dailyExhausted: Array.isArray(raw?.dailyExhausted) ? [
            ...raw.dailyExhausted
        ] : []
    };
}
function cloneKeyState(state) {
    return {
        workingModels: [
            ...state.workingModels
        ],
        noQuotaModels: [
            ...state.noQuotaModels
        ],
        dailyDate: state.dailyDate,
        dailyCounts: {
            ...state.dailyCounts
        },
        dailyExhausted: [
            ...state.dailyExhausted
        ]
    };
}
function cloneStore(store) {
    var keys = {};
    for (var ref of Object.entries(store.keys)){
        var _ref = _sliced_to_array(ref, 2), fp = _ref[0], state = _ref[1];
        keys[fp] = cloneKeyState(state);
    }
    return {
        v: 2,
        keys
    };
}
var cachedRawQuota;
var cachedParsedQuota;
function readQuotaStore() {
    try {
        var raw = unbound.storage.getBucket().get(QUOTA_STATE_KEY, '');
        if (!raw) {
            cachedRawQuota = '';
            cachedParsedQuota = undefined;
            return {
                v: 2,
                keys: {}
            };
        }
        if (raw === cachedRawQuota && cachedParsedQuota) {
            return cloneStore(cachedParsedQuota);
        }
        var parsed = JSON.parse(raw);
        var normalized = {
            v: 2,
            keys: {}
        };
        if (parsed.v === 2 && parsed.keys && typeof parsed.keys === 'object') {
            for (var ref of Object.entries(parsed.keys)){
                var _ref = _sliced_to_array(ref, 2), fp = _ref[0], entry = _ref[1];
                if (fp && entry && typeof entry === 'object') {
                    normalized.keys[fp] = normalizeKeyState(entry);
                }
            }
        } else if (typeof parsed.keyFingerprint === 'string' && parsed.keyFingerprint) {
            // Seamless migration from v1 single-key format.
            normalized.keys[parsed.keyFingerprint] = normalizeKeyState(parsed);
        }
        cachedRawQuota = raw;
        cachedParsedQuota = normalized;
        return cloneStore(normalized);
    } catch (unused) {
        return {
            v: 2,
            keys: {}
        };
    }
}
function writeQuotaStore(store) {
    try {
        var entries = Object.entries(store.keys);
        if (entries.length > MAX_STORED_KEYS) {
            store.keys = Object.fromEntries(entries.slice(-MAX_STORED_KEYS));
        }
        var serialized = JSON.stringify(store);
        unbound.storage.getBucket().set(QUOTA_STATE_KEY, serialized);
        cachedRawQuota = serialized;
        cachedParsedQuota = cloneStore(store);
    } catch (unused) {
    // Ignore storage write failures.
    }
}
function ensureStoreKeyEntry(store, apiKey) {
    var fp = getKeyFingerprint(apiKey);
    if (!fp) return null;
    var today = getPacificDayKey();
    var entry = store.keys[fp];
    if (!entry) {
        entry = createEmptyKeyState(today);
        store.keys[fp] = entry;
    } else if (entry.dailyDate !== today) {
        entry.dailyDate = today;
        entry.dailyCounts = {};
        entry.dailyExhausted = [];
    }
    return {
        fp,
        entry
    };
}
function getPersistedNoQuotaModels(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    if (!fp) return [];
    var entry = readQuotaStore().keys[fp];
    return entry ? [
        ...entry.noQuotaModels
    ] : [];
}
function persistModelOutcome(apiKey, modelId, outcome) {
    var store = readQuotaStore();
    var target = ensureStoreKeyEntry(store, apiKey);
    var normalized = modelId.trim().replace(/^models\//, '');
    if (!target || !normalized) return;
    var working = new Set(target.entry.workingModels);
    var noQuota = new Set(target.entry.noQuotaModels);
    {
        noQuota.add(normalized);
        working.delete(normalized);
    }
    target.entry.workingModels = [
        ...working
    ];
    target.entry.noQuotaModels = [
        ...noQuota
    ];
    writeQuotaStore(store);
}
function recordModelSuccess(apiKey, modelId) {
    var store = readQuotaStore();
    var target = ensureStoreKeyEntry(store, apiKey);
    var normalized = modelId.trim().replace(/^models\//, '');
    if (!target || !normalized) return;
    var working = new Set(target.entry.workingModels);
    var noQuota = new Set(target.entry.noQuotaModels);
    working.add(normalized);
    noQuota.delete(normalized);
    target.entry.workingModels = [
        ...working
    ];
    target.entry.noQuotaModels = [
        ...noQuota
    ];
    target.entry.dailyCounts[normalized] = (target.entry.dailyCounts[normalized] ?? 0) + 1;
    writeQuotaStore(store);
}
function markModelDailyExhausted(apiKey, modelId) {
    var store = readQuotaStore();
    var target = ensureStoreKeyEntry(store, apiKey);
    var normalized = modelId.trim().replace(/^models\//, '');
    if (!target || !normalized) return;
    var exhausted = new Set(target.entry.dailyExhausted);
    exhausted.add(normalized);
    target.entry.dailyExhausted = [
        ...exhausted
    ];
    writeQuotaStore(store);
}
function getDailyUsageSnapshot(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    var today = getPacificDayKey();
    if (!fp) return {
        counts: {},
        exhausted: new Set(),
        totalToday: 0
    };
    var entry = readQuotaStore().keys[fp];
    if (!entry || entry.dailyDate !== today) {
        return {
            counts: {},
            exhausted: new Set(),
            totalToday: 0
        };
    }
    var totalToday = Object.values(entry.dailyCounts).reduce((sum, n)=>sum + n, 0);
    return {
        counts: {
            ...entry.dailyCounts
        },
        exhausted: new Set(entry.dailyExhausted),
        totalToday
    };
}
function getQuotaOverview(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    var today = getPacificDayKey();
    if (!fp) {
        return {
            workingSet: new Set(),
            noQuotaSet: new Set(),
            dailyUsage: {
                counts: {},
                exhausted: new Set(),
                totalToday: 0
            }
        };
    }
    var entry = readQuotaStore().keys[fp];
    if (!entry) {
        return {
            workingSet: new Set(),
            noQuotaSet: new Set(),
            dailyUsage: {
                counts: {},
                exhausted: new Set(),
                totalToday: 0
            }
        };
    }
    var isToday = entry.dailyDate === today;
    var counts = isToday ? {
        ...entry.dailyCounts
    } : {};
    var exhausted = isToday ? new Set(entry.dailyExhausted) : new Set();
    var totalToday = isToday ? Object.values(counts).reduce((sum, n)=>sum + n, 0) : 0;
    return {
        workingSet: new Set(entry.workingModels),
        noQuotaSet: new Set(entry.noQuotaModels),
        dailyUsage: {
            counts,
            exhausted,
            totalToday
        }
    };
}
function getAggregatedQuotaOverview(apiKeys) {
    var _loop = function(id4) {
        if (perKeyNoQuota.every((set)=>set.has(id4))) {
            noQuotaSet.add(id4);
        }
    }, _loop1 = function(id5) {
        var eligibleKeys = perKeyNoQuota.map((nq, idx)=>({
                nq,
                ex: perKeyExhausted[idx]
            })).filter((k)=>!k.nq.has(id5));
        if (eligibleKeys.length > 0 && eligibleKeys.every((k)=>k.ex.has(id5))) {
            exhaustedSet.add(id5);
        }
    };
    var fps = apiKeys.map((key)=>getKeyFingerprint(key)).filter(Boolean);
    if (fps.length === 0) {
        return {
            workingSet: new Set(),
            noQuotaSet: new Set(),
            dailyUsage: {
                counts: {},
                exhausted: new Set(),
                totalToday: 0
            }
        };
    }
    if (fps.length === 1) {
        return getQuotaOverview(apiKeys[0]);
    }
    var store = readQuotaStore();
    var today = getPacificDayKey();
    var workingSet = new Set();
    var counts = {};
    var totalToday = 0;
    var perKeyNoQuota = [];
    var perKeyExhausted = [];
    var allNoQuotaCandidates = new Set();
    var allExhaustedCandidates = new Set();
    for (var fp of fps){
        var entry = store.keys[fp];
        var noQuota = new Set(entry?.noQuotaModels ?? []);
        var isToday = entry?.dailyDate === today;
        var exhausted = isToday ? new Set(entry?.dailyExhausted ?? []) : new Set();
        perKeyNoQuota.push(noQuota);
        perKeyExhausted.push(exhausted);
        for (var id of entry?.workingModels ?? []){
            workingSet.add(id);
        }
        for (var id1 of noQuota){
            allNoQuotaCandidates.add(id1);
        }
        for (var id2 of exhausted){
            allExhaustedCandidates.add(id2);
        }
        if (isToday && entry?.dailyCounts) {
            for (var ref of Object.entries(entry.dailyCounts)){
                var _ref = _sliced_to_array(ref, 2), id3 = _ref[0], count = _ref[1];
                counts[id3] = (counts[id3] ?? 0) + count;
                totalToday += count;
            }
        }
    }
    // A model has zero quota overall only if EVERY configured key reports limit: 0 for it.
    var noQuotaSet = new Set();
    for (var id4 of allNoQuotaCandidates)_loop(id4);
    // A model is daily-exhausted overall only if every key without limit: 0 has exhausted it today.
    var exhaustedSet = new Set();
    for (var id5 of allExhaustedCandidates)_loop1(id5);
    return {
        workingSet,
        noQuotaSet,
        dailyUsage: {
            counts,
            exhausted: exhaustedSet,
            totalToday
        }
    };
}
function clearDailyExhaustedForKeys(apiKeys) {
    var store = readQuotaStore();
    var mutated = false;
    for (var apiKey of apiKeys){
        var target = ensureStoreKeyEntry(store, apiKey);
        if (target && target.entry.dailyExhausted.length > 0) {
            target.entry.dailyExhausted = [];
            mutated = true;
        }
    }
    if (mutated) {
        writeQuotaStore(store);
    }
}
function clearNoQuotaModelsForKeys(apiKeys) {
    var store = readQuotaStore();
    var mutated = false;
    for (var apiKey of apiKeys){
        var target = ensureStoreKeyEntry(store, apiKey);
        if (target && target.entry.noQuotaModels.length > 0) {
            target.entry.noQuotaModels = [];
            mutated = true;
        }
    }
    if (mutated) {
        writeQuotaStore(store);
    }
}var STATS_KEY = '_translationStats';
var EMPTY_STATS = {
    total: 0,
    cacheHits: 0,
    apiCount: 0,
    totalLatencyMs: 0,
    models: {}
};
var cachedRawStats;
var cachedParsedStats;
function cloneStats(stats) {
    return {
        ...stats,
        models: {
            ...stats.models
        }
    };
}
function readRawStats() {
    var raw = unbound.storage.getBucket().get(STATS_KEY, '');
    if (!raw) {
        cachedRawStats = '';
        cachedParsedStats = undefined;
        return cloneStats(EMPTY_STATS);
    }
    if (raw === cachedRawStats && cachedParsedStats) {
        return cloneStats(cachedParsedStats);
    }
    try {
        var parsed = JSON.parse(raw);
        var normalized = {
            total: typeof parsed.total === 'number' ? parsed.total : 0,
            cacheHits: typeof parsed.cacheHits === 'number' ? parsed.cacheHits : 0,
            apiCount: typeof parsed.apiCount === 'number' ? parsed.apiCount : 0,
            totalLatencyMs: typeof parsed.totalLatencyMs === 'number' ? parsed.totalLatencyMs : 0,
            models: parsed.models && typeof parsed.models === 'object' ? {
                ...parsed.models
            } : {}
        };
        cachedRawStats = raw;
        cachedParsedStats = normalized;
        return cloneStats(normalized);
    } catch (unused) {
        return cloneStats(EMPTY_STATS);
    }
}
function saveRawStats(stats) {
    var serialized = JSON.stringify(stats);
    unbound.storage.getBucket().set(STATS_KEY, serialized);
    cachedRawStats = serialized;
    cachedParsedStats = cloneStats(stats);
}
function getTranslationStats() {
    var raw = readRawStats();
    var avgLatencyMs = raw.apiCount > 0 ? Math.round(raw.totalLatencyMs / raw.apiCount) : 0;
    var topModel = null;
    for (var ref of Object.entries(raw.models)){
        var _ref = _sliced_to_array(ref, 2), name = _ref[0], count = _ref[1];
        if (!topModel || count > topModel.count) {
            topModel = {
                name,
                count
            };
        }
    }
    return {
        ...raw,
        avgLatencyMs,
        topModel
    };
}
function recordTranslationStat(usedModel, latencyMs, cached) {
    try {
        var stats = readRawStats();
        stats.total += 1;
        if (cached) {
            stats.cacheHits += 1;
        } else {
            stats.apiCount += 1;
            stats.totalLatencyMs += Math.max(0, latencyMs);
            stats.models[usedModel] = (stats.models[usedModel] ?? 0) + 1;
        }
        saveRawStats(stats);
    } catch (unused) {
    // Never fail translation if stats persistence errors.
    }
}
function recordBatchTranslationStat(usedModel, latencyMs, translatedCount, cachedCount) {
    if (translatedCount <= 0 && cachedCount <= 0) return;
    try {
        var stats = readRawStats();
        stats.total += Math.max(0, translatedCount) + Math.max(0, cachedCount);
        stats.cacheHits += Math.max(0, cachedCount);
        if (translatedCount > 0 && usedModel) {
            stats.apiCount += 1;
            stats.totalLatencyMs += Math.max(0, latencyMs);
            stats.models[usedModel] = (stats.models[usedModel] ?? 0) + 1;
        }
        saveRawStats(stats);
    } catch (unused) {
    // Never fail translation if stats persistence errors.
    }
}
function resetTranslationStats() {
    saveRawStats({
        ...EMPTY_STATS,
        models: {}
    });
}var DEFAULT_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
var CACHE_TTL_MS = 6 * 60 * 60 * 1000;
var MODELS_KEY = '_cachedModels';
var MODELS_UPDATED_KEY = '_cachedModelsAt';
var PERSISTED_CACHE_KEY = '_translationCache';
var PERSIST_CACHE_DEBOUNCE_MS = 1500;
var MAX_MODEL_PAGES = 10;
var REQUEST_TIMEOUT_MS = 10000;
var NORMAL_TIMEOUT_MS = 30000;
var BATCH_FAST_TIMEOUT_MS = 18000;
var BATCH_NORMAL_TIMEOUT_MS = 35000;
var SPEED_TEST_SAMPLE = 'Hello! Everything works smoothly and fast.';
var RATE_LIMIT_COOLDOWN_MS = 65 * 1000;
var OVERLOADED_COOLDOWN_MS = 60 * 1000;
var ERROR_COOLDOWN_MS = 10 * 60 * 1000;
var TIMEOUT_COOLDOWN_MS = 60 * 1000;
var SCAN_CONCURRENCY = 2;
var thinkingPrefCache = new Map();
var inFlightModelRefresh = null;
var cachedRawModels;
var cachedParsedModels;
var persistedCacheHydrated = false;
var persistCacheTimer;
function getConfiguredApiKeys() {
    return parseApiKeys(settings.apiKey ?? '', settings.extraApiKeys ?? '');
}
function hydratePersistedCache() {
    if (persistedCacheHydrated) return;
    persistedCacheHydrated = true;
    try {
        var raw = unbound.storage.getBucket().get(PERSISTED_CACHE_KEY, '');
        if (raw) {
            hydrateTranslationCache(raw);
        }
    } catch (unused) {
    // Ignore storage read failures.
    }
}
function flushTranslationCache() {
    if (persistCacheTimer !== undefined) {
        clearTimeout(persistCacheTimer);
        persistCacheTimer = undefined;
    }
    if (!persistedCacheHydrated) return;
    try {
        unbound.storage.getBucket().set(PERSISTED_CACHE_KEY, exportTranslationCache());
    } catch (unused) {
    // Ignore storage write failures.
    }
}
function schedulePersistCache() {
    if (persistCacheTimer !== undefined) {
        clearTimeout(persistCacheTimer);
    }
    persistCacheTimer = setTimeout(()=>{
        persistCacheTimer = undefined;
        flushTranslationCache();
    }, PERSIST_CACHE_DEBOUNCE_MS);
}
function getCacheSize() {
    hydratePersistedCache();
    return getCacheSize$1();
}
function clearTranslationCache() {
    persistedCacheHydrated = true;
    if (persistCacheTimer !== undefined) {
        clearTimeout(persistCacheTimer);
        persistCacheTimer = undefined;
    }
    clearTranslationCache$1();
    try {
        unbound.storage.getBucket().set(PERSISTED_CACHE_KEY, '');
    } catch (unused) {
    // Ignore storage write failures.
    }
}
function createAbortError() {
    var error = new Error('Aborted');
    error.name = 'AbortError';
    return error;
}
function isExternalAbortError(error, signal) {
    if (signal?.aborted) return true;
    return isAbortError(error);
}
function resolveThinkingConfigForModel(shortId) {
    if (!settings.fastMode) return undefined;
    var pref = thinkingPrefCache.get(shortId);
    if (pref === 'none') return undefined;
    if (pref === 'budget0') return {
        thinkingBudget: 0
    };
    if (pref === 'levelMinimal') return {
        thinkingLevel: 'MINIMAL'
    };
    return buildThinkingConfig(shortId);
}
function getAlternativeThinkingConfig(shortId, current) {
    if (!current) return null;
    if ('thinkingBudget' in current) {
        return {
            pref: 'levelMinimal',
            config: {
                thinkingLevel: 'MINIMAL'
            }
        };
    }
    if ('thinkingLevel' in current) {
        return {
            pref: 'budget0',
            config: {
                thinkingBudget: 0
            }
        };
    }
    return {
        pref: 'none'
    };
}
class FatalApiError extends Error {
    constructor(message){
        super(message);
        this.name = 'FatalApiError';
    }
}
var SAFETY_BLOCK_REASONS = new Set([
    'SAFETY',
    'PROHIBITED_CONTENT',
    'BLOCKLIST',
    'SPII',
    'RECITATION'
]);
function extractSafetyBlockReason(data) {
    var promptBlock = data.promptFeedback?.blockReason;
    if (promptBlock && promptBlock !== 'BLOCK_REASON_UNSPECIFIED') {
        return promptBlock;
    }
    var finishReason = data.candidates?.[0]?.finishReason;
    if (finishReason && SAFETY_BLOCK_REASONS.has(finishReason)) {
        return finishReason;
    }
    return null;
}
function pickActiveTopModel(models, disabledSet, noQuotaSet, dailyExhausted) {
    var now = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : Date.now(), preferredModel = arguments.length > 5 ? arguments[5] : void 0, keyFingerprints = arguments.length > 6 ? arguments[6] : void 0;
    var ordered = applyPreferredModel(models, preferredModel);
    var active = ordered.filter((model)=>!disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId));
    if (!active.length) return undefined;
    var ready = active.find((model)=>!dailyExhausted.has(model.shortId) && getMinModelCooldownSeconds(model.shortId, keyFingerprints, now) === 0);
    if (ready) return ready;
    return [
        ...active
    ].sort((a, b)=>getMinModelCooldownUntil(a.shortId, keyFingerprints) - getMinModelCooldownUntil(b.shortId, keyFingerprints))[0];
}
function makeKeyCooldownKey(keyFp) {
    return `__key__:${keyFp}`;
}
function getBucket$1() {
    return unbound.storage.getBucket();
}
function getApiBase() {
    var custom = (settings.apiBaseUrl ?? '').trim().replace(/\/+$/, '');
    return custom || DEFAULT_API_BASE;
}
function getCachedModels() {
    var raw = getBucket$1().get(MODELS_KEY, '[]');
    if (raw === cachedRawModels && cachedParsedModels) {
        return [
            ...cachedParsedModels
        ];
    }
    try {
        var parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
            cachedRawModels = raw;
            cachedParsedModels = [];
            return [];
        }
        var valid = parsed.filter((item)=>typeof item === 'object' && item !== null && typeof item.shortId === 'string' && typeof item.name === 'string');
        var ranked = rankModels(valid.map((item)=>({
                name: item.name,
                shortId: item.shortId,
                displayName: item.displayName || item.shortId
            })));
        cachedRawModels = raw;
        cachedParsedModels = ranked;
        return [
            ...ranked
        ];
    } catch (unused) {
        return [];
    }
}
function saveCachedModels(models) {
    var bucket = getBucket$1();
    var serialized = JSON.stringify(models);
    bucket.set(MODELS_KEY, serialized);
    bucket.set(MODELS_UPDATED_KEY, Date.now());
    cachedRawModels = serialized;
    cachedParsedModels = [
        ...models
    ];
}
function normalizeApiKeysInput(rawApiKeyOrKeys) {
    return typeof rawApiKeyOrKeys === 'string' ? parseApiKeys(rawApiKeyOrKeys) : rawApiKeyOrKeys.map((k)=>cleanApiKey(k)).filter(Boolean);
}
function resetTemporaryCooldowns(rawApiKeyOrKeys) {
    var apiKeys = normalizeApiKeysInput(rawApiKeyOrKeys);
    resetAllCooldowns();
    if (apiKeys.length) {
        clearDailyExhaustedForKeys(apiKeys);
    }
}
async function readApiError(res) {
    var raw = (await res.text()).trim();
    var message = '';
    var status = '';
    var reason = '';
    var details;
    if (raw) {
        try {
            var parsed = JSON.parse(raw);
            message = parsed.error?.message?.trim() ?? '';
            status = parsed.error?.status?.trim() ?? '';
            details = parsed.error?.details;
            reason = details?.find((d)=>typeof d.reason === 'string')?.reason ?? '';
        } catch (unused) {
            message = raw.slice(0, 140);
        }
    }
    var tag = reason || status;
    var prefix = tag ? `HTTP ${res.status} ${tag}` : `HTTP ${res.status}`;
    var detail = message ? `${prefix}: ${message}` : prefix;
    var lowered = detail.toLowerCase();
    var retryAfterMs = extractRetryAfterMs(details, message);
    var isNoQuota = (res.status === 429 || status === 'RESOURCE_EXHAUSTED') && /\blimit:\s*0\b/i.test(message);
    var isDailyLimit = !isNoQuota && (res.status === 429 || status === 'RESOURCE_EXHAUSTED') && (/per\s*day|requests_per_day|perday|daily/i.test(message) || retryAfterMs !== undefined && retryAfterMs >= 30 * 60 * 1000);
    var isOverloaded = res.status === 502 || res.status === 503 || res.status === 504 || status === 'UNAVAILABLE' || /high demand|overloaded|temporarily unavailable/i.test(message);
    var isLocationBlocked = lowered.includes('user location is not supported');
    var keyFatal = !isLocationBlocked && (res.status === 401 || res.status === 403 || lowered.includes('api_key_invalid') || lowered.includes('api key not valid') || lowered.includes('permission_denied'));
    var fatal = isLocationBlocked || keyFatal;
    return {
        detail,
        rawMessage: message,
        fatal,
        keyFatal,
        isNoQuota,
        isDailyLimit,
        isOverloaded,
        retryAfterMs
    };
}
async function fetchWithTimeout(url, init, timeoutMs, externalSignal) {
    if (externalSignal?.aborted) {
        throw createAbortError();
    }
    if (typeof AbortController === 'undefined') {
        return fetch(url, init);
    }
    var controller = new AbortController();
    var onExternalAbort = ()=>controller.abort();
    externalSignal?.addEventListener('abort', onExternalAbort, {
        once: true
    });
    var timer = setTimeout(()=>controller.abort(), timeoutMs);
    try {
        return await fetch(url, {
            ...init,
            signal: controller.signal
        });
    } finally{
        clearTimeout(timer);
        externalSignal?.removeEventListener('abort', onExternalAbort);
    }
}
function isAbortError(error) {
    return error instanceof Error && (error.name === 'AbortError' || error.message.toLowerCase().includes('abort'));
}
function isThinkingConfigError(detail) {
    var lowered = detail.toLowerCase();
    return lowered.includes('thinking') && (lowered.includes('budget') || lowered.includes('level') || lowered.includes('config') || lowered.includes('not supported') || lowered.includes('invalid'));
}
function isGenerationConfigFallbackError(detail) {
    if (isThinkingConfigError(detail)) return true;
    var lowered = detail.toLowerCase();
    return lowered.includes('responsemimetype') || lowered.includes('response_mime_type') || lowered.includes('json mode') || lowered.includes('mime');
}
async function fetchRawModelsWithKey(apiBase, apiKey, signal) {
    var rawModels = [];
    var pageToken;
    for(var page = 0; page < MAX_MODEL_PAGES; page++){
        if (signal?.aborted) throw createAbortError();
        var query = pageToken ? `pageSize=200&pageToken=${encodeURIComponent(pageToken)}` : 'pageSize=200';
        var res = await fetchWithTimeout(`${apiBase}/models?${query}`, {
            headers: {
                'x-goog-api-key': apiKey
            }
        }, 15000, signal);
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
    return rawModels;
}
async function fetchAndFilterModels(rawApiKeyOrKeys, options) {
    var apiKeys = normalizeApiKeysInput(rawApiKeyOrKeys);
    if (!apiKeys.length) {
        throw new Error('Gemini API Key is not set in plugin settings.');
    }
    var apiBase = getApiBase();
    var lastError;
    for (var apiKey of apiKeys){
        if (options?.signal?.aborted) throw createAbortError();
        try {
            var rawModels = await fetchRawModelsWithKey(apiBase, apiKey, options?.signal);
            var ranked = filterRawGeminiModels(rawModels);
            if (options?.resetCooldowns) {
                resetAllCooldowns();
                clearDailyExhaustedForKeys(apiKeys);
            }
            saveCachedModels(ranked);
            return ranked;
        } catch (error) {
            if (options?.signal?.aborted) throw createAbortError();
            lastError = error;
        }
    }
    throw lastError instanceof Error ? lastError : new Error('Failed to fetch models');
}
async function getAvailableModelAttempts(apiKeys, signal) {
    var pool = getCachedModels();
    var updatedAt = getBucket$1().get(MODELS_UPDATED_KEY, 0);
    var stale = Date.now() - updatedAt > CACHE_TTL_MS;
    if (!pool.length) {
        pool = await fetchAndFilterModels(apiKeys, {
            signal
        });
    } else if (settings.autoRefreshModels && stale && !inFlightModelRefresh) {
        inFlightModelRefresh = fetchAndFilterModels(apiKeys).catch(()=>[]).finally(()=>{
            inFlightModelRefresh = null;
        });
    }
    if (!pool.length) {
        throw new Error('No suitable Gemini models left after filtering.');
    }
    var orderedPool = applyPreferredModel(pool, settings.preferredModel);
    var disabledSet = new Set(settings.disabledModels ?? []);
    var notDisabled = orderedPool.filter((model)=>!disabledSet.has(model.shortId));
    if (!notDisabled.length) {
        throw new Error(messages.ALL_MODELS_DISABLED);
    }
    var now = Date.now();
    var untilMidnightMs = getMsUntilPacificMidnight();
    var keyStates = apiKeys.map((apiKey)=>{
        var keyFp = getKeyFingerprint(apiKey);
        var noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
        var dailyExhausted = getDailyUsageSnapshot(apiKey).exhausted;
        // Hydrate daily exhausted cooldowns until Pacific midnight if not already set.
        if (dailyExhausted.size > 0) {
            for (var id of dailyExhausted){
                var scopedKey = makeScopedCooldownKey(id, keyFp);
                if (!isModelOnCooldown(scopedKey, now)) {
                    setModelCooldown(scopedKey, untilMidnightMs, now);
                }
            }
        }
        return {
            apiKey,
            keyFp,
            noQuotaSet
        };
    });
    var activeKeyStates = keyStates.filter((param)=>{
        var keyFp = param.keyFp;
        return !isModelOnCooldown(makeKeyCooldownKey(keyFp), now);
    });
    var candidateKeys = activeKeyStates.length > 0 ? activeKeyStates : keyStates;
    if (activeKeyStates.length === 0) {
        for (var ref of keyStates){
            var keyFp = ref.keyFp;
            clearModelCooldown(makeKeyCooldownKey(keyFp));
        }
    }
    // Priority order: preferred model > Flash-latest > Flash > Flash-Lite > Pro > Gemma.
    // Across each model, rotate through all eligible API keys before downgrading to a lower-tier model.
    var eligible = [];
    var ready = [];
    for (var model of notDisabled){
        for (var ref1 of candidateKeys){
            var apiKey = ref1.apiKey, keyFp1 = ref1.keyFp, noQuotaSet = ref1.noQuotaSet;
            if (noQuotaSet.has(model.shortId)) continue;
            var cooldownKey = makeScopedCooldownKey(model.shortId, keyFp1);
            var attempt = {
                model,
                apiKey,
                keyFp: keyFp1,
                cooldownKey
            };
            eligible.push(attempt);
            if (!isModelOnCooldown(cooldownKey, now)) {
                ready.push(attempt);
            }
        }
    }
    if (!eligible.length) {
        throw new Error(messages.ALL_MODELS_NO_QUOTA);
    }
    if (!ready.length) {
        var earliest = [
            ...eligible
        ].sort((a, b)=>getModelCooldownUntil(a.cooldownKey) - getModelCooldownUntil(b.cooldownKey))[0];
        clearModelCooldown(earliest.cooldownKey);
        return [
            earliest
        ];
    }
    return ready;
}
async function requestGenerateContent(apiBase, apiKey, shortId, prompt, options) {
    var generationConfig = {
        temperature: 0.2
    };
    if (options?.thinkingConfig) {
        generationConfig.thinkingConfig = options.thinkingConfig;
    }
    if (options?.responseMimeType) {
        generationConfig.responseMimeType = options.responseMimeType;
    }
    var timeoutMs = options?.timeoutMs ?? (settings.fastMode ? REQUEST_TIMEOUT_MS : NORMAL_TIMEOUT_MS);
    return fetchWithTimeout(`${apiBase}/models/${encodeURIComponent(shortId)}:generateContent`, {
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
    }, timeoutMs, options?.signal);
}
function extractResponseText(data) {
    var parts = data.candidates?.[0]?.content?.parts ?? [];
    return parts.filter((part)=>!part.thought).map((part)=>part.text ?? '').join('').trim();
}
function applyQuotaErrorState(apiKey, shortId, cooldownKey, err) {
    if (err.isNoQuota) {
        persistModelOutcome(apiKey, shortId);
        return;
    }
    if (err.isDailyLimit) {
        markModelDailyExhausted(apiKey, shortId);
        setModelCooldown(cooldownKey, err.retryAfterMs ?? getMsUntilPacificMidnight());
        return;
    }
    if (err.isOverloaded) {
        setModelCooldown(cooldownKey, Math.max(45000, err.retryAfterMs ?? OVERLOADED_COOLDOWN_MS));
        return;
    }
    setModelCooldown(cooldownKey, Math.max(15000, err.retryAfterMs ?? RATE_LIMIT_COOLDOWN_MS));
}
async function callModelForText(params) {
    var apiBase = params.apiBase, apiKey = params.apiKey, shortId = params.shortId, cooldownKey = params.cooldownKey, prompt = params.prompt, responseMimeType = params.responseMimeType, timeoutMs = params.timeoutMs, signal = params.signal, allowKeyFallback = params.allowKeyFallback;
    var thinkingConfig = resolveThinkingConfigForModel(shortId);
    var res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
        thinkingConfig,
        responseMimeType,
        timeoutMs,
        signal
    });
    if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
        var err = await readApiError(res);
        applyQuotaErrorState(apiKey, shortId, cooldownKey, err);
        return {
            ok: false,
            error: `${shortId}: ${err.detail}`
        };
    }
    if (!res.ok) {
        var err1 = await readApiError(res);
        // If thinkingConfig format (thinkingBudget vs thinkingLevel) was rejected, switch to the
        // opposite fast format first and cache it so we never fall back to slow default thinking.
        if (res.status === 400 && thinkingConfig && isThinkingConfigError(err1.detail)) {
            var alt = getAlternativeThinkingConfig(shortId, thinkingConfig);
            if (alt?.config) {
                res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
                    thinkingConfig: alt.config,
                    responseMimeType,
                    timeoutMs,
                    signal
                });
                if (res.ok) {
                    thinkingPrefCache.set(shortId, alt.pref);
                } else if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
                    var retryErr = await readApiError(res);
                    applyQuotaErrorState(apiKey, shortId, cooldownKey, retryErr);
                    return {
                        ok: false,
                        error: `${shortId}: ${retryErr.detail}`
                    };
                } else {
                    err1 = await readApiError(res);
                }
            }
        }
        var shouldRetryPlain = !res.ok && res.status === 400 && (responseMimeType ? isGenerationConfigFallbackError(err1.detail) : Boolean(thinkingConfig) && isThinkingConfigError(err1.detail));
        if (shouldRetryPlain) {
            if (thinkingConfig && isThinkingConfigError(err1.detail)) {
                thinkingPrefCache.set(shortId, 'none');
            }
            res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
                timeoutMs,
                signal
            });
            if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
                var retryErr1 = await readApiError(res);
                applyQuotaErrorState(apiKey, shortId, cooldownKey, retryErr1);
                return {
                    ok: false,
                    error: `${shortId}: ${retryErr1.detail}`
                };
            }
            if (!res.ok) {
                err1 = await readApiError(res);
            }
        }
        if (!res.ok) {
            if (err1.keyFatal && allowKeyFallback) {
                return {
                    ok: false,
                    error: `${shortId}: ${err1.detail}`,
                    keyFatal: true
                };
            }
            if (err1.fatal) {
                throw new FatalApiError(err1.detail);
            }
            setModelCooldown(cooldownKey, ERROR_COOLDOWN_MS);
            return {
                ok: false,
                error: `${shortId}: ${err1.detail}`
            };
        }
    }
    var data = await res.json();
    var text = extractResponseText(data);
    if (!text) {
        var blockReason = extractSafetyBlockReason(data);
        if (blockReason) {
            throw new FatalApiError(`Blocked by Gemini safety filter (${blockReason})`);
        }
        var finishReason = data.candidates?.[0]?.finishReason;
        return {
            ok: false,
            error: finishReason ? `${shortId}: empty response (${finishReason})` : `${shortId}: empty response`
        };
    }
    recordModelSuccess(apiKey, shortId);
    return {
        ok: true,
        text
    };
}
function buildProbeGenerationConfig(thinkingConfig) {
    if (!thinkingConfig) {
        return {
            maxOutputTokens: 16,
            temperature: 0
        };
    }
    var budget = typeof thinkingConfig.thinkingBudget === 'number' ? thinkingConfig.thinkingBudget : 0;
    var maxOutputTokens = budget > 0 ? budget + 16 : 'thinkingLevel' in thinkingConfig ? 64 : 16;
    return {
        maxOutputTokens,
        temperature: 0,
        thinkingConfig
    };
}
async function testModel(rawApiKey, shortId, signal) {
    var apiKey = cleanApiKey(rawApiKey);
    var keyFp = getKeyFingerprint(apiKey);
    var cooldownKey = makeScopedCooldownKey(shortId, keyFp);
    var apiBase = getApiBase();
    var endpoint = `${apiBase}/models/${encodeURIComponent(shortId)}:generateContent`;
    var sendProbe = (thinkingConfig)=>fetchWithTimeout(endpoint, {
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
                                text: 'OK'
                            }
                        ]
                    }
                ],
                generationConfig: buildProbeGenerationConfig(thinkingConfig)
            })
        }, 12000, signal);
    try {
        if (signal?.aborted) {
            return {
                status: 'error',
                message: 'Aborted'
            };
        }
        var thinkingConfig = resolveThinkingConfigForModel(shortId);
        var res = await sendProbe(thinkingConfig);
        var err;
        if (!res.ok && res.status === 400 && thinkingConfig) {
            err = await readApiError(res);
            if (isThinkingConfigError(err.detail)) {
                var alt = getAlternativeThinkingConfig(shortId, thinkingConfig);
                if (alt?.config) {
                    res = await sendProbe(alt.config);
                    err = undefined;
                    if (res.ok) {
                        thinkingPrefCache.set(shortId, alt.pref);
                    } else if (res.status === 400) {
                        err = await readApiError(res);
                    }
                }
                if (!res.ok && res.status === 400 && err && isThinkingConfigError(err.detail)) {
                    thinkingPrefCache.set(shortId, 'none');
                    res = await sendProbe(undefined);
                    err = undefined;
                }
            }
        }
        if (res.ok) {
            clearModelCooldown(cooldownKey);
            recordModelSuccess(apiKey, shortId);
            return {
                status: 'ok',
                message: 'OK'
            };
        }
        var finalErr = err ?? await readApiError(res);
        if (finalErr.isNoQuota) {
            persistModelOutcome(apiKey, shortId, 'no_quota');
            return {
                status: 'no_quota',
                message: finalErr.detail
            };
        }
        if (res.status === 429 || finalErr.isOverloaded) {
            applyQuotaErrorState(apiKey, shortId, cooldownKey, finalErr);
            return {
                status: 'rate_limited',
                message: finalErr.detail
            };
        }
        setModelCooldown(cooldownKey, ERROR_COOLDOWN_MS);
        return {
            status: 'error',
            message: finalErr.detail
        };
    } catch (error) {
        return {
            status: 'error',
            message: error instanceof Error ? error.message : String(error)
        };
    }
}
async function scanWorkingModels(rawApiKeyOrKeys, models, onProgress, isCancelled, signal) {
    var apiKeys = normalizeApiKeysInput(rawApiKeyOrKeys);
    if (!apiKeys.length || !models.length) {
        return {
            done: 0,
            total: 0,
            ok: 0
        };
    }
    clearNoQuotaModelsForKeys(apiKeys);
    resetAllCooldowns();
    clearDailyExhaustedForKeys(apiKeys);
    var nextIndex = 0;
    var done = 0;
    var ok = 0;
    var total = models.length;
    var stopped = ()=>Boolean(signal?.aborted || isCancelled?.());
    onProgress?.({
        done: 0,
        total,
        ok: 0
    });
    var worker = async ()=>{
        while(nextIndex < total && !stopped()){
            var target = models[nextIndex++];
            var anyKeyOk = false;
            for (var apiKey of apiKeys){
                if (stopped()) return;
                var res = await testModel(apiKey, target.shortId, signal);
                if (stopped()) return;
                if (res.status === 'ok') anyKeyOk = true;
            }
            if (anyKeyOk) ok += 1;
            done += 1;
            onProgress?.({
                done,
                total,
                ok
            });
        }
    };
    var workers = Math.min(SCAN_CONCURRENCY, total);
    await Promise.all(Array.from({
        length: workers
    }, ()=>worker()));
    return {
        done,
        total,
        ok
    };
}
function resolveTargetLang(text, options) {
    var explicit = options?.targetLang?.trim();
    if (explicit) return explicit;
    var primary = (settings.targetLang ?? '').trim() || 'Russian';
    if (!options?.disableTwoWay && settings.smartTwoWay) {
        var secondary = (settings.secondaryLang ?? '').trim() || 'English';
        if (secondary.toLowerCase() !== primary.toLowerCase() && isAlreadyInTargetScript(text, primary)) {
            return secondary;
        }
    }
    return primary;
}
async function translateWithAutoQuota(text, options) {
    if (options?.signal?.aborted) {
        throw createAbortError();
    }
    hydratePersistedCache();
    var apiKeys = getConfiguredApiKeys();
    if (!apiKeys.length) {
        throw new Error('Gemini API Key is not set in plugin settings.');
    }
    var protectedText = protectDiscordTokens(text);
    if (!protectedText.hasTranslatable) {
        throw new Error(messages.NOTHING_TO_TRANSLATE);
    }
    var customPrompt = options?.customPromptOverride ?? settings.customPrompt ?? '';
    var targetLang = resolveTargetLang(text, options);
    var glossaryBlock = buildGlossaryRules(settings.glossary ?? '', text);
    var _buildSingleTranslationPrompt = buildSingleTranslationPrompt({
        customPrompt,
        targetLang,
        masked: protectedText.masked,
        hasPlaceholders: protectedText.tokens.length > 0,
        glossaryBlock,
        contextLines: options?.contextLines,
        replyContext: options?.replyContext,
        mode: options?.mode
    }), prompt = _buildSingleTranslationPrompt.prompt, contextBlock = _buildSingleTranslationPrompt.contextBlock;
    var cacheKey = buildTranslationCacheKey(targetLang, customPrompt, glossaryBlock, contextBlock, text);
    if (!options?.bypassCache) {
        var cached = getCachedTranslation(cacheKey);
        if (cached) {
            if (!options?.skipStats) {
                recordTranslationStat(cached.usedModel, 0, true);
            }
            return {
                ...cached,
                latencyMs: 0,
                cached: true
            };
        }
    }
    var apiBase = getApiBase();
    var attempts = await getAvailableModelAttempts(apiKeys, options?.signal);
    var startedAt = Date.now();
    var failedKeys = new Set();
    var allowKeyFallback = apiKeys.length > 1;
    var lastError = 'Translation failed';
    var networkFailures = 0;
    for (var attempt of attempts){
        if (options?.signal?.aborted) {
            throw createAbortError();
        }
        if (failedKeys.has(attempt.keyFp)) continue;
        try {
            var call = await callModelForText({
                apiBase,
                apiKey: attempt.apiKey,
                shortId: attempt.model.shortId,
                cooldownKey: attempt.cooldownKey,
                prompt,
                signal: options?.signal,
                allowKeyFallback
            });
            if (!call.ok) {
                if (call.keyFatal) {
                    failedKeys.add(attempt.keyFp);
                    setModelCooldown(makeKeyCooldownKey(attempt.keyFp), ERROR_COOLDOWN_MS);
                }
                lastError = call.error;
                continue;
            }
            var translated = restoreDiscordTokens(call.text, protectedText.tokens);
            var latencyMs = Math.max(1, Date.now() - startedAt);
            var entry = {
                translated,
                usedModel: attempt.model.shortId,
                targetLang
            };
            setCachedTranslation(cacheKey, entry);
            schedulePersistCache();
            if (!options?.skipStats) {
                recordTranslationStat(attempt.model.shortId, latencyMs, false);
            }
            return {
                ...entry,
                latencyMs,
                cached: false
            };
        } catch (error) {
            if (options?.signal?.aborted) {
                throw createAbortError();
            }
            if (error instanceof FatalApiError) {
                throw error;
            }
            if (isAbortError(error)) {
                setModelCooldown(attempt.cooldownKey, TIMEOUT_COOLDOWN_MS);
                lastError = `${attempt.model.shortId}: timeout`;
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
async function runSpeedTest(signal) {
    return translateWithAutoQuota(SPEED_TEST_SAMPLE, {
        bypassCache: true,
        disableTwoWay: true,
        skipStats: true,
        signal
    });
}
async function translateBatchWithAutoQuota(items, options) {
    if (options?.signal?.aborted) {
        throw createAbortError();
    }
    hydratePersistedCache();
    var apiKeys = getConfiguredApiKeys();
    if (!apiKeys.length) {
        throw new Error('Gemini API Key is not set in plugin settings.');
    }
    var customPrompt = settings.customPrompt ?? '';
    var rawGlossary = settings.glossary ?? '';
    var targetLang = options?.targetLang?.trim() || (settings.targetLang ?? '').trim() || 'Russian';
    var translations = new Map();
    var cachedChunk = new Map();
    var uncached = [];
    var cachedCount = 0;
    for (var item of items){
        var protectedText = protectDiscordTokens(item.text);
        if (!protectedText.hasTranslatable) continue;
        var itemGlossary = buildGlossaryRules(rawGlossary, item.text);
        var cacheKey = buildTranslationCacheKey(targetLang, customPrompt, itemGlossary, '', item.text);
        var cached = getCachedTranslation(cacheKey);
        if (cached) {
            var res = {
                ...cached,
                latencyMs: 0,
                cached: true
            };
            translations.set(item.id, res);
            cachedChunk.set(item.id, res);
            cachedCount += 1;
            continue;
        }
        uncached.push({
            id: item.id,
            text: item.text,
            cacheKey,
            masked: protectedText.masked,
            tokens: protectedText.tokens
        });
    }
    if (cachedChunk.size > 0) {
        options?.onChunkTranslated?.(cachedChunk);
        recordBatchTranslationStat('', 0, 0, cachedCount);
    }
    if (!uncached.length) {
        return {
            translations
        };
    }
    var apiBase = getApiBase();
    var timeoutMs = settings.fastMode ? BATCH_FAST_TIMEOUT_MS : BATCH_NORMAL_TIMEOUT_MS;
    var allowKeyFallback = apiKeys.length > 1;
    var pendingChunks = chunkBatchItems(uncached).map((items)=>({
            items,
            isRetry: false
        }));
    var lastUsedModel;
    while(pendingChunks.length > 0){
        if (options?.signal?.aborted) {
            throw createAbortError();
        }
        var current = pendingChunks.shift();
        if (!current) break;
        var chunk = current.items, isRetry = current.isRetry;
        var prompt = buildBatchTranslationPrompt({
            customPrompt,
            targetLang,
            chunk,
            rawGlossary
        });
        var attempts = void 0;
        try {
            attempts = await getAvailableModelAttempts(apiKeys, options?.signal);
        } catch (error) {
            if (options?.signal?.aborted) {
                throw createAbortError();
            }
            if (isRetry && translations.size > 0 && !(error instanceof FatalApiError)) {
                logger.warn(`Partial batch retry skipped ${chunk.length} item(s): ${error instanceof Error ? error.message : String(error)}`);
                continue;
            }
            throw error;
        }
        var startedAt = Date.now();
        var failedKeys = new Set();
        var lastError = 'Batch translation failed';
        var networkFailures = 0;
        var attemptIndex = 0;
        var chunkDone = false;
        for (var attempt of attempts){
            if (options?.signal?.aborted) {
                throw createAbortError();
            }
            if (failedKeys.has(attempt.keyFp)) continue;
            try {
                options?.onModelAttempt?.(attempt.model.shortId, attemptIndex);
                attemptIndex += 1;
                var call = await callModelForText({
                    apiBase,
                    apiKey: attempt.apiKey,
                    shortId: attempt.model.shortId,
                    cooldownKey: attempt.cooldownKey,
                    prompt,
                    responseMimeType: 'application/json',
                    timeoutMs,
                    signal: options?.signal,
                    allowKeyFallback
                });
                if (!call.ok) {
                    if (call.keyFatal) {
                        failedKeys.add(attempt.keyFp);
                        setModelCooldown(makeKeyCooldownKey(attempt.keyFp), ERROR_COOLDOWN_MS);
                    }
                    lastError = call.error;
                    continue;
                }
                var parsed = parseBatchJson(call.text);
                if (!parsed) {
                    lastError = `${attempt.model.shortId}: invalid batch JSON`;
                    continue;
                }
                var latencyMs = Math.max(1, Date.now() - startedAt);
                var _collectBatchMatches = collectBatchMatches(chunk, parsed), matched = _collectBatchMatches.matched, missing = _collectBatchMatches.missing;
                var chunkMap = new Map();
                for (var ref of matched){
                    var item1 = ref.item, rawTranslated = ref.rawTranslated;
                    var translated = restoreDiscordTokens(rawTranslated, item1.tokens);
                    var entry = {
                        translated,
                        usedModel: attempt.model.shortId,
                        targetLang
                    };
                    setCachedTranslation(item1.cacheKey, entry);
                    var result = {
                        ...entry,
                        latencyMs,
                        cached: false
                    };
                    translations.set(item1.id, result);
                    chunkMap.set(item1.id, result);
                }
                if (chunkMap.size === 0) {
                    lastError = `${attempt.model.shortId}: batch JSON missing expected keys`;
                    continue;
                }
                schedulePersistCache();
                lastUsedModel = attempt.model.shortId;
                recordBatchTranslationStat(attempt.model.shortId, latencyMs, chunkMap.size, 0);
                options?.onChunkTranslated?.(chunkMap);
                if (!isRetry && missing.length > 0) {
                    pendingChunks.unshift({
                        items: missing,
                        isRetry: true
                    });
                }
                chunkDone = true;
                break;
            } catch (error) {
                if (options?.signal?.aborted) {
                    throw createAbortError();
                }
                if (error instanceof FatalApiError) {
                    throw error;
                }
                if (isAbortError(error)) {
                    setModelCooldown(attempt.cooldownKey, TIMEOUT_COOLDOWN_MS);
                    lastError = `${attempt.model.shortId}: timeout`;
                    continue;
                }
                lastError = error instanceof Error ? error.message : String(error);
                networkFailures += 1;
                if (networkFailures >= 2) {
                    if (isRetry && translations.size > 0) {
                        break;
                    }
                    throw new Error(`Network error: ${lastError}`);
                }
            }
        }
        if (!chunkDone) {
            if (isRetry && translations.size > 0) {
                logger.warn(`Partial batch retry skipped ${chunk.length} item(s): ${lastError}`);
                continue;
            }
            throw new Error(`Batch translation failed. Last error: ${lastError}`);
        }
    }
    return {
        translations,
        usedModel: lastUsedModel
    };
}var resolved = false;
var hapticsModule;
function getHaptics() {
    if (resolved) return hapticsModule;
    resolved = true;
    try {
        var modules = ReactNative.NativeModules;
        if (!modules) return undefined;
        hapticsModule = modules.DCDHapticFeedback ?? modules.HapticFeedback ?? modules.RNReactNativeHapticFeedback ?? modules.RNHapticFeedback;
    } catch (unused) {
        hapticsModule = undefined;
    }
    return hapticsModule;
}
function hapticLight() {
    if (settings.animationsEnabled === false) return;
    try {
        var mod = getHaptics();
        if (typeof mod?.selection === 'function') {
            mod.selection();
        } else if (typeof mod?.impact === 'function') {
            mod.impact('light');
        } else if (typeof mod?.triggerHaptic === 'function') {
            mod.triggerHaptic('selection');
        } else if (typeof mod?.trigger === 'function') {
            mod.trigger('selection');
        }
    } catch (unused) {
    // Haptics are strictly optional.
    }
}
function hapticSuccess() {
    if (settings.animationsEnabled === false) return;
    try {
        var mod = getHaptics();
        if (typeof mod?.notification === 'function') {
            mod.notification('success');
        } else if (typeof mod?.impact === 'function') {
            mod.impact('light');
        } else if (typeof mod?.triggerHaptic === 'function') {
            mod.triggerHaptic('notificationSuccess');
        } else if (typeof mod?.trigger === 'function') {
            mod.trigger('notificationSuccess');
        }
    } catch (unused) {
    // Haptics are strictly optional.
    }
}
function hapticError() {
    if (settings.animationsEnabled === false) return;
    try {
        var mod = getHaptics();
        if (typeof mod?.notification === 'function') {
            mod.notification('error');
        } else if (typeof mod?.impact === 'function') {
            mod.impact('medium');
        } else if (typeof mod?.triggerHaptic === 'function') {
            mod.triggerHaptic('notificationError');
        } else if (typeof mod?.trigger === 'function') {
            mod.trigger('notificationError');
        }
    } catch (unused) {
    // Haptics are strictly optional.
    }
}var MARKDOWN_SENSITIVE_RE = /[*`]|^(?:>|#{1,3}\s|[-+]\s|\d+\.\s)/;
var PENDING_GLYPHS = [
    '✦',
    '✧',
    '✦'
];
var PENDING_DOTS = [
    '.',
    '..',
    '...'
];
function formatInlinePending(original, label) {
    var frameIndex = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 0;
    var cleaned = label.trim().replace(RegExp("^[⏳✦✧✨\\s]+", "u"), '').replace(/[.…]+$/, '').trim();
    var idx = Math.abs(Math.floor(frameIndex)) % PENDING_GLYPHS.length;
    var glyph = PENDING_GLYPHS[idx];
    var dots = PENDING_DOTS[idx];
    var text = cleaned ? `${glyph} ${cleaned}${dots}` : `${glyph}${dots}`;
    return `${original}\n-# *${text}*`;
}
function buildModelFooterTag(params) {
    var base = `✦ ${params.usedModel} → ${params.targetLang}`;
    if (params.cached) {
        return `${base} • ⚡`;
    }
    if (typeof params.latencyMs === 'number' && params.latencyMs > 0) {
        return `${base} • ${(params.latencyMs / 1000).toFixed(1)}s`;
    }
    return base;
}
function formatInlineTranslation(param) {
    var original = param.original, translated = param.translated, usedModel = param.usedModel, targetLang = param.targetLang, inlineStyle = param.inlineStyle, showModelTag = param.showModelTag, latencyMs = param.latencyMs, cached = param.cached;
    var tag = showModelTag ? buildModelFooterTag({
        usedModel,
        targetLang,
        latencyMs,
        cached
    }) : '';
    if (inlineStyle === 'replace') {
        var cleaned = translated.trim();
        if (!cleaned) return original;
        return tag ? `${cleaned}\n-# ${tag}` : cleaned;
    }
    var rawLines = translated.split('\n');
    var formattedLines = [];
    var inCodeBlock = false;
    var lastLineWasCode = false;
    for (var rawLine of rawLines){
        var trimmed = rawLine.trim();
        if (trimmed.startsWith('```')) {
            var isSingleLineFence = !inCodeBlock && trimmed.slice(3).includes('```');
            formattedLines.push(rawLine);
            lastLineWasCode = true;
            if (!isSingleLineFence) {
                inCodeBlock = !inCodeBlock;
            }
            continue;
        }
        if (inCodeBlock) {
            formattedLines.push(rawLine);
            lastLineWasCode = true;
            continue;
        }
        if (!trimmed) continue;
        // Preserve inline markdown/lists/quotes cleanly inside Discord subtext instead of breaking *...*.
        formattedLines.push(MARKDOWN_SENSITIVE_RE.test(trimmed) ? `-# ${trimmed}` : `-# *${trimmed}*`);
        lastLineWasCode = false;
    }
    if (!formattedLines.length) {
        return tag ? `${original}\n-# ${tag}` : original;
    }
    if (tag) {
        if (lastLineWasCode) {
            formattedLines.push(`-# ${tag}`);
        } else {
            formattedLines[formattedLines.length - 1] += ` ${tag}`;
        }
    }
    return `${original}\n${formattedLines.join('\n')}`;
}var REDRAW_TIMEOUT_MS = 1000;
var MAX_INLINE_TRANSLATIONS = 400;
var PENDING_FRAME_INTERVAL_MS = 550;
var MAX_PENDING_ANIM_MS = 20000;
function getMessageStore() {
    try {
        return unbound.flux.getStore('Message');
    } catch (unused) {
        return undefined;
    }
}
var translations = new Map();
var lastTranslatedOriginals = new Map();
var pendingRenders = new Set();
var internalRedrawCounts = new Map();
var active = false;
var onRendersHandled;
var pendingAnimTimer;
var pendingFrame = 0;
function isInternalRedraw(messageId) {
    return (internalRedrawCounts.get(messageId) ?? 0) > 0;
}
function rememberLastTranslatedOriginal(messageId, original) {
    if (lastTranslatedOriginals.has(messageId)) {
        lastTranslatedOriginals.delete(messageId);
    } else if (lastTranslatedOriginals.size >= MAX_INLINE_TRANSLATIONS) {
        var oldestId = lastTranslatedOriginals.keys().next().value;
        if (oldestId !== undefined) {
            lastTranslatedOriginals.delete(oldestId);
        }
    }
    lastTranslatedOriginals.set(messageId, original);
}
function getLastTranslatedOriginal(messageId) {
    return lastTranslatedOriginals.get(messageId);
}
function clearLastTranslatedOriginal(messageId) {
    lastTranslatedOriginals.delete(messageId);
}
function hasAnyPending() {
    for (var entry of translations.values()){
        if (entry.pending) return true;
    }
    return false;
}
function stopPendingAnimation() {
    if (pendingAnimTimer !== undefined) {
        clearInterval(pendingAnimTimer);
        pendingAnimTimer = undefined;
    }
}
function syncPendingAnimation() {
    if (!active || settings.animationsEnabled === false || !hasAnyPending()) {
        stopPendingAnimation();
        return;
    }
    if (pendingAnimTimer !== undefined) return;
    pendingAnimTimer = setInterval(()=>{
        if (!active || settings.animationsEnabled === false) {
            stopPendingAnimation();
            return;
        }
        pendingFrame = (pendingFrame + 1) % 3;
        var now = Date.now();
        var anyPending = false;
        for (var ref of translations.entries()){
            var _ref = _sliced_to_array(ref, 2), messageId = _ref[0], entry = _ref[1];
            if (!entry.pending || !entry.pendingLabel) continue;
            if (entry.pendingSince && now - entry.pendingSince > MAX_PENDING_ANIM_MS) continue;
            anyPending = true;
            entry.shown = formatInlinePending(entry.original, entry.pendingLabel, pendingFrame);
            void redraw(entry.channelId, messageId);
        }
        if (!anyPending) {
            stopPendingAnimation();
        }
    }, PENDING_FRAME_INTERVAL_MS);
}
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
    var message = getMessageStore()?.getMessage?.(channelId, messageId);
    if (!message) return Promise.resolve();
    pendingRenders.add(messageId);
    internalRedrawCounts.set(messageId, (internalRedrawCounts.get(messageId) ?? 0) + 1);
    var clearInternalFlag = ()=>{
        var next = (internalRedrawCounts.get(messageId) ?? 1) - 1;
        if (next <= 0) {
            internalRedrawCounts.delete(messageId);
        } else {
            internalRedrawCounts.set(messageId, next);
        }
    };
    try {
        return Promise.resolve(unbound.flux.dispatch({
            type: 'MESSAGE_UPDATE',
            message: {
                id: messageId,
                channel_id: channelId,
                content: message.content,
                author: message.author
            }
        })).finally(clearInternalFlag);
    } catch (unused) {
        pendingRenders.delete(messageId);
        clearInternalFlag();
        return Promise.resolve();
    }
}
function setTranslation(messageId, entry) {
    if (translations.has(messageId)) {
        translations.delete(messageId);
    } else if (translations.size >= MAX_INLINE_TRANSLATIONS) {
        var oldestId = translations.keys().next().value;
        if (oldestId !== undefined) {
            translations.delete(oldestId);
        }
    }
    translations.set(messageId, entry);
    rememberLastTranslatedOriginal(messageId, entry.original);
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
    return formatInlineTranslation({
        original,
        translated: result.translated,
        usedModel: result.usedModel,
        targetLang: result.targetLang,
        inlineStyle: settings.inlineStyle === 'replace' ? 'replace' : 'below',
        showModelTag: Boolean(settings.showModelTag),
        latencyMs: result.latencyMs,
        cached: result.cached
    });
}
function refreshInlineFormatting() {
    if (!active || !translations.size) return;
    for (var ref of translations.entries()){
        var _ref = _sliced_to_array(ref, 2), messageId = _ref[0], entry = _ref[1];
        if (entry.pending || !entry.result) continue;
        var nextShown = formatInline(entry.original, entry.result);
        if (nextShown !== entry.shown) {
            entry.shown = nextShown;
            void redraw(entry.channelId, messageId);
        }
    }
}
function showInlinePending(channelId, messageId, original, label) {
    var initialFrame = settings.animationsEnabled === false ? 2 : pendingFrame;
    setTranslation(messageId, {
        channelId,
        original,
        shown: formatInlinePending(original, label, initialFrame),
        pending: true,
        pendingLabel: label,
        pendingSince: Date.now()
    });
    void redraw(channelId, messageId);
    syncPendingAnimation();
}
function clearInlinePending(messageId) {
    var item = translations.get(messageId);
    if (!item?.pending) return;
    translations.delete(messageId);
    void redraw(item.channelId, messageId);
    syncPendingAnimation();
}
function showInline(channelId, messageId, original, result) {
    setTranslation(messageId, {
        channelId,
        original,
        shown: formatInline(original, result),
        result,
        pending: false
    });
    void redraw(channelId, messageId);
    syncPendingAnimation();
}
function hideInline(messageId) {
    var item = translations.get(messageId);
    lastTranslatedOriginals.delete(messageId);
    if (!item) return;
    translations.delete(messageId);
    void redraw(item.channelId, messageId);
    syncPendingAnimation();
}
function redrawOriginalText() {
    stopPendingAnimation();
    if (!active) return Promise.resolve();
    active = false;
    var shown = [
        ...translations
    ];
    translations.clear();
    lastTranslatedOriginals.clear();
    return Promise.allSettled(shown.map((param)=>{
        var _param = _sliced_to_array(param, 2), messageId = _param[0], channelId = _param[1].channelId;
        return redraw(channelId, messageId);
    })).then(rendersHandled).then(()=>{
        pendingRenders.clear();
        internalRedrawCounts.clear();
    });
}var BATCH_TOAST_ID = 'gemini-chat-batch';
var MAX_CONCURRENT = 2;
var MAX_QUEUE = 10;
var MAX_ATTEMPTED_CACHE = 1000;
var RENDER_WAVE_SIZE = 4;
var RENDER_WAVE_DELAY_MS = 25;
var PROGRESS_TICK_MS = 400;
var unsubscribes = [];
var channelSelectTimer;
var startupTimer;
var progressTimer;
var activeBatchToast;
var activeBatchChannelId;
var activeBatchForced = false;
var activeBatchAbortController;
var activeCount = 0;
var batchRunning = false;
var runGeneration = 0;
var batchGeneration = 0;
var queue = [];
var batchQueue = [];
var inFlight = new Set();
var activeQueueAborts = new Map();
var attemptedHistory = new Set();
var editedContentSeen = new Map();
var waveTimers = new Set();
var deferredTimers = new Set();
function scheduleDeferred(fn) {
    var generation = runGeneration;
    var timer = setTimeout(()=>{
        deferredTimers.delete(timer);
        if (generation !== runGeneration) return;
        fn();
    }, 0);
    deferredTimers.add(timer);
}
function getBatchLimit() {
    var parsed = Number.parseInt(settings.autoTranslateBatchSize ?? '20', 10);
    if (!Number.isFinite(parsed)) return 20;
    return Math.min(30, Math.max(10, parsed));
}
function compareSnowflake(a, b) {
    if (a.length !== b.length) return a.length - b.length;
    if (a < b) return -1;
    if (a > b) return 1;
    return 0;
}
function rememberAttempted(key) {
    if (attemptedHistory.size >= MAX_ATTEMPTED_CACHE) {
        var oldest = attemptedHistory.values().next().value;
        if (oldest !== undefined) {
            attemptedHistory.delete(oldest);
        }
    }
    attemptedHistory.add(key);
}
function rememberEditedContent(messageId, content) {
    if (editedContentSeen.has(messageId)) {
        editedContentSeen.delete(messageId);
    } else if (editedContentSeen.size >= MAX_ATTEMPTED_CACHE) {
        var oldest = editedContentSeen.keys().next().value;
        if (oldest !== undefined) {
            editedContentSeen.delete(oldest);
        }
    }
    editedContentSeen.set(messageId, content);
}
function readStoredMessage(channelId, messageId) {
    try {
        var store = unbound.flux.getStore('Message');
        return store?.getMessage?.(channelId, messageId);
    } catch (unused) {
        return undefined;
    }
}
function readChannelMessages(channelId) {
    try {
        var store = unbound.flux.getStore('Message');
        return toMessageArray(store?.getMessages?.(channelId));
    } catch (unused) {
        return [];
    }
}
function getCurrentUserId() {
    try {
        return unbound.flux.getStore('User').getCurrentUser()?.id;
    } catch (unused) {
        return undefined;
    }
}
function isChannelAutoTranslated(channelId) {
    return (settings.autoTranslateChannels ?? []).includes(channelId);
}
function cancelQueuedMessage(messageId) {
    var activeEntry = activeQueueAborts.get(messageId);
    if (activeEntry) {
        activeQueueAborts.delete(messageId);
        activeEntry.controller?.abort();
    }
    for(var i = queue.length - 1; i >= 0; i--){
        if (queue[i].messageId === messageId) {
            queue.splice(i, 1);
        }
    }
    inFlight.delete(messageId);
}
function purgeChannelQueues(channelId) {
    for(var i = queue.length - 1; i >= 0; i--){
        if (!channelId || queue[i].channelId === channelId) {
            inFlight.delete(queue[i].messageId);
            queue.splice(i, 1);
        }
    }
    for (var ref of activeQueueAborts.entries()){
        var _ref = _sliced_to_array(ref, 2), messageId = _ref[0], entry = _ref[1];
        if (!channelId || entry.channelId === channelId) {
            activeQueueAborts.delete(messageId);
            entry.controller?.abort();
        }
    }
    for(var i1 = batchQueue.length - 1; i1 >= 0; i1--){
        if (!channelId || batchQueue[i1].channelId === channelId) {
            for (var item of batchQueue[i1].items){
                inFlight.delete(item.id);
            }
            batchQueue.splice(i1, 1);
        }
    }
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
    if (!enabled) {
        if (activeBatchChannelId === channelId && !activeBatchForced) {
            cancelActiveBatch(channelId, false);
        } else {
            purgeChannelQueues(channelId);
        }
    }
    return enabled;
}
function disableAllAutoTranslateChannels() {
    settings.autoTranslateChannels = [];
    if (activeBatchChannelId && !activeBatchForced) {
        cancelActiveBatch(activeBatchChannelId, false);
    } else {
        stopProgressIndicator(true);
    }
    purgeChannelQueues();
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
function cancelActiveBatch(channelId) {
    var withHaptic = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : true;
    batchGeneration += 1;
    if (withHaptic) {
        hapticLight();
    }
    activeBatchAbortController?.abort();
    activeBatchAbortController = undefined;
    for (var timer of waveTimers){
        clearTimeout(timer);
    }
    waveTimers.clear();
    stopProgressIndicator(true);
    purgeChannelQueues(channelId);
}
function isBatchStillAllowed(channelId, force) {
    return Boolean(force) || isChannelAutoTranslated(channelId);
}
function applyChunkStaggered(channelId, originals, chunk, generation, currentBatchGen, force) {
    var entries = [
        ...chunk.entries()
    ];
    if (!entries.length) return;
    var offset = 0;
    var step = ()=>{
        if (generation !== runGeneration || currentBatchGen !== batchGeneration || !isInlineAvailable() || !isBatchStillAllowed(channelId, force)) {
            return;
        }
        var slice = entries.slice(offset, offset + RENDER_WAVE_SIZE);
        for (var ref of slice){
            var _ref = _sliced_to_array(ref, 2), messageId = _ref[0], result = _ref[1];
            var original = originals.get(messageId);
            if (original === undefined) continue;
            var stored = readStoredMessage(channelId, messageId);
            if (stored && typeof stored.content === 'string' && stored.content !== original) {
                continue;
            }
            showInline(channelId, messageId, original, result);
        }
        offset += RENDER_WAVE_SIZE;
        if (offset < entries.length) {
            var timer = setTimeout(()=>{
                waveTimers.delete(timer);
                step();
            }, RENDER_WAVE_DELAY_MS);
            waveTimers.add(timer);
        }
    };
    step();
}
function filterEligibleBatchItems(rawMessages, targetLang, limit) {
    var force = arguments.length > 3 && arguments[3] !== void 0 ? arguments[3] : false;
    var currentUserId = getCurrentUserId();
    var deduped = new Map();
    for (var msg of rawMessages){
        if (msg?.id && !deduped.has(msg.id)) {
            deduped.set(msg.id, msg);
        }
    }
    var sorted = [
        ...deduped.values()
    ].sort((a, b)=>compareSnowflake(a.id ?? '', b.id ?? ''));
    var pickedNewestFirst = [];
    for(var i = sorted.length - 1; i >= 0 && pickedNewestFirst.length < limit; i--){
        var msg1 = sorted[i];
        var id = msg1.id;
        var rawContent = msg1.content ?? '';
        var content = rawContent.trim();
        if (!id || !content) continue;
        if (isShownInline(id) || inFlight.has(id)) continue;
        var attemptKey = `${targetLang}:${id}`;
        if (!force && attemptedHistory.has(attemptKey)) continue;
        if (settings.skipBotMessages && msg1.author?.bot) continue;
        if (!force && currentUserId && msg1.author?.id === currentUserId) continue;
        if (!hasTranslatableText(content) || isAlreadyInTargetScript(content, targetLang)) {
            if (!force) rememberAttempted(attemptKey);
            continue;
        }
        pickedNewestFirst.push({
            id,
            text: content,
            rawContent
        });
    }
    return pickedNewestFirst.reverse();
}
function stopProgressIndicator(closeToast) {
    if (progressTimer) {
        clearInterval(progressTimer);
        progressTimer = undefined;
    }
    if (closeToast && activeBatchToast) {
        activeBatchToast.close();
        activeBatchToast = undefined;
    }
}
function drainBatchQueue() {
    if (batchRunning || !batchQueue.length) return;
    var job = batchQueue.shift();
    if (!job) return;
    if (!isInlineAvailable() || !isBatchStillAllowed(job.channelId, job.force)) {
        for (var item of job.items){
            inFlight.delete(item.id);
        }
        drainBatchQueue();
        return;
    }
    var generation = runGeneration;
    var currentBatchGen = batchGeneration;
    var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
    var totalCount = job.items.length;
    var originals = new Map(job.items.map((item)=>[
            item.id,
            item.rawContent
        ]));
    var startedAt = Date.now();
    var abortController = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
    var completedCount = 0;
    var visualProgress = 0.08;
    batchRunning = true;
    activeBatchChannelId = job.channelId;
    activeBatchForced = Boolean(job.force);
    activeBatchAbortController = abortController;
    stopProgressIndicator(false);
    var toast = unbound.toasts.show({
        id: BATCH_TOAST_ID,
        icon: settings.animationsEnabled === false ? 'LanguageIcon' : ToastSparkleIcon,
        title: format('AUTO_TRANSLATE_PROGRESS_TITLE', {
            done: 0,
            total: totalCount
        }),
        content: messages.AUTO_TRANSLATE_PICKING_MODEL,
        progress: visualProgress,
        buttons: [
            {
                content: messages.AUTO_TRANSLATE_STOP_BTN,
                variant: 'secondary',
                onPress: ()=>cancelActiveBatch(job.channelId)
            }
        ]
    });
    activeBatchToast = toast;
    progressTimer = setInterval(()=>{
        if (generation !== runGeneration || currentBatchGen !== batchGeneration || !isBatchStillAllowed(job.channelId, job.force)) {
            stopProgressIndicator(true);
            return;
        }
        var ceiling = completedCount > 0 ? Math.min(0.95, (completedCount + 0.85) / totalCount) : 0.85;
        if (visualProgress < ceiling) {
            visualProgress = Math.min(ceiling, visualProgress + 0.045);
            toast.update({
                progress: visualProgress
            });
        }
    }, PROGRESS_TICK_MS);
    void translateBatchWithAutoQuota(job.items, {
        targetLang,
        signal: abortController?.signal,
        onModelAttempt: (modelShortId, attemptIndex)=>{
            if (generation !== runGeneration || currentBatchGen !== batchGeneration || activeBatchToast !== toast || !isBatchStillAllowed(job.channelId, job.force)) {
                return;
            }
            toast.update({
                content: attemptIndex === 0 ? format('AUTO_TRANSLATE_USING_MODEL', {
                    model: modelShortId
                }) : format('AUTO_TRANSLATE_RETRY_MODEL', {
                    model: modelShortId
                })
            });
        },
        onChunkTranslated: (chunk)=>{
            if (generation !== runGeneration || currentBatchGen !== batchGeneration) return;
            completedCount = Math.min(totalCount, completedCount + chunk.size);
            visualProgress = Math.max(visualProgress, Math.min(0.95, completedCount / totalCount));
            for (var messageId of chunk.keys()){
                rememberAttempted(`${targetLang}:${messageId}`);
            }
            if (activeBatchToast === toast && isBatchStillAllowed(job.channelId, job.force)) {
                toast.update({
                    title: format('AUTO_TRANSLATE_PROGRESS_TITLE', {
                        done: completedCount,
                        total: totalCount
                    }),
                    progress: visualProgress
                });
            }
            applyChunkStaggered(job.channelId, originals, chunk, generation, currentBatchGen, job.force);
        }
    }).then((res)=>{
        if (generation !== runGeneration || currentBatchGen !== batchGeneration) return;
        stopProgressIndicator(false);
        if (activeBatchToast !== toast) return;
        if (!isBatchStillAllowed(job.channelId, job.force)) {
            toast.close();
            return;
        }
        var model = res.usedModel ?? [
            ...res.translations.values()
        ][0]?.usedModel;
        if (res.translations.size > 0 && model) {
            var sec = ((Date.now() - startedAt) / 1000).toFixed(1);
            hapticSuccess();
            toast.update({
                title: format('AUTO_TRANSLATE_BATCH_DONE', {
                    count: res.translations.size,
                    model
                }),
                content: res.usedModel ? format('AUTO_TRANSLATE_BATCH_TIME', {
                    sec
                }) : messages.AUTO_TRANSLATE_FROM_CACHE,
                progress: undefined,
                buttons: undefined,
                duration: res.usedModel ? 2600 : 2000
            });
        } else {
            toast.close();
        }
    }).catch((error)=>{
        if (generation !== runGeneration || currentBatchGen !== batchGeneration || isExternalAbortError(error, abortController?.signal)) {
            return;
        }
        stopProgressIndicator(false);
        hapticError();
        var detail = error instanceof Error ? error.message : String(error);
        logger.warn(`History batch auto-translate failed for ${job.channelId}: ${detail}`);
        if (activeBatchToast !== toast) return;
        if (isBatchStillAllowed(job.channelId, job.force)) {
            toast.update({
                title: messages.TRANSLATE_ERROR,
                content: detail,
                progress: undefined,
                buttons: undefined,
                duration: 4000
            });
        } else {
            toast.close();
        }
    }).finally(()=>{
        var _loop = function(item) {
            if (!activeQueueAborts.has(item.id) && !queue.some((queued)=>queued.messageId === item.id)) {
                inFlight.delete(item.id);
            }
        };
        if (generation !== runGeneration) return;
        stopProgressIndicator(false);
        if (activeBatchToast === toast) {
            activeBatchToast = undefined;
        }
        if (activeBatchAbortController === abortController) {
            activeBatchAbortController = undefined;
        }
        activeBatchChannelId = undefined;
        activeBatchForced = false;
        for (var item of job.items)_loop(item);
        batchRunning = false;
        drainBatchQueue();
    });
}
function translateChannelHistory(channelId, options) {
    var force = Boolean(options?.force);
    if (!channelId || !force && !isChannelAutoTranslated(channelId)) return 0;
    if (!isInlineAvailable() || !getConfiguredApiKeys().length) return 0;
    var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
    var source = options?.rawMessages ?? readChannelMessages(channelId);
    if (!source.length) return 0;
    var resolvedLimit = typeof options?.limit === 'number' && Number.isFinite(options.limit) ? Math.min(30, Math.max(1, Math.floor(options.limit))) : getBatchLimit();
    var items = filterEligibleBatchItems(source, targetLang, resolvedLimit, force);
    if (!items.length) return 0;
    for (var item of items){
        inFlight.add(item.id);
    }
    batchQueue.push({
        channelId,
        items,
        force
    });
    drainBatchQueue();
    return items.length;
}
function drainQueue() {
    var _loop = function() {
        var item = queue.shift();
        if (!item) return "break";
        if (!isInlineAvailable() || !isChannelAutoTranslated(item.channelId)) {
            inFlight.delete(item.messageId);
            return "continue";
        }
        activeCount += 1;
        var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
        var dialogue = getRecentDialogueContext(item.channelId, item.messageId);
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
        var activeEntry = {
            channelId: item.channelId,
            controller
        };
        activeQueueAborts.set(item.messageId, activeEntry);
        showInlinePending(item.channelId, item.messageId, item.rawContent, messages.INLINE_TRANSLATING);
        void translateWithAutoQuota(item.content, {
            targetLang,
            disableTwoWay: true,
            contextLines: dialogue.lines,
            replyContext: dialogue.replyLine,
            mode: 'incoming',
            signal: controller?.signal
        }).then((result)=>{
            if (generation !== runGeneration || controller?.signal.aborted || activeQueueAborts.get(item.messageId) !== activeEntry) {
                return;
            }
            var stored = readStoredMessage(item.channelId, item.messageId);
            if (stored && typeof stored.content === 'string' && stored.content !== item.rawContent) {
                return;
            }
            rememberAttempted(`${targetLang}:${item.messageId}`);
            if (isInlineAvailable() && isChannelAutoTranslated(item.channelId)) {
                showInline(item.channelId, item.messageId, item.rawContent, result);
            } else {
                clearInlinePending(item.messageId);
            }
        }).catch((error)=>{
            if (generation !== runGeneration || controller?.signal.aborted || activeQueueAborts.get(item.messageId) !== activeEntry || isExternalAbortError(error, controller?.signal)) {
                return;
            }
            clearInlinePending(item.messageId);
            logger.warn(`Auto-translate skipped for ${item.messageId}: ${error instanceof Error ? error.message : String(error)}`);
        }).finally(()=>{
            var isCurrent = activeQueueAborts.get(item.messageId) === activeEntry;
            if (isCurrent) {
                activeQueueAborts.delete(item.messageId);
            }
            if (generation !== runGeneration) return;
            activeCount = Math.max(0, activeCount - 1);
            if (isCurrent && !queue.some((queued)=>queued.messageId === item.messageId)) {
                inFlight.delete(item.messageId);
            }
            drainQueue();
        });
    };
    var generation = runGeneration;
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
    if (unsubscribes.length) return;
    var unsubCreate = unbound.flux.onAction('MESSAGE_CREATE', (param)=>{
        var channelId = param.channelId, message = param.message, optimistic = param.optimistic;
        if (optimistic || !channelId || !isChannelAutoTranslated(channelId)) return;
        if (!isInlineAvailable() || !getConfiguredApiKeys().length) return;
        var messageId = message?.id;
        var rawContent = message?.content ?? '';
        var content = rawContent.trim();
        if (!messageId || !content) return;
        if (isShownInline(messageId) || inFlight.has(messageId)) return;
        if (settings.skipBotMessages && message.author?.bot) return;
        var currentUserId = getCurrentUserId();
        if (currentUserId && message.author?.id === currentUserId) return;
        if (!hasTranslatableText(content)) return;
        var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
        if (isAlreadyInTargetScript(content, targetLang)) return;
        // Defer outside active Flux dispatch so showInlinePending -> redraw() never throws.
        scheduleDeferred(()=>{
            if (!isChannelAutoTranslated(channelId) || !isInlineAvailable()) return;
            if (isShownInline(messageId) || inFlight.has(messageId)) return;
            enqueue({
                channelId,
                messageId,
                rawContent,
                content
            });
        });
    });
    var unsubUpdate = unbound.flux.onAction('MESSAGE_UPDATE', (rawAction)=>{
        var action = rawAction;
        var updated = action?.message;
        var messageId = updated?.id;
        var channelId = action?.channelId ?? updated?.channel_id ?? updated?.channelId;
        // Must check synchronously while redraw()'s flux.dispatch is on the call stack.
        if (!messageId || !channelId || isInternalRedraw(messageId)) return;
        if (!isChannelAutoTranslated(channelId)) return;
        if (!isInlineAvailable() || !getConfiguredApiKeys().length) return;
        var actionContent = typeof updated?.content === 'string' ? updated.content : undefined;
        var actionEdited = Boolean(updated?.edited_timestamp || updated?.editedTimestamp);
        var actionAuthor = updated?.author;
        var syncPrevOriginal = getTranslation(messageId)?.original ?? getLastTranslatedOriginal(messageId);
        // Defer so MessageStore finishes updating and redraw() runs outside FluxDispatcher.dispatch().
        scheduleDeferred(()=>{
            if (!isChannelAutoTranslated(channelId) || !isInlineAvailable()) return;
            var stored = readStoredMessage(channelId, messageId);
            var rawContent = typeof stored?.content === 'string' ? stored.content : actionContent ?? '';
            var content = rawContent.trim();
            var author = actionAuthor?.id ? actionAuthor : stored?.author ?? actionAuthor;
            var isEdited = actionEdited || Boolean(stored?.edited_timestamp || stored?.editedTimestamp);
            var prevOriginal = syncPrevOriginal ?? getTranslation(messageId)?.original ?? getLastTranslatedOriginal(messageId);
            if (prevOriginal !== undefined) {
                if (prevOriginal === rawContent) return;
                forgetTranslation(messageId);
                clearLastTranslatedOriginal(messageId);
            } else {
                if (!isEdited) return;
                if (editedContentSeen.get(messageId) === rawContent) return;
            }
            rememberEditedContent(messageId, rawContent);
            cancelQueuedMessage(messageId);
            if (!content) return;
            if (settings.skipBotMessages && author?.bot) return;
            var currentUserId = getCurrentUserId();
            if (currentUserId && author?.id === currentUserId) return;
            if (!hasTranslatableText(content)) return;
            var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
            attemptedHistory.delete(`${targetLang}:${messageId}`);
            if (isAlreadyInTargetScript(content, targetLang)) return;
            enqueue({
                channelId,
                messageId,
                rawContent,
                content
            });
        });
    });
    var unsubDelete = unbound.flux.onAction('MESSAGE_DELETE', (param)=>{
        var id = param.id;
        if (!id) return;
        cancelQueuedMessage(id);
        forgetTranslation(id);
        clearLastTranslatedOriginal(id);
        editedContentSeen.delete(id);
    });
    var unsubSelect = unbound.flux.onAction('CHANNEL_SELECT', (param)=>{
        var channelId = param.channelId;
        if (channelSelectTimer) {
            clearTimeout(channelSelectTimer);
            channelSelectTimer = undefined;
        }
        if (!channelId || !settings.autoTranslateHistory || !isChannelAutoTranslated(channelId)) {
            return;
        }
        channelSelectTimer = setTimeout(()=>{
            channelSelectTimer = undefined;
            translateChannelHistory(channelId);
        }, 180);
    });
    var unsubLoad = unbound.flux.onAction('LOAD_MESSAGES_SUCCESS', (rawAction)=>{
        var action = rawAction;
        var channelId = action.channelId;
        if (!channelId || !isChannelAutoTranslated(channelId)) return;
        var isScrollChunk = Boolean(action.isBefore || action.isAfter);
        if (isScrollChunk) {
            if (!settings.autoTranslateOnScroll) return;
        } else if (!settings.autoTranslateHistory) {
            return;
        }
        var chunkMessages = Array.isArray(action.messages) ? action.messages : undefined;
        scheduleDeferred(()=>{
            translateChannelHistory(channelId, {
                rawMessages: chunkMessages
            });
        });
    });
    unsubscribes = [
        unsubCreate,
        unsubUpdate,
        unsubDelete,
        unsubSelect,
        unsubLoad
    ];
    startupTimer = setTimeout(()=>{
        startupTimer = undefined;
        if (!settings.autoTranslateHistory) return;
        var activeChannel = getCurrentChannelId();
        if (activeChannel && isChannelAutoTranslated(activeChannel)) {
            translateChannelHistory(activeChannel);
        }
    }, 1200);
}
function stopAutoTranslate() {
    runGeneration += 1;
    batchGeneration += 1;
    activeBatchAbortController?.abort();
    activeBatchAbortController = undefined;
    for (var entry of activeQueueAborts.values()){
        entry.controller?.abort();
    }
    activeQueueAborts.clear();
    for (var unsub of unsubscribes){
        unsub();
    }
    unsubscribes = [];
    if (channelSelectTimer) {
        clearTimeout(channelSelectTimer);
        channelSelectTimer = undefined;
    }
    if (startupTimer) {
        clearTimeout(startupTimer);
        startupTimer = undefined;
    }
    for (var timer of waveTimers){
        clearTimeout(timer);
    }
    waveTimers.clear();
    for (var timer1 of deferredTimers){
        clearTimeout(timer1);
    }
    deferredTimers.clear();
    stopProgressIndicator(true);
    activeBatchChannelId = undefined;
    activeBatchForced = false;
    activeCount = 0;
    queue.length = 0;
    batchQueue.length = 0;
    inFlight.clear();
    attemptedHistory.clear();
    editedContentSeen.clear();
    batchRunning = false;
}var id = "ayanami.gemini-translate";
var version = "1.11.1";
var manifest = {
	id: id,
	version: version};function compareSemver(a, b) {
    var parse = (version)=>version.trim().replace(/^v/i, '').split('-')[0].split('.').map((part)=>Number.parseInt(part, 10) || 0);
    var left = parse(a);
    var right = parse(b);
    var length = Math.max(left.length, right.length, 3);
    for(var i = 0; i < length; i++){
        var diff = (left[i] ?? 0) - (right[i] ?? 0);
        if (diff !== 0) return diff;
    }
    return 0;
}var DIST_BASE_URL = 'https://raw.githubusercontent.com/ayanamisuicide/23/dist';
var MANIFEST_URL = `${DIST_BASE_URL}/manifest.json`;
var DIST_COMMIT_API_URL = 'https://api.github.com/repos/ayanamisuicide/23/commits/dist';
var COMMIT_SHA_RE = /^[0-9a-f]{40}$/i;
var FALLBACK_ID = manifest.id;
var FALLBACK_VERSION = manifest.version;
var LAST_CHECK_KEY = '_lastUpdateCheckAt';
var REMOTE_VERSION_KEY = '_remoteVersion';
var MIN_AUTO_CHECK_GAP_MS = 15000;
var START_DELAY_MS = 3000;
var FETCH_TIMEOUT_MS = 10000;
var autoUpdateTimer;
var updateGeneration = 0;
var inFlightApply = null;
function getBucket() {
    return unbound.storage.getBucket();
}
function getAddonId() {
    return typeof addon !== 'undefined' && addon?.id ? addon.id : FALLBACK_ID;
}
function getCurrentVersion() {
    var runtimeVersion = typeof addon !== 'undefined' && addon?.version ? addon.version.trim() : '';
    if (runtimeVersion && compareSemver(runtimeVersion, FALLBACK_VERSION) > 0) {
        return runtimeVersion;
    }
    return FALLBACK_VERSION;
}
async function fetchNoCache(url, extraHeaders) {
    var separator = url.includes('?') ? '&' : '?';
    var target = `${url}${separator}t=${Date.now()}`;
    var init = {
        headers: {
            'Cache-Control': 'no-cache',
            ...extraHeaders
        }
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
async function resolveDistBaseUrl() {
    try {
        var res = await fetchNoCache(DIST_COMMIT_API_URL, {
            Accept: 'application/vnd.github.sha'
        });
        if (res.ok) {
            var sha = (await res.text()).trim();
            if (COMMIT_SHA_RE.test(sha)) {
                return `https://raw.githubusercontent.com/ayanamisuicide/23/${sha}`;
            }
        }
    } catch (unused) {
    // Fall back to branch URL below if GitHub API is rate-limited or unreachable.
    }
    return DIST_BASE_URL;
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
    var baseUrl = await resolveDistBaseUrl();
    var res = await fetchNoCache(`${baseUrl}/manifest.json`);
    if (!res.ok && baseUrl !== DIST_BASE_URL) {
        baseUrl = DIST_BASE_URL;
        res = await fetchNoCache(MANIFEST_URL);
    }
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
        remoteManifest,
        baseUrl
    };
}
async function applyRemoteUpdate(remoteManifest, baseUrl) {
    var addonId = getAddonId();
    var targetVersion = (remoteManifest.version ?? '').trim();
    // 1. Try Unbound's native plugin updater first (persists to disk & reloads cleanly).
    try {
        var nativeUpdated = await unbound.plugins.update(addonId);
        var runningVersion = unbound.plugins.get(addonId)?.version ?? '';
        if (nativeUpdated && (!targetVersion || !runningVersion || compareSemver(runningVersion, targetVersion) >= 0)) {
            return true;
        }
    } catch (unused) {
    // Fall through to direct install from manifest URL.
    }
    // 2. Try reinstalling directly from the canonical dist manifest URL (persists to disk).
    try {
        var installed = await unbound.plugins.install(MANIFEST_URL);
        var runningVersion1 = installed?.version ?? unbound.plugins.get(addonId)?.version ?? '';
        if (runningVersion1 && targetVersion && compareSemver(runningVersion1, targetVersion) >= 0) {
            return true;
        }
    } catch (unused) {
    // Fall through to live bundle reload from the exact commit SHA (zero CDN cache).
    }
    // 3. Fallback: fetch the exact commit bundle and hot-reload in place immediately.
    var mainFile = (remoteManifest.main ?? 'index.js').replace(/^\/+/, '');
    var bundleRes = await fetchNoCache(`${baseUrl}/${mainFile}`);
    if (!bundleRes.ok && baseUrl !== DIST_BASE_URL) {
        bundleRes = await fetchNoCache(`${DIST_BASE_URL}/${mainFile}`);
    }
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
async function checkAndApplyUpdate(options) {
    if (inFlightApply) {
        return inFlightApply;
    }
    var run = (async ()=>{
        var checked = await checkForUpdate();
        if (!checked.hasUpdate || options?.shouldApply && !options.shouldApply()) {
            return {
                updated: false,
                info: checked
            };
        }
        await applyRemoteUpdate(checked.remoteManifest, checked.baseUrl);
        return {
            updated: true,
            info: checked
        };
    })();
    inFlightApply = run;
    try {
        return await run;
    } finally{
        if (inFlightApply === run) {
            inFlightApply = null;
        }
    }
}
function cancelAutoUpdate() {
    updateGeneration += 1;
    if (autoUpdateTimer !== undefined) {
        clearTimeout(autoUpdateTimer);
        autoUpdateTimer = undefined;
    }
}
function scheduleAutoUpdate() {
    cancelAutoUpdate();
    if (!settings.autoUpdate) return;
    var generation = updateGeneration;
    autoUpdateTimer = setTimeout(()=>{
        autoUpdateTimer = undefined;
        if (generation !== updateGeneration || !settings.autoUpdate) return;
        var bucket = getBucket();
        var lastCheck = bucket.get(LAST_CHECK_KEY, 0);
        var cached = getCachedUpdateInfo();
        // Always check on every Discord launch; only guard rapid disable/re-enable loops.
        if (!cached?.hasUpdate && Date.now() - lastCheck < MIN_AUTO_CHECK_GAP_MS) {
            return;
        }
        void checkAndApplyUpdate({
            shouldApply: ()=>generation === updateGeneration && Boolean(settings.autoUpdate)
        }).then((param)=>{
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
var SHEET_LANGUAGES = [
    {
        value: 'Russian',
        label: 'RU'
    },
    {
        value: 'English',
        label: 'EN'
    },
    {
        value: 'Ukrainian',
        label: 'UK'
    },
    {
        value: 'German',
        label: 'DE'
    },
    {
        value: 'Spanish',
        label: 'ES'
    },
    {
        value: 'Japanese',
        label: 'JP'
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
        case 'gemma':
            return messages.TIER_GEMMA;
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
}var DISCORD_MAX_MESSAGE_LENGTH = 2000;
var DISCORD_NITRO_MESSAGE_LENGTH = 4000;
function getDiscordMaxMessageLength() {
    try {
        var user = unbound.flux.getStore('User').getCurrentUser();
        return user?.premiumType === 2 ? DISCORD_NITRO_MESSAGE_LENGTH : DISCORD_MAX_MESSAGE_LENGTH;
    } catch (unused) {
        return DISCORD_MAX_MESSAGE_LENGTH;
    }
}
var cachedMessageActions;
var bypassSendDepth = 0;
function isBypassingOutgoingSend() {
    return bypassSendDepth > 0;
}
function runWithOutgoingSendBypass(fn) {
    bypassSendDepth += 1;
    try {
        return fn();
    } finally{
        bypassSendDepth -= 1;
    }
}
function getMessageActions() {
    if (cachedMessageActions?.sendMessage) return cachedMessageActions;
    var apiMessages = unbound.metro.api.Messages;
    if (apiMessages && typeof apiMessages.sendMessage === 'function') {
        cachedMessageActions = apiMessages;
        return cachedMessageActions;
    }
    var found = unbound.metro.findByProps('sendMessage', 'editMessage', {
        lazy: false
    });
    if (found && typeof found.sendMessage === 'function') {
        cachedMessageActions = found;
        return cachedMessageActions;
    }
    return undefined;
}
function sendRawChannelMessage(channelId, content) {
    var actions = getMessageActions();
    if (!actions?.sendMessage) return false;
    runWithOutgoingSendBypass(()=>{
        void actions.sendMessage?.(channelId, {
            content,
            tts: false,
            invalidEmojis: [],
            validNonShortcutEmojis: []
        });
    });
    return true;
}
function isChannelOutgoingTranslated(channelId) {
    return (settings.outgoingChannels ?? []).includes(channelId);
}
function toggleChannelOutgoingTranslate(channelId) {
    var next = new Set(settings.outgoingChannels ?? []);
    var enabled;
    if (next.has(channelId)) {
        next.delete(channelId);
        enabled = false;
    } else {
        next.add(channelId);
        enabled = true;
    }
    settings.outgoingChannels = [
        ...next
    ];
    return enabled;
}
function disableAllOutgoingChannels() {
    settings.outgoingChannels = [];
}
async function translateOutgoingText(channelId, text, targetLang, options) {
    var dialogue = options?.dialogue ?? (options?.messageId ? getRecentDialogueContext(channelId, options.messageId, {
        replyToMessageId: options.replyToMessageId
    }) : getLatestDialogueContext(channelId, {
        replyToMessageId: options?.replyToMessageId
    }));
    return translateWithAutoQuota(text, {
        targetLang: targetLang.trim() || (settings.outgoingLang ?? '').trim() || 'English',
        disableTwoWay: true,
        contextLines: dialogue.lines,
        replyContext: dialogue.replyLine,
        mode: 'outgoing',
        bypassCache: options?.bypassCache,
        customPromptOverride: options?.customPromptOverride,
        signal: options?.signal
    });
}
async function applyMessageEdit(channelId, messageId, nextContent, usedModel) {
    var actions = getMessageActions();
    if (!actions?.editMessage) {
        unbound.toasts.show({
            title: messages.TRANSLATE_ERROR,
            content: messages.OUTGOING_EDIT_UNAVAILABLE
        });
        return;
    }
    try {
        await runWithOutgoingSendBypass(()=>actions.editMessage?.(channelId, messageId, {
                content: nextContent
            }));
        unbound.toasts.show({
            title: usedModel ? format('OUTGOING_EDITED', {
                model: usedModel
            }) : messages.OUTGOING_EDITED_SIMPLE
        });
    } catch (error) {
        unbound.toasts.show({
            title: messages.TRANSLATE_ERROR,
            content: error instanceof Error ? error.message : String(error)
        });
    }
}
async function translateAndEditMessage(channelId, messageId, originalText, targetLang) {
    if (!getConfiguredApiKeys().length) {
        unbound.toasts.show({
            title: messages.SYNC_NO_KEY
        });
        return;
    }
    var actions = getMessageActions();
    if (!actions?.editMessage) {
        unbound.toasts.show({
            title: messages.TRANSLATE_ERROR,
            content: messages.OUTGOING_EDIT_UNAVAILABLE
        });
        return;
    }
    var resolvedLang = (settings.outgoingLang ?? '').trim() || 'English';
    unbound.toasts.show({
        title: messages.OUTGOING_EDITING
    });
    try {
        var result = await translateOutgoingText(channelId, originalText, resolvedLang, {
            messageId
        });
        await applyMessageEdit(channelId, messageId, result.translated, result.usedModel);
    } catch (error) {
        unbound.toasts.show({
            title: messages.TRANSLATE_ERROR,
            content: error instanceof Error ? error.message : String(error)
        });
    }
}var QUICK_TONES = [
    {
        key: 'default'
    },
    ...PROMPT_PRESETS.filter((preset)=>preset.key !== 'standard').map((preset)=>({
            key: preset.key,
            prompt: preset.prompt
        }))
];
function resolveBackTranslateLang(outgoingLang) {
    var primary = (settings.targetLang ?? '').trim() || 'Russian';
    var secondary = (settings.secondaryLang ?? '').trim() || 'English';
    if (outgoingLang.trim().toLowerCase() === primary.toLowerCase()) {
        return secondary;
    }
    return primary;
}
function OutgoingPreviewSheet(param) {
    var channelId = param.channelId, messageId = param.messageId, replyToMessageId = param.replyToMessageId, _param_mode = param.mode, mode = _param_mode === void 0 ? 'send' : _param_mode, originalText = param.originalText, initialTargetLang = param.initialTargetLang, initialResult = param.initialResult, onConfirmSend = param.onConfirmSend, onSendOriginal = param.onSendOriginal, onClose = param.onClose;
    useMessages();
    var _useState = _sliced_to_array(React.useState(!initialResult), 2), loading = _useState[0], setLoading = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(initialResult ?? null), 2), result = _useState1[0], setResult = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(initialResult?.translated ?? ''), 2), draft = _useState2[0], setDraft = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(null), 2), error = _useState3[0], setError = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(initialTargetLang), 2), selectedLang = _useState4[0], setSelectedLang = _useState4[1];
    var _useState5 = _sliced_to_array(React.useState('default'), 2), selectedTone = _useState5[0], setSelectedTone = _useState5[1];
    var _useState6 = _sliced_to_array(React.useState(0), 2), retryCount = _useState6[0], setRetryCount = _useState6[1];
    var _useState7 = _sliced_to_array(React.useState(false), 2), submitting = _useState7[0], setSubmitting = _useState7[1];
    var _useState8 = _sliced_to_array(React.useState(false), 2), backLoading = _useState8[0], setBackLoading = _useState8[1];
    var _useState9 = _sliced_to_array(React.useState(null), 2), backResult = _useState9[0], setBackResult = _useState9[1];
    var _useState10 = _sliced_to_array(React.useState(null), 2), backError = _useState10[0], setBackError = _useState10[1];
    var submittedRef = React.useRef(false);
    var backAbortRef = React.useRef(null);
    var opacity = React.useRef(new ReactNative.Animated.Value(initialResult ? 1 : 0)).current;
    var translateY = React.useRef(new ReactNative.Animated.Value(initialResult ? 0 : 12)).current;
    var dialogueSnapshot = React.useMemo(()=>messageId ? getRecentDialogueContext(channelId, messageId, {
            replyToMessageId
        }) : getLatestDialogueContext(channelId, {
            replyToMessageId
        }), [
        channelId,
        messageId,
        replyToMessageId
    ]);
    var tonePrompt = React.useMemo(()=>QUICK_TONES.find((item)=>item.key === selectedTone)?.prompt, [
        selectedTone
    ]);
    var maxLen = React.useMemo(()=>getDiscordMaxMessageLength(), []);
    React.useEffect(()=>{
        return ()=>{
            backAbortRef.current?.abort();
            backAbortRef.current = null;
        };
    }, []);
    React.useEffect(()=>{
        var isInitialOpen = Boolean(initialResult) && retryCount === 0 && selectedTone === 'default' && selectedLang.trim().toLowerCase() === initialTargetLang.trim().toLowerCase();
        if (isInitialOpen && initialResult) {
            setResult(initialResult);
            setDraft(initialResult.translated);
            setError(null);
            setLoading(false);
            opacity.setValue(1);
            translateY.setValue(0);
            return;
        }
        var cancelled = false;
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
        var allowAnim = settings.animationsEnabled !== false;
        backAbortRef.current?.abort();
        backAbortRef.current = null;
        setBackLoading(false);
        setBackResult(null);
        setBackError(null);
        setLoading(true);
        setError(null);
        opacity.setValue(allowAnim ? 0 : 1);
        translateY.setValue(allowAnim ? 12 : 0);
        void translateOutgoingText(channelId, originalText, selectedLang, {
            messageId,
            replyToMessageId,
            dialogue: dialogueSnapshot,
            bypassCache: retryCount > 0,
            customPromptOverride: tonePrompt,
            signal: controller?.signal
        }).then((res)=>{
            if (cancelled) return;
            setResult(res);
            setDraft(res.translated);
            setLoading(false);
            hapticSuccess();
            if (!allowAnim) {
                opacity.setValue(1);
                translateY.setValue(0);
                return;
            }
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
            if (cancelled || isExternalAbortError(err, controller?.signal)) return;
            setError(err instanceof Error ? err.message : String(err));
            setLoading(false);
            hapticError();
        });
        return ()=>{
            cancelled = true;
            controller?.abort();
        };
    }, [
        channelId,
        messageId,
        replyToMessageId,
        dialogueSnapshot,
        originalText,
        initialTargetLang,
        initialResult,
        selectedLang,
        selectedTone,
        tonePrompt,
        retryCount,
        opacity,
        translateY
    ]);
    var languageIcon = unbound.assets.getIdByName('LanguageIcon');
    var activeResult = !loading && !error ? result : null;
    var activeLang = selectedLang.trim().toLowerCase();
    var trimmedDraft = draft.trim();
    var isOverLimit = trimmedDraft.length > maxLen;
    var isNearLimit = !isOverLimit && trimmedDraft.length > Math.floor(maxLen * 0.9);
    var canSubmit = !loading && !submitting && !error && trimmedDraft.length > 0 && !isOverLimit;
    var isEditMode = mode === 'edit';
    var contextCount = dialogueSnapshot.lines.length;
    var backLang = resolveBackTranslateLang(selectedLang);
    function handleDraftChange(next) {
        setDraft(next);
        if (backResult || backError) {
            setBackResult(null);
            setBackError(null);
        }
    }
    function handleSelectLang(langValue) {
        if (loading || submitting || activeLang === langValue.toLowerCase()) return;
        hapticLight();
        setRetryCount(0);
        setSelectedLang(langValue);
    }
    function handleSelectTone(tone) {
        if (loading || submitting || selectedTone === tone) return;
        hapticLight();
        setRetryCount(0);
        setSelectedTone(tone);
    }
    async function handleBackTranslate() {
        if (loading || submitting || backLoading || !trimmedDraft) return;
        backAbortRef.current?.abort();
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        backAbortRef.current = controller;
        hapticLight();
        setBackLoading(true);
        setBackError(null);
        try {
            var res = await translateWithAutoQuota(trimmedDraft, {
                targetLang: backLang,
                disableTwoWay: true,
                skipStats: true,
                signal: controller?.signal
            });
            if (backAbortRef.current !== controller) return;
            setBackResult(res);
            hapticSuccess();
        } catch (err) {
            if (backAbortRef.current !== controller || isExternalAbortError(err, controller?.signal)) {
                return;
            }
            setBackError(err instanceof Error ? err.message : String(err));
            hapticError();
        } finally{
            if (backAbortRef.current === controller) {
                setBackLoading(false);
            }
        }
    }
    function handleConfirm() {
        if (submittedRef.current || !canSubmit) return;
        submittedRef.current = true;
        setSubmitting(true);
        hapticSuccess();
        onClose();
        onConfirmSend(trimmedDraft);
    }
    function handleSendOriginal() {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setSubmitting(true);
        hapticLight();
        onClose();
        onSendOriginal?.();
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
    }, /*#__PURE__*/ React.createElement(PulsingIconBadge, {
        icon: languageIcon,
        size: 38,
        iconSize: 20,
        radius: 11,
        active: loading || backLoading
    }), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-md/bold",
        color: "mobile-text-heading-primary"
    }, isEditMode ? messages.OUTGOING_TRANSLATE_EDIT : messages.OUTGOING_PREVIEW_TITLE), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, activeResult ? activeResult.cached ? format('MODEL_BADGE_CACHED', {
        model: activeResult.usedModel,
        lang: activeResult.targetLang
    }) : format('MODEL_BADGE_TIMED', {
        model: activeResult.usedModel,
        lang: activeResult.targetLang,
        sec: (activeResult.latencyMs / 1000).toFixed(1)
    }) : error && !loading ? messages.TRANSLATE_ERROR : messages.OUTGOING_TRANSLATING)), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: activeResult?.targetLang ?? selectedLang
        },
        variant: "primary"
    })), contextCount > 0 || dialogueSnapshot.replyLine ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            marginTop: 10,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER,
            gap: 2
        }
    }, contextCount > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted"
    }, format('SHEET_CONTEXT_BADGE', {
        count: contextCount
    })) : null, dialogueSnapshot.replyLine ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        numberOfLines: 1
    }, format('SHEET_REPLY_BADGE', {
        reply: dialogueSnapshot.replyLine
    })) : null) : null, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 14,
        style: {
            padding: 14,
            marginTop: 12
        }
    }, loading ? /*#__PURE__*/ React.createElement(ShimmerSkeleton, {
        label: messages.OUTGOING_TRANSLATING,
        lines: 3
    }) : error ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 4
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/semibold",
        color: "text-feedback-critical"
    }, messages.TRANSLATE_ERROR), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        color: "text-muted"
    }, error)) : /*#__PURE__*/ React.createElement(ReactNative.ScrollView, {
        style: {
            maxHeight: 280
        },
        keyboardShouldPersistTaps: "handled"
    }, /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
        style: {
            opacity,
            transform: [
                {
                    translateY
                }
            ]
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        justify: "space-between",
        spacing: 8,
        style: {
            marginBottom: 6
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted",
        style: {
            flex: 1
        }
    }, messages.OUTGOING_EDITABLE_HINT), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/bold",
        color: isOverLimit ? 'text-feedback-critical' : isNearLimit ? 'text-feedback-warning' : 'text-muted'
    }, `${trimmedDraft.length}/${maxLen}`)), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.TextArea, {
        value: draft,
        onChangeText: handleDraftChange,
        editable: !loading && !submitting,
        placeholder: messages.OUTGOING_PREVIEW_TITLE
    }), isOverLimit ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-feedback-critical",
        style: {
            marginTop: 6
        }
    }, format('OUTGOING_OVER_LIMIT_HINT', {
        count: trimmedDraft.length,
        max: maxLen
    })) : null, backLoading || backResult || backError ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            marginTop: 10,
            padding: 10,
            borderRadius: 10,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-brand",
        style: {
            marginBottom: 4
        }
    }, format('OUTGOING_BACK_TRANSLATE_TITLE', {
        lang: backLang
    })), backLoading ? /*#__PURE__*/ React.createElement(ShimmerSkeleton, {
        label: messages.OUTGOING_BACK_TRANSLATING,
        lines: 2
    }) : backError ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-feedback-critical"
    }, backError) : backResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        color: "text-default"
    }, backResult.translated) : null) : null, /*#__PURE__*/ React.createElement(ReactNative.View, {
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
    }, originalText))))), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6,
            marginTop: 10
        }
    }, QUICK_TONES.map((tone)=>{
        var isCurrent = selectedTone === tone.key;
        var label = tone.key === 'default' ? messages.OUTGOING_TONE_DEFAULT : promptPresetLabel(tone.key);
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: tone.key,
            variant: isCurrent ? 'primary' : 'tertiary',
            size: "sm",
            text: label,
            disabled: loading || submitting,
            onPress: ()=>handleSelectTone(tone.key),
            style: {
                flexGrow: 1
            }
        });
    })), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6,
            marginTop: 8
        }
    }, SHEET_LANGUAGES.map((lang)=>{
        var isCurrent = activeLang === lang.value.toLowerCase();
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: lang.value,
            variant: isCurrent ? 'primary' : 'secondary',
            size: "sm",
            text: lang.label,
            disabled: loading || submitting,
            onPress: ()=>handleSelectLang(lang.value),
            style: {
                flexGrow: 1,
                minWidth: 48
            }
        });
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8,
        style: {
            marginTop: 12
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "primary",
        size: "md",
        text: isEditMode ? messages.OUTGOING_SAVE_EDIT : messages.OUTGOING_SEND,
        disabled: !canSubmit,
        onPress: handleConfirm,
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "md",
        text: messages.RETRY,
        disabled: loading || submitting,
        onPress: ()=>{
            hapticLight();
            setRetryCount((n)=>n + 1);
        },
        style: {
            flex: 1
        }
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8,
        style: {
            marginTop: 8
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "tertiary",
        size: "sm",
        text: messages.OUTGOING_BACK_TRANSLATE_BTN,
        loading: backLoading,
        disabled: loading || submitting || backLoading || !trimmedDraft,
        onPress: ()=>void handleBackTranslate(),
        style: {
            flex: 1
        }
    }), !isEditMode && onSendOriginal ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "tertiary",
        size: "sm",
        text: messages.OUTGOING_SEND_ORIGINAL,
        disabled: submitting,
        onPress: handleSendOriginal,
        style: {
            flex: 1
        }
    }) : null)));
}
function openOutgoingSheet(props) {
    var ActionSheets = unbound.metro.api.ActionSheets;
    if (!ActionSheets) return;
    var key = `gemini-outgoing-sheet-${Date.now()}`;
    ActionSheets.openLazy(Promise.resolve({
        default: OutgoingPreviewSheet
    }), key, {
        ...props,
        onClose: ()=>ActionSheets.hideActionSheet(key)
    });
}function TranslateSheet(param) {
    var text = param.text, contextLines = param.contextLines, replyContext = param.replyContext, initialResult = param.initialResult, onClose = param.onClose;
    useMessages();
    var _useState = _sliced_to_array(React.useState(!initialResult), 2), loading = _useState[0], setLoading = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(initialResult ?? null), 2), result = _useState1[0], setResult = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(null), 2), error = _useState2[0], setError = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(undefined), 2), selectedLang = _useState3[0], setSelectedLang = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(0), 2), retryCount = _useState4[0], setRetryCount = _useState4[1];
    var _useState5 = _sliced_to_array(React.useState(false), 2), showOriginal = _useState5[0], setShowOriginal = _useState5[1];
    var opacity = React.useRef(new ReactNative.Animated.Value(initialResult ? 1 : 0)).current;
    var translateY = React.useRef(new ReactNative.Animated.Value(initialResult ? 0 : 12)).current;
    React.useEffect(()=>{
        if (initialResult && retryCount === 0 && selectedLang === undefined) {
            setResult(initialResult);
            setError(null);
            setLoading(false);
            opacity.setValue(1);
            translateY.setValue(0);
            return;
        }
        var cancelled = false;
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
        var allowAnim = settings.animationsEnabled !== false;
        setLoading(true);
        setError(null);
        opacity.setValue(allowAnim ? 0 : 1);
        translateY.setValue(allowAnim ? 12 : 0);
        void translateWithAutoQuota(text, {
            bypassCache: retryCount > 0,
            targetLang: selectedLang,
            contextLines,
            replyContext,
            mode: 'incoming',
            signal: controller?.signal
        }).then((res)=>{
            if (cancelled) return;
            setResult(res);
            setLoading(false);
            hapticSuccess();
            if (!allowAnim) {
                opacity.setValue(1);
                translateY.setValue(0);
                return;
            }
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
            if (cancelled || isExternalAbortError(err, controller?.signal)) return;
            setError(err instanceof Error ? err.message : String(err));
            setLoading(false);
            hapticError();
        });
        return ()=>{
            cancelled = true;
            controller?.abort();
        };
    }, [
        text,
        contextLines,
        replyContext,
        initialResult,
        selectedLang,
        retryCount,
        opacity,
        translateY
    ]);
    var languageIcon = unbound.assets.getIdByName('LanguageIcon');
    var activeResult = !loading && !error ? result : null;
    var activeLang = (selectedLang ?? activeResult?.targetLang ?? '').trim().toLowerCase();
    var contextCount = contextLines?.length ?? 0;
    async function handleCopy() {
        if (!activeResult) return;
        hapticSuccess();
        await unbound.metro.common.Clipboard.setString(activeResult.translated);
        unbound.toasts.show({
            title: messages.COPIED
        });
        onClose();
    }
    function handleSelectLang(langValue) {
        if (loading || activeLang === langValue.toLowerCase()) return;
        hapticLight();
        setRetryCount(0);
        setSelectedLang(langValue);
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
    }, /*#__PURE__*/ React.createElement(PulsingIconBadge, {
        icon: languageIcon,
        size: 38,
        iconSize: 20,
        radius: 11,
        active: loading
    }), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-md/bold",
        color: "mobile-text-heading-primary"
    }, "Gemini Translate"), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, activeResult ? activeResult.cached ? format('MODEL_BADGE_CACHED', {
        model: activeResult.usedModel,
        lang: activeResult.targetLang
    }) : format('MODEL_BADGE_TIMED', {
        model: activeResult.usedModel,
        lang: activeResult.targetLang,
        sec: (activeResult.latencyMs / 1000).toFixed(1)
    }) : error && !loading ? messages.TRANSLATE_ERROR : messages.TRANSLATING)), activeResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: activeResult.targetLang
        },
        variant: "primary"
    }) : null), contextCount > 0 || replyContext ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            marginTop: 10,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 10,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER,
            gap: 2
        }
    }, contextCount > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted"
    }, format('SHEET_CONTEXT_BADGE', {
        count: contextCount
    })) : null, replyContext ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        numberOfLines: 1
    }, format('SHEET_REPLY_BADGE', {
        reply: replyContext
    })) : null) : null, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 14,
        style: {
            padding: 14,
            marginTop: 12
        }
    }, loading ? /*#__PURE__*/ React.createElement(ShimmerSkeleton, {
        label: messages.TRANSLATING,
        lines: 3
    }) : error ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 4
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/semibold",
        color: "text-feedback-critical"
    }, messages.TRANSLATE_ERROR), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/normal",
        color: "text-muted"
    }, error)) : activeResult ? /*#__PURE__*/ React.createElement(ReactNative.ScrollView, {
        style: {
            maxHeight: 280
        }
    }, /*#__PURE__*/ React.createElement(ReactNative.Animated.View, {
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
    }, activeResult.translated), showOriginal ? /*#__PURE__*/ React.createElement(ReactNative.View, {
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
    }, text)) : null)) : null), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6,
            marginTop: 12
        }
    }, SHEET_LANGUAGES.map((lang)=>{
        var isCurrent = activeLang === lang.value.toLowerCase();
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: lang.value,
            variant: isCurrent ? 'primary' : 'secondary',
            size: "sm",
            text: lang.label,
            disabled: loading,
            onPress: ()=>handleSelectLang(lang.value),
            style: {
                flexGrow: 1,
                minWidth: 48
            }
        });
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8,
        style: {
            marginTop: 12
        }
    }, activeResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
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
        onPress: ()=>{
            hapticLight();
            setRetryCount((n)=>n + 1);
        },
        style: {
            flex: 1
        }
    })), activeResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "tertiary",
        size: "sm",
        text: showOriginal ? messages.HIDE_ORIGINAL : messages.SHOW_ORIGINAL,
        onPress: ()=>{
            hapticLight();
            setShowOriginal((prev)=>!prev);
        },
        style: {
            marginTop: 8
        }
    }) : null));
}
function openTranslateSheet(text, contextLines, replyContext, initialResult) {
    var ActionSheets = unbound.metro.api.ActionSheets;
    if (!ActionSheets) return;
    var key = `gemini-translate-sheet-${Date.now()}`;
    ActionSheets.openLazy(Promise.resolve({
        default: TranslateSheet
    }), key, {
        text,
        contextLines,
        replyContext,
        initialResult,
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
    var extracted = extractMessageText(message);
    if (!extracted.text) {
        unbound.toasts.show({
            title: messages.NOTHING_TO_TRANSLATE
        });
        return;
    }
    var dialogue = getRecentDialogueContext(message.channel_id, message.id);
    // Embed-only announcements are multi-line and read much better in the sheet unless user chose toast.
    if (settings.display === 'sheet' || extracted.isEmbedOnly && settings.display !== 'toast') {
        openTranslateSheet(extracted.text, dialogue.lines, dialogue.replyLine);
        return;
    }
    var canInline = Boolean(!extracted.isEmbedOnly && settings.display === 'inline' && message.id && message.channel_id && isInlineAvailable());
    if (canInline && message.id && message.channel_id) {
        showInlinePending(message.channel_id, message.id, message.content ?? extracted.text, messages.INLINE_TRANSLATING);
    } else {
        unbound.toasts.show({
            title: messages.TRANSLATING
        });
    }
    try {
        var result = await translateWithAutoQuota(extracted.text, {
            contextLines: dialogue.lines,
            replyContext: dialogue.replyLine,
            mode: 'incoming'
        });
        if (settings.display === 'toast' || settings.autoCopy || !canInline) {
            await unbound.metro.common.Clipboard.setString(result.translated);
        }
        if (canInline && message.id && message.channel_id && isInlineAvailable()) {
            showInline(message.channel_id, message.id, message.content ?? extracted.text, result);
            hapticSuccess();
            if (settings.autoCopy) {
                unbound.toasts.show({
                    title: messages.COPIED
                });
            }
            return;
        }
        hapticSuccess();
        unbound.toasts.show({
            title: format('TRANSLATED_TITLE', {
                model: result.usedModel
            }),
            content: result.translated
        });
    } catch (error) {
        if (canInline && message.id) {
            clearInlinePending(message.id);
        }
        hapticError();
        unbound.toasts.show({
            title: messages.TRANSLATE_ERROR,
            content: error instanceof Error ? error.message : String(error)
        });
    }
}
var cleanupActionSheets;
function unpatchActionSheets() {
    cleanupActionSheets?.();
    cleanupActionSheets = undefined;
}
function patchActionSheets() {
    unpatchActionSheets();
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
        if (rows.some((row)=>row?.key === 'gemini-translate-row' || row?.key === 'gemini-open-sheet-row' || row?.key === 'gemini-translate-edit-row' || row?.key === 'gemini-auto-translate-row' || row?.key === 'gemini-outgoing-chat-row')) {
            return result;
        }
        var ActionSheetRow = unbound.metro.components.BottomSheets?.ActionSheetRow;
        if (!ActionSheetRow) return result;
        var target = currentMessage;
        var sheetKey = currentSheetKey;
        var extracted = extractMessageText(target);
        var translated = Boolean(target.id && isShownInline(target.id));
        var autoEnabled = Boolean(target.channel_id && isChannelAutoTranslated(target.channel_id));
        var outgoingEnabled = Boolean(target.channel_id && isChannelOutgoingTranslated(target.channel_id));
        var currentUserId = (()=>{
            try {
                return unbound.flux.getStore('User').getCurrentUser()?.id;
            } catch (unused) {
                return undefined;
            }
        })();
        var isOwnMessage = Boolean(currentUserId && target.author?.id && target.author.id === currentUserId);
        var languageIcon = unbound.assets.getIdByName('LanguageIcon');
        var sparklesIcon = unbound.assets.getIdByName('SparklesIcon');
        var pencilIcon = unbound.assets.getIdByName('PencilIcon');
        var inserted = [];
        if (extracted.text) {
            var label = translated ? messages.SHOW_ORIGINAL : extracted.isEmbedOnly ? messages.TRANSLATE_EMBED : messages.TRANSLATE;
            inserted.push(/*#__PURE__*/ React.createElement(ActionSheetRow, {
                key: "gemini-translate-row",
                label: label,
                icon: languageIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                    source: languageIcon
                }) : undefined,
                onPress: ()=>{
                    if (sheetKey) ActionSheets.hideActionSheet(sheetKey);
                    if (translated && target.id) {
                        hideInline(target.id);
                    } else {
                        void runTranslation(target);
                    }
                }
            }));
            if (translated) {
                inserted.push(/*#__PURE__*/ React.createElement(ActionSheetRow, {
                    key: "gemini-open-sheet-row",
                    label: messages.OPEN_IN_SHEET,
                    icon: sparklesIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                        source: sparklesIcon
                    }) : undefined,
                    onPress: ()=>{
                        if (sheetKey) ActionSheets.hideActionSheet(sheetKey);
                        var dialogue = getRecentDialogueContext(target.channel_id, target.id);
                        var existing = target.id ? getTranslation(target.id) : undefined;
                        var initialResult = existing && !existing.pending ? existing.result : undefined;
                        openTranslateSheet(extracted.text, dialogue.lines, dialogue.replyLine, initialResult);
                    }
                }));
            }
        }
        if (isOwnMessage && target.id && target.channel_id && extracted.text && !extracted.isEmbedOnly) {
            var channelId = target.channel_id;
            var messageId = target.id;
            var originalText = target.content ?? extracted.text;
            inserted.push(/*#__PURE__*/ React.createElement(ActionSheetRow, {
                key: "gemini-translate-edit-row",
                label: messages.OUTGOING_TRANSLATE_EDIT,
                icon: pencilIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                    source: pencilIcon
                }) : undefined,
                onPress: ()=>{
                    if (sheetKey) ActionSheets.hideActionSheet(sheetKey);
                    if (settings.outgoingConfirm) {
                        if (!getConfiguredApiKeys().length) {
                            unbound.toasts.show({
                                title: messages.SYNC_NO_KEY
                            });
                            return;
                        }
                        var targetLang = (settings.outgoingLang ?? '').trim() || 'English';
                        openOutgoingSheet({
                            channelId,
                            messageId,
                            mode: 'edit',
                            originalText,
                            initialTargetLang: targetLang,
                            onConfirmSend: (finalText)=>{
                                void applyMessageEdit(channelId, messageId, finalText);
                            }
                        });
                    } else {
                        void translateAndEditMessage(channelId, messageId, originalText);
                    }
                }
            }));
        }
        if (target.channel_id) {
            var channelId1 = target.channel_id;
            inserted.push(/*#__PURE__*/ React.createElement(ActionSheetRow, {
                key: "gemini-auto-translate-row",
                label: autoEnabled ? messages.AUTO_TRANSLATE_DISABLE_CHAT : messages.AUTO_TRANSLATE_ENABLE_CHAT,
                icon: sparklesIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                    source: sparklesIcon
                }) : undefined,
                onPress: ()=>{
                    if (sheetKey) ActionSheets.hideActionSheet(sheetKey);
                    hapticLight();
                    var nowEnabled = toggleChannelAutoTranslate(channelId1);
                    var queuedCount = nowEnabled && settings.autoTranslateHistory ? translateChannelHistory(channelId1) : 0;
                    if (!nowEnabled || queuedCount === 0) {
                        unbound.toasts.show({
                            title: nowEnabled ? messages.AUTO_TRANSLATE_ON_TOAST : messages.AUTO_TRANSLATE_OFF_TOAST
                        });
                    }
                }
            }), /*#__PURE__*/ React.createElement(ActionSheetRow, {
                key: "gemini-outgoing-chat-row",
                label: outgoingEnabled ? messages.OUTGOING_DISABLE_CHAT : messages.OUTGOING_ENABLE_CHAT,
                icon: languageIcon ? /*#__PURE__*/ React.createElement(ActionSheetRow.Icon, {
                    source: languageIcon
                }) : undefined,
                onPress: ()=>{
                    if (sheetKey) ActionSheets.hideActionSheet(sheetKey);
                    hapticLight();
                    var nowEnabled = toggleChannelOutgoingTranslate(channelId1);
                    unbound.toasts.show({
                        title: nowEnabled ? messages.OUTGOING_ON_TOAST : messages.OUTGOING_OFF_TOAST
                    });
                }
            }));
        }
        if (inserted.length) {
            rows.splice(1, 0, ...inserted);
        }
        return result;
    }
    var unpatchLazy = patchLazySheets(unbound.patcher, ActionSheets, (key, props)=>{
        if (!key.endsWith('MessageLongPressActionSheet')) return;
        currentMessage = props.message;
        currentSheetKey = key;
        return addTranslateRow;
    });
    cleanupActionSheets = ()=>{
        currentMessage = undefined;
        currentSheetKey = undefined;
        unpatchLazy();
    };
}var cleanupCommands;
function autocompleteLanguage(query) {
    var q = query.trim().toLowerCase();
    var list = QUICK_LANGUAGES.filter((lang)=>!q || lang.value.toLowerCase().includes(q) || lang.label.toLowerCase().includes(q)).map((lang)=>({
            label: `${lang.label} (${lang.value})`,
            value: lang.value
        }));
    if (query.trim() && !list.some((item)=>item.value.toLowerCase() === q)) {
        list.unshift({
            label: query.trim(),
            value: query.trim()
        });
    }
    return list;
}
function unregisterCommands() {
    cleanupCommands?.();
    cleanupCommands = undefined;
}
function registerCommands() {
    unregisterCommands();
    if (typeof commands?.register !== 'function' || !commands?.option) {
        logger.warn('Gemini Translate slash commands skipped: commands API unavailable.');
        return;
    }
    var option = commands.option;
    cleanupCommands = commands.register({
        tr: {
            description: 'CMD_TR_DESC',
            options: {
                text: option.string({
                    description: 'CMD_TR_TEXT_DESC',
                    required: true
                }),
                lang: option.string({
                    description: 'CMD_TR_LANG_DESC',
                    autocomplete: (query)=>autocompleteLanguage(query)
                }),
                send: option.boolean({
                    description: 'CMD_TR_SEND_DESC'
                })
            },
            async execute (param, context) {
                var text = param.text, lang = param.lang, send = param.send;
                var trimmed = text.trim();
                if (!trimmed) {
                    return {
                        ephemeral: true,
                        content: messages.NOTHING_TO_TRANSLATE
                    };
                }
                if (!getConfiguredApiKeys().length) {
                    return {
                        ephemeral: true,
                        content: messages.SYNC_NO_KEY
                    };
                }
                var targetLang = lang?.trim() || (settings.outgoingLang ?? '').trim() || 'English';
                if (send) {
                    var toast = unbound.toasts.show({
                        title: messages.OUTGOING_TRANSLATING
                    });
                    try {
                        var result = await translateOutgoingText(context.channel.id, trimmed, targetLang);
                        toast.close();
                        if (!sendRawChannelMessage(context.channel.id, result.translated)) {
                            return {
                                content: result.translated
                            };
                        }
                        return undefined;
                    } catch (error) {
                        toast.close();
                        return {
                            ephemeral: true,
                            content: `${messages.TRANSLATE_ERROR}: ${error instanceof Error ? error.message : String(error)}`
                        };
                    }
                }
                openOutgoingSheet({
                    channelId: context.channel.id,
                    originalText: trimmed,
                    initialTargetLang: targetLang,
                    onConfirmSend: (translatedText)=>{
                        sendRawChannelMessage(context.channel.id, translatedText);
                    },
                    onSendOriginal: ()=>{
                        sendRawChannelMessage(context.channel.id, trimmed);
                    }
                });
                return undefined;
            }
        },
        gt: {
            description: 'CMD_GT_DESC',
            subcommands: {
                out: {
                    description: 'CMD_GT_OUT_DESC',
                    execute (_args, context) {
                        var enabled = toggleChannelOutgoingTranslate(context.channel.id);
                        return {
                            ephemeral: true,
                            content: enabled ? messages.OUTGOING_ON_TOAST : messages.OUTGOING_OFF_TOAST
                        };
                    }
                },
                auto: {
                    description: 'CMD_GT_AUTO_DESC',
                    execute (_args, context) {
                        var enabled = toggleChannelAutoTranslate(context.channel.id);
                        if (enabled && settings.autoTranslateHistory) {
                            translateChannelHistory(context.channel.id);
                        }
                        return {
                            ephemeral: true,
                            content: enabled ? messages.AUTO_TRANSLATE_ON_TOAST : messages.AUTO_TRANSLATE_OFF_TOAST
                        };
                    }
                },
                history: {
                    description: 'CMD_GT_HISTORY_DESC',
                    options: {
                        count: option.integer({
                            description: 'CMD_GT_HISTORY_COUNT_DESC',
                            minValue: 1,
                            maxValue: 30
                        })
                    },
                    execute (param, context) {
                        var count = param.count;
                        if (!getConfiguredApiKeys().length) {
                            return {
                                ephemeral: true,
                                content: messages.SYNC_NO_KEY
                            };
                        }
                        if (!isInlineAvailable()) {
                            return {
                                ephemeral: true,
                                content: messages.CMD_HISTORY_UNAVAILABLE
                            };
                        }
                        var queued = translateChannelHistory(context.channel.id, {
                            force: true,
                            limit: count
                        });
                        if (queued === 0) {
                            return {
                                ephemeral: true,
                                content: messages.CMD_HISTORY_EMPTY
                            };
                        }
                        return {
                            ephemeral: true,
                            content: format('CMD_HISTORY_QUEUED', {
                                count: queued
                            })
                        };
                    }
                },
                confirm: {
                    description: 'CMD_GT_CONFIRM_DESC',
                    execute () {
                        var next = !settings.outgoingConfirm;
                        settings.outgoingConfirm = next;
                        return {
                            ephemeral: true,
                            content: next ? messages.CMD_CONFIRM_ON : messages.CMD_CONFIRM_OFF
                        };
                    }
                },
                lang: {
                    description: 'CMD_GT_LANG_DESC',
                    options: {
                        language: option.string({
                            description: 'CMD_GT_LANG_OPT_DESC',
                            required: true,
                            autocomplete: (query)=>autocompleteLanguage(query)
                        })
                    },
                    execute (param) {
                        var language = param.language;
                        var cleaned = language.trim();
                        if (!cleaned) {
                            return {
                                ephemeral: true,
                                content: messages.OUTGOING_LANG_PLACEHOLDER
                            };
                        }
                        settings.outgoingLang = cleaned;
                        return {
                            ephemeral: true,
                            content: format('CMD_LANG_UPDATED', {
                                lang: cleaned
                            })
                        };
                    }
                },
                status: {
                    description: 'CMD_GT_STATUS_DESC',
                    execute (_args, context) {
                        var apiKeys = getConfiguredApiKeys();
                        var keyFps = apiKeys.map((k)=>getKeyFingerprint(k)).filter(Boolean);
                        var outOn = isChannelOutgoingTranslated(context.channel.id);
                        var autoOn = isChannelAutoTranslated(context.channel.id);
                        var confirmOn = Boolean(settings.outgoingConfirm);
                        var outLang = (settings.outgoingLang ?? '').trim() || 'English';
                        var inLang = (settings.targetLang ?? '').trim() || 'Russian';
                        var preferred = (settings.preferredModel ?? '').trim();
                        var models = getCachedModels();
                        var disabledSet = new Set(settings.disabledModels ?? []);
                        var _getAggregatedQuotaOverview = getAggregatedQuotaOverview(apiKeys), noQuotaSet = _getAggregatedQuotaOverview.noQuotaSet, dailyUsage = _getAggregatedQuotaOverview.dailyUsage;
                        var topModel = pickActiveTopModel(models, disabledSet, noQuotaSet, dailyUsage.exhausted, Date.now(), preferred, keyFps);
                        var resetIn = formatDurationMs(getMsUntilPacificMidnight());
                        var topLabel = topModel ? preferred && topModel.shortId === preferred ? `★ ${topModel.shortId}` : topModel.shortId : '—';
                        return {
                            ephemeral: true,
                            embeds: [
                                {
                                    title: 'Gemini Translate',
                                    color: 0x5865f2,
                                    fields: [
                                        {
                                            name: messages.CMD_STATUS_OUTGOING,
                                            value: `${outOn ? 'ON' : 'OFF'} (${outLang})`,
                                            inline: true
                                        },
                                        {
                                            name: messages.CMD_STATUS_AUTO,
                                            value: `${autoOn ? 'ON' : 'OFF'} (${inLang})`,
                                            inline: true
                                        },
                                        {
                                            name: messages.CMD_STATUS_CONFIRM,
                                            value: confirmOn ? 'ON' : 'OFF',
                                            inline: true
                                        },
                                        {
                                            name: messages.CMD_STATUS_MODEL,
                                            value: topLabel,
                                            inline: true
                                        },
                                        {
                                            name: messages.CMD_STATUS_QUOTA,
                                            value: format('CMD_STATUS_QUOTA_VAL', {
                                                used: dailyUsage.totalToday,
                                                reset: resetIn
                                            }),
                                            inline: true
                                        },
                                        ...apiKeys.length > 1 ? [
                                            {
                                                name: messages.CMD_STATUS_KEYS,
                                                value: String(apiKeys.length),
                                                inline: true
                                            }
                                        ] : []
                                    ]
                                }
                            ]
                        };
                    }
                }
            }
        }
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
        if (input?.message?.content !== translation.original) {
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
}function _iterable_to_array(iter) {
    if (typeof Symbol !== "undefined" && iter[Symbol.iterator] != null || iter["@@iterator"] != null) {
        return Array.from(iter);
    }
}function _to_array(arr) {
    return _array_with_holes(arr) || _iterable_to_array(arr) || _unsupported_iterable_to_array(arr) || _non_iterable_rest();
}var PREFIX_LANG_MAP = {
    en: 'English',
    ru: 'Russian',
    uk: 'Ukrainian',
    ua: 'Ukrainian',
    de: 'German',
    es: 'Spanish',
    fr: 'French',
    it: 'Italian',
    pt: 'Portuguese',
    pl: 'Polish',
    ja: 'Japanese',
    jp: 'Japanese',
    ko: 'Korean',
    kr: 'Korean',
    zh: 'Chinese',
    cn: 'Chinese',
    tr: 'Turkish',
    tur: 'Turkish'
};
var RAW_PREFIX_RE = /^!(?:raw)?\s+([\s\S]+)$/i;
var LANG_PREFIX_RE = /^!([a-z]{2,4})\s+([\s\S]+)$/i;
function parseOutgoingMessage(rawContent, options) {
    if (!rawContent || !rawContent.trim()) {
        return {
            action: 'passthrough',
            text: rawContent
        };
    }
    var trimmedStart = rawContent.trimStart();
    if (trimmedStart.startsWith('/')) {
        return {
            action: 'passthrough',
            text: rawContent
        };
    }
    var defaultLang = options.outgoingLang.trim() || 'English';
    if (options.prefixEnabled) {
        if (options.channelEnabled) {
            var rawMatch = RAW_PREFIX_RE.exec(trimmedStart);
            if (rawMatch) {
                return {
                    action: 'raw',
                    text: rawMatch[1]
                };
            }
        }
        var langMatch = LANG_PREFIX_RE.exec(trimmedStart);
        if (langMatch) {
            var code = langMatch[1].toLowerCase();
            var body = langMatch[2];
            var targetLang = code === 'tr' ? defaultLang : PREFIX_LANG_MAP[code];
            if (targetLang) {
                if (hasTranslatableText(body)) {
                    return {
                        action: 'translate',
                        text: body,
                        targetLang,
                        forced: true
                    };
                }
                return {
                    action: 'raw',
                    text: body
                };
            }
        }
    }
    if (options.channelEnabled) {
        if (!hasTranslatableText(rawContent) || isAlreadyInTargetScript(rawContent, defaultLang)) {
            return {
                action: 'passthrough',
                text: rawContent
            };
        }
        return {
            action: 'translate',
            text: rawContent,
            targetLang: defaultLang,
            forced: false
        };
    }
    return {
        action: 'passthrough',
        text: rawContent
    };
}var cleanupOutgoingPatch;
var cleanupOutgoingEditPatch;
var channelSendQueues = new Map();
var activeOutgoingTimers = new Set();
function extractReplyMessageId(rest) {
    for (var arg of rest){
        if (!arg || typeof arg !== 'object') continue;
        var record = arg;
        var direct = record.messageReference?.message_id;
        if (typeof direct === 'string' && direct) return direct;
        var nested = record.replyOptions?.messageReference?.message_id;
        if (typeof nested === 'string' && nested) return nested;
    }
    return undefined;
}
function enqueueChannelSend(channelId, task) {
    var previous = channelSendQueues.get(channelId) ?? Promise.resolve();
    var next = previous.catch(()=>undefined).then(task);
    var settled = next.then(()=>undefined, ()=>undefined);
    channelSendQueues.set(channelId, settled);
    void settled.finally(()=>{
        if (channelSendQueues.get(channelId) === settled) {
            channelSendQueues.delete(channelId);
        }
    });
    return next;
}
function unpatchOutgoingMessages() {
    cleanupOutgoingPatch?.();
    cleanupOutgoingPatch = undefined;
    cleanupOutgoingEditPatch?.();
    cleanupOutgoingEditPatch = undefined;
    channelSendQueues.clear();
    for (var timer of activeOutgoingTimers){
        clearInterval(timer);
    }
    activeOutgoingTimers.clear();
}
function patchOutgoingMessages() {
    unpatchOutgoingMessages();
    var actions = getMessageActions();
    if (!actions || typeof actions.sendMessage !== 'function') {
        logger.warn('Outgoing translation skipped: MessageActions.sendMessage not found.');
        return;
    }
    cleanupOutgoingPatch = unbound.patcher.instead(actions, 'sendMessage', (param)=>{
        var args = param.args, self = param.this, original = param.original;
        var callOriginal = (nextArgs)=>runWithOutgoingSendBypass(()=>original.apply(self, nextArgs));
        if (isBypassingOutgoingSend()) {
            return callOriginal(args);
        }
        var _args = _to_array(args), channelId = _args[0], message = _args[1], rest = _args.slice(2);
        if (!channelId || !message || typeof message.content !== 'string') {
            return callOriginal(args);
        }
        var parsed = parseOutgoingMessage(message.content, {
            channelEnabled: isChannelOutgoingTranslated(channelId),
            prefixEnabled: settings.outgoingPrefixEnabled ?? true,
            outgoingLang: settings.outgoingLang ?? 'English'
        });
        if (parsed.action === 'passthrough') {
            return callOriginal(args);
        }
        if (parsed.action === 'raw') {
            return callOriginal([
                channelId,
                {
                    ...message,
                    content: parsed.text
                },
                ...rest
            ]);
        }
        var sendWithContent = (content)=>callOriginal([
                channelId,
                {
                    ...message,
                    content
                },
                ...rest
            ]);
        var replyToMessageId = extractReplyMessageId(rest);
        if (!getConfiguredApiKeys().length) {
            void unbound.metro.common.Clipboard.setString(parsed.text);
            unbound.toasts.show({
                title: messages.SYNC_NO_KEY,
                content: messages.OUTGOING_COPIED_BACKUP
            });
            return Promise.resolve();
        }
        if (settings.outgoingConfirm) {
            openOutgoingSheet({
                channelId,
                replyToMessageId,
                originalText: parsed.text,
                initialTargetLang: parsed.targetLang,
                onConfirmSend: (translatedText)=>{
                    void sendWithContent(translatedText);
                },
                onSendOriginal: ()=>{
                    void sendWithContent(parsed.text);
                }
            });
            return Promise.resolve();
        }
        // Serialize outgoing sends per channel so back-to-back messages stay in order
        // and each message sees the just-sent previous one in dialogue context.
        return enqueueChannelSend(channelId, async ()=>{
            var dialoguePreview = getLatestDialogueContext(channelId, {
                replyToMessageId
            });
            var contextSubtitle = dialoguePreview.lines.length > 0 && dialoguePreview.replyLine ? format('OUTGOING_TOAST_CONTEXT_REPLY', {
                count: dialoguePreview.lines.length
            }) : dialoguePreview.lines.length > 0 ? format('OUTGOING_TOAST_CONTEXT', {
                count: dialoguePreview.lines.length
            }) : dialoguePreview.replyLine ? messages.OUTGOING_TOAST_REPLY_ONLY : undefined;
            var progress = 0.14;
            var toast = unbound.toasts.show({
                id: `gemini-outgoing-${channelId}`,
                icon: settings.animationsEnabled === false ? 'LanguageIcon' : ToastSparkleIcon,
                title: format('OUTGOING_TRANSLATING_TO', {
                    lang: parsed.targetLang
                }),
                content: contextSubtitle,
                progress
            });
            var progressTimer = setInterval(()=>{
                if (progress < 0.88) {
                    progress = Math.min(0.88, progress + 0.09);
                    toast.update({
                        progress
                    });
                }
            }, 260);
            activeOutgoingTimers.add(progressTimer);
            var stopTimer = ()=>{
                clearInterval(progressTimer);
                activeOutgoingTimers.delete(progressTimer);
            };
            try {
                var result = await translateOutgoingText(channelId, parsed.text, parsed.targetLang, {
                    replyToMessageId,
                    dialogue: dialoguePreview
                });
                stopTimer();
                var maxLen = getDiscordMaxMessageLength();
                if (result.translated.length > maxLen) {
                    hapticError();
                    toast.update({
                        title: format('OUTGOING_OVER_LIMIT_TOAST', {
                            max: maxLen
                        }),
                        content: undefined,
                        progress: undefined,
                        duration: 3200
                    });
                    openOutgoingSheet({
                        channelId,
                        replyToMessageId,
                        originalText: parsed.text,
                        initialTargetLang: parsed.targetLang,
                        initialResult: result,
                        onConfirmSend: (translatedText)=>{
                            void sendWithContent(translatedText);
                        },
                        onSendOriginal: ()=>{
                            void sendWithContent(parsed.text);
                        }
                    });
                    return undefined;
                }
                hapticSuccess();
                toast.update({
                    title: result.cached ? format('OUTGOING_SENT_CACHED', {
                        model: result.usedModel
                    }) : format('OUTGOING_SENT_TIMED', {
                        model: result.usedModel,
                        sec: (result.latencyMs / 1000).toFixed(1)
                    }),
                    content: undefined,
                    progress: undefined,
                    duration: 1400
                });
                return await sendWithContent(result.translated);
            } catch (error) {
                stopTimer();
                hapticError();
                void unbound.metro.common.Clipboard.setString(parsed.text);
                toast.update({
                    title: messages.TRANSLATE_ERROR,
                    content: `${messages.OUTGOING_COPIED_BACKUP}: ${error instanceof Error ? error.message : String(error)}`,
                    progress: undefined,
                    duration: 6000,
                    buttons: [
                        {
                            content: messages.OUTGOING_SEND_ORIGINAL,
                            variant: 'secondary',
                            onPress: ()=>{
                                toast.close();
                                void sendWithContent(parsed.text);
                            }
                        }
                    ]
                });
            }
        });
    });
    if (typeof actions.editMessage === 'function') {
        cleanupOutgoingEditPatch = unbound.patcher.instead(actions, 'editMessage', (param)=>{
            var args = param.args, self = param.this, original = param.original;
            var callOriginal = (nextArgs)=>runWithOutgoingSendBypass(()=>original.apply(self, nextArgs));
            if (isBypassingOutgoingSend()) {
                return callOriginal(args);
            }
            var _args = _to_array(args), channelId = _args[0], messageId = _args[1], message = _args[2], rest = _args.slice(3);
            if (!channelId || !messageId || !message || typeof message.content !== 'string') {
                return callOriginal(args);
            }
            var parsed = parseOutgoingMessage(message.content, {
                channelEnabled: isChannelOutgoingTranslated(channelId),
                prefixEnabled: settings.outgoingPrefixEnabled ?? true,
                outgoingLang: settings.outgoingLang ?? 'English'
            });
            if (parsed.action === 'passthrough') {
                return callOriginal(args);
            }
            if (parsed.action === 'raw') {
                return callOriginal([
                    channelId,
                    messageId,
                    {
                        ...message,
                        content: parsed.text
                    },
                    ...rest
                ]);
            }
            var editWithContent = (content)=>callOriginal([
                    channelId,
                    messageId,
                    {
                        ...message,
                        content
                    },
                    ...rest
                ]);
            if (!getConfiguredApiKeys().length) {
                void unbound.metro.common.Clipboard.setString(parsed.text);
                unbound.toasts.show({
                    title: messages.SYNC_NO_KEY,
                    content: messages.OUTGOING_COPIED_BACKUP
                });
                return Promise.resolve();
            }
            if (settings.outgoingConfirm) {
                openOutgoingSheet({
                    channelId,
                    messageId,
                    mode: 'edit',
                    originalText: parsed.text,
                    initialTargetLang: parsed.targetLang,
                    onConfirmSend: (translatedText)=>{
                        void editWithContent(translatedText);
                    },
                    onSendOriginal: ()=>{
                        void editWithContent(parsed.text);
                    }
                });
                return Promise.resolve();
            }
            return enqueueChannelSend(channelId, async ()=>{
                var toast = unbound.toasts.show({
                    id: `gemini-outgoing-edit-${channelId}`,
                    icon: settings.animationsEnabled === false ? 'LanguageIcon' : ToastSparkleIcon,
                    title: format('OUTGOING_TRANSLATING_TO', {
                        lang: parsed.targetLang
                    })
                });
                try {
                    var result = await translateOutgoingText(channelId, parsed.text, parsed.targetLang, {
                        messageId
                    });
                    var maxLen = getDiscordMaxMessageLength();
                    if (result.translated.length > maxLen) {
                        hapticError();
                        toast.update({
                            title: format('OUTGOING_OVER_LIMIT_TOAST', {
                                max: maxLen
                            }),
                            duration: 3200
                        });
                        openOutgoingSheet({
                            channelId,
                            messageId,
                            mode: 'edit',
                            originalText: parsed.text,
                            initialTargetLang: parsed.targetLang,
                            initialResult: result,
                            onConfirmSend: (translatedText)=>{
                                void editWithContent(translatedText);
                            },
                            onSendOriginal: ()=>{
                                void editWithContent(parsed.text);
                            }
                        });
                        return undefined;
                    }
                    hapticSuccess();
                    toast.update({
                        title: format('OUTGOING_EDITED', {
                            model: result.usedModel
                        }),
                        duration: 1400
                    });
                    return await editWithContent(result.translated);
                } catch (error) {
                    hapticError();
                    void unbound.metro.common.Clipboard.setString(parsed.text);
                    toast.update({
                        title: messages.TRANSLATE_ERROR,
                        content: `${messages.OUTGOING_COPIED_BACKUP}: ${error instanceof Error ? error.message : String(error)}`,
                        duration: 6000,
                        buttons: [
                            {
                                content: messages.OUTGOING_SEND_ORIGINAL,
                                variant: 'secondary',
                                onPress: ()=>{
                                    toast.close();
                                    void editWithContent(parsed.text);
                                }
                            }
                        ]
                    });
                }
            });
        });
    }
}function ChatsTab(param) {
    var icons = param.icons, onAddCurrentChannel = param.onAddCurrentChannel, onAddCurrentOutgoingChannel = param.onAddCurrentOutgoingChannel;
    useMessages();
    var autoTranslateChannels = useSetting('autoTranslateChannels');
    var outgoingLang = useSetting('outgoingLang');
    var outgoingChannels = useSetting('outgoingChannels');
    var outgoingConfirm = useSetting('outgoingConfirm');
    var outgoingPrefixEnabled = useSetting('outgoingPrefixEnabled');
    var skipBotMessages = useSetting('skipBotMessages');
    var autoTranslateHistory = useSetting('autoTranslateHistory');
    var autoTranslateOnScroll = useSetting('autoTranslateOnScroll');
    var autoTranslateBatchSize = useSetting('autoTranslateBatchSize');
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 20
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 14,
        style: {
            padding: 12
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted"
    }, messages.SLASH_COMMANDS_HINT_TITLE), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        style: {
            marginTop: 4
        }
    }, messages.SLASH_COMMANDS_HINT_BODY)), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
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
    }, messages.OUTGOING_QUICK_LANG_TITLE), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 8
        }
    }, QUICK_LANGUAGES.map((lang)=>{
        var selected = outgoingLang.trim().toLowerCase() === lang.value.toLowerCase();
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: lang.value,
            variant: selected ? 'primary' : 'secondary',
            size: "sm",
            text: lang.label,
            onPress: ()=>settings.outgoingLang = lang.value
        });
    }))), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_OUTGOING
    }, [
        /*#__PURE__*/ React.createElement(unbound.ui.InputRow, {
            key: "__outgoing_lang",
            label: messages.OUTGOING_LANG,
            placeholder: messages.OUTGOING_LANG_PLACEHOLDER,
            value: outgoingLang,
            onChange: (value)=>settings.outgoingLang = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__outgoing_confirm",
            icon: icons.pencil,
            label: messages.OUTGOING_CONFIRM,
            subLabel: messages.OUTGOING_CONFIRM_SUB,
            value: outgoingConfirm,
            onValueChange: (value)=>settings.outgoingConfirm = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__outgoing_prefix",
            icon: icons.wand,
            label: messages.OUTGOING_PREFIX_ENABLED,
            subLabel: messages.OUTGOING_PREFIX_ENABLED_SUB,
            value: outgoingPrefixEnabled,
            onValueChange: (value)=>settings.outgoingPrefixEnabled = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.Row, {
            key: "__outgoing_add_current",
            icon: icons.sparkles,
            label: messages.OUTGOING_ADD_CURRENT_CHANNEL,
            subLabel: messages.OUTGOING_ADD_CURRENT_CHANNEL_SUB,
            onPress: onAddCurrentOutgoingChannel
        }),
        ...outgoingChannels.length === 0 ? [
            /*#__PURE__*/ React.createElement(unbound.ui.Row, {
                key: "__outgoing_empty",
                label: messages.OUTGOING_EMPTY,
                disabled: true
            })
        ] : [
            ...outgoingChannels.map((channelId)=>{
                var info = getChannelLabel(channelId);
                return /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
                    key: `out_${channelId}`,
                    icon: icons.language,
                    label: info.title,
                    subLabel: info.subtitle,
                    value: true,
                    onValueChange: ()=>toggleChannelOutgoingTranslate(channelId)
                });
            }),
            /*#__PURE__*/ React.createElement(unbound.ui.Row, {
                key: "__outgoing_disable_all",
                icon: icons.trash,
                label: messages.OUTGOING_DISABLE_ALL_CHANNELS,
                variant: "danger",
                onPress: disableAllOutgoingChannels
            })
        ]
    ])), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_AUTO_TRANSLATE
    }, [
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__auto_history",
            icon: icons.clock,
            label: messages.AUTO_TRANSLATE_HISTORY,
            subLabel: messages.AUTO_TRANSLATE_HISTORY_SUB,
            value: autoTranslateHistory,
            onValueChange: (value)=>settings.autoTranslateHistory = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__auto_scroll",
            icon: icons.refresh,
            label: messages.AUTO_TRANSLATE_ON_SCROLL,
            subLabel: messages.AUTO_TRANSLATE_ON_SCROLL_SUB,
            value: autoTranslateOnScroll,
            onValueChange: (value)=>settings.autoTranslateOnScroll = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SegmentedRow, {
            key: "__batch_size",
            label: messages.AUTO_TRANSLATE_BATCH_SIZE,
            subLabel: messages.AUTO_TRANSLATE_BATCH_SIZE_SUB,
            value: autoTranslateBatchSize,
            options: [
                {
                    value: '10',
                    label: messages.BATCH_10
                },
                {
                    value: '20',
                    label: messages.BATCH_20
                },
                {
                    value: '30',
                    label: messages.BATCH_30
                }
            ],
            onChange: (value)=>settings.autoTranslateBatchSize = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__skip_bots",
            icon: icons.robot,
            label: messages.SKIP_BOTS,
            subLabel: messages.SKIP_BOTS_SUB,
            value: skipBotMessages,
            onValueChange: (value)=>settings.skipBotMessages = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.Row, {
            key: "__add_current",
            icon: icons.sparkles,
            label: messages.ADD_CURRENT_CHANNEL,
            subLabel: messages.ADD_CURRENT_CHANNEL_SUB,
            onPress: onAddCurrentChannel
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
                    icon: icons.language,
                    label: info.title,
                    subLabel: info.subtitle,
                    value: true,
                    onValueChange: ()=>toggleChannelAutoTranslate(channelId)
                });
            }),
            /*#__PURE__*/ React.createElement(unbound.ui.Row, {
                key: "__disable_all_channels",
                icon: icons.trash,
                label: messages.DISABLE_ALL_CHANNELS,
                variant: "danger",
                onPress: disableAllAutoTranslateChannels
            })
        ]
    ]));
}function GeneralTab(param) {
    var icons = param.icons;
    useMessages();
    var apiKey = useSetting('apiKey');
    var extraApiKeys = useSetting('extraApiKeys');
    var apiBaseUrl = useSetting('apiBaseUrl');
    var targetLang = useSetting('targetLang');
    var smartTwoWay = useSetting('smartTwoWay');
    var secondaryLang = useSetting('secondaryLang');
    var contextEnabled = useSetting('contextEnabled');
    var display = useSetting('display');
    var inlineStyle = useSetting('inlineStyle');
    var autoCopy = useSetting('autoCopy');
    var showModelTag = useSetting('showModelTag');
    var animationsEnabled = useSetting('animationsEnabled');
    var totalKeyCount = parseApiKeys(apiKey ?? '', extraApiKeys ?? '').length;
    var extraKeysSubLabel = totalKeyCount > 1 ? format('EXTRA_API_KEYS_ACTIVE', {
        count: totalKeyCount
    }) : messages.EXTRA_API_KEYS_SUB;
    var displayDescription = display === 'sheet' ? messages.DISPLAY_SHEET_SUB : display === 'toast' ? messages.DISPLAY_TOAST_SUB : messages.DISPLAY_INLINE_SUB;
    var inlineStyleDescription = inlineStyle === 'replace' ? messages.INLINE_STYLE_REPLACE_SUB : messages.INLINE_STYLE_BELOW_SUB;
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 20
    }, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_AUTH
    }, /*#__PURE__*/ React.createElement(unbound.ui.SecretRow, {
        label: messages.API_KEY,
        placeholder: messages.API_KEY_PLACEHOLDER,
        value: apiKey,
        onChange: (value)=>settings.apiKey = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.MultilineRow, {
        label: messages.EXTRA_API_KEYS,
        subLabel: extraKeysSubLabel,
        placeholder: messages.EXTRA_API_KEYS_PLACEHOLDER,
        value: extraApiKeys,
        onChange: (value)=>settings.extraApiKeys = value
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
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: icons.refresh,
        label: messages.SMART_TWO_WAY,
        subLabel: messages.SMART_TWO_WAY_SUB,
        value: smartTwoWay,
        onValueChange: (value)=>settings.smartTwoWay = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.InputRow, {
        label: messages.SECONDARY_LANG,
        placeholder: messages.SECONDARY_LANG_PLACEHOLDER,
        value: secondaryLang,
        disabled: !smartTwoWay,
        onChange: (value)=>settings.secondaryLang = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: icons.sparkles,
        label: messages.CONTEXT_ENABLED,
        subLabel: messages.CONTEXT_ENABLED_SUB,
        value: contextEnabled,
        onValueChange: (value)=>settings.contextEnabled = value
    }))), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_APPEARANCE
    }, [
        /*#__PURE__*/ React.createElement(unbound.ui.SegmentedRow, {
            key: "__display_mode",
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
        }),
        ...display === 'inline' ? [
            /*#__PURE__*/ React.createElement(unbound.ui.SegmentedRow, {
                key: "__inline_style",
                label: messages.INLINE_STYLE_TITLE,
                subLabel: inlineStyleDescription,
                value: inlineStyle,
                options: [
                    {
                        value: 'below',
                        label: messages.INLINE_STYLE_BELOW
                    },
                    {
                        value: 'replace',
                        label: messages.INLINE_STYLE_REPLACE
                    }
                ],
                onChange: (value)=>{
                    settings.inlineStyle = value;
                    refreshInlineFormatting();
                }
            })
        ] : [],
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__auto_copy",
            icon: icons.copy,
            label: messages.AUTO_COPY,
            subLabel: messages.AUTO_COPY_SUB,
            value: autoCopy,
            onValueChange: (value)=>settings.autoCopy = value
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__show_tag",
            icon: icons.pencil,
            label: messages.SHOW_MODEL_TAG,
            subLabel: messages.SHOW_MODEL_TAG_SUB,
            value: showModelTag,
            onValueChange: (value)=>{
                settings.showModelTag = value;
                refreshInlineFormatting();
            }
        }),
        /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: "__animations_enabled",
            icon: icons.sparkles,
            label: messages.ANIMATIONS_ENABLED,
            subLabel: messages.ANIMATIONS_ENABLED_SUB,
            value: animationsEnabled,
            onValueChange: (value)=>settings.animationsEnabled = value
        })
    ]));
}function shortenModelName(shortId) {
    return shortId.replace(/^gemini-/, '').replace(/-latest$/, '★');
}
function SettingsHero(param) {
    var tab = param.tab, currentVersion = param.currentVersion, hasKey = param.hasKey, keyCount = param.keyCount, preferredModel = param.preferredModel, models = param.models, enabledModels = param.enabledModels, topModel = param.topModel, dailyUsageToday = param.dailyUsageToday, resetInLabel = param.resetInLabel, updateInfo = param.updateInfo, syncing = param.syncing, scanning = param.scanning, scanProgress = param.scanProgress, updating = param.updating, animationsEnabled = param.animationsEnabled, languageIcon = param.languageIcon, onSelectTab = param.onSelectTab, onSyncPress = param.onSyncPress, onUpdatePress = param.onUpdatePress;
    useMessages();
    var enabledCount = enabledModels.length;
    var isBusy = syncing || scanning;
    var statusColor = isBusy ? 'text-brand' : !hasKey || !models.length ? 'text-feedback-warning' : enabledCount === 0 ? 'text-feedback-critical' : 'text-feedback-positive';
    var dotColor = isBusy ? BRAND_COLOR : !hasKey || !models.length ? WARNING_COLOR : enabledCount === 0 ? CRITICAL_COLOR : POSITIVE_COLOR;
    var resolvedTop = topModel ?? enabledModels[0];
    var isTopPinned = Boolean(preferredModel && resolvedTop && resolvedTop.shortId === preferredModel);
    var statusText = scanning && scanProgress ? format('SCAN_PROGRESS', {
        done: scanProgress.done,
        total: scanProgress.total,
        ok: scanProgress.ok
    }) : syncing ? messages.SYNC_MODELS_LOADING : !hasKey ? messages.HERO_NO_KEY : !models.length ? messages.HERO_NO_MODELS : enabledCount === 0 ? messages.HERO_ALL_DISABLED : format('HERO_READY', {
        enabled: enabledCount,
        total: models.length,
        top: resolvedTop.shortId
    });
    var scanRatio = scanning && scanProgress && scanProgress.total > 0 ? scanProgress.done / scanProgress.total : 0;
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 12
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 18,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 12
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        spacing: 12
    }, /*#__PURE__*/ React.createElement(PulsingIconBadge, {
        icon: languageIcon,
        size: 46,
        iconSize: 24,
        radius: 14,
        active: isBusy,
        animated: animationsEnabled
    }), /*#__PURE__*/ React.createElement(ReactNative.View, {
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
    }), keyCount > 1 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: format('HERO_KEYS_BADGE', {
                count: keyCount
            })
        },
        variant: "secondary"
    }) : null, updateInfo?.hasUpdate ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: messages.UPDATE_BADGE_NEW
        },
        variant: "expressive"
    }) : null), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            marginTop: 4
        }
    }, /*#__PURE__*/ React.createElement(LiveStatusDot, {
        color: dotColor,
        pulse: isBusy || hasKey && enabledCount > 0,
        size: 7,
        animated: animationsEnabled
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: statusColor,
        numberOfLines: 1,
        style: {
            flex: 1
        }
    }, statusText)))), hasKey ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.HERO_METRIC_MODELS), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/bold",
        color: "mobile-text-heading-primary",
        style: {
            marginTop: 2
        }
    }, models.length ? `${enabledCount}/${models.length}` : '—')), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.HERO_METRIC_TODAY), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/bold",
        color: "text-brand",
        numberOfLines: 1,
        style: {
            marginTop: 2
        }
    }, `${dailyUsageToday} • ${resetInLabel}`)), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.HERO_METRIC_ACTIVE), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/bold",
        color: "text-feedback-positive",
        numberOfLines: 1,
        style: {
            marginTop: 3
        }
    }, resolvedTop ? `${isTopPinned ? '★ ' : ''}${shortenModelName(resolvedTop.shortId)}` : '—'))) : null, scanning && scanProgress ? /*#__PURE__*/ React.createElement(AnimatedProgressBar, {
        progress: scanRatio,
        color: BRAND_COLOR,
        height: 5,
        animated: animationsEnabled
    }) : null, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "primary",
        size: "sm",
        text: messages.HERO_SYNC_BTN,
        loading: syncing,
        disabled: syncing || scanning,
        onPress: onSyncPress,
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
        onPress: onUpdatePress,
        style: {
            flex: 1
        }
    })))), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            gap: 4,
            padding: 4,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'general' ? 'primary' : 'tertiary',
        size: "sm",
        text: messages.TAB_GENERAL,
        onPress: ()=>onSelectTab('general'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'chats' ? 'primary' : 'tertiary',
        size: "sm",
        text: messages.TAB_CHATS,
        onPress: ()=>onSelectTab('chats'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'models' ? 'primary' : 'tertiary',
        size: "sm",
        text: models.length ? format('TAB_MODELS', {
            enabled: enabledCount
        }) : messages.TAB_MODELS_SHORT,
        onPress: ()=>onSelectTab('models'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'more' ? 'primary' : 'tertiary',
        size: "sm",
        text: updateInfo?.hasUpdate ? `${messages.TAB_MORE} •` : messages.TAB_MORE,
        onPress: ()=>onSelectTab('more'),
        style: {
            flex: 1
        }
    })));
}function shortChipName(shortId) {
    return shortId.replace(/^gemini-/, '').replace(/-latest$/, '★');
}
function ModelsTab(param) {
    var models = param.models, preferredModel = param.preferredModel, keyFingerprints = param.keyFingerprints, disabledSet = param.disabledSet, workingSet = param.workingSet, noQuotaSet = param.noQuotaSet, dailyUsage = param.dailyUsage, resetInLabel = param.resetInLabel, enabledCount = param.enabledCount, syncing = param.syncing, scanning = param.scanning, scanProgress = param.scanProgress, testing = param.testing, speedResult = param.speedResult, cacheCount = param.cacheCount, animationsEnabled = param.animationsEnabled, icons = param.icons, onManualSync = param.onManualSync, onScanModels = param.onScanModels, onResetCooldowns = param.onResetCooldowns, onOpenAiStudio = param.onOpenAiStudio, onSpeedTest = param.onSpeedTest, onClearCache = param.onClearCache, onSelectPreferredModel = param.onSelectPreferredModel, onToggleModel = param.onToggleModel, onEnableAll = param.onEnableAll, onEnableTopThree = param.onEnableTopThree, onDisableAll = param.onDisableAll;
    useMessages();
    var autoRefreshModels = useSetting('autoRefreshModels');
    var fastMode = useSetting('fastMode');
    var orderedModels = applyPreferredModel(models, preferredModel);
    var pinCandidates = orderedModels.filter((m)=>!noQuotaSet.has(m.shortId)).slice(0, 8);
    var syncSubtitle = models.length ? format('SYNC_MODELS_SUMMARY', {
        enabled: enabledCount,
        total: models.length
    }) : messages.SYNC_MODELS_EMPTY;
    var scanSubLabel = scanning && scanProgress ? format('SCAN_PROGRESS', {
        done: scanProgress.done,
        total: scanProgress.total,
        ok: scanProgress.ok
    }) : workingSet.size > 0 ? format('SCAN_FOUND_SUMMARY', {
        working: workingSet.size,
        noQuota: noQuotaSet.size
    }) : messages.SCAN_WORKING_SUB;
    var speedSubLabel = speedResult ? format('SPEED_TEST_TOAST', {
        model: speedResult.usedModel,
        ms: speedResult.latencyMs,
        text: speedResult.translated
    }) : messages.SPEED_TEST_SUB;
    var modelListTitle = models.length ? format('SECTION_MODEL_LIST', {
        enabled: enabledCount,
        total: models.length
    }) : messages.SECTION_MODEL_LIST_EMPTY;
    var speedGaugeColor = speedResult ? speedResult.latencyMs < 1000 ? POSITIVE_COLOR : speedResult.latencyMs < 2500 ? WARNING_COLOR : CRITICAL_COLOR : BRAND_COLOR;
    var speedGaugeFill = speedResult ? Math.max(0.15, Math.min(1, 1 - speedResult.latencyMs / 4000)) : 0;
    var scanRatio = scanning && scanProgress && scanProgress.total > 0 ? scanProgress.done / scanProgress.total : models.length > 0 && workingSet.size + noQuotaSet.size > 0 ? workingSet.size / Math.max(1, workingSet.size + noQuotaSet.size) : 0;
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 16
    }, scanning && scanProgress ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 10
    }, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8
        }
    }, /*#__PURE__*/ React.createElement(LiveStatusDot, {
        color: BRAND_COLOR,
        pulse: true,
        size: 8,
        animated: animationsEnabled
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/semibold",
        color: "mobile-text-heading-primary",
        style: {
            flex: 1
        }
    }, format('SCAN_PROGRESS', {
        done: scanProgress.done,
        total: scanProgress.total,
        ok: scanProgress.ok
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: `${Math.round(scanRatio * 100)}%`
        },
        variant: "primary"
    })), /*#__PURE__*/ React.createElement(AnimatedProgressBar, {
        progress: scanRatio,
        color: BRAND_COLOR,
        height: 7,
        animated: animationsEnabled
    }))) : workingSet.size > 0 || noQuotaSet.size > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 12
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        justify: "space-between",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted"
    }, format('SCAN_FOUND_SUMMARY', {
        working: workingSet.size,
        noQuota: noQuotaSet.size
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: `${workingSet.size} ✓`
        },
        variant: "primary"
    })), /*#__PURE__*/ React.createElement(AnimatedProgressBar, {
        progress: scanRatio,
        color: POSITIVE_COLOR,
        height: 5,
        animated: animationsEnabled
    }))) : null, speedResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        justify: "space-between",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            flex: 1
        }
    }, /*#__PURE__*/ React.createElement(LiveStatusDot, {
        color: speedGaugeColor,
        pulse: false,
        size: 8,
        animated: animationsEnabled
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/bold",
        color: "mobile-text-heading-primary",
        numberOfLines: 1,
        style: {
            flex: 1
        }
    }, speedResult.usedModel)), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
        type: {
            text: `${speedResult.latencyMs} ms`
        },
        variant: "primary"
    })), /*#__PURE__*/ React.createElement(AnimatedProgressBar, {
        progress: speedGaugeFill,
        color: speedGaugeColor,
        height: 6,
        animated: animationsEnabled
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        numberOfLines: 2
    }, speedResult.translated))) : null, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_MODELS
    }, /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: icons.sparkles,
        label: messages.FAST_MODE,
        subLabel: messages.FAST_MODE_SUB,
        value: fastMode,
        onValueChange: (value)=>settings.fastMode = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
        icon: icons.clock,
        label: messages.AUTO_REFRESH,
        subLabel: messages.AUTO_REFRESH_SUB,
        value: autoRefreshModels,
        onValueChange: (value)=>settings.autoRefreshModels = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.sparkles,
        label: scanning ? messages.SCAN_STOP_BTN : messages.SCAN_WORKING_BTN,
        subLabel: scanSubLabel,
        disabled: syncing,
        onPress: onScanModels
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.refresh,
        label: messages.RESET_COOLDOWNS,
        subLabel: format('QUOTA_TODAY_SUMMARY', {
            used: dailyUsage.totalToday,
            reset: resetInLabel
        }),
        disabled: scanning,
        onPress: onResetCooldowns
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.refresh,
        label: messages.SYNC_MODELS,
        subLabel: syncSubtitle,
        disabled: syncing || scanning,
        onPress: onManualSync
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.wand,
        label: messages.SPEED_TEST,
        subLabel: speedSubLabel,
        trailing: speedResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Badge, {
            type: {
                text: `${speedResult.latencyMs}ms`
            },
            variant: "primary"
        }) : undefined,
        disabled: testing,
        onPress: onSpeedTest
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.language,
        label: messages.OPEN_AI_STUDIO,
        subLabel: messages.OPEN_AI_STUDIO_SUB,
        onPress: onOpenAiStudio
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.trash,
        label: messages.CLEAR_CACHE,
        subLabel: format('CLEAR_CACHE_SUB', {
            count: cacheCount
        }),
        disabled: cacheCount === 0,
        onPress: onClearCache
    })), pinCandidates.length > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/semibold",
        color: "text-muted"
    }, messages.PINNED_MODEL_TITLE), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        style: {
            marginTop: 2,
            marginBottom: 10
        }
    }, messages.PINNED_MODEL_SUB), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: 6
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        key: "__auto_pin",
        variant: !preferredModel ? 'primary' : 'secondary',
        size: "sm",
        text: messages.PINNED_MODEL_AUTO,
        onPress: ()=>onSelectPreferredModel('')
    }), pinCandidates.map((model)=>{
        var isPinned = preferredModel === model.shortId;
        return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
            key: `pin_${model.shortId}`,
            variant: isPinned ? 'primary' : 'secondary',
            size: "sm",
            text: `${isPinned ? '★ ' : ''}${shortChipName(model.shortId)}`,
            onPress: ()=>onSelectPreferredModel(isPinned ? '' : model.shortId)
        });
    }))) : null, models.length > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.MODELS_QUICK_ALL,
        onPress: onEnableAll,
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.MODELS_QUICK_TOP3,
        onPress: onEnableTopThree,
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.MODELS_QUICK_NONE,
        onPress: onDisableAll,
        style: {
            flex: 1
        }
    })) : null, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: modelListTitle
    }, orderedModels.length === 0 ? /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.refresh,
        label: messages.MODEL_LIST_EMPTY_TITLE,
        subLabel: messages.MODEL_LIST_EMPTY_SUB,
        disabled: syncing,
        onPress: onManualSync
    }) : orderedModels.map((model, index)=>{
        var cooldownSec = getMinModelCooldownSeconds(model.shortId, keyFingerprints);
        var isPinned = preferredModel === model.shortId;
        var isNoQuota = noQuotaSet.has(model.shortId);
        var isDaily = dailyUsage.exhausted.has(model.shortId);
        var isVerified = workingSet.has(model.shortId);
        var used = dailyUsage.counts[model.shortId] ?? 0;
        var usageBadge = formatUsageBadge(model.shortId, used, messages.USAGE_TODAY_UNIT);
        var statusTag = null;
        if (isNoQuota) {
            statusTag = messages.MODEL_STATUS_NO_QUOTA;
        } else if (isDaily) {
            statusTag = messages.MODEL_STATUS_DAILY_LIMIT;
        } else if (cooldownSec > 0) {
            statusTag = format('MODEL_COOLDOWN', {
                sec: cooldownSec
            });
        } else if (isVerified) {
            statusTag = messages.MODEL_STATUS_OK;
        }
        var details = [
            model.shortId,
            tierLabel(model.tier),
            statusTag,
            usageBadge || null
        ].filter(Boolean).join(' • ');
        return /*#__PURE__*/ React.createElement(unbound.ui.SwitchRow, {
            key: model.shortId,
            icon: model.tier === 'lite' ? icons.wand : icons.sparkles,
            label: `${isPinned ? '★ ' : ''}#${index + 1} · ${model.displayName}`,
            subLabel: details,
            value: !disabledSet.has(model.shortId),
            onValueChange: (enabled)=>onToggleModel(model.shortId, enabled)
        });
    })));
}function MoreTab(param) {
    var stats = param.stats, updateInfo = param.updateInfo, currentVersion = param.currentVersion, updating = param.updating, animationsEnabled = param.animationsEnabled, icons = param.icons, onResetStats = param.onResetStats, onUpdatePress = param.onUpdatePress;
    useMessages();
    var glossary = useSetting('glossary');
    var autoUpdate = useSetting('autoUpdate');
    var customPrompt = useSetting('customPrompt');
    var updateSubLabel = updateInfo ? updateInfo.hasUpdate ? format('UPDATE_STATUS_AVAILABLE', {
        version: updateInfo.remoteVersion
    }) : format('UPDATE_STATUS_LATEST', {
        version: updateInfo.currentVersion
    }) : format('UPDATE_STATUS_IDLE', {
        version: currentVersion
    });
    var avgSpeedDisplay = stats.avgLatencyMs > 0 ? `${(stats.avgLatencyMs / 1000).toFixed(1)}s` : '—';
    var cacheRate = stats.total > 0 ? stats.cacheHits / stats.total : 0;
    var cachePercent = Math.round(cacheRate * 100);
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 20
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 16,
        style: {
            padding: 14
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 12
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-sm/semibold",
        color: "text-muted"
    }, messages.SECTION_STATS), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1,
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 6,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-lg/bold",
        color: "mobile-text-heading-primary"
    }, stats.total), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.STATS_TOTAL)), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1,
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 6,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-lg/bold",
        color: "text-feedback-positive"
    }, stats.cacheHits), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.STATS_CACHED)), /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flex: 1,
            alignItems: 'center',
            paddingVertical: 10,
            paddingHorizontal: 6,
            borderRadius: 12,
            backgroundColor: SURFACE_TINT,
            borderWidth: 1,
            borderColor: SURFACE_BORDER
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-lg/bold",
        color: "text-brand"
    }, avgSpeedDisplay), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.STATS_AVG_SPEED))), stats.total > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 6
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        justify: "space-between",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.STATS_CACHE_EFFICIENCY), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/bold",
        color: "text-feedback-positive"
    }, `${cachePercent}%`)), /*#__PURE__*/ React.createElement(AnimatedProgressBar, {
        progress: cacheRate,
        color: POSITIVE_COLOR,
        height: 6,
        animated: animationsEnabled
    })) : null, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        align: "center",
        justify: "space-between",
        spacing: 8
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        style: {
            flex: 1
        }
    }, stats.topModel ? format('STATS_TOP_MODEL', {
        model: stats.topModel.name,
        count: stats.topModel.count
    }) : messages.STATS_EMPTY), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "secondary",
        size: "sm",
        text: messages.STATS_RESET,
        disabled: stats.total === 0,
        onPress: onResetStats
    })))), /*#__PURE__*/ React.createElement(unbound.ui.Section, {
        title: messages.SECTION_GLOSSARY
    }, /*#__PURE__*/ React.createElement(unbound.ui.MultilineRow, {
        label: messages.GLOSSARY_LABEL,
        subLabel: messages.GLOSSARY_SUB,
        placeholder: messages.GLOSSARY_PLACEHOLDER,
        value: glossary,
        onChange: (value)=>settings.glossary = value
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
        icon: icons.download,
        label: messages.AUTO_UPDATE,
        subLabel: messages.AUTO_UPDATE_SUB,
        value: autoUpdate,
        onValueChange: (value)=>settings.autoUpdate = value
    }), /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.refresh,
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
        onPress: onUpdatePress
    })));
}var AI_STUDIO_RATE_LIMIT_URL = 'https://aistudio.google.com/rate-limit';
function SettingsPanel() {
    useMessages();
    var apiKey = useSetting('apiKey');
    var extraApiKeys = useSetting('extraApiKeys');
    var disabledModels = useSetting('disabledModels');
    var preferredModel = useSetting('preferredModel');
    var animationsEnabled = useSetting('animationsEnabled');
    var _useState = _sliced_to_array(React.useState('general'), 2), tab = _useState[0], setTab = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(()=>getCachedModels()), 2), models = _useState1[0], setModels = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(false), 2), syncing = _useState2[0], setSyncing = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(false), 2), scanning = _useState3[0], setScanning = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(null), 2), scanProgress = _useState4[0], setScanProgress = _useState4[1];
    var _useState5 = _sliced_to_array(React.useState(false), 2), updating = _useState5[0], setUpdating = _useState5[1];
    var _useState6 = _sliced_to_array(React.useState(false), 2), testing = _useState6[0], setTesting = _useState6[1];
    var _useState7 = _sliced_to_array(React.useState(null), 2), speedResult = _useState7[0], setSpeedResult = _useState7[1];
    var _useState8 = _sliced_to_array(React.useState(()=>getCacheSize()), 2), cacheCount = _useState8[0], setCacheCount = _useState8[1];
    var _useState9 = _sliced_to_array(React.useState(()=>getTranslationStats()), 2), stats = _useState9[0], setStats = _useState9[1];
    var _useState10 = _sliced_to_array(React.useState(()=>getCachedUpdateInfo()), 2), updateInfo = _useState10[0], setUpdateInfo = _useState10[1];
    var _useState11 = _sliced_to_array(React.useState(0), 2), setQuotaTick = _useState11[1];
    var scanRunIdRef = React.useRef(0);
    var scanAbortRef = React.useRef(null);
    var apiKeys = parseApiKeys(apiKey ?? '', extraApiKeys ?? '');
    var keyFingerprints = apiKeys.map((k)=>getKeyFingerprint(k)).filter(Boolean);
    var pinnedModel = (preferredModel ?? '').trim();
    var currentVersion = getCurrentVersion();
    var disabledSet = new Set(disabledModels ?? []);
    var _getAggregatedQuotaOverview = getAggregatedQuotaOverview(apiKeys), workingSet = _getAggregatedQuotaOverview.workingSet, noQuotaSet = _getAggregatedQuotaOverview.noQuotaSet, dailyUsage = _getAggregatedQuotaOverview.dailyUsage;
    var resetInLabel = formatDurationMs(getMsUntilPacificMidnight());
    var enabledModels = models.filter((model)=>!disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId));
    var topModel = pickActiveTopModel(models, disabledSet, noQuotaSet, dailyUsage.exhausted, Date.now(), pinnedModel, keyFingerprints);
    var hasKey = apiKeys.length > 0;
    var icons = {
        language: unbound.assets.getIdByName('LanguageIcon'),
        sparkles: unbound.assets.getIdByName('SparklesIcon'),
        wand: unbound.assets.getIdByName('MagicWandIcon'),
        clock: unbound.assets.getIdByName('ClockIcon'),
        refresh: unbound.assets.getIdByName('RefreshIcon'),
        download: unbound.assets.getIdByName('DownloadIcon'),
        copy: unbound.assets.getIdByName('CopyIcon'),
        pencil: unbound.assets.getIdByName('PencilIcon'),
        trash: unbound.assets.getIdByName('TrashIcon'),
        robot: unbound.assets.getIdByName('RobotIcon')
    };
    React.useEffect(()=>{
        var cancelled = false;
        void checkForUpdate().then((info)=>{
            if (!cancelled) setUpdateInfo(info);
        }).catch(()=>undefined);
        return ()=>{
            cancelled = true;
            scanRunIdRef.current += 1;
            scanAbortRef.current?.abort();
            scanAbortRef.current = null;
        };
    }, []);
    function handleSelectTab(nextTab) {
        if (nextTab !== tab) {
            hapticLight();
        }
        if (nextTab === 'models') {
            setModels(getCachedModels());
            setCacheCount(getCacheSize());
            setQuotaTick((n)=>n + 1);
        } else if (nextTab === 'more') {
            setStats(getTranslationStats());
        }
        setTab(nextTab);
    }
    async function handleManualSync() {
        var keys = getConfiguredApiKeys();
        if (!keys.length) {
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
            var fresh = await fetchAndFilterModels(keys, {
                resetCooldowns: true
            });
            setModels(fresh);
            setQuotaTick((n)=>n + 1);
            hapticSuccess();
            unbound.toasts.show({
                title: format('SYNC_MODELS_DONE', {
                    count: fresh.length
                })
            });
        } catch (error) {
            hapticError();
            unbound.toasts.show({
                title: messages.TRANSLATE_ERROR,
                content: error instanceof Error ? error.message : String(error)
            });
        } finally{
            setSyncing(false);
        }
    }
    async function handleScanModels() {
        if (scanning) {
            scanRunIdRef.current += 1;
            scanAbortRef.current?.abort();
            scanAbortRef.current = null;
            setScanning(false);
            return;
        }
        var keys = getConfiguredApiKeys();
        if (!keys.length) {
            unbound.toasts.show({
                title: messages.SYNC_NO_KEY
            });
            return;
        }
        var pool = models;
        if (!pool.length) {
            setSyncing(true);
            try {
                pool = await fetchAndFilterModels(keys);
                setModels(pool);
            } catch (error) {
                unbound.toasts.show({
                    title: messages.TRANSLATE_ERROR,
                    content: error instanceof Error ? error.message : String(error)
                });
                return;
            } finally{
                setSyncing(false);
            }
        }
        if (!pool.length) return;
        var runId = ++scanRunIdRef.current;
        var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        scanAbortRef.current = controller;
        setScanning(true);
        setScanProgress({
            done: 0,
            total: pool.length,
            ok: 0
        });
        try {
            var result = await scanWorkingModels(keys, pool, (progress)=>{
                if (scanRunIdRef.current === runId) {
                    setScanProgress(progress);
                    setQuotaTick((n)=>n + 1);
                }
            }, ()=>scanRunIdRef.current !== runId, controller?.signal);
            if (scanRunIdRef.current === runId) {
                setQuotaTick((n)=>n + 1);
                hapticSuccess();
                unbound.toasts.show({
                    title: format('SCAN_DONE_TOAST', {
                        ok: result.ok,
                        total: result.total
                    })
                });
            }
        } finally{
            if (scanRunIdRef.current === runId) {
                scanAbortRef.current = null;
                setScanning(false);
            }
        }
    }
    function handleResetCooldowns() {
        resetTemporaryCooldowns(getConfiguredApiKeys());
        setQuotaTick((n)=>n + 1);
        unbound.toasts.show({
            title: messages.RESET_COOLDOWNS_DONE
        });
    }
    function handleOpenAiStudio() {
        void unbound.metro.api.Linking?.openURL?.(AI_STUDIO_RATE_LIMIT_URL);
    }
    async function handleSpeedTest() {
        if (!getConfiguredApiKeys().length) {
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
            setQuotaTick((n)=>n + 1);
            hapticSuccess();
            unbound.toasts.show({
                title: format('SPEED_TEST_RESULT', {
                    model: res.usedModel,
                    ms: res.latencyMs
                }),
                content: res.translated
            });
        } catch (error) {
            hapticError();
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
    function handleResetStats() {
        resetTranslationStats();
        setStats(getTranslationStats());
        unbound.toasts.show({
            title: messages.STATS_RESET_DONE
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
        if ((settings.autoTranslateChannels ?? []).includes(channelId)) {
            unbound.toasts.show({
                title: messages.CHANNEL_ALREADY_ADDED
            });
            return;
        }
        toggleChannelAutoTranslate(channelId);
        var queuedCount = settings.autoTranslateHistory ? translateChannelHistory(channelId) : 0;
        if (queuedCount === 0) {
            unbound.toasts.show({
                title: messages.AUTO_TRANSLATE_ON_TOAST
            });
        }
    }
    function handleAddCurrentOutgoingChannel() {
        var channelId = getCurrentChannelId();
        if (!channelId) {
            unbound.toasts.show({
                title: messages.NO_ACTIVE_CHANNEL
            });
            return;
        }
        if ((settings.outgoingChannels ?? []).includes(channelId)) {
            unbound.toasts.show({
                title: messages.OUTGOING_CHANNEL_ALREADY_ADDED
            });
            return;
        }
        toggleChannelOutgoingTranslate(channelId);
        unbound.toasts.show({
            title: messages.OUTGOING_ON_TOAST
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
    function handleSelectPreferredModel(shortId) {
        hapticLight();
        settings.preferredModel = shortId;
        if (shortId && disabledSet.has(shortId)) {
            var next = new Set(settings.disabledModels ?? []);
            next.delete(shortId);
            settings.disabledModels = [
                ...next
            ];
        }
    }
    function toggleModel(shortId, enabled) {
        var next = new Set(settings.disabledModels ?? []);
        if (enabled) next.delete(shortId);
        else {
            next.add(shortId);
            if (settings.preferredModel === shortId) {
                settings.preferredModel = '';
            }
        }
        settings.disabledModels = [
            ...next
        ];
    }
    function enableAllModels() {
        settings.disabledModels = [];
    }
    function enableTopThreeModels() {
        var eligible = models.filter((m)=>!noQuotaSet.has(m.shortId));
        var keep = new Set(eligible.slice(0, 3).map((m)=>m.shortId));
        if (pinnedModel && !keep.has(pinnedModel)) {
            settings.preferredModel = '';
        }
        settings.disabledModels = models.filter((m)=>!keep.has(m.shortId)).map((m)=>m.shortId);
    }
    function disableAllModels() {
        settings.preferredModel = '';
        settings.disabledModels = models.map((model)=>model.shortId);
    }
    return /*#__PURE__*/ React.createElement(unbound.ui.Page, null, /*#__PURE__*/ React.createElement(SettingsHero, {
        tab: tab,
        currentVersion: currentVersion,
        hasKey: hasKey,
        keyCount: apiKeys.length,
        preferredModel: pinnedModel,
        models: models,
        enabledModels: enabledModels,
        topModel: topModel,
        dailyUsageToday: dailyUsage.totalToday,
        resetInLabel: resetInLabel,
        updateInfo: updateInfo,
        syncing: syncing,
        scanning: scanning,
        scanProgress: scanProgress,
        updating: updating,
        animationsEnabled: animationsEnabled,
        languageIcon: icons.language,
        onSelectTab: handleSelectTab,
        onSyncPress: ()=>void handleManualSync(),
        onUpdatePress: ()=>void handleUpdatePress()
    }), /*#__PURE__*/ React.createElement(FadeSlideView, {
        triggerKey: tab,
        animated: animationsEnabled
    }, tab === 'general' ? /*#__PURE__*/ React.createElement(GeneralTab, {
        icons: icons
    }) : null, tab === 'chats' ? /*#__PURE__*/ React.createElement(ChatsTab, {
        icons: icons,
        onAddCurrentChannel: handleAddCurrentChannel,
        onAddCurrentOutgoingChannel: handleAddCurrentOutgoingChannel
    }) : null, tab === 'models' ? /*#__PURE__*/ React.createElement(ModelsTab, {
        models: models,
        preferredModel: pinnedModel,
        keyFingerprints: keyFingerprints,
        disabledSet: disabledSet,
        workingSet: workingSet,
        noQuotaSet: noQuotaSet,
        dailyUsage: dailyUsage,
        resetInLabel: resetInLabel,
        enabledCount: enabledModels.length,
        syncing: syncing,
        scanning: scanning,
        scanProgress: scanProgress,
        testing: testing,
        speedResult: speedResult,
        cacheCount: cacheCount,
        animationsEnabled: animationsEnabled,
        icons: icons,
        onManualSync: ()=>void handleManualSync(),
        onScanModels: ()=>void handleScanModels(),
        onResetCooldowns: handleResetCooldowns,
        onOpenAiStudio: handleOpenAiStudio,
        onSpeedTest: ()=>void handleSpeedTest(),
        onClearCache: handleClearCache,
        onSelectPreferredModel: handleSelectPreferredModel,
        onToggleModel: toggleModel,
        onEnableAll: enableAllModels,
        onEnableTopThree: enableTopThreeModels,
        onDisableAll: disableAllModels
    }) : null, tab === 'more' ? /*#__PURE__*/ React.createElement(MoreTab, {
        stats: stats,
        updateInfo: updateInfo,
        currentVersion: currentVersion,
        updating: updating,
        animationsEnabled: animationsEnabled,
        icons: icons,
        onResetStats: handleResetStats,
        onUpdatePress: ()=>void handleUpdatePress()
    }) : null));
}function start() {
    hydratePersistedCache();
    patchActionSheets();
    patchMessageRows();
    patchOutgoingMessages();
    registerCommands();
    startAutoTranslate();
    scheduleAutoUpdate();
}
async function stop() {
    cancelAutoUpdate();
    stopAutoTranslate();
    unregisterCommands();
    unpatchOutgoingMessages();
    unpatchActionSheets();
    flushTranslationCache();
    await redrawOriginalText();
    unbound.patcher.unpatchAll();
}
return {
  SettingsPanel: SettingsPanel,
  start: start,
  stop: stop
};
})();return this.__plugin;}})