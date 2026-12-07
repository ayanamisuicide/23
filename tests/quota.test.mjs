import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
	estimateFreeRpd,
	extractRetryAfterMs,
	formatCompactCount,
	formatDurationMs,
	formatUsageBadge,
	getKeyFingerprint,
	getMsUntilPacificMidnight,
	getPacificDayKey,
	parseRetryDelayMs,
} from '../src/lib/quota-utils.ts';

describe('quota helpers', () => {
	it('generates stable key fingerprints after cleaning quotes/spaces', () => {
		const a = getKeyFingerprint('AIzaSyTest12345');
		const b = getKeyFingerprint('  "AIzaSyTest12345"  ');

		assert.ok(a.length > 0);
		assert.equal(a, b);
		assert.equal(getKeyFingerprint('   '), '');
	});

	it('estimates free-tier RPD for gemma, lite, and flash models', () => {
		assert.equal(estimateFreeRpd('gemma-3-27b-it'), 14_400);
		assert.equal(estimateFreeRpd('gemini-2.5-flash-lite'), 500);
		assert.equal(estimateFreeRpd('gemini-2.5-flash'), 20);
		assert.equal(estimateFreeRpd('gemini-2.5-pro'), undefined);
	});

	it('parses retry delays from structured details and error text', () => {
		assert.equal(parseRetryDelayMs('42s'), 42_000);
		assert.equal(parseRetryDelayMs('1m30s'), 90_000);
		assert.equal(parseRetryDelayMs('2h5m10s'), 7_510_000);
		assert.equal(parseRetryDelayMs('invalid'), undefined);

		assert.equal(extractRetryAfterMs([{ retryDelay: '18s' }], ''), 18_000);
		assert.equal(
			extractRetryAfterMs(undefined, 'Quota exceeded. Please retry in 25.5s.'),
			25_500,
		);
	});

	it('formats compact counts, durations, usage badges, and Pacific day boundaries', () => {
		assert.equal(formatCompactCount(500), '500');
		assert.equal(formatCompactCount(14_400), '14.4K');
		assert.equal(formatDurationMs(45_000), '45s');
		assert.equal(formatDurationMs(125_000), '2m 5s');
		assert.equal(formatDurationMs(7_500_000), '2h 5m');

		assert.equal(formatUsageBadge('gemini-2.5-flash', 4), '4/~20');
		assert.equal(formatUsageBadge('gemini-2.5-pro', 3), '3 today');
		assert.equal(formatUsageBadge('gemini-2.5-pro', 3, 'за сегодня'), '3 за сегодня');
		assert.equal(formatUsageBadge('gemini-2.5-pro', 0), '');

		const dayKey = getPacificDayKey(new Date('2026-12-07T18:00:00Z'));
		assert.equal(dayKey, '2026-12-07');

		const untilMidnight = getMsUntilPacificMidnight(new Date('2026-12-07T18:00:00Z'));
		assert.ok(untilMidnight >= 60_000 && untilMidnight <= 86_400_000);
	});
});
