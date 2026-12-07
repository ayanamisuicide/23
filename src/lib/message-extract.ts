import { hasTranslatableText } from '~/lib/text-guard';

export type MessageEmbedField = {
	name?: string;
	value?: string;
};

export type MessageEmbed = {
	title?: string;
	rawTitle?: string;
	description?: string;
	rawDescription?: string;
	fields?: MessageEmbedField[];
	footer?: { text?: string };
	author?: { name?: string };
};

export type MessageSnapshot = {
	message?: {
		content?: string;
		embeds?: MessageEmbed[];
	};
};

export type TranslatableMessage = {
	id?: string;
	channel_id?: string;
	content?: string;
	author?: { id?: string };
	embeds?: MessageEmbed[];
	messageSnapshots?: MessageSnapshot[];
	message_snapshots?: MessageSnapshot[];
};

export type ExtractedMessage = {
	text: string;
	isEmbedOnly: boolean;
};

const MAX_EMBEDS = 3;
const MAX_SNAPSHOTS = 3;
const MAX_FIELDS_PER_EMBED = 8;
const MAX_EMBED_CHARS = 3200;

export function extractEmbedText(embeds?: readonly MessageEmbed[]): string {
	if (!Array.isArray(embeds) || !embeds.length) return '';

	const blocks: string[] = [];

	for (const embed of embeds.slice(0, MAX_EMBEDS)) {
		if (!embed || typeof embed !== 'object') continue;

		const lines: string[] = [];
		const title = (embed.rawTitle ?? embed.title ?? '').trim();
		const description = (embed.rawDescription ?? embed.description ?? '').trim();

		if (title) lines.push(title);
		if (description) lines.push(description);

		if (Array.isArray(embed.fields)) {
			for (const field of embed.fields.slice(0, MAX_FIELDS_PER_EMBED)) {
				const name = (field?.name ?? '').trim();
				const value = (field?.value ?? '').trim();

				if (name && value) lines.push(`${name}: ${value}`);
				else if (value) lines.push(value);
				else if (name) lines.push(name);
			}
		}

		const footer = (embed.footer?.text ?? '').trim();

		if (footer && lines.length === 0) {
			lines.push(footer);
		}

		if (lines.length) {
			blocks.push(lines.join('\n'));
		}
	}

	const joined = blocks.join('\n\n').trim();

	return joined.length > MAX_EMBED_CHARS ? `${joined.slice(0, MAX_EMBED_CHARS)}…` : joined;
}

export function extractSnapshotText(snapshots?: readonly MessageSnapshot[]): string {
	if (!Array.isArray(snapshots) || !snapshots.length) return '';

	const blocks: string[] = [];

	for (const snapshot of snapshots.slice(0, MAX_SNAPSHOTS)) {
		const snapMsg = snapshot?.message;

		if (!snapMsg || typeof snapMsg !== 'object') continue;

		const content = (snapMsg.content ?? '').trim();

		if (content && hasTranslatableText(content)) {
			blocks.push(content);
			continue;
		}

		const embedText = extractEmbedText(snapMsg.embeds);

		if (embedText && hasTranslatableText(embedText)) {
			blocks.push(embedText);
		}
	}

	const joined = blocks.join('\n\n').trim();

	return joined.length > MAX_EMBED_CHARS ? `${joined.slice(0, MAX_EMBED_CHARS)}…` : joined;
}

export function extractMessageText(message?: TranslatableMessage): ExtractedMessage {
	if (!message) return { text: '', isEmbedOnly: false };

	const content = (message.content ?? '').trim();

	if (content && hasTranslatableText(content)) {
		return { text: content, isEmbedOnly: false };
	}

	const snapshots = message.messageSnapshots ?? message.message_snapshots;
	const snapshotText = extractSnapshotText(snapshots);

	if (snapshotText && hasTranslatableText(snapshotText)) {
		return { text: snapshotText, isEmbedOnly: true };
	}

	const embedText = extractEmbedText(message.embeds);

	if (embedText && hasTranslatableText(embedText)) {
		return { text: embedText, isEmbedOnly: true };
	}

	return { text: '', isEmbedOnly: false };
}
