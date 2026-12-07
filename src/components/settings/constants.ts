import type { assets } from '@unbound-app/api';
import { messages } from '@unbound-app/i18n';

import type { ModelTier } from '~/lib/gemini';

export type SettingsTab = 'general' | 'chats' | 'models' | 'more';

export type IconAsset = ReturnType<typeof assets.getIdByName>;

export type SettingsIcons = {
	language: IconAsset;
	sparkles: IconAsset;
	wand: IconAsset;
	clock: IconAsset;
	refresh: IconAsset;
	download: IconAsset;
	copy: IconAsset;
	pencil: IconAsset;
	trash: IconAsset;
	robot: IconAsset;
};

export const QUICK_LANGUAGES = [
	{ value: 'Russian', label: 'Русский' },
	{ value: 'English', label: 'English' },
	{ value: 'Ukrainian', label: 'Українська' },
	{ value: 'German', label: 'Deutsch' },
	{ value: 'Spanish', label: 'Español' },
	{ value: 'Japanese', label: '日本語' },
] as const;

export const SHEET_LANGUAGES = [
	{ value: 'Russian', label: 'RU' },
	{ value: 'English', label: 'EN' },
	{ value: 'Ukrainian', label: 'UK' },
	{ value: 'German', label: 'DE' },
	{ value: 'Spanish', label: 'ES' },
	{ value: 'Japanese', label: 'JP' },
] as const;

export const PROMPT_PRESETS = [
	{
		key: 'standard',
		prompt:
			'Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations.',
	},
	{
		key: 'casual',
		prompt:
			'Translate the message into natural, casual everyday language keeping Discord slang, humor, and emojis. Return ONLY the translated text.',
	},
	{
		key: 'formal',
		prompt:
			'Translate the message cleanly in a clear, polite, and natural style preserving formatting. Return ONLY the translated text.',
	},
	{
		key: 'concise',
		prompt:
			'Translate the message concisely and clearly, keeping the exact meaning without filler. Return ONLY the translated text.',
	},
] as const;

export function tierLabel(tier: ModelTier): string {
	switch (tier) {
		case 'ultra':
			return messages.TIER_ULTRA;
		case 'pro':
			return messages.TIER_PRO;
		case 'thinking':
			return messages.TIER_THINKING;
		case 'flash':
			return messages.TIER_FLASH;
		case 'lite':
			return messages.TIER_LITE;
		case 'gemma':
			return messages.TIER_GEMMA;
		case 'nano':
			return messages.TIER_NANO;
		default:
			return messages.TIER_OTHER;
	}
}

export function promptPresetLabel(key: (typeof PROMPT_PRESETS)[number]['key']): string {
	switch (key) {
		case 'casual':
			return messages.PROMPT_PRESET_CASUAL;
		case 'formal':
			return messages.PROMPT_PRESET_FORMAL;
		case 'concise':
			return messages.PROMPT_PRESET_CONCISE;
		default:
			return messages.PROMPT_PRESET_STANDARD;
	}
}
