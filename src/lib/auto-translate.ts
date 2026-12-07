import { flux, toasts } from '@unbound-app/api';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';

import { ToastSparkleIcon } from '~/components/motion';
import { getRecentDialogueContext } from '~/lib/context';
import {
	getConfiguredApiKeys,
	isExternalAbortError,
	translateBatchWithAutoQuota,
	translateWithAutoQuota,
	type BatchInputItem,
	type TranslationResult,
} from '~/lib/gemini';
import { hapticError, hapticLight, hapticSuccess } from '~/lib/haptics';
import {
	clearInlinePending,
	clearLastTranslatedOriginal,
	forgetTranslation,
	getLastTranslatedOriginal,
	getTranslation,
	isInlineAvailable,
	isInternalRedraw,
	isShownInline,
	showInline,
	showInlinePending,
} from '~/lib/inline';
import { toMessageArray, type MessageCollection } from '~/lib/message-store';
import { hasTranslatableText, isAlreadyInTargetScript } from '~/lib/text-guard';

type QueueItem = {
	channelId: string;
	messageId: string;
	rawContent: string;
	content: string;
};

type RawChatMessage = {
	id?: string;
	content?: string;
	channel_id?: string;
	channelId?: string;
	edited_timestamp?: string | null;
	editedTimestamp?: unknown;
	author?: {
		id?: string;
		bot?: boolean;
	};
};

type MessageStoreLike = {
	getMessage?: (channelId: string, messageId: string) => RawChatMessage | undefined;
	getMessages?: (channelId: string) => MessageCollection<RawChatMessage> | undefined;
};

type LoadMessagesAction = {
	channelId?: string;
	messages?: RawChatMessage[];
	isBefore?: boolean;
	isAfter?: boolean;
};

type PreparedHistoryItem = BatchInputItem & {
	rawContent: string;
};

type BatchJob = {
	channelId: string;
	items: PreparedHistoryItem[];
	force?: boolean;
};

type ActiveToastHandle = ReturnType<typeof toasts.show>;

const BATCH_TOAST_ID = 'gemini-chat-batch';
const MAX_CONCURRENT = 2;
const MAX_QUEUE = 10;
const MAX_ATTEMPTED_CACHE = 1000;
const RENDER_WAVE_SIZE = 4;
const RENDER_WAVE_DELAY_MS = 25;
const PROGRESS_TICK_MS = 400;

let unsubscribes: (() => void)[] = [];
let channelSelectTimer: ReturnType<typeof setTimeout> | undefined;
let startupTimer: ReturnType<typeof setTimeout> | undefined;
let progressTimer: ReturnType<typeof setInterval> | undefined;
let activeBatchToast: ActiveToastHandle | undefined;
let activeBatchChannelId: string | undefined;
let activeBatchForced = false;
let activeBatchAbortController: AbortController | undefined;
let activeCount = 0;
let batchRunning = false;
let runGeneration = 0;
let batchGeneration = 0;
const queue: QueueItem[] = [];
const batchQueue: BatchJob[] = [];
const inFlight = new Set<string>();
const activeQueueAborts = new Map<string, { channelId: string; controller?: AbortController }>();
const attemptedHistory = new Set<string>();
const editedContentSeen = new Map<string, string>();
const waveTimers = new Set<ReturnType<typeof setTimeout>>();
const deferredTimers = new Set<ReturnType<typeof setTimeout>>();

function scheduleDeferred(fn: () => void): void {
	const generation = runGeneration;
	const timer = setTimeout(() => {
		deferredTimers.delete(timer);
		if (generation !== runGeneration) return;
		fn();
	}, 0);

	deferredTimers.add(timer);
}

function getBatchLimit(): number {
	const parsed = Number.parseInt(settings.autoTranslateBatchSize ?? '20', 10);

	if (!Number.isFinite(parsed)) return 20;

	return Math.min(30, Math.max(10, parsed));
}

function compareSnowflake(a: string, b: string): number {
	if (a.length !== b.length) return a.length - b.length;
	if (a < b) return -1;
	if (a > b) return 1;

	return 0;
}

