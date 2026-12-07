import { defineSettings, setting } from '@unbound-app/settings/schema';

export default defineSettings({
	apiKey: setting.string({
		displayAs: 'secret',
		default: '',
		hidden: true,
	}),
	extraApiKeys: setting.string({
		displayAs: 'multiline',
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
	inlineStyle: setting.choice({
		default: 'below',
		hidden: true,
		options: {
			below: 'INLINE_STYLE_BELOW',
			replace: 'INLINE_STYLE_REPLACE',
		},
	}),
	disabledModels: setting.array({
		of: setting.string(),
		default: [],
		hidden: true,
	}),
	preferredModel: setting.string({
		default: '',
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
	animationsEnabled: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoTranslateChannels: setting.array({
		of: setting.string(),
		default: [],
		hidden: true,
	}),
	outgoingLang: setting.string({
		default: 'English',
		hidden: true,
	}),
	outgoingChannels: setting.array({
		of: setting.string(),
		default: [],
		hidden: true,
	}),
	outgoingConfirm: setting.boolean({
		default: false,
		hidden: true,
	}),
	outgoingPrefixEnabled: setting.boolean({
		default: true,
		hidden: true,
	}),
	skipBotMessages: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoTranslateHistory: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoTranslateOnScroll: setting.boolean({
		default: true,
		hidden: true,
	}),
	autoTranslateBatchSize: setting.choice({
		default: '20',
		hidden: true,
		options: {
			'10': 'BATCH_10',
			'20': 'BATCH_20',
			'30': 'BATCH_30',
		},
	}),
	customPrompt: setting.string({
		displayAs: 'multiline',
		default:
			'Translate the message accurately preserving tone, slang, and formatting. Return ONLY the translated text without quotes or explanations.',
		hidden: true,
	}),
});
