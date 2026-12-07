import { defineSettings, setting } from '@unbound-app/settings/schema';

export default defineSettings({
	apiKey: setting.string({
		displayAs: 'secret',
		default: '',
		hidden: true,
	}),
	apiBaseUrl: setting.string({
		displayAs: 'url',
		default: '',
		hidden: true,
	}),
	targetLang: setting.string({
		default: 'Russian',
		hidden: true,
	}),
	smartTwoWay: setting.boolean({
		default: true,
		hidden: true,
	}),
	secondaryLang: setting.string({
		default: 'English',
		hidden: true,
	}),
	contextEnabled: setting.boolean({
		default: true,
		hidden: true,
	}),
	glossary: setting.string({
		displayAs: 'multiline',
		default: '',
		hidden: true,
	}),
	display: setting.choice({
		default: 'inline',
		hidden: true,
		options: {
			inline: 'DISPLAY_INLINE',
			sheet: 'DISPLAY_SHEET',
			toast: 'DISPLAY_TOAST',
		},
	}),
	excludedKeywords: setting.string({
		default: 'hydrogen, embedding, imagen, image, veo, tts, audio, robotics, computer-use, aqa',
		hidden: true,
	}),
	disabledModels: setting.array({
		of: setting.string(),
		default: [],
		hidden: true,
	}),
	autoRefreshModels: setting.boolean({
		default: true,
		hidden: true,
	}),
	fastMode: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoUpdate: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoCopy: setting.boolean({
		default: false,
		hidden: true,
	}),
	showModelTag: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoTranslateChannels: setting.array({
		of: setting.string(),
		default: [],
		hidden: true,
	}),
	skipBotMessages: setting.boolean({
		default: true,
		hidden: true,
	}),
	customPrompt: setting.string({
		displayAs: 'multiline',
		default:
			'Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations.',
		hidden: true,
	}),
});