function rememberAttempted(key: string): void {
	if (attemptedHistory.size >= MAX_ATTEMPTED_CACHE) {
		const oldest = attemptedHistory.values().next().value;

		if (oldest !== undefined) {
			attemptedHistory.delete(oldest);
		}
	}

	attemptedHistory.add(key);
}

function rememberEditedContent(messageId: string, content: string): void {
	if (editedContentSeen.has(messageId)) {
		editedContentSeen.delete(messageId);
	} else if (editedContentSeen.size >= MAX_ATTEMPTED_CACHE) {
		const oldest = editedContentSeen.keys().next().value;

		if (oldest !== undefined) {
			editedContentSeen.delete(oldest);
		}
	}

	editedContentSeen.set(messageId, content);
}

function readStoredMessage(channelId: string, messageId: string): RawChatMessage | undefined {
	try {
		const store = flux.getStore('Message') as unknown as MessageStoreLike | undefined;

		return store?.getMessage?.(channelId, messageId);
	} catch {
		return undefined;
	}
}

function readChannelMessages(channelId: string): RawChatMessage[] {
	try {
		const store = flux.getStore('Message') as unknown as MessageStoreLike | undefined;

		return toMessageArray(store?.getMessages?.(channelId));
	} catch {
		return [];
	}
}

function getCurrentUserId(): string | undefined {
	try {
		return flux.getStore('User').getCurrentUser()?.id;
	} catch {
		return undefined;
	}
}

export function isChannelAutoTranslated(channelId: string): boolean {
	return (settings.autoTranslateChannels ?? []).includes(channelId);
}

function cancelQueuedMessage(messageId: string): void {
	const activeEntry = activeQueueAborts.get(messageId);

	if (activeEntry) {
		activeQueueAborts.delete(messageId);
		activeEntry.controller?.abort();
	}

	for (let i = queue.length - 1; i >= 0; i--) {
		if (queue[i].messageId === messageId) {
			queue.splice(i, 1);
		}
	}

	inFlight.delete(messageId);
}

function purgeChannelQueues(channelId?: string): void {
	for (let i = queue.length - 1; i >= 0; i--) {
		if (!channelId || queue[i].channelId === channelId) {
			inFlight.delete(queue[i].messageId);
			queue.splice(i, 1);
		}
	}

	for (const [messageId, entry] of activeQueueAborts.entries()) {
		if (!channelId || entry.channelId === channelId) {
			activeQueueAborts.delete(messageId);
			entry.controller?.abort();
		}
	}

	for (let i = batchQueue.length - 1; i >= 0; i--) {
		if (!channelId || batchQueue[i].channelId === channelId) {
			for (const item of batchQueue[i].items) {
				inFlight.delete(item.id);
			}

			batchQueue.splice(i, 1);
		}
	}
}

export function toggleChannelAutoTranslate(channelId: string): boolean {
	const next = new Set(settings.autoTranslateChannels ?? []);
	let enabled: boolean;

	if (next.has(channelId)) {
		next.delete(channelId);
		enabled = false;
	} else {
		next.add(channelId);
		enabled = true;
	}

	settings.autoTranslateChannels = [...next];

	if (!enabled) {
		if (activeBatchChannelId === channelId && !activeBatchForced) {
			cancelActiveBatch(channelId, false);
		} else {
			purgeChannelQueues(channelId);
		}
	}

	return enabled;
}

export function disableAllAutoTranslateChannels(): void {
	settings.autoTranslateChannels = [];

	if (activeBatchChannelId && !activeBatchForced) {
		cancelActiveBatch(activeBatchChannelId, false);
	} else {
		stopProgressIndicator(true);
	}

	purgeChannelQueues();
}

export function getCurrentChannelId(): string | undefined {
	try {
		return flux.getStore('SelectedChannel').getChannelId();
	} catch {
		return undefined;
	}
}

export function getChannelLabel(channelId: string): { title: string; subtitle: string } {
	try {
		const channel = flux.getStore('Channel').getChannel(channelId);

		if (channel) {
			if (channel.guild_id) {
				const guild = flux.getStore('Guild').getGuild(channel.guild_id);
				const name = channel.name ? `#${channel.name}` : `Channel ${channelId}`;

				return {
					title: name,
					subtitle: guild?.name ? `${guild.name} • ${channelId}` : channelId,
				};
			}

			return {
				title: channel.name || `DM (${channelId})`,
				subtitle: channelId,
			};
		}
	} catch {
		// Fallback to raw channel ID below.
	}

	return { title: `Channel ${channelId}`, subtitle: channelId };
}

