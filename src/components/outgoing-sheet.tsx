import { assets, metro } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, View } from 'react-native';

import {
	PulsingIconBadge,
	ShimmerSkeleton,
	SURFACE_BORDER,
	SURFACE_TINT,
} from '~/components/motion';
import { SHEET_LANGUAGES } from '~/components/settings/constants';
import { getLatestDialogueContext, getRecentDialogueContext } from '~/lib/context';
import type { TranslationResult } from '~/lib/gemini';
import { hapticError, hapticLight, hapticSuccess } from '~/lib/haptics';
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

	const opacity = useRef(new Animated.Value(0)).current;
	const translateY = useRef(new Animated.Value(12)).current;

	const dialogueSnapshot = useMemo(
		() =>
			messageId
				? getRecentDialogueContext(channelId, messageId, { replyToMessageId })
				: getLatestDialogueContext(channelId, { replyToMessageId }),
		[channelId, messageId, replyToMessageId],
	);

	useEffect(() => {
		let cancelled = false;
		const allowAnim = settings.animationsEnabled !== false;

		setLoading(true);
		setError(null);
		opacity.setValue(allowAnim ? 0 : 1);
		translateY.setValue(allowAnim ? 12 : 0);

		void translateOutgoingText(channelId, originalText, selectedLang, {
			messageId,
			replyToMessageId,
			dialogue: dialogueSnapshot,
			bypassCache: retryCount > 0,
		})
			.then((res) => {
				if (cancelled) return;

				setResult(res);
				setDraft(res.translated);
				setLoading(false);
				hapticSuccess();

				if (!allowAnim) {
					opacity.setValue(1);
					translateY.setValue(0);
					return;
				}

				Animated.parallel([
					Animated.timing(opacity, {
						toValue: 1,
						duration: 220,
						easing: Easing.out(Easing.cubic),
						useNativeDriver: true,
					}),
					Animated.spring(translateY, {
						toValue: 0,
						tension: 95,
						friction: 11,
						useNativeDriver: true,
					}),
				]).start();
			})
			.catch((err: unknown) => {
				if (cancelled) return;

				setError(err instanceof Error ? err.message : String(err));
				setLoading(false);
				hapticError();
			});

		return () => {
			cancelled = true;
		};
	}, [
		channelId,
		messageId,
		replyToMessageId,
		dialogueSnapshot,
		originalText,
		selectedLang,
		retryCount,
		opacity,
		translateY,
	]);

	const languageIcon = assets.getIdByName('LanguageIcon');
	const activeResult = !loading && !error ? result : null;
	const activeLang = selectedLang.trim().toLowerCase();
	const canSubmit = !loading && !submitting && !error && draft.trim().length > 0;
	const isEditMode = mode === 'edit';
	const contextCount = dialogueSnapshot.lines.length;

	function handleSelectLang(langValue: string) {
		if (loading || submitting || activeLang === langValue.toLowerCase()) return;

		hapticLight();
		setRetryCount(0);
		setSelectedLang(langValue);
	}

	function handleConfirm() {
		if (submittedRef.current) return;

		const finalText = draft.trim();

		if (!finalText) return;

		submittedRef.current = true;
		setSubmitting(true);
		hapticSuccess();
		onClose();
		onConfirmSend(finalText);
	}

	function handleSendOriginal() {
		if (submittedRef.current) return;

		submittedRef.current = true;
		setSubmitting(true);
		hapticLight();
		onClose();
		onSendOriginal?.();
	}

	return (
		<Discord.ActionSheet>
			<View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20 }}>
				<Discord.Stack direction='horizontal' align='center' spacing={12}>
					<PulsingIconBadge
						icon={languageIcon}
						size={38}
						iconSize={20}
						radius={11}
						active={loading}
					/>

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

				{contextCount > 0 || dialogueSnapshot.replyLine ? (
					<View
						style={{
							marginTop: 10,
							paddingHorizontal: 10,
							paddingVertical: 6,
							borderRadius: 10,
							backgroundColor: SURFACE_TINT,
							borderWidth: 1,
							borderColor: SURFACE_BORDER,
							gap: 2,
						}}
					>
						{contextCount > 0 ? (
							<Discord.Text variant='text-xs/semibold' color='text-muted'>
								{format('SHEET_CONTEXT_BADGE', { count: contextCount })}
							</Discord.Text>
						) : null}
						{dialogueSnapshot.replyLine ? (
							<Discord.Text
								variant='text-xs/normal'
								color='text-muted'
								numberOfLines={1}
							>
								{format('SHEET_REPLY_BADGE', {
									reply: dialogueSnapshot.replyLine,
								})}
							</Discord.Text>
						) : null}
					</View>
				) : null}

				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={14}
					style={{ padding: 14, marginTop: 12 }}
				>
					{loading ? (
						<ShimmerSkeleton label={messages.OUTGOING_TRANSLATING} lines={3} />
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
							<Animated.View style={{ opacity, transform: [{ translateY }] }}>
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
							</Animated.View>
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
						onPress={() => {
							hapticLight();
							setRetryCount((n) => n + 1);
						}}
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
