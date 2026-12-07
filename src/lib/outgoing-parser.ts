import { hasTranslatableText, isAlreadyInTargetScript } from '~/lib/text-guard';

export type OutgoingParseOptions = {
	channelEnabled: boolean;
	prefixEnabled: boolean;
	outgoingLang: string;
};

export type OutgoingParseResult =
	| { action: 'passthrough'; text: string }
	| { action: 'raw'; text: string }
	| { action: 'translate'; text: string; targetLang: string; forced: boolean };

const PREFIX_LANG_MAP: Readonly<Record<string, string>> = {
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
	tur: 'Turkish',
};

const RAW_PREFIX_RE = /^!(?:raw)?\s+([\s\S]+)$/i;
const LANG_PREFIX_RE = /^!([a-z]{2,4})\s+([\s\S]+)$/i;

export function parseOutgoingMessage(
	rawContent: string,
	options: OutgoingParseOptions,
): OutgoingParseResult {
	if (!rawContent || !rawContent.trim()) {
		return { action: 'passthrough', text: rawContent };
	}

	const trimmedStart = rawContent.trimStart();

	if (trimmedStart.startsWith('/')) {
		return { action: 'passthrough', text: rawContent };
	}

	const defaultLang = options.outgoingLang.trim() || 'English';

	if (options.prefixEnabled) {
		if (options.channelEnabled) {
			const rawMatch = RAW_PREFIX_RE.exec(trimmedStart);

			if (rawMatch) {
				return { action: 'raw', text: rawMatch[1] };
			}
		}

		const langMatch = LANG_PREFIX_RE.exec(trimmedStart);

		if (langMatch) {
			const code = langMatch[1].toLowerCase();
			const body = langMatch[2];
			const targetLang = code === 'tr' ? defaultLang : PREFIX_LANG_MAP[code];

			if (targetLang) {
				if (hasTranslatableText(body)) {
					return { action: 'translate', text: body, targetLang, forced: true };
				}

				return { action: 'raw', text: body };
			}
		}
	}

	if (options.channelEnabled) {
		if (!hasTranslatableText(rawContent) || isAlreadyInTargetScript(rawContent, defaultLang)) {
			return { action: 'passthrough', text: rawContent };
		}

		return {
			action: 'translate',
			text: rawContent,
			targetLang: defaultLang,
			forced: false,
		};
	}

	return { action: 'passthrough', text: rawContent };
}
