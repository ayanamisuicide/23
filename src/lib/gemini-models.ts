export type ModelTier = 'ultra' | 'pro' | 'thinking' | 'flash' | 'lite' | 'nano' | 'other';

export type ModelInfo = {
	name: string;
	shortId: string;
	displayName: string;
	tier: ModelTier;
};

export type RawModel = {
	name?: string;
	displayName?: string;
	supportedGenerationMethods?: string[];
};

const BLOCKED_VARIANT_TOKENS = [
	'image',
	'imagen',
	'tts',
	'audio',
	'live',
	'veo',
	'embedding',
	'robotics',
	'computer-use',
	'aqa',
	'hydrogen',
] as const;

type AllowedSlot = {
	key: string;
	preferLatest?: boolean;
	match: (id: string) => boolean;
};

// Ordered strictly from strongest to weakest as requested.
const ALLOWED_MODEL_SLOTS: readonly AllowedSlot[] = [
	{
		key: '3.8-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-3\.8-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: 'flash-latest',
		preferLatest: true,
		match: (id) => id === 'gemini-flash-latest',
	},
	{
		key: '3.7-latest',
		preferLatest: true,
		match: (id) =>
			!id.includes('lite') &&
			!id.includes('pro') &&
			(/^gemini-3\.7-(?:flash-)?(?:latest|preview|exp)(?:-[\w-]+)?$/.test(id) ||
				id === 'gemini-3.7-flash'),
	},
	{
		key: 'flash-lite-latest',
		preferLatest: true,
		match: (id) => id === 'gemini-flash-lite-latest',
	},
	{
		key: '3.6-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-3\.6-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '3.5-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-3\.5-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '3.5-flash-lite',
		match: (id) =>
			/^gemini-3\.5-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '3.1-flash-lite',
		match: (id) =>
			/^gemini-3\.1-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '2.5-flash',
		match: (id) =>
			!id.includes('lite') &&
			/^gemini-2\.5-flash(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
	{
		key: '2.5-flash-lite',
		match: (id) =>
			/^gemini-2\.5-flash-lite(?:-(?:latest|preview|exp|\d+)(?:-[\w-]+)?)?$/.test(id),
	},
];

export function cleanApiKey(raw: string): string {
	return raw.trim().replace(/^["']+|["']+$/g, '');
}

export function getModelTier(shortId: string): ModelTier {
	const id = shortId.toLowerCase();

	if (id.includes('ultra')) return 'ultra';
	if (id.includes('pro')) return 'pro';
	if (id.includes('thinking')) return 'thinking';
	if (id.includes('flash-lite') || id.includes('flash-8b') || id.includes('-lite')) return 'lite';
	if (id.includes('flash')) return 'flash';
	if (id.includes('nano') || /(?:^|[-_])mini(?:$|[-_])/.test(id)) return 'nano';

	return 'other';
}

function isCleanTextModel(shortId: string): boolean {
	const id = shortId.toLowerCase();

	return !BLOCKED_VARIANT_TOKENS.some((token) => id.includes(token));
}

export function extractVersion(shortId: string): number | null {
	const match = shortId.toLowerCase().match(/gemini-(\d+)(?:\.(\d+))?/);

	if (!match) return null;

	return Number.parseFloat(`${match[1]}.${match[2] ?? '0'}`);
}

function extractSnapshotBonus(shortId: string): number {
	const id = shortId.toLowerCase();
	const monthYear = id.match(/-(\d{2})-(\d{4})$/);

	if (monthYear) {
		return (Number(monthYear[2]) * 100 + Number(monthYear[1])) / 1_000_000;
	}

	const monthDay = id.match(/-(\d{2})-(\d{2})$/);

	if (monthDay) {
		return (Number(monthDay[1]) * 100 + Number(monthDay[2])) / 100_000;
	}

	const rev = id.match(/-(\d{3})$/);

	if (rev) {
		return Number(rev[1]) / 10_000;
	}

	return 0;
}

function scoreCandidateInSlot(shortId: string, preferLatest = false): number {
	const id = shortId.toLowerCase();
	const isPreview = id.includes('preview');
	const isExp = id.includes('exp');
	const isLatest = id.includes('latest');
	const hasDateOrRev = /-(?:\d{2}-\d{2}|\d{2}-\d{4}|\d{4}|\d{3})$/.test(id);

	let score = 0;

	if (preferLatest && isLatest) score = 20;
	else if (!isPreview && !isExp && !hasDateOrRev && !isLatest) score = 15;
	else if (isLatest) score = 12;
	else if (!isPreview && !isExp) score = 10;
	else if (isPreview) score = 5;
	else score = 1;

	return score + extractSnapshotBonus(id);
}

export function rankModels(models: readonly Omit<ModelInfo, 'tier'>[]): ModelInfo[] {
	const clean = models.filter((model) => isCleanTextModel(model.shortId));
	const picked: ModelInfo[] = [];
	const usedIds = new Set<string>();

	for (const slot of ALLOWED_MODEL_SLOTS) {
		const candidates = clean.filter((model) => {
			const id = model.shortId.toLowerCase();

			return !usedIds.has(id) && slot.match(id);
		});

		if (!candidates.length) continue;

		candidates.sort((a, b) => {
			const diff =
				scoreCandidateInSlot(b.shortId, slot.preferLatest) -
				scoreCandidateInSlot(a.shortId, slot.preferLatest);

			if (Math.abs(diff) > 1e-9) return diff;

			return a.shortId.localeCompare(b.shortId);
		});

		const best = candidates[0];

		usedIds.add(best.shortId.toLowerCase());
		picked.push({
			...best,
			tier: getModelTier(best.shortId),
		});
	}

	return picked;
}

export function filterRawGeminiModels(rawModels: readonly RawModel[]): ModelInfo[] {
	const seen = new Set<string>();
	const filtered = rawModels
		.filter((m) => {
			if (!m.supportedGenerationMethods?.includes('generateContent')) return false;

			return (m.name ?? '').toLowerCase().includes('gemini');
		})
		.map((m) => {
			const name = m.name ?? '';
			const shortId = name.replace(/^models\//, '');

			return {
				name,
				shortId,
				displayName: m.displayName || shortId,
			};
		})
		.filter((m) => {
			if (!m.shortId || seen.has(m.shortId)) return false;

			seen.add(m.shortId);

			return true;
		});

	return rankModels(filtered);
}

export function buildThinkingConfig(
	shortId: string,
	fastMode: boolean,
): Record<string, unknown> | undefined {
	if (!fastMode) return undefined;

	const id = shortId.toLowerCase();
	const version = extractVersion(id);

	if (id === 'gemini-flash-latest') return { thinkingLevel: 'LOW' };
	if (id === 'gemini-flash-lite-latest') return { thinkingLevel: 'MINIMAL' };
	if (version === null) return undefined;

	if (version >= 3) {
		return { thinkingLevel: id.includes('lite') ? 'MINIMAL' : 'LOW' };
	}

	if (version >= 2.5) {
		if (id.includes('pro')) return { thinkingBudget: 128 };
		if (id.includes('flash')) return { thinkingBudget: 0 };
	}

	return undefined;
}
