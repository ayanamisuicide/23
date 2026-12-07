export type InlineStyle = 'below' | 'replace';

export type FormatInlineParams = {
	original: string;
	translated: string;
	usedModel: string;
	targetLang: string;
	inlineStyle: InlineStyle;
	showModelTag: boolean;
};

const MARKDOWN_SENSITIVE_RE = /[*`]|^(?:>|#{1,3}\s|[-+]\s|\d+\.\s)/;

export function formatInlineTranslation({
	original,
	translated,
	usedModel,
	targetLang,
	inlineStyle,
	showModelTag,
}: FormatInlineParams): string {
	const tag = showModelTag ? `(${usedModel} -> ${targetLang})` : '';

	if (inlineStyle === 'replace') {
		const cleaned = translated.trim();

		if (!cleaned) return original;

		return tag ? `${cleaned}\n-# ${tag}` : cleaned;
	}

	const rawLines = translated.split('\n');
	const formattedLines: string[] = [];
	let inCodeBlock = false;
	let lastLineWasCode = false;

	for (const rawLine of rawLines) {
		const trimmed = rawLine.trim();

		if (trimmed.startsWith('```')) {
			const isSingleLineFence = !inCodeBlock && trimmed.slice(3).includes('```');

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
}
