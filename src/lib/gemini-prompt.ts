export const BATCH_MAX_ITEMS = 20;
export const BATCH_MAX_CHARS = 4500;
export const MAX_PROMPT_CONTEXT_LINES = 7;

export type TranslationDirection = 'incoming' | 'outgoing';

export type PreparedBatchItem = {
	id: string;
	text: string;
	cacheKey: string;
	masked: string;
	tokens: string[];
};

export function buildGlossaryRules(rawGlossary: string, text: string): string {
	const raw = rawGlossary.trim();

	if (!raw) return '';

	const textLower = text.toLowerCase();
	const entries = raw
		.split(/[\n;]+/)
		.map((line) => line.trim())
		.filter(Boolean);

	const rules: string[] = [];

	for (const entry of entries) {
		const mapMatch = entry.match(/^(.+?)\s*(?:=|->|=>)\s*(.+)$/);

		if (mapMatch) {
			const source = mapMatch[1].trim();
			const target = mapMatch[2].trim();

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

export function buildTranslationCacheKey(
	targetLang: string,
	customPrompt: string,
	glossaryBlock: string,
	contextBlock: string,
	text: string,
): string {
	return `${targetLang}\0${customPrompt}\0${glossaryBlock}\0${contextBlock}\0${text}`;
}

export function buildSingleTranslationPrompt(params: {
	customPrompt: string;
	targetLang: string;
	masked: string;
	hasPlaceholders: boolean;
	glossaryBlock: string;
	contextLines?: readonly string[];
	replyContext?: string;
	mode?: TranslationDirection;
}): { prompt: string; contextBlock: string } {
	const mode: TranslationDirection = params.mode ?? 'incoming';
	const contextLines = params.contextLines?.length
		? params.contextLines.slice(-MAX_PROMPT_CONTEXT_LINES)
		: [];
	const replyContext = params.replyContext?.trim() || '';
	const hasDialogueContext = contextLines.length > 0 || Boolean(replyContext);

	const contextParts: string[] = [];

	if (contextLines.length) {
		const header =
			mode === 'outgoing'
				? 'Recent dialogue messages in chronological order (CONTEXT ONLY — DO NOT translate, summarize, or repeat them):'
				: 'Previous chat messages (CONTEXT ONLY — DO NOT translate or repeat them; use them to understand references, pronouns, tone, and slang):';

		contextParts.push(`\n${header}\n${contextLines.join('\n')}`);
	}

	if (replyContext) {
		const replyHeader =
			mode === 'outgoing'
				? 'Direct message being replied to (CONTEXT ONLY — make sure the translation directly answers or references it):'
				: 'Message being replied to (CONTEXT ONLY):';

		contextParts.push(`\n${replyHeader}\n${replyContext}`);
	}

	const rawContextBlock = contextParts.join('');
	const placeholderRule = params.hasPlaceholders
		? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.'
		: '';
	const directionRule =
		mode === 'outgoing' && hasDialogueContext
			? '\nYou are translating the user\'s ("You") NEXT outgoing reply so it fits naturally and accurately into the dialogue above. Match the conversation\'s tone, slang/formality, pronouns, names, and references to what was just said. Return ONLY the translated reply for Target Text below, with no speaker label, quotes, or explanations.'
			: hasDialogueContext
				? '\nReturn ONLY the translation of the Target Text below, with no speaker label or explanations.'
				: '';
	const prompt = `${params.customPrompt}${placeholderRule}${params.glossaryBlock}${rawContextBlock}${directionRule}\nTarget language: ${params.targetLang}\n\nTarget Text:\n${params.masked}`;
	const cacheContextBlock = mode === 'outgoing' ? `[outgoing]${rawContextBlock}` : rawContextBlock;

	return { prompt, contextBlock: cacheContextBlock };
}

export function buildBatchTranslationPrompt(params: {
	customPrompt: string;
	targetLang: string;
	chunk: readonly PreparedBatchItem[];
	rawGlossary: string;
}): string {
	const payload: Record<string, string> = {};
	let hasPlaceholders = false;

	for (let i = 0; i < params.chunk.length; i++) {
		payload[String(i)] = params.chunk[i].masked;
		if (params.chunk[i].tokens.length) hasPlaceholders = true;
	}

	const glossaryBlock = buildGlossaryRules(
		params.rawGlossary,
		params.chunk.map((item) => item.text).join('\n'),
	);
	const placeholderRule = hasPlaceholders
		? '\nKeep placeholders like [[T0]], [[T1]] strictly unchanged.'
		: '';

	return [
		params.customPrompt,
		`Translate EVERY value in the JSON object below into ${params.targetLang}.`,
		'Messages are ordered chronologically; use neighboring messages as context for slang or short replies, but translate each key independently.',
		'Return ONLY a valid JSON object with the exact same numeric string keys ("0", "1", ...) mapped to the translated strings. No markdown or extra text.',
		placeholderRule.trim(),
		glossaryBlock.trim(),
		'',
		JSON.stringify(payload),
	]
		.filter(Boolean)
		.join('\n');
}

export function parseBatchJson(raw: string): Record<string, string> | null {
	let cleaned = raw.trim();

	if (cleaned.startsWith('```')) {
		cleaned = cleaned
			.replace(/^```(?:json)?\s*/i, '')
			.replace(/\s*```$/, '')
			.trim();
	}

	const tryParse = (candidate: string): unknown => {
		try {
			return JSON.parse(candidate);
		} catch {
			return null;
		}
	};

	let parsed = tryParse(cleaned);

	if (!parsed) {
		const firstBrace = cleaned.indexOf('{');
		const lastBrace = cleaned.lastIndexOf('}');

		if (firstBrace !== -1 && lastBrace > firstBrace) {
			parsed = tryParse(cleaned.slice(firstBrace, lastBrace + 1));
		}
	}

	if (!parsed) {
		const firstBracket = cleaned.indexOf('[');
		const lastBracket = cleaned.lastIndexOf(']');

		if (firstBracket !== -1 && lastBracket > firstBracket) {
			parsed = tryParse(cleaned.slice(firstBracket, lastBracket + 1));
		}
	}

	if (!parsed || typeof parsed !== 'object') return null;

	const mapped: Record<string, string> = {};

	if (Array.isArray(parsed)) {
		for (let i = 0; i < parsed.length; i++) {
			const val = parsed[i];

			if (typeof val === 'string' && val.trim()) {
				mapped[String(i)] = val.trim();
			}
		}
	} else {
		for (const [key, val] of Object.entries(parsed as Record<string, unknown>)) {
			if (typeof val === 'string' && val.trim()) {
				mapped[key] = val.trim();
			}
		}
	}

	return Object.keys(mapped).length > 0 ? mapped : null;
}

export function collectBatchMatches(
	chunk: readonly PreparedBatchItem[],
	parsed: Readonly<Record<string, string>>,
): {
	matched: { item: PreparedBatchItem; rawTranslated: string }[];
	missing: PreparedBatchItem[];
} {
	const matched: { item: PreparedBatchItem; rawTranslated: string }[] = [];
	const missing: PreparedBatchItem[] = [];

	for (let i = 0; i < chunk.length; i++) {
		const item = chunk[i];
		const rawTranslated = parsed[String(i)];

		if (rawTranslated) {
			matched.push({ item, rawTranslated });
		} else {
			missing.push(item);
		}
	}

	return { matched, missing };
}

export function chunkBatchItems(
	items: readonly PreparedBatchItem[],
	maxItems = BATCH_MAX_ITEMS,
	maxChars = BATCH_MAX_CHARS,
): PreparedBatchItem[][] {
	const chunks: PreparedBatchItem[][] = [];
	let current: PreparedBatchItem[] = [];
	let currentChars = 0;

	for (const item of items) {
		const itemChars = item.masked.length + 12;

		if (
			current.length > 0 &&
			(current.length >= maxItems || currentChars + itemChars > maxChars)
		) {
			chunks.push(current);
			current = [];
			currentChars = 0;
		}

		current.push(item);
		currentChars += itemChars;
	}

	if (current.length) chunks.push(current);

	return chunks;
}
