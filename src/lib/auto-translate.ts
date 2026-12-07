import { flux } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

import { getRecentContext } from '~/lib/context';
import { cleanApiKey, translateWithAutoQuota } from '~/lib/gemini';
import { isInlineAvailable, isShownInline, showInline } from '~/lib/inline';
import { hasTranslatableText, isAlreadyInTargetScript } from '~/lib/text-guard';

type QueueItem = {
	channelId: string;
	messageId: string;
	content: string;
};

const MAX_CONCURRENT = 2;
const MAX_QUEUE = 10;

let unsubscribe: (() => void) | undefined;
let activeCount = 0;
const queue: QueueItem[] = [];
const inFlight = new Set<string>();

export function isChannelAutoTranslated(channelId: string): boolean {
	return (settings.autoTranslateChannels ?? []).includes(channelId);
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

	return enabled;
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

function drainQueue(): void {
	while (activeCount < MAX_CONCURRENT && queue.length > 0) {
		const item = queue.shift();

		if (!item) break;

		activeCount += 1;

		const contextLines = getRecentContext(item.channelId, item.messageId);

		void translateWithAutoQuota(item.content, { disableTwoWay: true, contextLines })
			.then((result) => {
				if (isInlineAvailable() && isChannelAutoTranslated(item.channelId)) {
					showInline(item.channelId, item.messageId, item.content, result);
				}
			})
			.catch((error: unknown) => {
				logger.warn(
					`Auto-translate skipped for ${item.messageId}: ${
						error instanceof Error ? error.message : String(error)
					}`,
				);
			})
			.finally(() => {
				activeCount -= 1;
				inFlight.delete(item.messageId);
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
	if (unsubscribe) return;

	unsubscribe = flux.onAction('MESSAGE_CREATE', ({ channelId, message, optimistic }) => {
		if (optimistic || !channelId || !isChannelAutoTranslated(channelId)) return;
		if (!isInlineAvailable() || !cleanApiKey(settings.apiKey)) return;

		const messageId = message?.id;
		const content = message?.content?.trim();

		if (!messageId || !content) return;
		if (isShownInline(messageId) || inFlight.has(messageId)) return;

		if (settings.skipBotMessages && message.author?.bot) return;

		try {
			const me = flux.getStore('User').getCurrentUser();

			if (me?.id && message.author?.id === me.id) return;
		} catch {
			// Ignore if UserStore is unavailable.
		}

		if (!hasTranslatableText(content)) return;

		const targetLang = settings.targetLang.trim() || 'Russian';

		if (isAlreadyInTargetScript(content, targetLang)) return;

		enqueue({ channelId, messageId, content });
	});
}

export function stopAutoTranslate(): void {
	unsubscribe?.();
	unsubscribe = undefined;
	queue.length = 0;
	inFlight.clear();
}
