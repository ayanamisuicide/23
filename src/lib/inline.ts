import { flux } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import type { TranslationResult } from '~/lib/gemini';
import { formatInlinePending, formatInlineTranslation } from '~/lib/inline-format';

const REDRAW_TIMEOUT_MS = 1000;
const MAX_INLINE_TRANSLATIONS = 400;
const PENDING_FRAME_INTERVAL_MS = 550;
const MAX_PENDING_ANIM_MS = 20_000;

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
	result?: TranslationResult;
	pending?: boolean;
	pendingLabel?: string;
	pendingSince?: number;
};

const translations = new Map<string, InlineTranslation>();
const lastTranslatedOriginals = new Map<string, string>();
const pendingRenders = new Set<string>();
const internalRedrawCounts = new Map<string, number>();
let active = false;
let onRendersHandled: (() => void) | undefined;
let pendingAnimTimer: ReturnType<typeof setInterval> | undefined;
let pendingFrame = 0;

export function isInternalRedraw(messageId: string): boolean {
	return (internalRedrawCounts.get(messageId) ?? 0) > 0;
}

function rememberLastTranslatedOriginal(messageId: string, original: string): void {
	if (lastTranslatedOriginals.has(messageId)) {
		lastTranslatedOriginals.delete(messageId);
	} else if (lastTranslatedOriginals.size >= MAX_INLINE_TRANSLATIONS) {
		const oldestId = lastTranslatedOriginals.keys().next().value;

		if (oldestId !== undefined) {
			lastTranslatedOriginals.delete(oldestId);
		}
	}

	lastTranslatedOriginals.set(messageId, original);
}

export function getLastTranslatedOriginal(messageId: string): string | undefined {
	return lastTranslatedOriginals.get(messageId);
}

export function clearLastTranslatedOriginal(messageId: string): void {
	lastTranslatedOriginals.delete(messageId);
}

function hasAnyPending(): boolean {
	for (const entry of translations.values()) {
		if (entry.pending) return true;
	}

	return false;
}

function stopPendingAnimation(): void {
	if (pendingAnimTimer !== undefined) {
		clearInterval(pendingAnimTimer);
		pendingAnimTimer = undefined;
	}
}

function syncPendingAnimation(): void {
	if (!active || settings.animationsEnabled === false || !hasAnyPending()) {
		stopPendingAnimation();
		return;
	}

	if (pendingAnimTimer !== undefined) return;

	pendingAnimTimer = setInterval(() => {
		if (!active || settings.animationsEnabled === false) {
			stopPendingAnimation();
			return;
		}

		pendingFrame = (pendingFrame + 1) % 3;
		const now = Date.now();
		let anyPending = false;

		for (const [messageId, entry] of translations.entries()) {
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
	internalRedrawCounts.set(messageId, (internalRedrawCounts.get(messageId) ?? 0) + 1);

	const clearInternalFlag = () => {
		const next = (internalRedrawCounts.get(messageId) ?? 1) - 1;

		if (next <= 0) {
			internalRedrawCounts.delete(messageId);
		} else {
			internalRedrawCounts.set(messageId, next);
		}
	};

	try {
		return Promise.resolve(
			flux.dispatch({
				type: 'MESSAGE_UPDATE',
				message: {
					id: messageId,
					channel_id: channelId,
					content: message.content,
					author: message.author,
				},
			} as Parameters<typeof flux.dispatch>[0]),
		).finally(clearInternalFlag);
	} catch {
		pendingRenders.delete(messageId);
		clearInternalFlag();
		return Promise.resolve();
	}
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
	rememberLastTranslatedOriginal(messageId, entry.original);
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
	return formatInlineTranslation({
		original,
		translated: result.translated,
		usedModel: result.usedModel,
		targetLang: result.targetLang,
		inlineStyle: settings.inlineStyle === 'replace' ? 'replace' : 'below',
		showModelTag: Boolean(settings.showModelTag),
		latencyMs: result.latencyMs,
		cached: result.cached,
	});
}

export function refreshInlineFormatting(): void {
	if (!active || !translations.size) return;

	for (const [messageId, entry] of translations.entries()) {
		if (entry.pending || !entry.result) continue;

		const nextShown = formatInline(entry.original, entry.result);

		if (nextShown !== entry.shown) {
			entry.shown = nextShown;
			void redraw(entry.channelId, messageId);
		}
	}
}

export function showInlinePending(
	channelId: string,
	messageId: string,
	original: string,
	label: string,
): void {
	const initialFrame = settings.animationsEnabled === false ? 2 : pendingFrame;

	setTranslation(messageId, {
		channelId,
		original,
		shown: formatInlinePending(original, label, initialFrame),
		pending: true,
		pendingLabel: label,
		pendingSince: Date.now(),
	});
	void redraw(channelId, messageId);
	syncPendingAnimation();
}

export function clearInlinePending(messageId: string): void {
	const item = translations.get(messageId);

	if (!item?.pending) return;

	translations.delete(messageId);
	void redraw(item.channelId, messageId);
	syncPendingAnimation();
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
		result,
		pending: false,
	});
	void redraw(channelId, messageId);
	syncPendingAnimation();
}

export function hideInline(messageId: string): void {
	const item = translations.get(messageId);

	lastTranslatedOriginals.delete(messageId);

	if (!item) return;

	translations.delete(messageId);
	void redraw(item.channelId, messageId);
	syncPendingAnimation();
}

export function redrawOriginalText(): Promise<void> {
	stopPendingAnimation();

	if (!active) return Promise.resolve();

	active = false;

	const shown = [...translations];

	translations.clear();
	lastTranslatedOriginals.clear();

	return Promise.allSettled(
		shown.map(([messageId, { channelId }]) => redraw(channelId, messageId)),
	)
		.then(rendersHandled)
		.then(() => {
			pendingRenders.clear();
			internalRedrawCounts.clear();
		});
}
