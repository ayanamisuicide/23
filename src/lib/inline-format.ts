export type InlineStyle = 'below' | 'replace';

export type FormatInlineParams = {
	original: string;
	translated: string;
	usedModel: string;
	targetLang: string;
	inlineStyle: InlineStyle;
	showModelTag: boolean;
	latencyMs?: number;
	cached?: boolean;
};

const MARKDOWN_SENSITIVE_RE = /[*`]|^(?:>|#{1,3}\s|[-+]\s|\d+\.\s)/;
const PENDING_GLYPHS = ['✦', '✧', '✦'] as const;
const PENDING_DOTS = ['.', '..', '...'] as const;

export function formatInlinePending(
	original: string,
	label: string,
	frameIndex = 0,
): string {
	const cleaned = label
		.trim()
		.replace(/^[⏳✦✧✨\s]+/u, '')
		.replace(/[.…]+$/, '')
		.trim();
	const idx = Math.abs(Math.floor(frameIndex)) % PENDING_GLYPHS.length;
	const glyph = PENDING_GLYPHS[idx];
	const dots = PENDING_DOTS[idx];
	const text = cleaned ? `${glyph} ${cleaned}${dots}` : `${glyph}${dots}`;

	return `${original}\n-# *${text}*`;
}

function buildModelFooterTag(params: {
	usedModel: string;
	targetLang: string;
	latencyMs?: number;
	cached?: boolean;
}): string {
	const base = `✦ ${params.usedModel} → ${params.targetLang}`;

	if (params.cached) {
		return `${base} • ⚡`;
	}

	if (typeof params.latencyMs === 'number' && params.latencyMs > 0) {
		return `${base} • ${(params.latencyMs / 1000).toFixed(1)}s`;
	}

	return base;
}

export function formatInlineTranslation({
	original,
	translated,
	usedModel,
	targetLang,
	inlineStyle,
	showModelTag,
	latencyMs,
	cached,
}: FormatInlineParams): string {
	const tag = showModelTag
		? buildModelFooterTag({ usedModel, targetLang, latencyMs, cached })
		: '';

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
