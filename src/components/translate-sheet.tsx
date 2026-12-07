import { assets, metro, toasts } from '@unbound-app/api';
import { BottomSheets, Discord } from '@unbound-app/api/metro/components';
import { format, messages } from '@unbound-app/i18n';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, View } from 'react-native';

import { translateWithAutoQuota, type TranslationResult } from '~/lib/gemini';

type TranslateSheetProps = {
	text: string;
	onClose: () => void;
};

function TranslateSheet({ text, onClose }: TranslateSheetProps) {
	const [loading, setLoading] = useState(true);
	const [result, setResult] = useState<TranslationResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [attempt, setAttempt] = useState(0);

	const opacity = useRef(new Animated.Value(0)).current;
	const translateY = useRef(new Animated.Value(14)).current;
	const pulse = useRef(new Animated.Value(0.45)).current;

	useEffect(() => {
		if (!loading) return;

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(pulse, {
					toValue: 1,
					duration: 650,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.timing(pulse, {
					toValue: 0.45,
					duration: 650,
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
		translateY.setValue(14);

		void translateWithAutoQuota(text)
			.then((res) => {
				if (cancelled) return;

				setResult(res);
				setLoading(false);

				Animated.parallel([
					Animated.timing(opacity, {
						toValue: 1,
						duration: 240,
						easing: Easing.out(Easing.cubic),
						useNativeDriver: true,
					}),
					Animated.spring(translateY, {
						toValue: 0,
						tension: 90,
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
	}, [text, attempt, opacity, translateY]);

	const ActionSheetRow = BottomSheets.ActionSheetRow;
	const copyIcon = assets.getIdByName('CopyIcon');
	const retryIcon = assets.getIdByName('RetryIcon');

	async function handleCopy() {
		if (!result) return;

		await metro.common.Clipboard.setString(result.translated);
		toasts.show({ title: messages.COPIED });
		onClose();
	}

	return (
		<Discord.ActionSheet>
			<View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 16 }}>
				<Discord.Text variant='heading-lg/semibold'>{messages.TRANSLATE}</Discord.Text>

				{loading ? (
					<Animated.View
						style={{
							opacity: pulse,
							flexDirection: 'row',
							alignItems: 'center',
							gap: 12,
							paddingVertical: 20,
						}}
					>
						<ActivityIndicator />
						<Discord.Text variant='text-md/normal'>{messages.TRANSLATING}</Discord.Text>
					</Animated.View>
				) : error ? (
					<View style={{ paddingVertical: 14 }}>
						<Discord.Text variant='text-md/semibold' style={{ color: '#f23f42' }}>
							{messages.TRANSLATE_ERROR}
						</Discord.Text>
						<Discord.Text variant='text-sm/normal' style={{ marginTop: 4 }}>
							{error}
						</Discord.Text>
					</View>
				) : result ? (
					<Animated.View
						style={{
							opacity,
							transform: [{ translateY }],
							paddingTop: 12,
							paddingBottom: 6,
						}}
					>
						<Discord.Text variant='text-sm/normal' style={{ opacity: 0.65 }}>
							{format('MODEL_BADGE', {
								model: result.usedModel,
								lang: result.targetLang,
							})}
						</Discord.Text>
						<Discord.Text variant='text-md/normal' style={{ marginTop: 8 }}>
							{result.translated}
						</Discord.Text>
					</Animated.View>
				) : null}
			</View>

			<ActionSheetRow.Group>
				{result ? (
					<ActionSheetRow
						label={messages.COPY}
						icon={copyIcon ? <ActionSheetRow.Icon source={copyIcon} /> : undefined}
						onPress={() => void handleCopy()}
					/>
				) : null}
				<ActionSheetRow
					label={messages.RETRY}
					icon={retryIcon ? <ActionSheetRow.Icon source={retryIcon} /> : undefined}
					onPress={() => setAttempt((n) => n + 1)}
				/>
			</ActionSheetRow.Group>
		</Discord.ActionSheet>
	);
}

export function openTranslateSheet(text: string): void {
	const { ActionSheets } = metro.api;
	const key = `gemini-translate-sheet-${Date.now()}`;

	ActionSheets.openLazy(Promise.resolve({ default: TranslateSheet }), key, {
		text,
		onClose: () => ActionSheets.hideActionSheet(key),
	});
}