function cancelActiveBatch(channelId: string, withHaptic = true): void {
	batchGeneration += 1;

	if (withHaptic) {
		hapticLight();
	}

	activeBatchAbortController?.abort();
	activeBatchAbortController = undefined;

	for (const timer of waveTimers) {
		clearTimeout(timer);
	}

	waveTimers.clear();
	stopProgressIndicator(true);
	purgeChannelQueues(channelId);
}

function isBatchStillAllowed(channelId: string, force?: boolean): boolean {
	return Boolean(force) || isChannelAutoTranslated(channelId);
}

function applyChunkStaggered(
	channelId: string,
	originals: ReadonlyMap<string, string>,
	chunk: Map<string, TranslationResult>,
	generation: number,
	currentBatchGen: number,
	force?: boolean,
): void {
	const entries = [...chunk.entries()];

	if (!entries.length) return;

	let offset = 0;

	const step = () => {
		if (
			generation !== runGeneration ||
			currentBatchGen !== batchGeneration ||
			!isInlineAvailable() ||
			!isBatchStillAllowed(channelId, force)
		) {
			return;
		}

		const slice = entries.slice(offset, offset + RENDER_WAVE_SIZE);

		for (const [messageId, result] of slice) {
			const original = originals.get(messageId);

			if (original === undefined) continue;

			const stored = readStoredMessage(channelId, messageId);

			if (stored && typeof stored.content === 'string' && stored.content !== original) {
				continue;
			}

			showInline(channelId, messageId, original, result);
		}

		offset += RENDER_WAVE_SIZE;

		if (offset < entries.length) {
			const timer = setTimeout(() => {
				waveTimers.delete(timer);
				step();
			}, RENDER_WAVE_DELAY_MS);

			waveTimers.add(timer);
		}
	};

	step();
}

function filterEligibleBatchItems(
	rawMessages: readonly RawChatMessage[],
	targetLang: string,
	limit: number,
	force = false,
): PreparedHistoryItem[] {
	const currentUserId = getCurrentUserId();
	const deduped = new Map<string, RawChatMessage>();

	for (const msg of rawMessages) {
		if (msg?.id && !deduped.has(msg.id)) {
			deduped.set(msg.id, msg);
		}
	}

	const sorted = [...deduped.values()].sort((a, b) =>
		compareSnowflake(a.id ?? '', b.id ?? ''),
	);

	const pickedNewestFirst: PreparedHistoryItem[] = [];

	for (let i = sorted.length - 1; i >= 0 && pickedNewestFirst.length < limit; i--) {
		const msg = sorted[i];
		const id = msg.id;
		const rawContent = msg.content ?? '';
		const content = rawContent.trim();

		if (!id || !content) continue;
		if (isShownInline(id) || inFlight.has(id)) continue;

		const attemptKey = `${targetLang}:${id}`;

		if (!force && attemptedHistory.has(attemptKey)) continue;
		if (settings.skipBotMessages && msg.author?.bot) continue;
		if (!force && currentUserId && msg.author?.id === currentUserId) continue;

		if (!hasTranslatableText(content) || isAlreadyInTargetScript(content, targetLang)) {
			if (!force) rememberAttempted(attemptKey);
			continue;
		}

		pickedNewestFirst.push({ id, text: content, rawContent });
	}

	return pickedNewestFirst.reverse();
}

function stopProgressIndicator(closeToast: boolean): void {
	if (progressTimer) {
		clearInterval(progressTimer);
		progressTimer = undefined;
	}

	if (closeToast && activeBatchToast) {
		activeBatchToast.close();
		activeBatchToast = undefined;
	}
}

