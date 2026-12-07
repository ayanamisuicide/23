// Matches Discord markdown code blocks, inline code, custom emojis, mentions/timestamps, and URLs (including balanced parentheses).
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
	'jetzt',
]);

const SPANISH_SPECIAL_RE = /[ñ¿¡Ñ]/;
const SPANISH_WORDS = new Set([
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
	'las',
]);

const FRENCH_SPECIAL_RE = /[çœæàâèéêëîïôùûÇŒÆÀÂÈÉÊËÎÏÔÙÛ]/;
const FRENCH_WORDS = new Set([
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
	'est',
]);

const TURKISH_SPECIAL_RE = /[ğşıİĞŞ]/;
const TURKISH_WORDS = new Set([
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
	'şey',
]);

const POLISH_SPECIAL_RE = /[ąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/;
const POLISH_WORDS = new Set([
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
	'już',
]);

// Distinct Ukrainian (without unique letters), Bulgarian, and Serbian words that are not standard Russian.
const NON_RUSSIAN_CYRILLIC_WORDS = new Set([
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
	'овде',
]);

const UKRAINIAN_MARKER_WORDS = new Set([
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
]);

const RUSSIAN_ONLY_WORDS = new Set([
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
	'потому',
]);

export type ProtectedText = {
	masked: string;
	tokens: string[];
	hasTranslatable: boolean;
};

export function protectDiscordTokens(text: string): ProtectedText {
	const tokens: string[] = [];
	const masked = text.replace(PROTECTED_TOKEN_RE, (match) => {
		const index = tokens.length;

		tokens.push(match);

		return `[[T${index}]]`;
	});

	const plain = masked.replace(/\[\[T\d+\]\]/g, '');
	const letters = plain.match(LETTER_RE);

	return {
		masked,
		tokens,
		hasTranslatable: Boolean(letters && letters.length > 0),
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
	specialRe: RegExp,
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

/**
 * Conservative script/language check for auto-translate so messages already written
 * in the target language don't waste API quota.
 */
export function isAlreadyInTargetScript(text: string, targetLang: string): boolean {
	const { masked } = protectDiscordTokens(text);
	const plain = masked.replace(/\[\[T\d+\]\]/g, '');
	const letters = plain.match(LETTER_RE);

	if (!letters || letters.length < 3) return false;

	const lang = targetLang.trim().toLowerCase();

	if (lang.includes('russian') || lang.includes('рус')) {
		const cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;

		if (cyrillic / letters.length < 0.8) return false;
		if (NON_RUSSIAN_CYRILLIC_RE.test(plain)) return false;

		const words = plain.toLowerCase().match(CYRILLIC_WORD_RE) ?? [];

		return !words.some((word) => NON_RUSSIAN_CYRILLIC_WORDS.has(word));
	}

	if (lang.includes('ukrainian') || lang.includes('укр')) {
		const cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;

		if (cyrillic / letters.length < 0.8) return false;
		if (NON_UKRAINIAN_CYRILLIC_RE.test(plain)) return false;

		const words = plain.toLowerCase().match(CYRILLIC_WORD_RE) ?? [];

		if (words.some((word) => RUSSIAN_ONLY_WORDS.has(word))) return false;

		return (
			UKRAINIAN_SPECIFIC_RE.test(plain) ||
			words.some((word) => UKRAINIAN_MARKER_WORDS.has(word))
		);
	}

	if (
		lang.includes('japanese') ||
		lang.includes('япон') ||
		lang.includes('日本') ||
		lang === 'ja' ||
		lang === 'jp'
	) {
		const kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
		const cjk = plain.match(CJK_RE)?.length ?? 0;

		return kana > 0 && cjk / letters.length >= 0.6;
	}

	if (lang.includes('chinese') || lang.includes('китай') || lang.includes('中文') || lang === 'zh') {
		const kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
		const hanzi = plain.match(HANZI_RE)?.length ?? 0;

		return kana === 0 && hanzi / letters.length >= 0.7;
	}

	if (
		lang.includes('korean') ||
		lang.includes('корей') ||
		lang.includes('한국') ||
		lang === 'ko' ||
		lang === 'kr'
	) {
		const hangul = plain.match(HANGUL_RE)?.length ?? 0;

		return hangul / letters.length >= 0.7;
	}

	if (lang.includes('english') || lang.includes('англ')) {
		const ascii = plain.match(ASCII_LATIN_RE)?.length ?? 0;

		if (ascii / letters.length < 0.95) return false;

		const englishHits = plain.match(ENGLISH_WORD_RE)?.length ?? 0;

		return englishHits >= 2 || (englishHits >= 1 && letters.length <= 24);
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
}
