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
import {
	PROMPT_PRESETS,
	promptPresetLabel,
	SHEET_LANGUAGES,
} from '~/components/settings/constants';
import { getLatestDialogueContext, getRecentDialogueContext } from '~/lib/context';
import {
	isExternalAbortError,
	translateWithAutoQuota,
	type TranslationResult,
} from '~/lib/gemini';
import { hapticError, hapticLight, hapticSuccess } from '~/lib/haptics';
import { getDiscordMaxMessageLength, translateOutgoingText } from '~/lib/outgoing';

type ToneChoice = 'default' | 'casual' | 'formal' | 'concise';

const QUICK_TONES: { key: ToneChoice; prompt?: string }[] = [
	{ key: 'default' },
	...PROMPT_PRESETS.filter((preset) => preset.key !== 'standard').map((preset) => ({
		key: preset.key as Exclude<ToneChoice, 'default'>,
		prompt: preset.prompt,
	})),
];

function resolveBackTranslateLang(outgoingLang: string): string {
	const primary = (settings.targetLang ?? '').trim() || 'Russian';
	const secondary = (settings.secondaryLang ?? '').trim() || 'English';

	if (outgoingLang.trim().toLowerCase() === primary.toLowerCase()) {
		return secondary;
	}

	return primary;
}

export type OutgoingSheetProps = {
	channelId: string;
	messageId?: string;
	replyToMessageId?: string;
	mode?: 'send' | 'edit';
	originalText: string;
	initialTargetLang: string;
	initialResult?: TranslationResult;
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
	initialResult,
	onConfirmSend,
	onSendOriginal,
	onClose,
}: OutgoingSheetProps) {
	const [loading, setLoading] = useState(!initialResult);
	const [result, setResult] = useState<TranslationResult | null>(initialResult ?? null);
	const [draft, setDraft] = useState(initialResult?.translated ?? '');
	const [error, setError] = useState<string | null>(null);
	const [selectedLang, setSelectedLang] = useState(initialTargetLang);
	const [selectedTone, setSelectedTone] = useState<ToneChoice>('default');
	const [retryCount, setRetryCount] = useState(0);
	const [submitting, setSubmitting] = useState(false);
	const [backLoading, setBackLoading] = useState(false);
	const [backResult, setBackResult] = useState<TranslationResult | null>(null);
	const [backError, setBackError] = useState<string | null>(null);
	const submittedRef = useRef(false);
	const backAbortRef = useRef<AbortController | null>(null);

	const opacity = useRef(new Animated.Value(initialResult ? 1 : 0)).current;
	const translateY = useRef(new Animated.Value(initialResult ? 0 : 12)).current;

	const dialogueSnapshot = useMemo(
		() =>
			messageId
				? getRecentDialogueContext(channelId, messageId, { replyToMessageId })
				: getLatestDialogueContext(channelId, { replyToMessageId }),
		[channelId, messageId, replyToMessageId],
	);

	const tonePrompt = useMemo(
		() => QUICK_TONES.find((item) => item.key === selectedTone)?.prompt,
		[selectedTone],
	);

	const maxLen = useMemo(() => getDiscordMaxMessageLength(), []);

	useEffect(() => {
		return () => {
			backAbortRef.current?.abort();
			backAbortRef.current = null;
		};
	}, []);

	useEffect(() => {
		const isInitialOpen =
			Boolean(initialResult) &&
			retryCount === 0 &&
			selectedTone === 'default' &&
			selectedLang.trim().toLowerCase() === initialTargetLang.trim().toLowerCase();

		if (isInitialOpen && initialResult) {
			setResult(initialResult);
			setDraft(initialResult.translated);
			setError(null);
			setLoading(false);
			opacity.setValue(1);
			translateY.setValue(0);
			return;
		}

		let cancelled = false;
		const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
		const allowAnim = settings.animationsEnabled !== false;

		backAbortRef.current?.abort();
		backAbortRef.current = null;
		setBackLoading(false);
		setBackResult(null);
		setBackError(null);

		setLoading(true);
		setError(null);
		opacity.setValue(allowAnim ? 0 : 1);
		translateY.setValue(allowAnim ? 12 : 0);

		void translateOutgoingText(channelId, originalText, selectedLang, {
			messageId,
			replyToMessageId,
			dialogue: dialogueSnapshot,
			bypassCache: retryCount > 0,
			customPromptOverride: tonePrompt,
			signal: controller?.signal,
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
				if (cancelled || isExternalAbortError(err, controller?.signal)) return;

				setError(err instanceof Error ? err.message : String(err));
				setLoading(false);
				hapticError();
			});

		return () => {
			cancelled = true;
			controller?.abort();
		};
	}, [
		channelId,
		messageId,
		replyToMessageId,
		dialogueSnapshot,
		originalText,
		initialTargetLang,
		initialResult,
		selectedLang,
		selectedTone,
		tonePrompt,
		retryCount,
		opacity,
		translateY,
	]);

	const languageIcon = assets.getIdByName('LanguageIcon');
	const activeResult = !loading && !error ? result : null;
	const activeLang = selectedLang.trim().toLowerCase();
	const trimmedDraft = draft.trim();
	const isOverLimit = trimmedDraft.length > maxLen;
	const isNearLimit = !isOverLimit && trimmedDraft.length > Math.floor(maxLen * 0.9);
	const canSubmit = !loading && !submitting && !error && trimmedDraft.length > 0 && !isOverLimit;
	const isEditMode = mode === 'edit';
	const contextCount = dialogueSnapshot.lines.length;
	const backLang = resolveBackTranslateLang(selectedLang);

	function handleDraftChange(next: string) {
		setDraft(next);
		if (backResult || backError) {
			setBackResult(null);
			setBackError(null);
		}
	}

	function handleSelectLang(langValue: string) {
		if (loading || submitting || activeLang === langValue.toLowerCase()) return;

		hapticLight();
		setRetryCount(0);
		setSelectedLang(langValue);
	}

	function handleSelectTone(tone: ToneChoice) {
		if (loading || submitting || selectedTone === tone) return;

		hapticLight();
		setRetryCount(0);
		setSelectedTone(tone);
	}

	async function handleBackTranslate() {
		if (loading || submitting || backLoading || !trimmedDraft) return;

		backAbortRef.current?.abort();
		const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;

		backAbortRef.current = controller;
		hapticLight();
		setBackLoading(true);
		setBackError(null);

		try {
			const res = await translateWithAutoQuota(trimmedDraft, {
				targetLang: backLang,
				disableTwoWay: true,
				skipStats: true,
				signal: controller?.signal,
			});

			if (backAbortRef.current !== controller) return;

			setBackResult(res);
			hapticSuccess();
		} catch (err: unknown) {
			if (backAbortRef.current !== controller || isExternalAbortError(err, controller?.signal)) {
				return;
			}

			setBackError(err instanceof Error ? err.message : String(err));
			hapticError();
		} finally {
			if (backAbortRef.current === controller) {
				setBackLoading(false);
			}
		}
	}

	function handleConfirm() {
		if (submittedRef.current || !canSubmit) return;

		submittedRef.current = true;
		setSubmitting(true);
		hapticSuccess();
		onClose();
		onConfirmSend(trimmedDraft);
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
						active={loading || backLoading}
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
								<Discord.Stack
									direction='horizontal'
									align='center'
									justify='space-between'
									spacing={8}
									style={{ marginBottom: 6 }}
								>
									<Discord.Text
										variant='text-xs/semibold'
										color='text-muted'
										style={{ flex: 1 }}
									>
										{messages.OUTGOING_EDITABLE_HINT}
									</Discord.Text>
									<Discord.Text
										variant='text-xs/bold'
										color={
											isOverLimit
												? 'text-feedback-critical'
												: isNearLimit
													? 'text-feedback-warning'
													: 'text-muted'
										}
									>
										{`${trimmedDraft.length}/${maxLen}`}
									</Discord.Text>
								</Discord.Stack>

								<Discord.TextArea
									value={draft}
									onChangeText={handleDraftChange}
									editable={!loading && !submitting}
									placeholder={messages.OUTGOING_PREVIEW_TITLE}
								/>

								{isOverLimit ? (
									<Discord.Text
										variant='text-xs/semibold'
										color='text-feedback-critical'
										style={{ marginTop: 6 }}
									>
										{format('OUTGOING_OVER_LIMIT_HINT', {
											count: trimmedDraft.length,
											max: maxLen,
										})}
									</Discord.Text>
								) : null}

								{backLoading || backResult || backError ? (
									<View
										style={{
											marginTop: 10,
											padding: 10,
											borderRadius: 10,
											backgroundColor: SURFACE_TINT,
											borderWidth: 1,
											borderColor: SURFACE_BORDER,
										}}
									>
										<Discord.Text
											variant='text-xs/semibold'
											color='text-brand'
											style={{ marginBottom: 4 }}
										>
											{format('OUTGOING_BACK_TRANSLATE_TITLE', {
												lang: backLang,
											})}
										</Discord.Text>
										{backLoading ? (
											<ShimmerSkeleton
												label={messages.OUTGOING_BACK_TRANSLATING}
												lines={2}
											/>
										) : backError ? (
											<Discord.Text
												variant='text-xs/normal'
												color='text-feedback-critical'
											>
												{backError}
											</Discord.Text>
										) : backResult ? (
											<Discord.Text variant='text-sm/normal' color='text-default'>
												{backResult.translated}
											</Discord.Text>
										) : null}
									</View>
								) : null}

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

				<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
					{QUICK_TONES.map((tone) => {
						const isCurrent = selectedTone === tone.key;
						const label =
							tone.key === 'default'
								? messages.OUTGOING_TONE_DEFAULT
								: promptPresetLabel(tone.key);

						return (
							<Discord.Button
								key={tone.key}
								variant={isCurrent ? 'primary' : 'tertiary'}
								size='sm'
								text={label}
								disabled={loading || submitting}
								onPress={() => handleSelectTone(tone.key)}
								style={{ flexGrow: 1 }}
							/>
						);
					})}
				</View>

				<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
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

				<Discord.Stack direction='horizontal' spacing={8} style={{ marginTop: 8 }}>
					<Discord.Button
						variant='tertiary'
						size='sm'
						text={messages.OUTGOING_BACK_TRANSLATE_BTN}
						loading={backLoading}
						disabled={loading || submitting || backLoading || !trimmedDraft}
						onPress={() => void handleBackTranslate()}
						style={{ flex: 1 }}
					/>
					{!isEditMode && onSendOriginal ? (
						<Discord.Button
							variant='tertiary'
							size='sm'
							text={messages.OUTGOING_SEND_ORIGINAL}
							disabled={submitting}
							onPress={handleSendOriginal}
							style={{ flex: 1 }}
						/>
					) : null}
				</Discord.Stack>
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