function drainBatchQueue(): void {
	if (batchRunning || !batchQueue.length) return;

	const job = batchQueue.shift();

	if (!job) return;

	if (!isInlineAvailable() || !isBatchStillAllowed(job.channelId, job.force)) {
		for (const item of job.items) {
			inFlight.delete(item.id);
		}

		drainBatchQueue();

		return;
	}

	const generation = runGeneration;
	const currentBatchGen = batchGeneration;
	const targetLang = (settings.targetLang ?? '').trim() || 'Russian';
	const totalCount = job.items.length;
	const originals = new Map<string, string>(
		job.items.map((item) => [item.id, item.rawContent]),
	);
	const startedAt = Date.now();
	const abortController =
		typeof AbortController !== 'undefined' ? new AbortController() : undefined;
	let completedCount = 0;
	let visualProgress = 0.08;

	batchRunning = true;
	activeBatchChannelId = job.channelId;
	activeBatchForced = Boolean(job.force);
	activeBatchAbortController = abortController;

	stopProgressIndicator(false);
	const toast = toasts.show({
		id: BATCH_TOAST_ID,
		icon: settings.animationsEnabled === false ? 'LanguageIcon' : ToastSparkleIcon,
		title: format('AUTO_TRANSLATE_PROGRESS_TITLE', { done: 0, total: totalCount }),
		content: messages.AUTO_TRANSLATE_PICKING_MODEL,
		progress: visualProgress,
		buttons: [
			{
				content: messages.AUTO_TRANSLATE_STOP_BTN,
				variant: 'secondary',
				onPress: () => cancelActiveBatch(job.channelId),
			},
		],
	});

	activeBatchToast = toast;
	progressTimer = setInterval(() => {
		if (
			generation !== runGeneration ||
			currentBatchGen !== batchGeneration ||
			!isBatchStillAllowed(job.channelId, job.force)
		) {
			stopProgressIndicator(true);

			return;
		}

		const ceiling = completedCount > 0 ? Math.min(0.95, (completedCount + 0.85) / totalCount) : 0.85;

		if (visualProgress < ceiling) {
			visualProgress = Math.min(ceiling, visualProgress + 0.045);
			toast.update({ progress: visualProgress });
		}
	}, PROGRESS_TICK_MS);

	void translateBatchWithAutoQuota(job.items, {
		targetLang,
		signal: abortController?.signal,
		onModelAttempt: (modelShortId, attemptIndex) => {
			if (
				generation !== runGeneration ||
				currentBatchGen !== batchGeneration ||
				activeBatchToast !== toast ||
				!isBatchStillAllowed(job.channelId, job.force)
			) {
				return;
			}

			toast.update({
				content:
					attemptIndex === 0
						? format('AUTO_TRANSLATE_USING_MODEL', { model: modelShortId })
						: format('AUTO_TRANSLATE_RETRY_MODEL', { model: modelShortId }),
			});
		},
		onChunkTranslated: (chunk) => {
			if (generation !== runGeneration || currentBatchGen !== batchGeneration) return;

			completedCount = Math.min(totalCount, completedCount + chunk.size);
			visualProgress = Math.max(visualProgress, Math.min(0.95, completedCount / totalCount));

			for (const messageId of chunk.keys()) {
				rememberAttempted(`${targetLang}:${messageId}`);
			}

			if (activeBatchToast === toast && isBatchStillAllowed(job.channelId, job.force)) {
				toast.update({
					title: format('AUTO_TRANSLATE_PROGRESS_TITLE', {
						done: completedCount,
						total: totalCount,
					}),
					progress: visualProgress,
				});
			}

			applyChunkStaggered(
				job.channelId,
				originals,
				chunk,
				generation,
				currentBatchGen,
				job.force,
			);
		},
	})
		.then((res) => {
			if (generation !== runGeneration || currentBatchGen !== batchGeneration) return;

			stopProgressIndicator(false);

			if (activeBatchToast !== toast) return;

			if (!isBatchStillAllowed(job.channelId, job.force)) {
				toast.close();

				return;
			}

			const model = res.usedModel ?? [...res.translations.values()][0]?.usedModel;

			if (res.translations.size > 0 && model) {
				const sec = ((Date.now() - startedAt) / 1000).toFixed(1);

				hapticSuccess();
				toast.update({
					title: format('AUTO_TRANSLATE_BATCH_DONE', {
						count: res.translations.size,
						model,
					}),
					content: res.usedModel
						? format('AUTO_TRANSLATE_BATCH_TIME', { sec })
						: messages.AUTO_TRANSLATE_FROM_CACHE,
					progress: undefined,
					buttons: undefined,
					duration: res.usedModel ? 2600 : 2000,
				});
			} else {
				toast.close();
			}
		})
		.catch((error: unknown) => {
			if (
				generation !== runGeneration ||
				currentBatchGen !== batchGeneration ||
				isExternalAbortError(error, abortController?.signal)
			) {
				return;
			}

			stopProgressIndicator(false);
			hapticError();

			const detail = error instanceof Error ? error.message : String(error);

			logger.warn(`History batch auto-translate failed for ${job.channelId}: ${detail}`);

			if (activeBatchToast !== toast) return;

			if (isBatchStillAllowed(job.channelId, job.force)) {
				toast.update({
					title: messages.TRANSLATE_ERROR,
					content: detail,
					progress: undefined,
					buttons: undefined,
					duration: 4000,
				});
			} else {
				toast.close();
			}
		})
		.finally(() => {
			if (generation !== runGeneration) return;

			stopProgressIndicator(false);
			if (activeBatchToast === toast) {
				activeBatchToast = undefined;
			}

			if (activeBatchAbortController === abortController) {
				activeBatchAbortController = undefined;
			}

			activeBatchChannelId = undefined;
			activeBatchForced = false;

			for (const item of job.items) {
				if (
					!activeQueueAborts.has(item.id) &&
					!queue.some((queued) => queued.messageId === item.id)
				) {
					inFlight.delete(item.id);
				}
			}

			batchRunning = false;
			drainBatchQueue();
		});
}

