import { assets, metro, toasts } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { settings } from '@unbound-app/settings';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, View } from 'react-native';

import {
	PulsingIconBadge,
	ShimmerSkeleton,
	SURFACE_BORDER,
	SURFACE_TINT,
} from '~/components/motion';
import { SHEET_LANGUAGES } from '~/components/settings/constants';
import {
	isExternalAbortError,
	translateWithAutoQuota,
	type TranslationResult,
} from '~/lib/gemini';
import { hapticError, hapticLight, hapticSuccess } from '~/lib/haptics';

type TranslateSheetProps = {
	text: string;
	contextLines?: string[];
	replyContext?: string;
	initialResult?: TranslationResult;
	onClose: () => void;
};

function TranslateSheet({
	text,
	contextLines,
	replyContext,
	initialResult,
	onClose,
}: TranslateSheetProps) {
	const [loading, setLoading] = useState(!initialResult);
	const [result, setResult] = useState<TranslationResult | null>(initialResult ?? null);
	const [error, setError] = useState<string | null>(null);
	const [selectedLang, setSelectedLang] = useState<string | undefined>(undefined);
	const [retryCount, setRetryCount] = useState(0);
	const [showOriginal, setShowOriginal] = useState(false);

	const opacity = useRef(new Animated.Value(initialResult ? 1 : 0)).current;
	const translateY = useRef(new Animated.Value(initialResult ? 0 : 12)).current;

	useEffect(() => {
		if (initialResult && retryCount === 0 && selectedLang === undefined) {
			setResult(initialResult);
			setError(null);
			setLoading(false);
			opacity.setValue(1);
			translateY.setValue(0);
			return;
		}

		let cancelled = false;
		const controller = typeof AbortController !== 'undefined' ? new AbortController() : undefined;
		const allowAnim = settings.animationsEnabled !== false;

		setLoading(true);
		setError(null);
		opacity.setValue(allowAnim ? 0 : 1);
		translateY.setValue(allowAnim ? 12 : 0);

		void translateWithAutoQuota(text, {
			bypassCache: retryCount > 0,
			targetLang: selectedLang,
			contextLines,
			replyContext,
			mode: 'incoming',
			signal: controller?.signal,
		})
			.then((res) => {
				if (cancelled) return;

				setResult(res);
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
		text,
		contextLines,
		replyContext,
		initialResult,
		selectedLang,
		retryCount,
		opacity,
		translateY,
	]);

	const languageIcon = assets.getIdByName('LanguageIcon');
	const activeResult = !loading && !error ? result : null;
	const activeLang = (selectedLang ?? activeResult?.targetLang ?? '').trim().toLowerCase();
	const contextCount = contextLines?.length ?? 0;

	async function handleCopy() {
		if (!activeResult) return;

		hapticSuccess();
		await metro.common.Clipboard.setString(activeResult.translated);
		toasts.show({ title: messages.COPIED });
		onClose();
	}

	function handleSelectLang(langValue: string) {
		if (loading || activeLang === langValue.toLowerCase()) return;

		hapticLight();
		setRetryCount(0);
		setSelectedLang(langValue);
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
							Gemini Translate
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
									: messages.TRANSLATING}
						</Discord.Text>
					</View>

					{activeResult ? (
						<Discord.Badge type={{ text: activeResult.targetLang }} variant='primary' />
					) : null}
				</Discord.Stack>

				{contextCount > 0 || replyContext ? (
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
						{replyContext ? (
							<Discord.Text
								variant='text-xs/normal'
								color='text-muted'
								numberOfLines={1}
							>
								{format('SHEET_REPLY_BADGE', { reply: replyContext })}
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
						<ShimmerSkeleton label={messages.TRANSLATING} lines={3} />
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
					) : activeResult ? (
						<ScrollView style={{ maxHeight: 280 }}>
							<Animated.View style={{ opacity, transform: [{ translateY }] }}>
								<Discord.Text variant='text-md/normal' color='text-default'>
									{activeResult.translated}
								</Discord.Text>

								{showOriginal ? (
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
											{text}
										</Discord.Text>
									</View>
								) : null}
							</Animated.View>
						</ScrollView>
					) : null}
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
								disabled={loading}
								onPress={() => handleSelectLang(lang.value)}
								style={{ flexGrow: 1, minWidth: 48 }}
							/>
						);
					})}
				</View>

				<Discord.Stack direction='horizontal' spacing={8} style={{ marginTop: 12 }}>
					{activeResult ? (
						<Discord.Button
							variant='primary'
							size='md'
							text={messages.COPY}
							onPress={() => void handleCopy()}
							style={{ flex: 1 }}
						/>
					) : null}
					<Discord.Button
						variant='secondary'
						size='md'
						text={messages.RETRY}
						disabled={loading}
						onPress={() => {
							hapticLight();
							setRetryCount((n) => n + 1);
						}}
						style={{ flex: 1 }}
					/>
				</Discord.Stack>

				{activeResult ? (
					<Discord.Button
						variant='tertiary'
						size='sm'
						text={showOriginal ? messages.HIDE_ORIGINAL : messages.SHOW_ORIGINAL}
						onPress={() => {
							hapticLight();
							setShowOriginal((prev) => !prev);
						}}
						style={{ marginTop: 8 }}
					/>
				) : null}
			</View>
		</Discord.ActionSheet>
	);
}

export function openTranslateSheet(
	text: string,
	contextLines?: string[],
	replyContext?: string,
	initialResult?: TranslationResult,
): void {
	const { ActionSheets } = metro.api;

	if (!ActionSheets) return;

	const key = `gemini-translate-sheet-${Date.now()}`;

	ActionSheets.openLazy(Promise.resolve({ default: TranslateSheet }), key, {
		text,
		contextLines,
		replyContext,
		initialResult,
		onClose: () => ActionSheets.hideActionSheet(key),
	});
}
