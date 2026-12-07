import { ui } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings, useSetting } from '@unbound-app/settings';
import { View } from 'react-native';

import { QUICK_LANGUAGES, type SettingsIcons } from '~/components/settings/constants';
import { parseApiKeys } from '~/lib/gemini';
import { refreshInlineFormatting } from '~/lib/inline';

type GeneralTabProps = {
	icons: SettingsIcons;
};

export function GeneralTab({ icons }: GeneralTabProps) {
	const apiKey = useSetting('apiKey');
	const extraApiKeys = useSetting('extraApiKeys');
	const apiBaseUrl = useSetting('apiBaseUrl');
	const targetLang = useSetting('targetLang');
	const smartTwoWay = useSetting('smartTwoWay');
	const secondaryLang = useSetting('secondaryLang');
	const contextEnabled = useSetting('contextEnabled');
	const display = useSetting('display');
	const inlineStyle = useSetting('inlineStyle');
	const autoCopy = useSetting('autoCopy');
	const showModelTag = useSetting('showModelTag');
	const animationsEnabled = useSetting('animationsEnabled');

	const totalKeyCount = parseApiKeys(apiKey ?? '', extraApiKeys ?? '').length;
	const extraKeysSubLabel =
		totalKeyCount > 1
			? format('EXTRA_API_KEYS_ACTIVE', { count: totalKeyCount })
			: messages.EXTRA_API_KEYS_SUB;

	const displayDescription =
		display === 'sheet'
			? messages.DISPLAY_SHEET_SUB
			: display === 'toast'
				? messages.DISPLAY_TOAST_SUB
				: messages.DISPLAY_INLINE_SUB;

	const inlineStyleDescription =
		inlineStyle === 'replace'
			? messages.INLINE_STYLE_REPLACE_SUB
			: messages.INLINE_STYLE_BELOW_SUB;

	return (
		<Discord.Stack spacing={20}>
			<ui.Section title={messages.SECTION_AUTH}>
				<ui.SecretRow
					label={messages.API_KEY}
					placeholder={messages.API_KEY_PLACEHOLDER}
					value={apiKey}
					onChange={(value) => (settings.apiKey = value)}
				/>
				<ui.MultilineRow
					label={messages.EXTRA_API_KEYS}
					subLabel={extraKeysSubLabel}
					placeholder={messages.EXTRA_API_KEYS_PLACEHOLDER}
					value={extraApiKeys}
					onChange={(value) => (settings.extraApiKeys = value)}
				/>
				<ui.UrlRow
					label={messages.API_BASE_URL}
					subLabel={messages.API_BASE_URL_SUB}
					placeholder={messages.API_BASE_URL_PLACEHOLDER}
					value={apiBaseUrl}
					onChange={(value) => (settings.apiBaseUrl = value as typeof apiBaseUrl)}
				/>
			</ui.Section>

			<Discord.Stack spacing={10}>
				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={16}
					style={{ padding: 14 }}
				>
					<Discord.Text
						variant='text-sm/semibold'
						color='text-muted'
						style={{ marginBottom: 10 }}
					>
						{messages.QUICK_LANG_TITLE}
					</Discord.Text>
					<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
						{QUICK_LANGUAGES.map((lang) => {
							const selected =
								targetLang.trim().toLowerCase() === lang.value.toLowerCase();

							return (
								<Discord.Button
									key={lang.value}
									variant={selected ? 'primary' : 'secondary'}
									size='sm'
									text={lang.label}
									onPress={() => (settings.targetLang = lang.value)}
								/>
							);
						})}
					</View>
				</Discord.Card>

				<ui.Section>
					<ui.InputRow
						label={messages.TARGET_LANG}
						placeholder={messages.TARGET_LANG_PLACEHOLDER}
						value={targetLang}
						onChange={(value) => (settings.targetLang = value)}
					/>
					<ui.SwitchRow
						icon={icons.refresh}
						label={messages.SMART_TWO_WAY}
						subLabel={messages.SMART_TWO_WAY_SUB}
						value={smartTwoWay}
						onValueChange={(value) => (settings.smartTwoWay = value)}
					/>
					<ui.InputRow
						label={messages.SECONDARY_LANG}
						placeholder={messages.SECONDARY_LANG_PLACEHOLDER}
						value={secondaryLang}
						disabled={!smartTwoWay}
						onChange={(value) => (settings.secondaryLang = value)}
					/>
					<ui.SwitchRow
						icon={icons.sparkles}
						label={messages.CONTEXT_ENABLED}
						subLabel={messages.CONTEXT_ENABLED_SUB}
						value={contextEnabled}
						onValueChange={(value) => (settings.contextEnabled = value)}
					/>
				</ui.Section>
			</Discord.Stack>

			<ui.Section title={messages.SECTION_APPEARANCE}>
				{[
					<ui.SegmentedRow
						key='__display_mode'
						label={messages.SECTION_DISPLAY}
						subLabel={displayDescription}
						value={display}
						options={[
							{ value: 'inline', label: messages.DISPLAY_INLINE_SHORT },
							{ value: 'sheet', label: messages.DISPLAY_SHEET_SHORT },
							{ value: 'toast', label: messages.DISPLAY_TOAST_SHORT },
						]}
						onChange={(value) => (settings.display = value as typeof display)}
					/>,
					...(display === 'inline'
						? [
								<ui.SegmentedRow
									key='__inline_style'
									label={messages.INLINE_STYLE_TITLE}
									subLabel={inlineStyleDescription}
									value={inlineStyle}
									options={[
										{ value: 'below', label: messages.INLINE_STYLE_BELOW },
										{ value: 'replace', label: messages.INLINE_STYLE_REPLACE },
									]}
									onChange={(value) => {
										settings.inlineStyle = value as typeof inlineStyle;
										refreshInlineFormatting();
									}}
								/>,
							]
						: []),
					<ui.SwitchRow
						key='__auto_copy'
						icon={icons.copy}
						label={messages.AUTO_COPY}
						subLabel={messages.AUTO_COPY_SUB}
						value={autoCopy}
						onValueChange={(value) => (settings.autoCopy = value)}
					/>,
					<ui.SwitchRow
						key='__show_tag'
						icon={icons.pencil}
						label={messages.SHOW_MODEL_TAG}
						subLabel={messages.SHOW_MODEL_TAG_SUB}
						value={showModelTag}
						onValueChange={(value) => {
							settings.showModelTag = value;
							refreshInlineFormatting();
						}}
					/>,
					<ui.SwitchRow
						key='__animations_enabled'
						icon={icons.sparkles}
						label={messages.ANIMATIONS_ENABLED}
						subLabel={messages.ANIMATIONS_ENABLED_SUB}
						value={animationsEnabled}
						onValueChange={(value) => (settings.animationsEnabled = value)}
					/>,
				]}
			</ui.Section>
		</Discord.Stack>
	);
}