export function translateChannelHistory(
	channelId: string,
	options?: {
		rawMessages?: readonly RawChatMessage[];
		force?: boolean;
		limit?: number;
	},
): number {
	const force = Boolean(options?.force);

	if (!channelId || (!force && !isChannelAutoTranslated(channelId))) return 0;
	if (!isInlineAvailable() || !getConfiguredApiKeys().length) return 0;

	const targetLang = (settings.targetLang ?? '').trim() || 'Russian';
	const source = options?.rawMessages ?? readChannelMessages(channelId);

	if (!source.length) return 0;

	const resolvedLimit =
		typeof options?.limit === 'number' && Number.isFinite(options.limit)
			? Math.min(30, Math.max(1, Math.floor(options.limit)))
			: getBatchLimit();
	const items = filterEligibleBatchItems(source, targetLang, resolvedLimit, force);

	if (!items.length) return 0;

	for (const item of items) {
		inFlight.add(item.id);
	}

	batchQueue.push({
		channelId,
		items,
		force,
	});
	drainBatchQueue();

	return items.length;
}

function drainQueue(): void {
	const generation = runGeneration;

	while (activeCount < MAX_CONCURRENT && queue.length > 0) {
		const item = queue.shift();

		if (!item) break;

		if (!isInlineAvailable() || !isChannelAutoTranslated(item.channelId)) {
			inFlight.delete(item.messageId);
			continue;
		}

		activeCount += 1;

		const targetLang = (settings.targetLang ?? '').trim() || 'Russian';
		const dialogue = getRecentDialogueContext(item.channelId, item.messageId);
		const controller =
			typeof AbortController !== 'undefined' ? new AbortController() : undefined;
		const activeEntry = { channelId: item.channelId, controller };

		activeQueueAborts.set(item.messageId, activeEntry);

		showInlinePending(
			item.channelId,
			item.messageId,
			item.rawContent,
			messages.INLINE_TRANSLATING,
		);

		void translateWithAutoQuota(item.content, {
			targetLang,
			disableTwoWay: true,
			contextLines: dialogue.lines,
			replyContext: dialogue.replyLine,
			mode: 'incoming',
			signal: controller?.signal,
		})
			.then((result) => {
				if (
					generation !== runGeneration ||
					controller?.signal.aborted ||
					activeQueueAborts.get(item.messageId) !== activeEntry
				) {
					return;
				}

				const stored = readStoredMessage(item.channelId, item.messageId);

				if (stored && typeof stored.content === 'string' && stored.content !== item.rawContent) {
					return;
				}

				rememberAttempted(`${targetLang}:${item.messageId}`);

				if (isInlineAvailable() && isChannelAutoTranslated(item.channelId)) {
					showInline(item.channelId, item.messageId, item.rawContent, result);
				} else {
					clearInlinePending(item.messageId);
				}
			})
			.catch((error: unknown) => {
				if (
					generation !== runGeneration ||
					controller?.signal.aborted ||
					activeQueueAborts.get(item.messageId) !== activeEntry ||
					isExternalAbortError(error, controller?.signal)
				) {
					return;
				}

				clearInlinePending(item.messageId);
				logger.warn(
					`Auto-translate skipped for ${item.messageId}: ${
						error instanceof Error ? error.message : String(error)
					}`,
				);
			})
			.finally(() => {
				const isCurrent = activeQueueAborts.get(item.messageId) === activeEntry;

				if (isCurrent) {
					activeQueueAborts.delete(item.messageId);
				}

				if (generation !== runGeneration) return;

				activeCount = Math.max(0, activeCount - 1);
				if (isCurrent && !queue.some((queued) => queued.messageId === item.messageId)) {
					inFlight.delete(item.messageId);
				}

				drainQueue();
			});
	}
}

