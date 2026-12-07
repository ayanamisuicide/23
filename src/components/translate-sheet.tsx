import { assets, metro, toasts } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, ScrollView, View } from 'react-native';

import { translateWithAutoQuota, type TranslationResult } from '~/lib/gemini';

type TranslateSheetProps = {
	text: string;
	contextLines?: string[];
	onClose: () => void;
};

const SHEET_LANGUAGES = [
	{ value: 'Russian', label: 'RU' },
	{ value: 'English', label: 'EN' },
	{ value: 'Ukrainian', label: 'UK' },
	{ value: 'German', label: 'DE' },
	{ value: 'Spanish', label: 'ES' },
	{ value: 'Japanese', label: 'JP' },
] as const;

function TranslateSheet({ text, contextLines, onClose }: TranslateSheetProps) {
	const [loading, setLoading] = useState(true);
	const [result, setResult] = useState<TranslationResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [selectedLang, setSelectedLang] = useState<string | undefined>(undefined);
	const [retryCount, setRetryCount] = useState(0);
	const [showOriginal, setShowOriginal] = useState(false);

	const opacity = useRef(new Animated.Value(0)).current;
	const translateY = useRef(new Animated.Value(12)).current;
	const pulse = useRef(new Animated.Value(0.45)).current;

	useEffect(() => {
		if (!loading) return;

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(pulse, {
					toValue: 1,
					duration: 600,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.timing(pulse, {
					toValue: 0.45,
					duration: 600,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
			]),
		);

		loop.start();

		return () => loop.stop();
	}, [loading, pulse]);

	useEffect(() => {
		let cancelled = false;

		setLoading(true);
		setError(null);
		opacity.setValue(0);
		translateY.setValue(12);

		void translateWithAutoQuota(text, {
			bypassCache: retryCount > 0,
			targetLang: selectedLang,
			contextLines,
		})
			.then((res) => {
				if (cancelled) return;

				setResult(res);
				setLoading(false);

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
			});

		return () => {
			cancelled = true;
		};
	}, [text, contextLines, selectedLang, retryCount, opacity, translateY]);

	const languageIcon = assets.getIdByName('LanguageIcon');
	const activeResult = !loading && !error ? result : null;
	const activeLang = (selectedLang ?? activeResult?.targetLang ?? '').trim().toLowerCase();

	async function handleCopy() {
		if (!activeResult) return;

		await metro.common.Clipboard.setString(activeResult.translated);
		toasts.show({ title: messages.COPIED });
		onClose();
	}

	function handleSelectLang(langValue: string) {
		if (loading || activeLang === langValue.toLowerCase()) return;

		setRetryCount(0);
		setSelectedLang(langValue);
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

				<Discord.Card
					variant='secondary'
					border='subtle'
					radius={14}
					style={{ padding: 14, marginTop: 14 }}
				>
					{loading ? (
						<Animated.View
							style={{
								opacity: pulse,
								flexDirection: 'row',
								alignItems: 'center',
								gap: 12,
								paddingVertical: 12,
							}}
						>
							<ActivityIndicator />
							<Discord.Text variant='text-md/normal' color='text-muted'>
								{messages.TRANSLATING}
							</Discord.Text>
						</Animated.View>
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
						onPress={() => setRetryCount((n) => n + 1)}
						style={{ flex: 1 }}
					/>
				</Discord.Stack>

				{activeResult ? (
					<Discord.Button
						variant='tertiary'
						size='sm'
						text={showOriginal ? messages.HIDE_ORIGINAL : messages.SHOW_ORIGINAL}
						onPress={() => setShowOriginal((prev) => !prev)}
						style={{ marginTop: 8 }}
					/>
				) : null}
			</View>
		</Discord.ActionSheet>
	);
}

export function openTranslateSheet(text: string, contextLines?: string[]): void {
	const { ActionSheets } = metro.api;

	if (!ActionSheets) return;

	const key = `gemini-translate-sheet-${Date.now()}`;

	ActionSheets.openLazy(Promise.resolve({ default: TranslateSheet }), key, {
		text,
		contextLines,
		onClose: () => ActionSheets.hideActionSheet(key),
	});
}
