import { assets, metro } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, View } from 'react-native';

import { SHEET_LANGUAGES } from '~/components/settings/constants';
import type { TranslationResult } from '~/lib/gemini';
import { translateOutgoingText } from '~/lib/outgoing';

export type OutgoingSheetProps = {
	channelId: string;
	messageId?: string;
	replyToMessageId?: string;
	mode?: 'send' | 'edit';
	originalText: string;
	initialTargetLang: string;
	onConfirmSend: (translatedText: string) => void;
	onSendOriginal?: () => void;
	onClose: () => void;
};

function OutgoingPreviewSheet({
	channelId,
	messageId,
	replyToMessageId,
	mode = 'send',
	originalText,
	initialTargetLang,
	onConfirmSend,
	onSendOriginal,
	onClose,
}: OutgoingSheetProps) {
	const [loading, setLoading] = useState(true);
	const [result, setResult] = useState<TranslationResult | null>(null);
	const [draft, setDraft] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [selectedLang, setSelectedLang] = useState(initialTargetLang);
	const [retryCount, setRetryCount] = useState(0);
	const [submitting, setSubmitting] = useState(false);
	const submittedRef = useRef(false);

	useEffect(() => {
		let cancelled = false;

		setLoading(true);
		setError(null);

		void translateOutgoingText(channelId, originalText, selectedLang, {
			messageId,
			replyToMessageId,
			bypassCache: retryCount > 0,
		})
			.then((res) => {
				if (cancelled) return;

				setResult(res);
				setDraft(res.translated);
				setLoading(false);
			})
			.catch((err: unknown) => {
				if (cancelled) return;

				setError(err instanceof Error ? err.message : String(err));
				setLoading(false);
			});

		return () => {
			cancelled = true;
		};
	}, [channelId, messageId, replyToMessageId, originalText, selectedLang, retryCount]);

	const languageIcon = assets.getIdByName('LanguageIcon');
	const activeResult = !loading && !error ? result : null;
	const activeLang = selectedLang.trim().toLowerCase();
	const canSubmit = !loading && !submitting && !error && draft.trim().length > 0;
	const isEditMode = mode === 'edit';

	function handleSelectLang(langValue: string) {
		if (loading || submitting || activeLang === langValue.toLowerCase()) return;

		setRetryCount(0);
		setSelectedLang(langValue);
	}

	function handleConfirm() {
		if (submittedRef.current) return;

		const finalText = draft.trim();

		if (!finalText) return;

		submittedRef.current = true;
		setSubmitting(true);
		onClose();
		onConfirmSend(finalText);
	}

	function handleSendOriginal() {
		if (submittedRef.current) return;

		submittedRef.current = true;
		setSubmitting(true);
		onClose();
		onSendOriginal?.();
	}

	return (
		<Discord.ActionSheet>
			<View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20 }}>
				<Discord.Stack direction='horizontal' align='center' spacing={12}>
					<View
						style={{
							width: 36,
							height: 36,
							borderRadius: 10,
							backgroundColor: '#5865F2',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						{languageIcon ? (
							<Image
								source={languageIcon}
								style={{ width: 20, height: 20, tintColor: '#ffffff' }}
							/>
						) : null}
					</View>

					<View style={{ flex: 1 }}>
						<Discord.Text
							variant='heading-md/bold'
							color='mobile-text-heading-primary'
						>
							{isEditMode
								? messages.OUTGOING_TRANSLATE_EDIT
								: messages.OUTGOING_PREVIEW_TITLE}
						</Discord.Text>
						<Discord.Text variant='text-xs/normal' color='text-muted'>
							{activeResult
								? activeResult.cached
									? format('MODEL_BADGE_CACHED', {
											model: activeResult.usedModel,
											lang: activeResult.targetLang,
										})
									: format('MODEL_BADGE_TIMED', {
											model: activeResult.usedModel,
											lang: activeResult.targetLang,
											sec: (activeResult.latencyMs / 1000).toFixed(1),
										})
								: error && !loading
									? messages.TRANSLATE_ERROR
									: messages.OUTGOING_TRANSLATING}
						</Discord.Text>
					</View>

					<Discord.Badge
						type={{ text: activeResult?.targetLang ?? selectedLang }}
						variant='primary'
					/>
				</Discord.Stack>

				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={14}
					style={{ padding: 14, marginTop: 14 }}
				>
					{loading ? (
						<View
							style={{
								flexDirection: 'row',
								alignItems: 'center',
								gap: 12,
								paddingVertical: 12,
							}}
						>
							<ActivityIndicator />
							<Discord.Text variant='text-md/normal' color='text-muted'>
								{messages.OUTGOING_TRANSLATING}
							</Discord.Text>
						</View>
					) : error ? (
						<Discord.Stack spacing={4}>
							<Discord.Text
								variant='text-md/semibold'
								color='text-feedback-critical'
							>
								{messages.TRANSLATE_ERROR}
							</Discord.Text>
							<Discord.Text variant='text-sm/normal' color='text-muted'>
								{error}
							</Discord.Text>
						</Discord.Stack>
					) : (
						<ScrollView
							style={{ maxHeight: 280 }}
							keyboardShouldPersistTaps='handled'
						>
							<Discord.Text
								variant='text-xs/semibold'
								color='text-muted'
								style={{ marginBottom: 6 }}
							>
								{messages.OUTGOING_EDITABLE_HINT}
							</Discord.Text>
							<Discord.TextArea
								value={draft}
								onChangeText={setDraft}
								editable={!loading && !submitting}
								placeholder={messages.OUTGOING_PREVIEW_TITLE}
							/>

							<View
								style={{
									marginTop: 12,
									paddingTop: 10,
									borderTopWidth: 1,
									borderTopColor: 'rgba(128, 132, 142, 0.25)',
								}}
							>
								<Discord.Text
									variant='text-xs/semibold'
									color='text-muted'
									style={{ marginBottom: 4 }}
								>
									{messages.ORIGINAL_LABEL}
								</Discord.Text>
								<Discord.Text variant='text-sm/normal' color='text-muted'>
									{originalText}
								</Discord.Text>
							</View>
						</ScrollView>
					)}
				</Discord.Card>

				<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
					{SHEET_LANGUAGES.map((lang) => {
						const isCurrent = activeLang === lang.value.toLowerCase();

						return (
							<Discord.Button
								key={lang.value}
								variant={isCurrent ? 'primary' : 'secondary'}
								size='sm'
								text={lang.label}
								disabled={loading || submitting}
								onPress={() => handleSelectLang(lang.value)}
								style={{ flexGrow: 1, minWidth: 48 }}
							/>
						);
					})}
				</View>

				<Discord.Stack direction='horizontal' spacing={8} style={{ marginTop: 12 }}>
					<Discord.Button
						variant='primary'
						size='md'
						text={isEditMode ? messages.OUTGOING_SAVE_EDIT : messages.OUTGOING_SEND}
						disabled={!canSubmit}
						onPress={handleConfirm}
						style={{ flex: 1 }}
					/>
					<Discord.Button
						variant='secondary'
						size='md'
						text={messages.RETRY}
						disabled={loading || submitting}
						onPress={() => setRetryCount((n) => n + 1)}
						style={{ flex: 1 }}
					/>
				</Discord.Stack>

				{!isEditMode && onSendOriginal ? (
					<Discord.Button
						variant='tertiary'
						size='sm'
						text={messages.OUTGOING_SEND_ORIGINAL}
						disabled={submitting}
						onPress={handleSendOriginal}
						style={{ marginTop: 8 }}
					/>
				) : null}
			</View>
		</Discord.ActionSheet>
	);
}

export function openOutgoingSheet(props: Omit<OutgoingSheetProps, 'onClose'>): void {
	const { ActionSheets } = metro.api;

	if (!ActionSheets) return;

	const key = `gemini-outgoing-sheet-${Date.now()}`;

	ActionSheets.openLazy(Promise.resolve({ default: OutgoingPreviewSheet }), key, {
		...props,
		onClose: () => ActionSheets.hideActionSheet(key),
	});
}
