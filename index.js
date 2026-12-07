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
}const locales = unbound.i18n.createLocales({"TRANSLATE":"Translate with Gemini","TRANSLATE_EMBED":"Translate embed with Gemini","SHOW_ORIGINAL":"Show Original","TRANSLATING":"Gemini is translating...","TRANSLATED_TITLE":"Translated ({model})","TRANSLATE_ERROR":"Translation Error","COPIED":"Copied to clipboard","COPY":"Copy translation","RETRY":"Translate again","HIDE_ORIGINAL":"Hide original","ORIGINAL_LABEL":"Original","TAB_GENERAL":"General","TAB_MODELS":"Models ({enabled})","TAB_MODELS_SHORT":"Models","TAB_MORE":"More","HERO_READY":"Ready • {enabled}/{total} models • {top}","HERO_NO_KEY":"Add your Gemini API Key to get started","HERO_NO_MODELS":"Tap «Sync» to load available models","HERO_ALL_DISABLED":"All models are disabled — enable at least one","HERO_SYNC_BTN":"Sync models","HERO_UPDATE_BTN":"Updates","HERO_INSTALL_UPDATE_BTN":"Update → v{version}","UPDATE_BADGE_NEW":"NEW","QUICK_LANG_TITLE":"Quick target language","SECTION_APPEARANCE":"Display & Output","DISPLAY_INLINE_SHORT":"Inline","DISPLAY_SHEET_SHORT":"Sheet","DISPLAY_TOAST_SHORT":"Toast","MODELS_QUICK_ALL":"All","MODELS_QUICK_TOP3":"Top 3","MODELS_QUICK_NONE":"None","SECTION_PROMPT_PRESETS":"Translation style","PROMPT_PRESET_STANDARD":"Standard","PROMPT_PRESET_CASUAL":"Casual & slang","PROMPT_PRESET_FORMAL":"Formal","PROMPT_PRESET_CONCISE":"Concise","SECTION_UPDATES":"Plugin Updates","AUTO_UPDATE":"Auto-update on startup","AUTO_UPDATE_SUB":"Automatically check GitHub and install newer plugin versions","CHECK_UPDATE":"Check for updates","INSTALL_UPDATE":"Install update v{version}","UPDATE_STATUS_IDLE":"Installed v{version} • tap to check GitHub","UPDATE_STATUS_LATEST":"Up to date (v{version})","UPDATE_STATUS_AVAILABLE":"v{version} available — tap to update now","UPDATE_CHECKING":"Checking for updates...","UPDATE_INSTALLING":"Installing Gemini Translate v{version}...","UPDATE_DONE":"Updated to v{version}!","UPDATE_UP_TO_DATE":"Already on the latest version (v{version})","UPDATE_ERROR":"Update check failed","AUTO_COPY":"Auto-copy inline translations","AUTO_COPY_SUB":"Also copy text to clipboard when translating inline in chat","SHOW_MODEL_TAG":"Show model & language tag","SHOW_MODEL_TAG_SUB":"Append (model -> lang) footer under inline translations","SPEED_TEST":"Run speed test","SPEED_TEST_SUB":"Check latency and active model with a short sample","SPEED_TEST_RUNNING":"Testing translation speed...","SPEED_TEST_RESULT":"{model} • {ms} ms","SPEED_TEST_TOAST":"{model} • {ms} ms — {text}","CLEAR_CACHE":"Clear translation cache","CLEAR_CACHE_SUB":"Cached translations: {count}","CACHE_CLEARED":"Translation cache cleared","MODEL_BADGE_CACHED":"Model: {model} • {lang} • cached","MODEL_BADGE_TIMED":"Model: {model} • {lang} • {sec}s","NOTHING_TO_TRANSLATE":"Nothing to translate (only links, mentions, or emojis)","AUTO_TRANSLATE_ENABLE_CHAT":"Auto-translate this chat","AUTO_TRANSLATE_DISABLE_CHAT":"Stop auto-translating chat","AUTO_TRANSLATE_ON_TOAST":"Auto-translate enabled for this chat","AUTO_TRANSLATE_OFF_TOAST":"Auto-translate disabled for this chat","SECTION_AUTO_TRANSLATE":"Auto-Translate Channels","SKIP_BOTS":"Skip bot messages","SKIP_BOTS_SUB":"Avoid wasting quota on bots during channel auto-translate","AUTO_TRANSLATE_HISTORY":"Translate existing messages","AUTO_TRANSLATE_HISTORY_SUB":"Batch-translate recent messages immediately when enabling or opening a chat","AUTO_TRANSLATE_ON_SCROLL":"Translate when scrolling up","AUTO_TRANSLATE_ON_SCROLL_SUB":"Auto-translate older messages in batches as you scroll up","AUTO_TRANSLATE_BATCH_SIZE":"Messages per batch","AUTO_TRANSLATE_BATCH_SIZE_SUB":"How many recent messages to translate in one API request","BATCH_10":"10","BATCH_20":"20","BATCH_30":"30","AUTO_TRANSLATE_BATCH_DONE":"Translated {count} messages ({model})","AUTO_TRANSLATE_PROGRESS_TITLE":"Translating chat ({done}/{total})...","AUTO_TRANSLATE_PICKING_MODEL":"Selecting Gemini model...","AUTO_TRANSLATE_USING_MODEL":"Model: {model}","AUTO_TRANSLATE_RETRY_MODEL":"Switching to {model}...","AUTO_TRANSLATE_BATCH_TIME":"Done in {sec}s","AUTO_TRANSLATE_FROM_CACHE":"Loaded instantly from cache","INLINE_TRANSLATING":"⏳ Translating...","ADD_CURRENT_CHANNEL":"Enable for current chat","ADD_CURRENT_CHANNEL_SUB":"Add the chat currently open in Discord","NO_ACTIVE_CHANNEL":"Open a chat first","CHANNEL_ALREADY_ADDED":"Auto-translate is already enabled for this chat","DISABLE_ALL_CHANNELS":"Disable auto-translate everywhere","AUTO_TRANSLATE_EMPTY":"No chats enabled — long-press any message to toggle","SMART_TWO_WAY":"Smart two-way translation","SMART_TWO_WAY_SUB":"If text is already in target language, translate to secondary language","SECONDARY_LANG":"Secondary language","SECONDARY_LANG_PLACEHOLDER":"English","CONTEXT_ENABLED":"Context-aware translation","CONTEXT_ENABLED_SUB":"Use 2-3 previous messages to understand short slang and references","SECTION_GLOSSARY":"Glossary","GLOSSARY_LABEL":"Terms & rules (one per line)","GLOSSARY_SUB":"Keep untouched (e.g. Ayanami) or map (e.g. buff = бафф)","GLOSSARY_PLACEHOLDER":"Unbound\nAyanami\nbuff = бафф","SECTION_STATS":"Translation Statistics","STATS_TOTAL":"Translated","STATS_CACHED":"From cache","STATS_AVG_SPEED":"Avg speed","STATS_TOP_MODEL":"Most used: {model} ({count})","STATS_EMPTY":"No translations recorded yet","STATS_RESET":"Reset statistics","STATS_RESET_DONE":"Statistics reset","SECTION_AUTH":"API & Language","API_KEY":"Gemini API Key","API_KEY_PLACEHOLDER":"AIzaSy... (from Google AI Studio)","API_BASE_URL":"API Base URL (optional)","API_BASE_URL_SUB":"Leave empty for Google API, or enter your proxy / Worker URL","API_BASE_URL_PLACEHOLDER":"https://generativelanguage.googleapis.com/v1beta","TARGET_LANG":"Target Language","TARGET_LANG_PLACEHOLDER":"Russian","SECTION_DISPLAY":"Display Mode","DISPLAY_INLINE":"In the message","DISPLAY_INLINE_SUB":"Adds translation below the message with Show Original toggle","DISPLAY_SHEET":"Animated sheet","DISPLAY_SHEET_SUB":"Opens a bottom sheet with animation, model badge and copy button","DISPLAY_TOAST":"Toast & clipboard","DISPLAY_TOAST_SUB":"Copies translation and shows a notification","SECTION_MODELS":"Models & Quota Rotation","AUTO_REFRESH":"Auto-refresh model list","AUTO_REFRESH_SUB":"Refresh available models from API every 6 hours","FAST_MODE":"Fast translation (minimal thinking)","FAST_MODE_SUB":"Reduces Gemini 2.5/3 thinking delay and rotates after 10s timeout","SYNC_MODELS":"Sync model pool now","SYNC_MODELS_LOADING":"Refreshing model list...","SYNC_MODELS_EMPTY":"Not loaded yet — tap to fetch","SYNC_MODELS_SUMMARY":"Enabled {enabled} of {total} • fastest to fallback","SYNC_MODELS_DONE":"Found models: {count}","SYNC_NO_KEY":"Enter your Gemini API Key first","SECTION_MODEL_LIST":"Models: fastest to fallback ({enabled}/{total})","SECTION_MODEL_LIST_EMPTY":"Models: fastest to fallback","MODEL_LIST_EMPTY_TITLE":"No models loaded yet","MODEL_LIST_EMPTY_SUB":"Tap here to fetch models from Gemini API","MODEL_COOLDOWN":"cooldown {sec}s","ALL_MODELS_DISABLED":"All models are disabled in plugin settings. Enable at least one model.","TIER_ULTRA":"Ultra","TIER_PRO":"Pro","TIER_THINKING":"Thinking","TIER_FLASH":"Flash","TIER_LITE":"Flash-Lite","TIER_NANO":"Nano","TIER_OTHER":"Standard","SECTION_PROMPT":"Prompt","CUSTOM_PROMPT":"System instruction","SECTION_OUTGOING":"Outgoing Translation","OUTGOING_LANG":"Outgoing target language","OUTGOING_LANG_PLACEHOLDER":"English","OUTGOING_QUICK_LANG_TITLE":"Quick outgoing language","OUTGOING_CONFIRM":"Confirm before sending","OUTGOING_CONFIRM_SUB":"Open a preview sheet before sending translated messages","OUTGOING_PREFIX_ENABLED":"Prefix triggers (!en, !tr, !raw)","OUTGOING_PREFIX_ENABLED_SUB":"Translate once with !en / !tr / !jp, or bypass auto-send with !raw","OUTGOING_ADD_CURRENT_CHANNEL":"Enable outgoing translation for current chat","OUTGOING_ADD_CURRENT_CHANNEL_SUB":"Translate your messages in the currently open chat","OUTGOING_CHANNEL_ALREADY_ADDED":"Outgoing translation is already enabled for this chat","OUTGOING_DISABLE_ALL_CHANNELS":"Disable outgoing translation everywhere","OUTGOING_EMPTY":"No chats enabled — long-press a message to toggle or use !en","OUTGOING_ENABLE_CHAT":"Translate my messages in this chat","OUTGOING_DISABLE_CHAT":"Stop translating my messages","OUTGOING_ON_TOAST":"Outgoing translation enabled for this chat","OUTGOING_OFF_TOAST":"Outgoing translation disabled for this chat","OUTGOING_TRANSLATING":"Translating outgoing message...","OUTGOING_PREVIEW_TITLE":"Outgoing Translation","OUTGOING_SEND":"Send translation","OUTGOING_SEND_ORIGINAL":"Send original","OUTGOING_COPIED_BACKUP":"Original copied to clipboard","OUTGOING_TRANSLATE_EDIT":"Translate & Edit","OUTGOING_EDITING":"Translating and editing message...","OUTGOING_EDITED":"Message edited ({model})","OUTGOING_EDITED_SIMPLE":"Message edited","OUTGOING_EDIT_UNAVAILABLE":"Message edit API is unavailable in this Discord build","OUTGOING_EDITABLE_HINT":"Translation (tap to edit before confirming)","OUTGOING_SAVE_EDIT":"Save edit","TAB_CHATS":"Chats","HERO_QUOTA_TODAY":"Today: {used} req • resets in {reset}","TIER_GEMMA":"Gemma","ALL_MODELS_NO_QUOTA":"All enabled models have zero quota (limit: 0). Run «Find working» in Models.","INLINE_STYLE_TITLE":"Inline translation style","INLINE_STYLE_BELOW":"Below original","INLINE_STYLE_BELOW_SUB":"Shows translation in small italic text under the original message","INLINE_STYLE_REPLACE":"Replace text","INLINE_STYLE_REPLACE_SUB":"Replaces message text cleanly (long-press → Show Original to revert)","OPEN_IN_SHEET":"Open in sheet","SLASH_COMMANDS_HINT_TITLE":"Quick slash commands","SLASH_COMMANDS_HINT_BODY":"Use /gt out, /gt auto, /gt confirm, /gt lang, /gt status or /tr right from any chat.","SCAN_WORKING_BTN":"Find working models","SCAN_STOP_BTN":"Stop scanning","SCAN_WORKING_SUB":"Test models on your key to skip zero-quota ones automatically","SCAN_PROGRESS":"Checking {done}/{total} • working: {ok}","SCAN_FOUND_SUMMARY":"Verified working: {working} • zero quota: {noQuota}","SCAN_DONE_TOAST":"Scan complete: {ok}/{total} working","RESET_COOLDOWNS":"Reset temporary pauses","RESET_COOLDOWNS_DONE":"Temporary pauses cleared","QUOTA_TODAY_SUMMARY":"Today: {used} requests • daily reset in {reset} (00:00 PT)","OPEN_AI_STUDIO":"Quotas in AI Studio","OPEN_AI_STUDIO_SUB":"Open Google AI Studio rate limits page in browser","MODEL_STATUS_OK":"✓ ready","MODEL_STATUS_NO_QUOTA":"✕ limit: 0","MODEL_STATUS_DAILY_LIMIT":"⏳ daily limit","USAGE_TODAY_UNIT":"today","CMD_TR_DESC":"Translate a message with Gemini","CMD_TR_TEXT_DESC":"Text to translate","CMD_TR_LANG_DESC":"Target language (defaults to outgoing language)","CMD_TR_SEND_DESC":"Send immediately without opening the preview sheet","CMD_GT_DESC":"Quick Gemini Translate controls for this chat","CMD_GT_OUT_DESC":"Toggle outgoing translation in this chat","CMD_GT_AUTO_DESC":"Toggle incoming auto-translation in this chat","CMD_GT_CONFIRM_DESC":"Toggle preview confirmation before sending","CMD_GT_LANG_DESC":"Set default outgoing translation language","CMD_GT_LANG_OPT_DESC":"Language name (e.g. English, German, Japanese)","CMD_GT_STATUS_DESC":"Show current chat status, active model, and daily quota","CMD_CONFIRM_ON":"Preview confirmation before sending enabled","CMD_CONFIRM_OFF":"Preview confirmation before sending disabled","CMD_LANG_UPDATED":"Outgoing language set to: {lang}","CMD_STATUS_OUTGOING":"Outgoing","CMD_STATUS_AUTO":"Auto-translate","CMD_STATUS_CONFIRM":"Preview sheet","CMD_STATUS_MODEL":"Top model","CMD_STATUS_QUOTA":"Today's quota","CMD_STATUS_QUOTA_VAL":"{used} req (resets in {reset})"});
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
defined.reset;// Matches Discord markdown code blocks, inline code, custom emojis, mentions/timestamps, and URLs.
var PROTECTED_TOKEN_RE = /```[\s\S]*?```|`[^`\n]+`|<a?:[\w~]+:\d{15,22}>|<(?:@!?|@&|#|t:|\/[\w -]+:)\d{1,22}(?::[tTdDfFR])?>|https?:\/\/[^\s<>()]+/g;
var LETTER_RE = /[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;
var CYRILLIC_RE = /[\u0400-\u04ff]/g;
var CYRILLIC_WORD_RE = /[\u0400-\u04ff]+/g;
var NON_RUSSIAN_CYRILLIC_RE = /[єіїґўђјљњћџѓќѕЄІЇҐЎЂЈЉЊЋЏЃЌЅ]/;
var NON_UKRAINIAN_CYRILLIC_RE = /[ёъыэўђјљњћџѓќѕЁЪЫЭЎЂЈЉЊЋЏЃЌЅ]/;
var UKRAINIAN_SPECIFIC_RE = /[єіїґЄІЇҐ]/;
var JAPANESE_KANA_RE = /[\u3040-\u30ff]/g;
var CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/g;
var HANGUL_RE = /[\uac00-\ud7af]/g;
var ASCII_LATIN_RE = /[A-Za-z]/g;
var ENGLISH_WORD_RE = /\b(?:the|and|that|have|for|not|with|you|this|but|his|from|they|are|was|were|will|what|when|your|just|like|know|about|would|there|their|can|don't|it's|i'm|you're)\b/gi;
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
/**
 * Conservative script check for auto-translate so messages already written in the target
 * non-Latin script (Russian/Ukrainian Cyrillic, Japanese, Korean) don't waste API quota.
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
    if (lang.includes('japanese') || lang.includes('япон')) {
        var kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
        var cjk = plain.match(CJK_RE)?.length ?? 0;
        return kana > 0 && cjk / letters.length >= 0.6;
    }
    if (lang.includes('korean') || lang.includes('корей')) {
        var hangul = plain.match(HANGUL_RE)?.length ?? 0;
        return hangul / letters.length >= 0.7;
    }
    if (lang.includes('english') || lang.includes('англ')) {
        var ascii = plain.match(ASCII_LATIN_RE)?.length ?? 0;
        if (ascii / letters.length < 0.95) return false;
        var englishHits = plain.match(ENGLISH_WORD_RE)?.length ?? 0;
        return englishHits >= 2 || englishHits >= 1 && letters.length <= 24;
    }
    return false;
}var MAX_EMBEDS = 3;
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
}function toMessageArray(collection) {
    if (!collection) return [];
    if (Array.isArray(collection)) return [
        ...collection
    ];
    if ('_array' in collection && Array.isArray(collection._array)) return [
        ...collection._array
    ];
    if ('toArray' in collection && typeof collection.toArray === 'function') {
        var arr = collection.toArray();
        return Array.isArray(arr) ? [
            ...arr
        ] : [];
    }
    return [];
}var MAX_CONTEXT_LOOKBACK = 6;
var MAX_LINE_CHARS = 180;
var MAX_AGE_MS = 15 * 60 * 1000;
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
function collectContextLines(list, startIndex, targetTs, maxMessages) {
    var lines = [];
    for(var i = startIndex; i >= Math.max(0, startIndex - MAX_CONTEXT_LOOKBACK + 1); i--){
        var item = list[i];
        if (!item) continue;
        if (targetTs !== null) {
            var itemTs = parseTimestampMs(item.timestamp);
            if (itemTs !== null && targetTs - itemTs > MAX_AGE_MS) break;
        }
        var text = extractMessageText(item).text;
        if (!text) continue;
        var compact = text.replace(/\s+/g, ' ').trim();
        var clipped = compact.length > MAX_LINE_CHARS ? `${compact.slice(0, MAX_LINE_CHARS)}…` : compact;
        var author = item.author?.globalName || item.author?.username || 'User';
        lines.unshift(`${author}: ${clipped}`);
        if (lines.length >= maxMessages) break;
    }
    return lines;
}
function getRecentContext(channelId, messageId) {
    var maxMessages = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : 3;
    if (!settings.contextEnabled || !channelId || !messageId) return [];
    try {
        var store = unbound.flux.getStore('Message');
        var list = toMessageArray(store?.getMessages?.(channelId));
        if (!list.length) return [];
        var index = list.findIndex((item)=>item?.id === messageId);
        if (index <= 0) return [];
        var targetTs = parseTimestampMs(list[index]?.timestamp);
        return collectContextLines(list, index - 1, targetTs, maxMessages);
    } catch (unused) {
        return [];
    }
}
function getLatestChannelContext(channelId) {
    var maxMessages = arguments.length > 1 && arguments[1] !== void 0 ? arguments[1] : 3;
    if (!settings.contextEnabled || !channelId) return [];
    try {
        var store = unbound.flux.getStore('Message');
        var list = toMessageArray(store?.getMessages?.(channelId));
        if (!list.length) return [];
        return collectContextLines(list, list.length - 1, Date.now(), maxMessages);
    } catch (unused) {
        return [];
    }
}var MAX_TRANSLATION_CACHE = 120;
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
    var maxEntries = arguments.length > 2 && arguments[2] !== void 0 ? arguments[2] : MAX_TRANSLATION_CACHE;
    if (translationCache.has(key)) {
        translationCache.delete(key);
    } else if (translationCache.size >= maxEntries) {
        var oldestKey = translationCache.keys().next().value;
        if (oldestKey !== undefined) {
            translationCache.delete(oldestKey);
        }
    }
    translationCache.set(key, value);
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
function resetAllCooldowns() {
    for (var key of Object.keys(cooldownMap)){
        delete cooldownMap[key];
    }
}var EXCLUDED_MODEL_RE = /(?:^|-)(?:tts|image|imagen|veo|lyria|embedding|aqa|robotics|transcribe|audio|live|computer-use|deep-research|hydrogen|thinking)(?:-|$)/i;
var DATED_PREVIEW_RE = /-(?:preview|exp)-\d{2}-\d{2,4}$/i;
function cleanApiKey(raw) {
    return raw.trim().replace(/^["']+|["']+$/g, '');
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
    var contextLines = params.contextLines?.length ? params.contextLines.slice(-3) : [];
    var contextBlock = contextLines.length ? `\nPrevious chat messages (CONTEXT ONLY — DO NOT translate them, use only to understand slang/references):\n${contextLines.join('\n')}` : '';
    var placeholderRule = params.hasPlaceholders ? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.' : '';
    var contextRule = contextBlock ? '\nReturn ONLY the translation of the Target Text below.' : '';
    var prompt = `${params.customPrompt}${placeholderRule}${params.glossaryBlock}${contextBlock}${contextRule}\nTarget language: ${params.targetLang}\n\nTarget Text:\n${params.masked}`;
    return {
        prompt,
        contextBlock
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
var EMPTY_STATE = {
    keyFingerprint: '',
    workingModels: [],
    noQuotaModels: [],
    dailyDate: '',
    dailyCounts: {},
    dailyExhausted: []
};
function readQuotaState() {
    try {
        var raw = unbound.storage.getBucket().get(QUOTA_STATE_KEY, '');
        if (!raw) {
            return {
                ...EMPTY_STATE,
                workingModels: [],
                noQuotaModels: [],
                dailyCounts: {},
                dailyExhausted: []
            };
        }
        var parsed = JSON.parse(raw);
        return {
            keyFingerprint: typeof parsed.keyFingerprint === 'string' ? parsed.keyFingerprint : '',
            workingModels: Array.isArray(parsed.workingModels) ? [
                ...parsed.workingModels
            ] : [],
            noQuotaModels: Array.isArray(parsed.noQuotaModels) ? [
                ...parsed.noQuotaModels
            ] : [],
            dailyDate: typeof parsed.dailyDate === 'string' ? parsed.dailyDate : '',
            dailyCounts: parsed.dailyCounts && typeof parsed.dailyCounts === 'object' ? {
                ...parsed.dailyCounts
            } : {},
            dailyExhausted: Array.isArray(parsed.dailyExhausted) ? [
                ...parsed.dailyExhausted
            ] : []
        };
    } catch (unused) {
        return {
            ...EMPTY_STATE,
            workingModels: [],
            noQuotaModels: [],
            dailyCounts: {},
            dailyExhausted: []
        };
    }
}
function writeQuotaState(state) {
    try {
        unbound.storage.getBucket().set(QUOTA_STATE_KEY, JSON.stringify(state));
    } catch (unused) {
    // Ignore storage write failures.
    }
}
function ensureStateForKey(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    if (!fp) return null;
    var state = readQuotaState();
    var today = getPacificDayKey();
    if (state.keyFingerprint !== fp) {
        return {
            keyFingerprint: fp,
            workingModels: [],
            noQuotaModels: [],
            dailyDate: today,
            dailyCounts: {},
            dailyExhausted: []
        };
    }
    if (state.dailyDate !== today) {
        state.dailyDate = today;
        state.dailyCounts = {};
        state.dailyExhausted = [];
    }
    return state;
}
function getPersistedWorkingModels(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    if (!fp) return [];
    var state = readQuotaState();
    return state.keyFingerprint === fp ? state.workingModels : [];
}
function getPersistedNoQuotaModels(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    if (!fp) return [];
    var state = readQuotaState();
    return state.keyFingerprint === fp ? state.noQuotaModels : [];
}
function persistModelOutcome(apiKey, modelId, outcome) {
    var state = ensureStateForKey(apiKey);
    var normalized = modelId.trim().replace(/^models\//, '');
    if (!state || !normalized) return;
    var working = new Set(state.workingModels);
    var noQuota = new Set(state.noQuotaModels);
    {
        noQuota.add(normalized);
        working.delete(normalized);
    }
    state.workingModels = [
        ...working
    ];
    state.noQuotaModels = [
        ...noQuota
    ];
    writeQuotaState(state);
}
function recordModelSuccess(apiKey, modelId) {
    var state = ensureStateForKey(apiKey);
    var normalized = modelId.trim().replace(/^models\//, '');
    if (!state || !normalized) return;
    var working = new Set(state.workingModels);
    var noQuota = new Set(state.noQuotaModels);
    working.add(normalized);
    noQuota.delete(normalized);
    state.workingModels = [
        ...working
    ];
    state.noQuotaModels = [
        ...noQuota
    ];
    state.dailyCounts[normalized] = (state.dailyCounts[normalized] ?? 0) + 1;
    writeQuotaState(state);
}
function markModelDailyExhausted(apiKey, modelId) {
    var state = ensureStateForKey(apiKey);
    var normalized = modelId.trim().replace(/^models\//, '');
    if (!state || !normalized) return;
    var exhausted = new Set(state.dailyExhausted);
    exhausted.add(normalized);
    state.dailyExhausted = [
        ...exhausted
    ];
    writeQuotaState(state);
}
function getDailyUsageSnapshot(apiKey) {
    var fp = getKeyFingerprint(apiKey);
    var today = getPacificDayKey();
    if (!fp) return {
        counts: {},
        exhausted: new Set(),
        totalToday: 0
    };
    var state = readQuotaState();
    if (state.keyFingerprint !== fp || state.dailyDate !== today) {
        return {
            counts: {},
            exhausted: new Set(),
            totalToday: 0
        };
    }
    var totalToday = Object.values(state.dailyCounts).reduce((sum, n)=>sum + n, 0);
    return {
        counts: state.dailyCounts,
        exhausted: new Set(state.dailyExhausted),
        totalToday
    };
}
function clearDailyExhausted(apiKey) {
    var state = ensureStateForKey(apiKey);
    if (!state) return;
    state.dailyExhausted = [];
    writeQuotaState(state);
}
function clearNoQuotaModels(apiKey) {
    var state = ensureStateForKey(apiKey);
    if (!state) return;
    state.noQuotaModels = [];
    writeQuotaState(state);
}var STATS_KEY = '_translationStats';
var EMPTY_STATS = {
    total: 0,
    cacheHits: 0,
    apiCount: 0,
    totalLatencyMs: 0,
    models: {}
};
function readRawStats() {
    var raw = unbound.storage.getBucket().get(STATS_KEY, '');
    if (!raw) return {
        ...EMPTY_STATS,
        models: {}
    };
    try {
        var parsed = JSON.parse(raw);
        return {
            total: typeof parsed.total === 'number' ? parsed.total : 0,
            cacheHits: typeof parsed.cacheHits === 'number' ? parsed.cacheHits : 0,
            apiCount: typeof parsed.apiCount === 'number' ? parsed.apiCount : 0,
            totalLatencyMs: typeof parsed.totalLatencyMs === 'number' ? parsed.totalLatencyMs : 0,
            models: parsed.models && typeof parsed.models === 'object' ? {
                ...parsed.models
            } : {}
        };
    } catch (unused) {
        return {
            ...EMPTY_STATS,
            models: {}
        };
    }
}
function saveRawStats(stats) {
    unbound.storage.getBucket().set(STATS_KEY, JSON.stringify(stats));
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
    var now = arguments.length > 4 && arguments[4] !== void 0 ? arguments[4] : Date.now();
    var active = models.filter((model)=>!disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId));
    if (!active.length) return undefined;
    var ready = active.find((model)=>!dailyExhausted.has(model.shortId) && !isModelOnCooldown(model.shortId, now));
    if (ready) return ready;
    return [
        ...active
    ].sort((a, b)=>getModelCooldownUntil(a.shortId) - getModelCooldownUntil(b.shortId))[0];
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
function resetTemporaryCooldowns(rawApiKey) {
    var apiKey = cleanApiKey(rawApiKey);
    resetAllCooldowns();
    if (apiKey) {
        clearDailyExhausted(apiKey);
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
    var fatal = res.status === 401 || res.status === 403 || lowered.includes('api_key_invalid') || lowered.includes('api key not valid') || lowered.includes('user location is not supported') || lowered.includes('permission_denied');
    return {
        detail,
        rawMessage: message,
        fatal,
        isNoQuota,
        isDailyLimit,
        isOverloaded,
        retryAfterMs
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
function isThinkingConfigError(detail) {
    var lowered = detail.toLowerCase();
    return lowered.includes('thinking') && (lowered.includes('budget') || lowered.includes('level') || lowered.includes('config') || lowered.includes('not supported') || lowered.includes('invalid'));
}
function isGenerationConfigFallbackError(detail) {
    if (isThinkingConfigError(detail)) return true;
    var lowered = detail.toLowerCase();
    return lowered.includes('responsemimetype') || lowered.includes('response_mime_type') || lowered.includes('json mode') || lowered.includes('mime');
}
async function fetchAndFilterModels(rawApiKey, options) {
    var apiKey = cleanApiKey(rawApiKey);
    var apiBase = getApiBase();
    var rawModels = [];
    var pageToken;
    for(var page = 0; page < MAX_MODEL_PAGES; page++){
        var query = pageToken ? `pageSize=200&pageToken=${encodeURIComponent(pageToken)}` : 'pageSize=200';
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
    var ranked = filterRawGeminiModels(rawModels);
    if (options?.resetCooldowns) {
        resetAllCooldowns();
        clearDailyExhausted(apiKey);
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
    } else if (settings.autoRefreshModels && stale && !inFlightModelRefresh) {
        inFlightModelRefresh = fetchAndFilterModels(apiKey).catch(()=>[]).finally(()=>{
            inFlightModelRefresh = null;
        });
    }
    if (!pool.length) {
        throw new Error('No suitable Gemini models left after filtering.');
    }
    var disabledSet = new Set(settings.disabledModels ?? []);
    var noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
    var dailyExhausted = getDailyUsageSnapshot(apiKey).exhausted;
    // Hydrate daily exhausted cooldowns until Pacific midnight if not already set.
    if (dailyExhausted.size > 0) {
        var untilMidnightMs = getMsUntilPacificMidnight();
        for (var id of dailyExhausted){
            if (!isModelOnCooldown(id)) {
                setModelCooldown(id, untilMidnightMs);
            }
        }
    }
    // Keep strict speed/quality rank order (Flash-latest > Flash > Flash-Lite > Pro > Gemma)
    // while excluding disabled and confirmed zero-quota models.
    var enabled = pool.filter((model)=>!disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId));
    if (!enabled.length) {
        var anyNotDisabled = pool.some((model)=>!disabledSet.has(model.shortId));
        if (!anyNotDisabled) {
            throw new Error(messages.ALL_MODELS_DISABLED);
        }
        throw new Error(messages.ALL_MODELS_NO_QUOTA);
    }
    var now = Date.now();
    var ready = enabled.filter((model)=>!isModelOnCooldown(model.shortId, now));
    if (!ready.length) {
        var earliest = [
            ...enabled
        ].sort((a, b)=>getModelCooldownUntil(a.shortId) - getModelCooldownUntil(b.shortId))[0];
        clearModelCooldown(earliest.shortId);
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
    }, timeoutMs);
}
function extractResponseText(data) {
    var parts = data.candidates?.[0]?.content?.parts ?? [];
    return parts.filter((part)=>!part.thought).map((part)=>part.text ?? '').join('').trim();
}
function applyQuotaErrorState(apiKey, shortId, err) {
    if (err.isNoQuota) {
        persistModelOutcome(apiKey, shortId);
        return;
    }
    if (err.isDailyLimit) {
        markModelDailyExhausted(apiKey, shortId);
        setModelCooldown(shortId, err.retryAfterMs ?? getMsUntilPacificMidnight());
        return;
    }
    if (err.isOverloaded) {
        setModelCooldown(shortId, Math.max(45000, err.retryAfterMs ?? OVERLOADED_COOLDOWN_MS));
        return;
    }
    setModelCooldown(shortId, Math.max(15000, err.retryAfterMs ?? RATE_LIMIT_COOLDOWN_MS));
}
async function callModelForText(params) {
    var apiBase = params.apiBase, apiKey = params.apiKey, shortId = params.shortId, prompt = params.prompt, responseMimeType = params.responseMimeType, timeoutMs = params.timeoutMs;
    var thinkingConfig = resolveThinkingConfigForModel(shortId);
    var res = await requestGenerateContent(apiBase, apiKey, shortId, prompt, {
        thinkingConfig,
        responseMimeType,
        timeoutMs
    });
    if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
        var err = await readApiError(res);
        applyQuotaErrorState(apiKey, shortId, err);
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
                    timeoutMs
                });
                if (res.ok) {
                    thinkingPrefCache.set(shortId, alt.pref);
                } else if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
                    var retryErr = await readApiError(res);
                    applyQuotaErrorState(apiKey, shortId, retryErr);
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
                timeoutMs
            });
            if (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504) {
                var retryErr1 = await readApiError(res);
                applyQuotaErrorState(apiKey, shortId, retryErr1);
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
            if (err1.fatal) {
                throw new FatalApiError(err1.detail);
            }
            setModelCooldown(shortId, ERROR_COOLDOWN_MS);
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
async function testModel(rawApiKey, shortId) {
    var apiKey = cleanApiKey(rawApiKey);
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
        }, 12000);
    try {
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
            clearModelCooldown(shortId);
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
            applyQuotaErrorState(apiKey, shortId, finalErr);
            return {
                status: 'rate_limited',
                message: finalErr.detail
            };
        }
        setModelCooldown(shortId, ERROR_COOLDOWN_MS);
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
async function scanWorkingModels(rawApiKey, models, onProgress, isCancelled) {
    var apiKey = cleanApiKey(rawApiKey);
    if (!apiKey || !models.length) {
        return {
            done: 0,
            total: 0,
            ok: 0
        };
    }
    clearNoQuotaModels(apiKey);
    resetAllCooldowns();
    clearDailyExhausted(apiKey);
    var nextIndex = 0;
    var done = 0;
    var ok = 0;
    var total = models.length;
    onProgress?.({
        done: 0,
        total,
        ok: 0
    });
    var worker = async ()=>{
        while(nextIndex < total && !isCancelled?.()){
            var target = models[nextIndex++];
            var res = await testModel(apiKey, target.shortId);
            if (isCancelled?.()) return;
            if (res.status === 'ok') ok += 1;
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
    var apiKey = cleanApiKey(settings.apiKey ?? '');
    if (!apiKey) {
        throw new Error('Gemini API Key is not set in plugin settings.');
    }
    var protectedText = protectDiscordTokens(text);
    if (!protectedText.hasTranslatable) {
        throw new Error(messages.NOTHING_TO_TRANSLATE);
    }
    var customPrompt = settings.customPrompt ?? '';
    var targetLang = resolveTargetLang(text, options);
    var glossaryBlock = buildGlossaryRules(settings.glossary ?? '', text);
    var _buildSingleTranslationPrompt = buildSingleTranslationPrompt({
        customPrompt,
        targetLang,
        masked: protectedText.masked,
        hasPlaceholders: protectedText.tokens.length > 0,
        glossaryBlock,
        contextLines: options?.contextLines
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
    var pool = await getAvailableModelPool(apiKey);
    var startedAt = Date.now();
    var lastError = 'Translation failed';
    var networkFailures = 0;
    for (var model of pool){
        try {
            var call = await callModelForText({
                apiBase,
                apiKey,
                shortId: model.shortId,
                prompt
            });
            if (!call.ok) {
                lastError = call.error;
                continue;
            }
            var translated = restoreDiscordTokens(call.text, protectedText.tokens);
            var latencyMs = Math.max(1, Date.now() - startedAt);
            var entry = {
                translated,
                usedModel: model.shortId,
                targetLang
            };
            setCachedTranslation(cacheKey, entry);
            if (!options?.skipStats) {
                recordTranslationStat(model.shortId, latencyMs, false);
            }
            return {
                ...entry,
                latencyMs,
                cached: false
            };
        } catch (error) {
            if (error instanceof FatalApiError) {
                throw error;
            }
            if (isAbortError(error)) {
                setModelCooldown(model.shortId, TIMEOUT_COOLDOWN_MS);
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
        bypassCache: true,
        disableTwoWay: true,
        skipStats: true
    });
}
async function translateBatchWithAutoQuota(items, options) {
    var apiKey = cleanApiKey(settings.apiKey ?? '');
    if (!apiKey) {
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
    var pendingChunks = chunkBatchItems(uncached).map((items)=>({
            items,
            isRetry: false
        }));
    var lastUsedModel;
    while(pendingChunks.length > 0){
        var current = pendingChunks.shift();
        if (!current) break;
        var chunk = current.items, isRetry = current.isRetry;
        var prompt = buildBatchTranslationPrompt({
            customPrompt,
            targetLang,
            chunk,
            rawGlossary
        });
        var pool = void 0;
        try {
            pool = await getAvailableModelPool(apiKey);
        } catch (error) {
            if (isRetry && translations.size > 0 && !(error instanceof FatalApiError)) {
                logger.warn(`Partial batch retry skipped ${chunk.length} item(s): ${error instanceof Error ? error.message : String(error)}`);
                continue;
            }
            throw error;
        }
        var startedAt = Date.now();
        var lastError = 'Batch translation failed';
        var networkFailures = 0;
        var attemptIndex = 0;
        var chunkDone = false;
        for (var model of pool){
            try {
                options?.onModelAttempt?.(model.shortId, attemptIndex);
                attemptIndex += 1;
                var call = await callModelForText({
                    apiBase,
                    apiKey,
                    shortId: model.shortId,
                    prompt,
                    responseMimeType: 'application/json',
                    timeoutMs
                });
                if (!call.ok) {
                    lastError = call.error;
                    continue;
                }
                var parsed = parseBatchJson(call.text);
                if (!parsed) {
                    lastError = `${model.shortId}: invalid batch JSON`;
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
                        usedModel: model.shortId,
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
                    lastError = `${model.shortId}: batch JSON missing expected keys`;
                    continue;
                }
                lastUsedModel = model.shortId;
                recordBatchTranslationStat(model.shortId, latencyMs, chunkMap.size, 0);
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
                if (error instanceof FatalApiError) {
                    throw error;
                }
                if (isAbortError(error)) {
                    setModelCooldown(model.shortId, TIMEOUT_COOLDOWN_MS);
                    lastError = `${model.shortId}: timeout`;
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
}var MARKDOWN_SENSITIVE_RE = /[*`]|^(?:>|#{1,3}\s|[-+]\s|\d+\.\s)/;
function formatInlineTranslation(param) {
    var original = param.original, translated = param.translated, usedModel = param.usedModel, targetLang = param.targetLang, inlineStyle = param.inlineStyle, showModelTag = param.showModelTag;
    var tag = showModelTag ? `(${usedModel} -> ${targetLang})` : '';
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
function getMessageStore() {
    try {
        return unbound.flux.getStore('Message');
    } catch (unused) {
        return undefined;
    }
}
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
    var message = getMessageStore()?.getMessage?.(channelId, messageId);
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
        showModelTag: Boolean(settings.showModelTag)
    });
}
function showInlinePending(channelId, messageId, original, label) {
    setTranslation(messageId, {
        channelId,
        original,
        shown: `${original}\n-# *${label}*`,
        pending: true
    });
    void redraw(channelId, messageId);
}
function clearInlinePending(messageId) {
    var item = translations.get(messageId);
    if (!item?.pending) return;
    translations.delete(messageId);
    void redraw(item.channelId, messageId);
}
function showInline(channelId, messageId, original, result) {
    setTranslation(messageId, {
        channelId,
        original,
        shown: formatInline(original, result),
        pending: false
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
var activeCount = 0;
var batchRunning = false;
var runGeneration = 0;
var queue = [];
var batchQueue = [];
var inFlight = new Set();
var attemptedHistory = new Set();
var waveTimers = new Set();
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
function purgeChannelQueues(channelId) {
    for(var i = queue.length - 1; i >= 0; i--){
        if (!channelId || queue[i].channelId === channelId) {
            inFlight.delete(queue[i].messageId);
            queue.splice(i, 1);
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
        if (activeBatchChannelId === channelId) {
            stopProgressIndicator(true);
        }
        purgeChannelQueues(channelId);
    }
    return enabled;
}
function disableAllAutoTranslateChannels() {
    settings.autoTranslateChannels = [];
    stopProgressIndicator(true);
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
function applyChunkStaggered(channelId, originals, chunk, generation) {
    var entries = [
        ...chunk.entries()
    ];
    if (!entries.length) return;
    var offset = 0;
    var step = ()=>{
        if (generation !== runGeneration || !isInlineAvailable() || !isChannelAutoTranslated(channelId)) {
            return;
        }
        var slice = entries.slice(offset, offset + RENDER_WAVE_SIZE);
        for (var ref of slice){
            var _ref = _sliced_to_array(ref, 2), messageId = _ref[0], result = _ref[1];
            var original = originals.get(messageId);
            if (original !== undefined) {
                showInline(channelId, messageId, original, result);
            }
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
        if (attemptedHistory.has(attemptKey)) continue;
        if (settings.skipBotMessages && msg1.author?.bot) continue;
        if (currentUserId && msg1.author?.id === currentUserId) continue;
        if (!hasTranslatableText(content) || isAlreadyInTargetScript(content, targetLang)) {
            rememberAttempted(attemptKey);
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
    if (!isInlineAvailable() || !isChannelAutoTranslated(job.channelId)) {
        for (var item of job.items){
            inFlight.delete(item.id);
        }
        drainBatchQueue();
        return;
    }
    var generation = runGeneration;
    var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
    var totalCount = job.items.length;
    var originals = new Map(job.items.map((item)=>[
            item.id,
            item.rawContent
        ]));
    var startedAt = Date.now();
    var completedCount = 0;
    var visualProgress = 0.08;
    batchRunning = true;
    activeBatchChannelId = job.channelId;
    stopProgressIndicator(false);
    var toast = unbound.toasts.show({
        id: BATCH_TOAST_ID,
        icon: 'LanguageIcon',
        title: format('AUTO_TRANSLATE_PROGRESS_TITLE', {
            done: 0,
            total: totalCount
        }),
        content: messages.AUTO_TRANSLATE_PICKING_MODEL,
        progress: visualProgress
    });
    activeBatchToast = toast;
    progressTimer = setInterval(()=>{
        if (generation !== runGeneration || !isChannelAutoTranslated(job.channelId)) {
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
        onModelAttempt: (modelShortId, attemptIndex)=>{
            if (generation !== runGeneration || activeBatchToast !== toast || !isChannelAutoTranslated(job.channelId)) {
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
            if (generation !== runGeneration) return;
            completedCount = Math.min(totalCount, completedCount + chunk.size);
            visualProgress = Math.max(visualProgress, Math.min(0.95, completedCount / totalCount));
            for (var messageId of chunk.keys()){
                rememberAttempted(`${targetLang}:${messageId}`);
            }
            if (activeBatchToast === toast && isChannelAutoTranslated(job.channelId)) {
                toast.update({
                    title: format('AUTO_TRANSLATE_PROGRESS_TITLE', {
                        done: completedCount,
                        total: totalCount
                    }),
                    progress: visualProgress
                });
            }
            applyChunkStaggered(job.channelId, originals, chunk, generation);
        }
    }).then((res)=>{
        if (generation !== runGeneration) return;
        stopProgressIndicator(false);
        if (activeBatchToast !== toast) return;
        if (!isChannelAutoTranslated(job.channelId)) {
            toast.close();
            return;
        }
        var model = res.usedModel ?? [
            ...res.translations.values()
        ][0]?.usedModel;
        if (res.translations.size > 0 && model) {
            var sec = ((Date.now() - startedAt) / 1000).toFixed(1);
            toast.update({
                title: format('AUTO_TRANSLATE_BATCH_DONE', {
                    count: res.translations.size,
                    model
                }),
                content: res.usedModel ? format('AUTO_TRANSLATE_BATCH_TIME', {
                    sec
                }) : messages.AUTO_TRANSLATE_FROM_CACHE,
                progress: undefined,
                duration: res.usedModel ? 2600 : 2000
            });
        } else {
            toast.close();
        }
    }).catch((error)=>{
        if (generation !== runGeneration) return;
        stopProgressIndicator(false);
        var detail = error instanceof Error ? error.message : String(error);
        logger.warn(`History batch auto-translate failed for ${job.channelId}: ${detail}`);
        if (activeBatchToast !== toast) return;
        if (isChannelAutoTranslated(job.channelId)) {
            toast.update({
                title: messages.TRANSLATE_ERROR,
                content: detail,
                progress: undefined,
                duration: 4000
            });
        } else {
            toast.close();
        }
    }).finally(()=>{
        if (generation !== runGeneration) return;
        stopProgressIndicator(false);
        if (activeBatchToast === toast) {
            activeBatchToast = undefined;
        }
        activeBatchChannelId = undefined;
        for (var item of job.items){
            inFlight.delete(item.id);
        }
        batchRunning = false;
        drainBatchQueue();
    });
}
function translateChannelHistory(channelId, options) {
    if (!channelId || !isChannelAutoTranslated(channelId)) return 0;
    if (!isInlineAvailable() || !cleanApiKey(settings.apiKey ?? '')) return 0;
    var targetLang = (settings.targetLang ?? '').trim() || 'Russian';
    var source = options?.rawMessages ?? readChannelMessages(channelId);
    if (!source.length) return 0;
    var items = filterEligibleBatchItems(source, targetLang, getBatchLimit());
    if (!items.length) return 0;
    for (var item of items){
        inFlight.add(item.id);
    }
    batchQueue.push({
        channelId,
        items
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
        var contextLines = getRecentContext(item.channelId, item.messageId);
        showInlinePending(item.channelId, item.messageId, item.rawContent, messages.INLINE_TRANSLATING);
        void translateWithAutoQuota(item.content, {
            targetLang,
            disableTwoWay: true,
            contextLines
        }).then((result)=>{
            if (generation !== runGeneration) return;
            rememberAttempted(`${targetLang}:${item.messageId}`);
            if (isInlineAvailable() && isChannelAutoTranslated(item.channelId)) {
                showInline(item.channelId, item.messageId, item.rawContent, result);
            } else {
                clearInlinePending(item.messageId);
            }
        }).catch((error)=>{
            if (generation !== runGeneration) return;
            clearInlinePending(item.messageId);
            logger.warn(`Auto-translate skipped for ${item.messageId}: ${error instanceof Error ? error.message : String(error)}`);
        }).finally(()=>{
            if (generation !== runGeneration) return;
            activeCount = Math.max(0, activeCount - 1);
            inFlight.delete(item.messageId);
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
        if (!isInlineAvailable() || !cleanApiKey(settings.apiKey ?? '')) return;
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
        enqueue({
            channelId,
            messageId,
            rawContent,
            content
        });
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
        translateChannelHistory(channelId, {
            rawMessages: chunkMessages
        });
    });
    unsubscribes = [
        unsubCreate,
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
    stopProgressIndicator(true);
    activeBatchChannelId = undefined;
    activeCount = 0;
    queue.length = 0;
    batchQueue.length = 0;
    inFlight.clear();
    attemptedHistory.clear();
    batchRunning = false;
}var id = "ayanami.gemini-translate";
var version = "1.9.3";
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
}var cachedMessageActions;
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
    var contextLines = options?.messageId ? getRecentContext(channelId, options.messageId) : getLatestChannelContext(channelId);
    return translateWithAutoQuota(text, {
        targetLang: targetLang.trim() || (settings.outgoingLang ?? '').trim() || 'English',
        disableTwoWay: true,
        contextLines,
        bypassCache: options?.bypassCache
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
        await actions.editMessage(channelId, messageId, {
            content: nextContent
        });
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
    if (!cleanApiKey(settings.apiKey ?? '')) {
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
}function OutgoingPreviewSheet(param) {
    var channelId = param.channelId, messageId = param.messageId, _param_mode = param.mode, mode = _param_mode === void 0 ? 'send' : _param_mode, originalText = param.originalText, initialTargetLang = param.initialTargetLang, onConfirmSend = param.onConfirmSend, onSendOriginal = param.onSendOriginal, onClose = param.onClose;
    useMessages();
    var _useState = _sliced_to_array(React.useState(true), 2), loading = _useState[0], setLoading = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(null), 2), result = _useState1[0], setResult = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(''), 2), draft = _useState2[0], setDraft = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(null), 2), error = _useState3[0], setError = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(initialTargetLang), 2), selectedLang = _useState4[0], setSelectedLang = _useState4[1];
    var _useState5 = _sliced_to_array(React.useState(0), 2), retryCount = _useState5[0], setRetryCount = _useState5[1];
    var _useState6 = _sliced_to_array(React.useState(false), 2), submitting = _useState6[0], setSubmitting = _useState6[1];
    var submittedRef = React.useRef(false);
    React.useEffect(()=>{
        var cancelled = false;
        setLoading(true);
        setError(null);
        void translateOutgoingText(channelId, originalText, selectedLang, {
            messageId,
            bypassCache: retryCount > 0
        }).then((res)=>{
            if (cancelled) return;
            setResult(res);
            setDraft(res.translated);
            setLoading(false);
        }).catch((err)=>{
            if (cancelled) return;
            setError(err instanceof Error ? err.message : String(err));
            setLoading(false);
        });
        return ()=>{
            cancelled = true;
        };
    }, [
        channelId,
        messageId,
        originalText,
        selectedLang,
        retryCount
    ]);
    var languageIcon = unbound.assets.getIdByName('LanguageIcon');
    var activeResult = !loading && !error ? result : null;
    var activeLang = selectedLang.trim().toLowerCase();
    var canSubmit = !loading && !submitting && !error && draft.trim().length > 0;
    var isEditMode = mode === 'edit';
    function handleSelectLang(langValue) {
        if (loading || submitting || activeLang === langValue.toLowerCase()) return;
        setRetryCount(0);
        setSelectedLang(langValue);
    }
    function handleConfirm() {
        if (submittedRef.current) return;
        var finalText = draft.trim();
        if (!finalText) return;
        submittedRef.current = true;
        setSubmitting(true);
        onClose();
        onConfirmSend(finalText);
    }
    function handleSendOriginal() {
        if (submittedRef.current) return;
        submittedRef.current = true;
        setSubmitting(true);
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
    })), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Card, {
        variant: "secondary",
        border: "subtle",
        radius: 14,
        style: {
            padding: 14,
            marginTop: 14
        }
    }, loading ? /*#__PURE__*/ React.createElement(ReactNative.View, {
        style: {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 12
        }
    }, /*#__PURE__*/ React.createElement(ReactNative.ActivityIndicator, null), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-md/normal",
        color: "text-muted"
    }, messages.OUTGOING_TRANSLATING)) : error ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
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
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/semibold",
        color: "text-muted",
        style: {
            marginBottom: 6
        }
    }, messages.OUTGOING_EDITABLE_HINT), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.TextArea, {
        value: draft,
        onChangeText: setDraft,
        editable: !loading && !submitting,
        placeholder: messages.OUTGOING_PREVIEW_TITLE
    }), /*#__PURE__*/ React.createElement(ReactNative.View, {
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
    }, originalText)))), /*#__PURE__*/ React.createElement(ReactNative.View, {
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
        onPress: ()=>setRetryCount((n)=>n + 1),
        style: {
            flex: 1
        }
    })), !isEditMode && onSendOriginal ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "tertiary",
        size: "sm",
        text: messages.OUTGOING_SEND_ORIGINAL,
        disabled: submitting,
        onPress: handleSendOriginal,
        style: {
            marginTop: 8
        }
    }) : null));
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
    var text = param.text, contextLines = param.contextLines, onClose = param.onClose;
    useMessages();
    var _useState = _sliced_to_array(React.useState(true), 2), loading = _useState[0], setLoading = _useState[1];
    var _useState1 = _sliced_to_array(React.useState(null), 2), result = _useState1[0], setResult = _useState1[1];
    var _useState2 = _sliced_to_array(React.useState(null), 2), error = _useState2[0], setError = _useState2[1];
    var _useState3 = _sliced_to_array(React.useState(undefined), 2), selectedLang = _useState3[0], setSelectedLang = _useState3[1];
    var _useState4 = _sliced_to_array(React.useState(0), 2), retryCount = _useState4[0], setRetryCount = _useState4[1];
    var _useState5 = _sliced_to_array(React.useState(false), 2), showOriginal = _useState5[0], setShowOriginal = _useState5[1];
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
            bypassCache: retryCount > 0,
            targetLang: selectedLang,
            contextLines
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
        contextLines,
        selectedLang,
        retryCount,
        opacity,
        translateY
    ]);
    var languageIcon = unbound.assets.getIdByName('LanguageIcon');
    var activeResult = !loading && !error ? result : null;
    var activeLang = (selectedLang ?? activeResult?.targetLang ?? '').trim().toLowerCase();
    async function handleCopy() {
        if (!activeResult) return;
        await unbound.metro.common.Clipboard.setString(activeResult.translated);
        unbound.toasts.show({
            title: messages.COPIED
        });
        onClose();
    }
    function handleSelectLang(langValue) {
        if (loading || activeLang === langValue.toLowerCase()) return;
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
        onPress: ()=>setRetryCount((n)=>n + 1),
        style: {
            flex: 1
        }
    })), activeResult ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: "tertiary",
        size: "sm",
        text: showOriginal ? messages.HIDE_ORIGINAL : messages.SHOW_ORIGINAL,
        onPress: ()=>setShowOriginal((prev)=>!prev),
        style: {
            marginTop: 8
        }
    }) : null));
}
function openTranslateSheet(text, contextLines) {
    var ActionSheets = unbound.metro.api.ActionSheets;
    if (!ActionSheets) return;
    var key = `gemini-translate-sheet-${Date.now()}`;
    ActionSheets.openLazy(Promise.resolve({
        default: TranslateSheet
    }), key, {
        text,
        contextLines,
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
    var contextLines = getRecentContext(message.channel_id, message.id);
    // Embed-only announcements are multi-line and read much better in the sheet unless user chose toast.
    if (settings.display === 'sheet' || extracted.isEmbedOnly && settings.display !== 'toast') {
        openTranslateSheet(extracted.text, contextLines);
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
            contextLines
        });
        if (settings.display === 'toast' || settings.autoCopy || !canInline) {
            await unbound.metro.common.Clipboard.setString(result.translated);
        }
        if (canInline && message.id && message.channel_id && isInlineAvailable()) {
            showInline(message.channel_id, message.id, message.content ?? extracted.text, result);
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
        if (canInline && message.id) {
            clearInlinePending(message.id);
        }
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
                        var contextLines = getRecentContext(target.channel_id, target.id);
                        openTranslateSheet(extracted.text, contextLines);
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
                        if (!cleanApiKey(settings.apiKey ?? '')) {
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
                if (!cleanApiKey(settings.apiKey ?? '')) {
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
                        var apiKey = cleanApiKey(settings.apiKey ?? '');
                        var outOn = isChannelOutgoingTranslated(context.channel.id);
                        var autoOn = isChannelAutoTranslated(context.channel.id);
                        var confirmOn = Boolean(settings.outgoingConfirm);
                        var outLang = (settings.outgoingLang ?? '').trim() || 'English';
                        var inLang = (settings.targetLang ?? '').trim() || 'Russian';
                        var models = getCachedModels();
                        var disabledSet = new Set(settings.disabledModels ?? []);
                        var noQuotaSet = new Set(getPersistedNoQuotaModels(apiKey));
                        var usage = getDailyUsageSnapshot(apiKey);
                        var topModel = pickActiveTopModel(models, disabledSet, noQuotaSet, usage.exhausted);
                        var resetIn = formatDurationMs(getMsUntilPacificMidnight());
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
                                            value: topModel?.shortId ?? '—',
                                            inline: true
                                        },
                                        {
                                            name: messages.CMD_STATUS_QUOTA,
                                            value: format('CMD_STATUS_QUOTA_VAL', {
                                                used: usage.totalToday,
                                                reset: resetIn
                                            }),
                                            inline: true
                                        }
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
function unpatchOutgoingMessages() {
    cleanupOutgoingPatch?.();
    cleanupOutgoingPatch = undefined;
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
        if (!cleanApiKey(settings.apiKey ?? '')) {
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
        var toast = unbound.toasts.show({
            title: messages.OUTGOING_TRANSLATING
        });
        return translateOutgoingText(channelId, parsed.text, parsed.targetLang).then((result)=>{
            toast.close();
            return sendWithContent(result.translated);
        }).catch((error)=>{
            void unbound.metro.common.Clipboard.setString(parsed.text);
            toast.update({
                title: messages.TRANSLATE_ERROR,
                content: `${messages.OUTGOING_COPIED_BACKUP}: ${error instanceof Error ? error.message : String(error)}`,
                duration: 4500
            });
        });
    });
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
    var apiBaseUrl = useSetting('apiBaseUrl');
    var targetLang = useSetting('targetLang');
    var smartTwoWay = useSetting('smartTwoWay');
    var secondaryLang = useSetting('secondaryLang');
    var contextEnabled = useSetting('contextEnabled');
    var display = useSetting('display');
    var inlineStyle = useSetting('inlineStyle');
    var autoCopy = useSetting('autoCopy');
    var showModelTag = useSetting('showModelTag');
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
                onChange: (value)=>settings.inlineStyle = value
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
            onValueChange: (value)=>settings.showModelTag = value
        })
    ]));
}function SettingsHero(param) {
    var tab = param.tab, currentVersion = param.currentVersion, hasKey = param.hasKey, models = param.models, enabledModels = param.enabledModels, topModel = param.topModel, dailyUsageToday = param.dailyUsageToday, resetInLabel = param.resetInLabel, updateInfo = param.updateInfo, syncing = param.syncing, scanning = param.scanning, updating = param.updating, languageIcon = param.languageIcon, onSelectTab = param.onSelectTab, onSyncPress = param.onSyncPress, onUpdatePress = param.onUpdatePress;
    useMessages();
    var enabledCount = enabledModels.length;
    var statusColor = !hasKey || !models.length ? 'text-feedback-warning' : enabledCount === 0 ? 'text-feedback-critical' : 'text-feedback-positive';
    var statusText = !hasKey ? messages.HERO_NO_KEY : !models.length ? messages.HERO_NO_MODELS : enabledCount === 0 ? messages.HERO_ALL_DISABLED : format('HERO_READY', {
        enabled: enabledCount,
        total: models.length,
        top: (topModel ?? enabledModels[0]).shortId
    });
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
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
    }, statusText), hasKey ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted",
        style: {
            marginTop: 2
        }
    }, format('HERO_QUOTA_TODAY', {
        used: dailyUsageToday,
        reset: resetInLabel
    })) : null)), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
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
    })))), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        direction: "horizontal",
        spacing: 6
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'general' ? 'primary' : 'secondary',
        size: "sm",
        text: messages.TAB_GENERAL,
        onPress: ()=>onSelectTab('general'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'chats' ? 'primary' : 'secondary',
        size: "sm",
        text: messages.TAB_CHATS,
        onPress: ()=>onSelectTab('chats'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'models' ? 'primary' : 'secondary',
        size: "sm",
        text: models.length ? format('TAB_MODELS', {
            enabled: enabledCount
        }) : messages.TAB_MODELS_SHORT,
        onPress: ()=>onSelectTab('models'),
        style: {
            flex: 1
        }
    }), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Button, {
        variant: tab === 'more' ? 'primary' : 'secondary',
        size: "sm",
        text: updateInfo?.hasUpdate ? `${messages.TAB_MORE} •` : messages.TAB_MORE,
        onPress: ()=>onSelectTab('more'),
        style: {
            flex: 1
        }
    })));
}function ModelsTab(param) {
    var models = param.models, disabledSet = param.disabledSet, workingSet = param.workingSet, noQuotaSet = param.noQuotaSet, dailyUsage = param.dailyUsage, resetInLabel = param.resetInLabel, enabledCount = param.enabledCount, syncing = param.syncing, scanning = param.scanning, scanProgress = param.scanProgress, testing = param.testing, speedResult = param.speedResult, cacheCount = param.cacheCount, icons = param.icons, onManualSync = param.onManualSync, onScanModels = param.onScanModels, onResetCooldowns = param.onResetCooldowns, onOpenAiStudio = param.onOpenAiStudio, onSpeedTest = param.onSpeedTest, onClearCache = param.onClearCache, onToggleModel = param.onToggleModel, onEnableAll = param.onEnableAll, onEnableTopThree = param.onEnableTopThree, onDisableAll = param.onDisableAll;
    useMessages();
    var autoRefreshModels = useSetting('autoRefreshModels');
    var fastMode = useSetting('fastMode');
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
    return /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
        spacing: 16
    }, /*#__PURE__*/ React.createElement(unbound.ui.Section, {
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
    })), models.length > 0 ? /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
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
    }, models.length === 0 ? /*#__PURE__*/ React.createElement(unbound.ui.Row, {
        icon: icons.refresh,
        label: messages.MODEL_LIST_EMPTY_TITLE,
        subLabel: messages.MODEL_LIST_EMPTY_SUB,
        disabled: syncing,
        onPress: onManualSync
    }) : models.map((model, index)=>{
        var cooldownSec = getModelCooldownSeconds(model.shortId);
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
            label: `#${index + 1} · ${model.displayName}`,
            subLabel: details,
            value: !disabledSet.has(model.shortId),
            onValueChange: (enabled)=>onToggleModel(model.shortId, enabled)
        });
    })));
}function MoreTab(param) {
    var stats = param.stats, updateInfo = param.updateInfo, currentVersion = param.currentVersion, updating = param.updating, icons = param.icons, onResetStats = param.onResetStats, onUpdatePress = param.onUpdatePress;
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
            alignItems: 'center'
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
            alignItems: 'center'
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
            alignItems: 'center'
        }
    }, /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "heading-lg/bold",
        color: "text-brand"
    }, avgSpeedDisplay), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Text, {
        variant: "text-xs/normal",
        color: "text-muted"
    }, messages.STATS_AVG_SPEED))), /*#__PURE__*/ React.createElement(unbound.metro.components.Discord.Stack, {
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
    var disabledModels = useSetting('disabledModels');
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
    var cleanedKey = cleanApiKey(apiKey ?? '');
    var currentVersion = getCurrentVersion();
    var disabledSet = new Set(disabledModels ?? []);
    var workingSet = new Set(getPersistedWorkingModels(cleanedKey));
    var noQuotaSet = new Set(getPersistedNoQuotaModels(cleanedKey));
    var dailyUsage = getDailyUsageSnapshot(cleanedKey);
    var resetInLabel = formatDurationMs(getMsUntilPacificMidnight());
    var enabledModels = models.filter((model)=>!disabledSet.has(model.shortId) && !noQuotaSet.has(model.shortId));
    var topModel = pickActiveTopModel(models, disabledSet, noQuotaSet, dailyUsage.exhausted);
    var hasKey = Boolean(cleanedKey);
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
        };
    }, []);
    function handleSelectTab(nextTab) {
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
        var key = cleanApiKey(settings.apiKey ?? '');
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
            setQuotaTick((n)=>n + 1);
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
    async function handleScanModels() {
        if (scanning) {
            scanRunIdRef.current += 1;
            setScanning(false);
            return;
        }
        var key = cleanApiKey(settings.apiKey ?? '');
        if (!key) {
            unbound.toasts.show({
                title: messages.SYNC_NO_KEY
            });
            return;
        }
        var pool = models;
        if (!pool.length) {
            setSyncing(true);
            try {
                pool = await fetchAndFilterModels(key);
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
        setScanning(true);
        setScanProgress({
            done: 0,
            total: pool.length,
            ok: 0
        });
        try {
            var result = await scanWorkingModels(key, pool, (progress)=>{
                if (scanRunIdRef.current === runId) {
                    setScanProgress(progress);
                    setQuotaTick((n)=>n + 1);
                }
            }, ()=>scanRunIdRef.current !== runId);
            if (scanRunIdRef.current === runId) {
                setQuotaTick((n)=>n + 1);
                unbound.toasts.show({
                    title: format('SCAN_DONE_TOAST', {
                        ok: result.ok,
                        total: result.total
                    })
                });
            }
        } finally{
            if (scanRunIdRef.current === runId) {
                setScanning(false);
            }
        }
    }
    function handleResetCooldowns() {
        resetTemporaryCooldowns(settings.apiKey ?? '');
        setQuotaTick((n)=>n + 1);
        unbound.toasts.show({
            title: messages.RESET_COOLDOWNS_DONE
        });
    }
    function handleOpenAiStudio() {
        void unbound.metro.api.Linking?.openURL?.(AI_STUDIO_RATE_LIMIT_URL);
    }
    async function handleSpeedTest() {
        if (!cleanApiKey(settings.apiKey ?? '')) {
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
    function toggleModel(shortId, enabled) {
        var next = new Set(settings.disabledModels ?? []);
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
        var eligible = models.filter((m)=>!noQuotaSet.has(m.shortId));
        var keep = new Set(eligible.slice(0, 3).map((m)=>m.shortId));
        settings.disabledModels = models.filter((m)=>!keep.has(m.shortId)).map((m)=>m.shortId);
    }
    function disableAllModels() {
        settings.disabledModels = models.map((model)=>model.shortId);
    }
    return /*#__PURE__*/ React.createElement(unbound.ui.Page, null, /*#__PURE__*/ React.createElement(SettingsHero, {
        tab: tab,
        currentVersion: currentVersion,
        hasKey: hasKey,
        models: models,
        enabledModels: enabledModels,
        topModel: topModel,
        dailyUsageToday: dailyUsage.totalToday,
        resetInLabel: resetInLabel,
        updateInfo: updateInfo,
        syncing: syncing,
        scanning: scanning,
        updating: updating,
        languageIcon: icons.language,
        onSelectTab: handleSelectTab,
        onSyncPress: ()=>void handleManualSync(),
        onUpdatePress: ()=>void handleUpdatePress()
    }), tab === 'general' ? /*#__PURE__*/ React.createElement(GeneralTab, {
        icons: icons
    }) : null, tab === 'chats' ? /*#__PURE__*/ React.createElement(ChatsTab, {
        icons: icons,
        onAddCurrentChannel: handleAddCurrentChannel,
        onAddCurrentOutgoingChannel: handleAddCurrentOutgoingChannel
    }) : null, tab === 'models' ? /*#__PURE__*/ React.createElement(ModelsTab, {
        models: models,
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
        icons: icons,
        onManualSync: ()=>void handleManualSync(),
        onScanModels: ()=>void handleScanModels(),
        onResetCooldowns: handleResetCooldowns,
        onOpenAiStudio: handleOpenAiStudio,
        onSpeedTest: ()=>void handleSpeedTest(),
        onClearCache: handleClearCache,
        onToggleModel: toggleModel,
        onEnableAll: enableAllModels,
        onEnableTopThree: enableTopThreeModels,
        onDisableAll: disableAllModels
    }) : null, tab === 'more' ? /*#__PURE__*/ React.createElement(MoreTab, {
        stats: stats,
        updateInfo: updateInfo,
        currentVersion: currentVersion,
        updating: updating,
        icons: icons,
        onResetStats: handleResetStats,
        onUpdatePress: ()=>void handleUpdatePress()
    }) : null);
}function start() {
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
    await redrawOriginalText();
    unbound.patcher.unpatchAll();
}
return {
  SettingsPanel: SettingsPanel,
  start: start,
  stop: stop
};
})();return this.__plugin;}})