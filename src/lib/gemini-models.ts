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
	/(?:^|-)(?:tts|image|imagen|veo|lyria|embedding|aqa|robotics|transcribe|audio|live|computer-use|deep-research|hydrogen)(?:-|$)/i;

export function cleanApiKey(raw: string): string {
	return raw.trim().replace(/^["']+|["']+$/g, '');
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

export function getModelRank(shortId: string): number {
	const lower = shortId.toLowerCase();
	const isPreview = /(?:^|-)(?:preview|exp|experimental)(?:-|$)/.test(lower);
	const isLatestAlias = /-latest$/.test(lower);
	const stabilityBonus = (isPreview ? -2 : 0) + (isLatestAlias ? -3 : 0);

	if (lower.startsWith('gemini-')) {
		const verMatch = /^gemini-(\d+(?:\.\d+)?)/.exec(lower);
		const version = verMatch ? Number.parseFloat(verMatch[1]) : 0;
		const isLite = /(?:^|-)lite(?:-|$)/.test(lower);
		const isFlash = /(?:^|-)flash(?:-|$)/.test(lower);
		const isPro = /(?:^|-)(?:pro|ultra)(?:-|$)/.test(lower);
		const isGen4Top = version >= 4 && !isFlash && !isLite;

		if (isGen4Top || isPro) {
			const tierBonus = /(?:ultra|argon|carbon|neon)/.test(lower) ? 30 : isPro ? 25 : 20;

			return 50_000 + Math.round(version * 100) + tierBonus + stabilityBonus;
		}

		if (isFlash && !isLite) {
			return 40_000 + Math.round(version * 100) + stabilityBonus;
		}

		if (isLite) {
			return 30_000 + Math.round(version * 100) + stabilityBonus;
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

	return unique.sort(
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

export function buildThinkingConfig(
	shortId: string,
	fastMode: boolean,
): Record<string, unknown> | undefined {
	if (!fastMode) return undefined;

	const id = shortId.toLowerCase();

	if (id.startsWith('gemma-')) return undefined;
	if (id === 'gemini-flash-latest') return { thinkingLevel: 'LOW' };
	if (id === 'gemini-flash-lite-latest') return { thinkingLevel: 'MINIMAL' };

	const version = extractVersion(id);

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
