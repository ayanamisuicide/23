import { flux } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import type { TranslationResult } from '~/lib/gemini';

const REDRAW_TIMEOUT_MS = 1000;
const MAX_INLINE_TRANSLATIONS = 400;

type StoredMessage = {
	content?: string;
	author?: unknown;
};

type MessageLookup = {
	getMessage?: (channelId: string, messageId: string) => StoredMessage | undefined;
};

function getMessageStore(): MessageLookup | undefined {
	try {
		return flux.getStore('Message') as unknown as MessageLookup | undefined;
	} catch {
		return undefined;
	}
}

export type InlineTranslation = {
	channelId: string;
	original: string;
	shown: string;
	pending?: boolean;
};

const translations = new Map<string, InlineTranslation>();
const pendingRenders = new Set<string>();
let active = false;
let onRendersHandled: (() => void) | undefined;

function rendersHandled(): Promise<void> {
	if (!pendingRenders.size) return Promise.resolve();

	return new Promise((resolve) => {
		const timer = setTimeout(finish, REDRAW_TIMEOUT_MS);

		function finish() {
			clearTimeout(timer);
			onRendersHandled = undefined;
			resolve();
		}

		onRendersHandled = finish;
	});
}

export function handleRender(messageId: string): boolean {
	if (!pendingRenders.delete(messageId)) return false;
	if (!pendingRenders.size) onRendersHandled?.();

	return true;
}

function redraw(channelId: string, messageId: string): Promise<void> {
	const message = getMessageStore()?.getMessage?.(channelId, messageId);

	if (!message) return Promise.resolve();

	pendingRenders.add(messageId);

	return flux.dispatch({
		type: 'MESSAGE_UPDATE',
		message: {
			id: messageId,
			channel_id: channelId,
			content: message.content,
			author: message.author,
		},
	} as Parameters<typeof flux.dispatch>[0]);
}

function setTranslation(messageId: string, entry: InlineTranslation): void {
	if (translations.has(messageId)) {
		translations.delete(messageId);
	} else if (translations.size >= MAX_INLINE_TRANSLATIONS) {
		const oldestId = translations.keys().next().value;

		if (oldestId !== undefined) {
			translations.delete(oldestId);
		}
	}

	translations.set(messageId, entry);
}

export function isInlineAvailable(): boolean {
	return active;
}

export function markInlineAvailable(): void {
	active = true;
}

export function getTranslation(messageId: string): InlineTranslation | undefined {
	return translations.get(messageId);
}

export function forgetTranslation(messageId: string): void {
	translations.delete(messageId);
}

export function isShownInline(messageId: string): boolean {
	return translations.has(messageId);
}

function formatInline(original: string, result: TranslationResult): string {
	const tag = settings.showModelTag ? `(${result.usedModel} -> ${result.targetLang})` : '';

	if (settings.inlineStyle === 'replace') {
		const translated = result.translated.trim();

		if (!translated) return original;

		return tag ? `${translated}\n-# ${tag}` : translated;
	}

	const lines = result.translated
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)
		.map((line) => `-# *${line}*`);

	if (!lines.length) return tag ? `${original}\n-# ${tag}` : original;

	if (tag) {
		lines[lines.length - 1] += ` ${tag}`;
	}

	return `${original}\n${lines.join('\n')}`;
}

export function showInlinePending(
	channelId: string,
	messageId: string,
	original: string,
	label: string,
): void {
	setTranslation(messageId, {
		channelId,
		original,
		shown: `${original}\n-# *${label}*`,
		pending: true,
	});
	void redraw(channelId, messageId);
}

export function clearInlinePending(messageId: string): void {
	const item = translations.get(messageId);

	if (!item?.pending) return;

	translations.delete(messageId);
	void redraw(item.channelId, messageId);
}

export function showInline(
	channelId: string,
	messageId: string,
	original: string,
	result: TranslationResult,
): void {
	setTranslation(messageId, {
		channelId,
		original,
		shown: formatInline(original, result),
		pending: false,
	});
	void redraw(channelId, messageId);
}

export function hideInline(messageId: string): void {
	const item = translations.get(messageId);

	if (!item) return;

	translations.delete(messageId);
	void redraw(item.channelId, messageId);
}

export function redrawOriginalText(): Promise<void> {
	if (!active) return Promise.resolve();

	active = false;

	const shown = [...translations];

	translations.clear();

	return Promise.allSettled(
		shown.map(([messageId, { channelId }]) => redraw(channelId, messageId)),
	)
		.then(rendersHandled)
		.then(() => pendingRenders.clear());
}
