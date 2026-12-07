import { storage } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

export type ModelInfo = {
	name: string;
	shortId: string;
	displayName: string;
};

export type TranslationResult = {
	translated: string;
	usedModel: string;
	targetLang: string;
};

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MODELS_KEY = '_cachedModels';
const MODELS_UPDATED_KEY = '_cachedModelsAt';

const cooldownMap: Record<string, number> = {};

function getBucket() {
	return storage.getBucket();
}

export function getCachedModels(): ModelInfo[] {
	const raw = getBucket().get<string>(MODELS_KEY, '[]');

	try {
		const parsed: unknown = JSON.parse(raw);

		return Array.isArray(parsed) ? (parsed as ModelInfo[]) : [];
	} catch {
		return [];
	}
}

function saveCachedModels(models: ModelInfo[]): void {
	const bucket = getBucket();

	bucket.set(MODELS_KEY, JSON.stringify(models));
	bucket.set(MODELS_UPDATED_KEY, Date.now());
}

function scoreModel(id: string): number {
	let score = 0;

	if (id.includes('flash-lite')) score += 30;
	else if (id.includes('flash')) score += 40;
	else if (id.includes('pro')) score += 20;

	if (id.includes('2.5') || id.includes('3.') || id.includes('4.')) score += 15;
	if (id.includes('latest')) score += 5;
	if (id.includes('exp') || id.includes('preview')) score -= 3;

	return score;
}

export async function fetchAndFilterModels(apiKey: string): Promise<ModelInfo[]> {
	const res = await fetch(`${API_BASE}/models?pageSize=100`, {
		headers: { 'x-goog-api-key': apiKey },
	});

	if (!res.ok) {
		throw new Error(`Failed to fetch models (HTTP ${res.status})`);
	}

	const data = (await res.json()) as {
		models?: {
			name?: string;
			displayName?: string;
			supportedGenerationMethods?: string[];
		}[];
	};

	const excluded = settings.excludedKeywords
		.split(',')
		.map((kw) => kw.trim().toLowerCase())
		.filter(Boolean);

	const filtered: ModelInfo[] = (data.models ?? [])
		.filter((m) => {
			if (!m.supportedGenerationMethods?.includes('generateContent')) return false;

			const idLower = (m.name ?? '').toLowerCase();
			const displayLower = (m.displayName ?? '').toLowerCase();

			if (!idLower.includes('gemini')) return false;

			return !excluded.some((kw) => idLower.includes(kw) || displayLower.includes(kw));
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
		.sort((a, b) => scoreModel(b.shortId) - scoreModel(a.shortId));

	saveCachedModels(filtered);

	return filtered;
}

async function getAvailableModelPool(apiKey: string): Promise<ModelInfo[]> {
	let pool = getCachedModels();
	const updatedAt = getBucket().get<number>(MODELS_UPDATED_KEY, 0);
	const stale = Date.now() - updatedAt > CACHE_TTL_MS;

	if (!pool.length || (settings.autoRefreshModels && stale)) {
		try {
			pool = await fetchAndFilterModels(apiKey);
		} catch (error) {
			if (!pool.length) throw error;
		}
	}

	if (!pool.length) {
		throw new Error('No suitable Gemini models left after filtering.');
	}

	const now = Date.now();
	const ready = pool.filter(
		(model) => !cooldownMap[model.shortId] || cooldownMap[model.shortId] <= now,
	);

	if (!ready.length) {
		const earliest = [...pool].sort(
			(a, b) => (cooldownMap[a.shortId] || 0) - (cooldownMap[b.shortId] || 0),
		)[0];

		delete cooldownMap[earliest.shortId];

		return [earliest];
	}

	return ready;
}

export async function translateWithAutoQuota(text: string): Promise<TranslationResult> {
	const apiKey = settings.apiKey.trim();

	if (!apiKey) {
		throw new Error('Gemini API Key is not set in plugin settings.');
	}

	const targetLang = settings.targetLang.trim() || 'Russian';
	const prompt = `${settings.customPrompt}\nTarget language: ${targetLang}\n\nText:\n${text}`;
	const pool = await getAvailableModelPool(apiKey);

	let lastError = 'Translation failed';
	let networkFailures = 0;

	for (const model of pool) {
		try {
			const res = await fetch(`${API_BASE}/models/${model.shortId}:generateContent`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'x-goog-api-key': apiKey,
				},
				body: JSON.stringify({
					contents: [{ parts: [{ text: prompt }] }],
					generationConfig: { temperature: 0.15 },
				}),
			});

			if (res.status === 401 || res.status === 403) {
				throw new Error(`Invalid API key or no access (HTTP ${res.status})`);
			}

			if (res.status === 429 || res.status === 503) {
				const errBody = (await res.text()).toLowerCase();
				const isDaily = errBody.includes('perday') || errBody.includes('daily');

				cooldownMap[model.shortId] = Date.now() + (isDaily ? 30 * 60 * 1000 : 65 * 1000);
				lastError = `Quota exceeded for ${model.shortId} (${res.status})`;
				continue;
			}

			if (!res.ok) {
				const errText = await res.text();

				cooldownMap[model.shortId] = Date.now() + 10 * 60 * 1000;
				lastError = `${model.shortId}: HTTP ${res.status} (${errText.slice(0, 80)})`;
				continue;
			}

			const data = (await res.json()) as {
				candidates?: { content?: { parts?: { text?: string }[] } }[];
			};
			const parts = data.candidates?.[0]?.content?.parts ?? [];
			const translated = parts
				.map((part) => part.text ?? '')
				.join('')
				.trim();

			if (!translated) {
				lastError = `${model.shortId}: empty response`;
				continue;
			}

			return { translated, usedModel: model.shortId, targetLang };
		} catch (error) {
			if (error instanceof Error && error.message.startsWith('Invalid API key')) {
				throw error;
			}

			lastError = error instanceof Error ? error.message : String(error);
			networkFailures += 1;

			if (networkFailures >= 2) {
				throw new Error(`Network error: ${lastError}`);
			}
		}
	}

	throw new Error(`All available models failed or hit quota. Last error: ${lastError}`);
}
