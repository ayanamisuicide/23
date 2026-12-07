export type ModelTier =
	| 'ultra'
	| 'pro'
	| 'thinking'
	| 'flash'
	| 'lite'
	| 'gemma'
	| 'nano'
	| 'other';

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

const EXCLUDED_MODEL_RE =
	/(?:^|-)(?:tts|image|imagen|veo|lyria|embedding|aqa|robotics|transcribe|audio|live|computer-use|deep-research|hydrogen|thinking)(?:-|$)/i;

const DATED_PREVIEW_RE = /-(?:preview|exp)-\d{2}-\d{2,4}$/i;

export function cleanApiKey(raw: string): string {
	return raw.trim().replace(/^["']+|["']+$/g, '');
}

export function parseApiKeys(primary: string, extra?: string): string[] {
	const seen = new Set<string>();
	const keys: string[] = [];

	for (const source of [primary, extra ?? '']) {
		if (!source) continue;

		for (const part of source.split(/[\r\n,;]+/)) {
			const cleaned = cleanApiKey(part);

			if (!cleaned || seen.has(cleaned)) continue;

			seen.add(cleaned);
			keys.push(cleaned);
		}
	}

	return keys;
}

export function isTextChatModel(shortId: string): boolean {
	const id = shortId.toLowerCase();

	if (!id.startsWith('gemini-') && !id.startsWith('gemma-')) return false;

	return !EXCLUDED_MODEL_RE.test(id);
}

export function getModelTier(shortId: string): ModelTier {
	const id = shortId.toLowerCase();

	if (id.startsWith('gemma-')) return 'gemma';
	if (id.includes('ultra')) return 'ultra';
	if (id.includes('pro')) return 'pro';
	if (id.includes('thinking')) return 'thinking';
	if (id.includes('flash-lite') || id.includes('flash-8b') || id.includes('-lite')) return 'lite';
	if (id.includes('flash')) return 'flash';
	if (id.includes('nano') || /(?:^|[-_])mini(?:$|[-_])/.test(id)) return 'nano';

	return 'other';
}

export function extractVersion(shortId: string): number | null {
	const match = shortId.toLowerCase().match(/(?:gemini|gemma)-(\d+)(?:\.(\d+))?/);

	if (!match) return null;

	return Number.parseFloat(`${match[1]}.${match[2] ?? '0'}`);
}

// Fast chat translation order: Flash (latest + newest) > Flash-Lite (latest + newest) > Pro > Gemma.
export function getModelRank(shortId: string): number {
	const lower = shortId.toLowerCase();

	if (lower === 'gemini-flash-latest') return 65_000;
	if (lower === 'gemini-flash-lite-latest') return 55_000;
	if (lower === 'gemini-pro-latest') return 35_000;

	const isPreview = /(?:^|-)(?:preview|exp|experimental)(?:-|$)/.test(lower);
	const isLatestAlias = /-latest$/.test(lower);
	const isDated = /-(?:\d{2}-\d{2}|\d{2}-\d{4}|\d{3})$/.test(lower);
	const stabilityBonus = (isPreview ? -8 : 0) + (isDated ? -4 : 0) + (isLatestAlias ? -2 : 0);

	if (lower.startsWith('gemini-')) {
		const verMatch = /^gemini-(\d+(?:\.\d+)?)/.exec(lower);
		const version = verMatch ? Number.parseFloat(verMatch[1]) : 0;
		const isLite = /(?:^|-)lite(?:-|$)|flash-8b/.test(lower);
		const isFlash = /(?:^|-)flash(?:-|$)/.test(lower);
		const isPro = /(?:^|-)(?:pro|ultra)(?:-|$)/.test(lower);

		if (isFlash && !isLite) {
			return 60_000 + Math.round(version * 100) + stabilityBonus;
		}

		if (isLite) {
			return 50_000 + Math.round(version * 100) + stabilityBonus;
		}

		if (isPro || version >= 4) {
			const tierBonus = /(?:ultra|argon|carbon|neon)/.test(lower) ? 30 : isPro ? 20 : 10;

			return 30_000 + Math.round(version * 100) + tierBonus + stabilityBonus;
		}

		return 25_000 + Math.round(version * 100) + stabilityBonus;
	}

	if (lower.startsWith('gemma-')) {
		const verMatch = /^gemma-(\d+(?:\.\d+)?)/.exec(lower);
		const version = verMatch ? Number.parseFloat(verMatch[1]) : 0;
		const paramMatch = /-(\d+)b(?:-|$)/.exec(lower);
		const params = paramMatch ? Number.parseInt(paramMatch[1], 10) : 0;

		return 10_000 + Math.round(version * 1000) + params + stabilityBonus;
	}

	return 1_000 + stabilityBonus;
}

export function rankModels(models: readonly Omit<ModelInfo, 'tier'>[]): ModelInfo[] {
	const seen = new Set<string>();
	const unique: ModelInfo[] = [];

	for (const model of models) {
		const shortId = model.shortId.trim().replace(/^models\//, '');

		if (!shortId || seen.has(shortId) || !isTextChatModel(shortId)) continue;

		seen.add(shortId);
		unique.push({
			...model,
			shortId,
			tier: getModelTier(shortId),
		});
	}

	// Drop noisy dated preview snapshots when a stable base model of the same family already exists.
	const stableSet = new Set(
		unique
			.filter((m) => !DATED_PREVIEW_RE.test(m.shortId))
			.map((m) => m.shortId.toLowerCase()),
	);
	const pruned = unique.filter((m) => {
		if (!DATED_PREVIEW_RE.test(m.shortId)) return true;

		const baseId = m.shortId.toLowerCase().replace(DATED_PREVIEW_RE, '');

		return !stableSet.has(baseId);
	});

	return pruned.sort(
		(a, b) =>
			getModelRank(b.shortId) - getModelRank(a.shortId) ||
			b.shortId.localeCompare(a.shortId, undefined, { numeric: true }),
	);
}

export function filterRawGeminiModels(rawModels: readonly RawModel[]): ModelInfo[] {
	const mapped = rawModels
		.filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
		.map((m) => {
			const name = m.name ?? '';
			const shortId = name.replace(/^models\//, '');

			return {
				name,
				shortId,
				displayName: m.displayName || shortId,
			};
		});

	return rankModels(mapped);
}

export function applyPreferredModel(
	models: readonly ModelInfo[],
	preferredModel?: string,
): ModelInfo[] {
	const target = (preferredModel ?? '').trim().replace(/^models\//, '');

	if (!target || models.length <= 1) return [...models];

	const index = models.findIndex((model) => model.shortId === target);

	if (index <= 0) return [...models];

	return [models[index], ...models.slice(0, index), ...models.slice(index + 1)];
}

export function buildThinkingConfig(
	shortId: string,
	fastMode: boolean,
): Record<string, unknown> | undefined {
	if (!fastMode) return undefined;

	const id = shortId.toLowerCase();

	if (id.startsWith('gemma-')) return undefined;
	if (id === 'gemini-flash-latest' || id === 'gemini-flash-lite-latest') {
		return { thinkingBudget: 0 };
	}

	const version = extractVersion(id);

	if (version === null) return undefined;

	if (version >= 3) {
		return { thinkingLevel: 'MINIMAL' };
	}

	if (version >= 2.5) {
		if (id.includes('pro')) return { thinkingBudget: 128 };
		if (id.includes('flash')) return { thinkingBudget: 0 };
	}

	return undefined;
}
