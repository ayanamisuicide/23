// Matches Discord markdown code blocks, inline code, custom emojis, mentions/timestamps, and URLs.
const PROTECTED_TOKEN_RE =
	/```[\s\S]*?```|`[^`\n]+`|<a?:[\w~]+:\d{15,22}>|<(?:@!?|@&|#|t:|\/[\w -]+:)\d{1,22}(?::[tTdDfFR])?>|https?:\/\/[^\s<>()]+/g;

const LETTER_RE =
	/[A-Za-z\u00c0-\u024f\u0370-\u03ff\u0400-\u04ff\u0590-\u05ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;

const CYRILLIC_RE = /[\u0400-\u04ff]/g;
const JAPANESE_KANA_RE = /[\u3040-\u30ff]/g;
const CJK_RE = /[\u3040-\u30ff\u3400-\u9fff]/g;
const HANGUL_RE = /[\uac00-\ud7af]/g;
const ASCII_LATIN_RE = /[A-Za-z]/g;
const ENGLISH_WORD_RE =
	/\b(?:the|and|that|have|for|not|with|you|this|but|his|from|they|are|was|were|will|what|when|your|just|like|know|about|would|there|their|can|don't|it's|i'm|you're)\b/gi;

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

/**
 * Conservative script check for auto-translate so messages already written in the target
 * non-Latin script (Russian/Ukrainian Cyrillic, Japanese, Korean) don't waste API quota.
 */
export function isAlreadyInTargetScript(text: string, targetLang: string): boolean {
	const { masked } = protectDiscordTokens(text);
	const plain = masked.replace(/\[\[T\d+\]\]/g, '');
	const letters = plain.match(LETTER_RE);

	if (!letters || letters.length < 3) return false;

	const lang = targetLang.trim().toLowerCase();

	if (
		lang.includes('russian') ||
		lang.includes('рус') ||
		lang.includes('ukrainian') ||
		lang.includes('укр')
	) {
		const cyrillic = plain.match(CYRILLIC_RE)?.length ?? 0;

		return cyrillic / letters.length >= 0.8;
	}

	if (lang.includes('japanese') || lang.includes('япон')) {
		const kana = plain.match(JAPANESE_KANA_RE)?.length ?? 0;
		const cjk = plain.match(CJK_RE)?.length ?? 0;

		return kana > 0 && cjk / letters.length >= 0.6;
	}

	if (lang.includes('korean') || lang.includes('корей')) {
		const hangul = plain.match(HANGUL_RE)?.length ?? 0;

		return hangul / letters.length >= 0.7;
	}

	if (lang.includes('english') || lang.includes('англ')) {
		const ascii = plain.match(ASCII_LATIN_RE)?.length ?? 0;

		if (ascii / letters.length < 0.95) return false;

		const englishHits = plain.match(ENGLISH_WORD_RE)?.length ?? 0;

		return englishHits >= 2 || (englishHits >= 1 && letters.length <= 24);
	}

	return false;
}
