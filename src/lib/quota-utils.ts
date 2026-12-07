import { cleanApiKey } from '~/lib/gemini-models';

export function getKeyFingerprint(apiKey: string): string {
	const trimmed = cleanApiKey(apiKey);

	if (!trimmed) return '';

	let hash = 2166136261;

	for (let i = 0; i < trimmed.length; i++) {
		hash ^= trimmed.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}

	return `${trimmed.length}:${(hash >>> 0).toString(36)}`;
}

export function getPacificDayKey(now = new Date()): string {
	try {
		return new Intl.DateTimeFormat('en-CA', {
			timeZone: 'America/Los_Angeles',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
		}).format(now);
	} catch {
		return now.toISOString().slice(0, 10);
	}
}

export function getMsUntilPacificMidnight(now = new Date()): number {
	try {
		const parts = new Intl.DateTimeFormat('en-US', {
			timeZone: 'America/Los_Angeles',
			hour12: false,
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
		}).formatToParts(now);

		const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? 0) % 24;
		const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? 0);
		const second = Number(parts.find((p) => p.type === 'second')?.value ?? 0);
		const elapsedSec = hour * 3600 + minute * 60 + second;

		return Math.max(60_000, (86_400 - elapsedSec) * 1000);
	} catch {
		return 12 * 3600 * 1000;
	}
}

export function estimateFreeRpd(modelId: string): number | undefined {
	const lower = modelId.toLowerCase();

	if (lower.startsWith('gemma-')) return 14_400;

	if (lower.startsWith('gemini-')) {
		if (/(?:^|-)lite(?:-|$)/.test(lower)) return 500;
		if (/(?:^|-)flash(?:-|$)/.test(lower)) return 20;
	}

	return undefined;
}

export function formatCompactCount(count: number): string {
	if (count >= 1000) {
		const k = count / 1000;

		return `${Number.isInteger(k) ? k : k.toFixed(1)}K`;
	}

	return String(count);
}

export function formatDurationMs(ms: number): string {
	const totalSec = Math.max(1, Math.ceil(ms / 1000));

	if (totalSec >= 3600) {
		const hours = Math.floor(totalSec / 3600);
		const minutes = Math.floor((totalSec % 3600) / 60);

		return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
	}

	if (totalSec >= 60) {
		const minutes = Math.floor(totalSec / 60);
		const seconds = totalSec % 60;

		return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
	}

	return `${totalSec}s`;
}

export function formatUsageBadge(modelId: string, used: number, todayLabel = 'today'): string {
	const est = estimateFreeRpd(modelId);

	if (est !== undefined && used <= est) {
		return `${used}/~${formatCompactCount(est)}`;
	}

	return used > 0 ? `${used} ${todayLabel}` : '';
}

export function parseRetryDelayMs(raw: string): number | undefined {
	const match = /^(?:(\d+)h)?(?:(\d+)m)?(\d+(?:\.\d+)?)s$/i.exec(raw.trim());

	if (!match) return undefined;

	const hours = Number(match[1] ?? 0);
	const minutes = Number(match[2] ?? 0);
	const seconds = Number(match[3] ?? 0);
	const totalMs = Math.round((hours * 3600 + minutes * 60 + seconds) * 1000);

	return Number.isFinite(totalMs) && totalMs > 0 ? totalMs : undefined;
}

export function extractRetryAfterMs(
	details: readonly { retryDelay?: string }[] | undefined,
	rawMessage: string,
): number | undefined {
	if (Array.isArray(details)) {
		for (const detail of details) {
			if (typeof detail?.retryDelay === 'string' && detail.retryDelay) {
				const parsed = parseRetryDelayMs(detail.retryDelay);

				if (parsed !== undefined) return parsed;
			}
		}
	}

	const match = /Please retry in ([0-9a-z.]+s)/i.exec(rawMessage);

	return match ? parseRetryDelayMs(match[1]) : undefined;
}