function enqueue(item: QueueItem): void {
	if (inFlight.has(item.messageId)) return;

	if (queue.length >= MAX_QUEUE) {
		const dropped = queue.shift();

		if (dropped) inFlight.delete(dropped.messageId);
	}

	inFlight.add(item.messageId);
	queue.push(item);
	drainQueue();
}

export function startAutoTranslate(): void {
	if (unsubscribes.length) return;

	const unsubCreate = flux.onAction('MESSAGE_CREATE', ({ channelId, message, optimistic }) => {
		if (optimistic || !channelId || !isChannelAutoTranslated(channelId)) return;
		if (!isInlineAvailable() || !getConfiguredApiKeys().length) return;

		const messageId = message?.id;
		const rawContent = message?.content ?? '';
		const content = rawContent.trim();

		if (!messageId || !content) return;
		if (isShownInline(messageId) || inFlight.has(messageId)) return;

		if (settings.skipBotMessages && message.author?.bot) return;

		const currentUserId = getCurrentUserId();

		if (currentUserId && message.author?.id === currentUserId) return;
		if (!hasTranslatableText(content)) return;

		const targetLang = (settings.targetLang ?? '').trim() || 'Russian';

		if (isAlreadyInTargetScript(content, targetLang)) return;

		// Defer outside active Flux dispatch so showInlinePending -> redraw() never throws.
		scheduleDeferred(() => {
			if (!isChannelAutoTranslated(channelId) || !isInlineAvailable()) return;
			if (isShownInline(messageId) || inFlight.has(messageId)) return;

			enqueue({ channelId, messageId, rawContent, content });
		});
	});

	const unsubUpdate = flux.onAction('MESSAGE_UPDATE', (rawAction) => {
		const action = rawAction as unknown as { channelId?: string; message?: RawChatMessage };
		const updated = action?.message;
		const messageId = updated?.id;
		const channelId = action?.channelId ?? updated?.channel_id ?? updated?.channelId;

		// Must check synchronously while redraw()'s flux.dispatch is on the call stack.
		if (!messageId || !channelId || isInternalRedraw(messageId)) return;
		if (!isChannelAutoTranslated(channelId)) return;
		if (!isInlineAvailable() || !getConfiguredApiKeys().length) return;

		const actionContent = typeof updated?.content === 'string' ? updated.content : undefined;
		const actionEdited = Boolean(updated?.edited_timestamp || updated?.editedTimestamp);
		const actionAuthor = updated?.author;
		const syncPrevOriginal =
			getTranslation(messageId)?.original ?? getLastTranslatedOriginal(messageId);

		// Defer so MessageStore finishes updating and redraw() runs outside FluxDispatcher.dispatch().
		scheduleDeferred(() => {
			if (!isChannelAutoTranslated(channelId) || !isInlineAvailable()) return;

			const stored = readStoredMessage(channelId, messageId);
			const rawContent =
				typeof stored?.content === 'string' ? stored.content : (actionContent ?? '');
			const content = rawContent.trim();
			const author = actionAuthor?.id ? actionAuthor : (stored?.author ?? actionAuthor);
			const isEdited =
				actionEdited || Boolean(stored?.edited_timestamp || stored?.editedTimestamp);
			const prevOriginal =
				syncPrevOriginal ??
				getTranslation(messageId)?.original ??
				getLastTranslatedOriginal(messageId);

			if (prevOriginal !== undefined) {
				if (prevOriginal === rawContent) return;

				forgetTranslation(messageId);
				clearLastTranslatedOriginal(messageId);
			} else {
				if (!isEdited) return;
				if (editedContentSeen.get(messageId) === rawContent) return;
			}

			rememberEditedContent(messageId, rawContent);
			cancelQueuedMessage(messageId);

			if (!content) return;
			if (settings.skipBotMessages && author?.bot) return;

			const currentUserId = getCurrentUserId();

			if (currentUserId && author?.id === currentUserId) return;
			if (!hasTranslatableText(content)) return;

			const targetLang = (settings.targetLang ?? '').trim() || 'Russian';

			attemptedHistory.delete(`${targetLang}:${messageId}`);

			if (isAlreadyInTargetScript(content, targetLang)) return;

			enqueue({ channelId, messageId, rawContent, content });
		});
	});

	const unsubDelete = flux.onAction('MESSAGE_DELETE', ({ id }) => {
		if (!id) return;

		cancelQueuedMessage(id);
		forgetTranslation(id);
		clearLastTranslatedOriginal(id);
		editedContentSeen.delete(id);
	});

	const unsubSelect = flux.onAction('CHANNEL_SELECT', ({ channelId }) => {
		if (channelSelectTimer) {
			clearTimeout(channelSelectTimer);
			channelSelectTimer = undefined;
		}

		if (!channelId || !settings.autoTranslateHistory || !isChannelAutoTranslated(channelId)) {
			return;
		}

		channelSelectTimer = setTimeout(() => {
			channelSelectTimer = undefined;
			translateChannelHistory(channelId);
		}, 180);
	});

	const unsubLoad = flux.onAction('LOAD_MESSAGES_SUCCESS', (rawAction) => {
		const action = rawAction as unknown as LoadMessagesAction;
		const channelId = action.channelId;

		if (!channelId || !isChannelAutoTranslated(channelId)) return;

		const isScrollChunk = Boolean(action.isBefore || action.isAfter);

		if (isScrollChunk) {
			if (!settings.autoTranslateOnScroll) return;
		} else if (!settings.autoTranslateHistory) {
			return;
		}

		const chunkMessages = Array.isArray(action.messages) ? action.messages : undefined;

		scheduleDeferred(() => {
			translateChannelHistory(channelId, { rawMessages: chunkMessages });
		});
	});

	unsubscribes = [unsubCreate, unsubUpdate, unsubDelete, unsubSelect, unsubLoad];

	startupTimer = setTimeout(() => {
		startupTimer = undefined;

		if (!settings.autoTranslateHistory) return;

		const activeChannel = getCurrentChannelId();

		if (activeChannel && isChannelAutoTranslated(activeChannel)) {
			translateChannelHistory(activeChannel);
		}
	}, 1200);
}

export function stopAutoTranslate(): void {
	runGeneration += 1;
	batchGeneration += 1;

	activeBatchAbortController?.abort();
	activeBatchAbortController = undefined;

	for (const entry of activeQueueAborts.values()) {
		entry.controller?.abort();
	}

	activeQueueAborts.clear();

	for (const unsub of unsubscribes) {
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

	for (const timer of waveTimers) {
		clearTimeout(timer);
	}

	waveTimers.clear();

	for (const timer of deferredTimers) {
		clearTimeout(timer);
	}

	deferredTimers.clear();
	stopProgressIndicator(true);
	activeBatchChannelId = undefined;
	activeBatchForced = false;
	activeCount = 0;
	queue.length = 0;
	batchQueue.length = 0;
	inFlight.clear();
	attemptedHistory.clear();
	editedContentSeen.clear();
	batchRunning = false;
}
