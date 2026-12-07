import { assets } from '@unbound-app/api';
import { Discord } from '@unbound-app/api/metro/components';
import { settings } from '@unbound-app/settings';
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, Image, View, type ImageSourcePropType } from 'react-native';

export const BRAND_COLOR = '#5865F2';
export const POSITIVE_COLOR = '#23A55A';
export const WARNING_COLOR = '#F0B232';
export const CRITICAL_COLOR = '#F23F43';
export const SURFACE_TINT = 'rgba(128, 132, 142, 0.12)';
export const SURFACE_BORDER = 'rgba(128, 132, 142, 0.22)';

function areAnimationsAllowed(explicit?: boolean): boolean {
	if (explicit !== undefined) return explicit;

	return settings.animationsEnabled !== false;
}

type PulsingIconBadgeProps = {
	icon?: ImageSourcePropType;
	size?: number;
	iconSize?: number;
	radius?: number;
	active?: boolean;
	accentColor?: string;
	animated?: boolean;
};

export function PulsingIconBadge({
	icon,
	size = 40,
	iconSize = 22,
	radius = 12,
	active = false,
	accentColor = BRAND_COLOR,
	animated,
}: PulsingIconBadgeProps) {
	const pulse = useRef(new Animated.Value(0)).current;
	const allowAnim = areAnimationsAllowed(animated);

	useEffect(() => {
		if (!active || !allowAnim) {
			pulse.setValue(0);
			return;
		}

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(pulse, {
					toValue: 1,
					duration: 780,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.timing(pulse, {
					toValue: 0,
					duration: 780,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
			]),
		);

		loop.start();

		return () => loop.stop();
	}, [active, allowAnim, pulse]);

	const iconScale = pulse.interpolate({
		inputRange: [0, 1],
		outputRange: [1, 1.07],
	});
	const ringScale = pulse.interpolate({
		inputRange: [0, 1],
		outputRange: [1, 1.24],
	});
	const ringOpacity = pulse.interpolate({
		inputRange: [0, 0.6, 1],
		outputRange: [0.42, 0.16, 0],
	});

	return (
		<View
			style={{
				width: size,
				height: size,
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			{active && allowAnim ? (
				<Animated.View
					pointerEvents='none'
					style={{
						position: 'absolute',
						width: size,
						height: size,
						borderRadius: radius,
						backgroundColor: accentColor,
						opacity: ringOpacity,
						transform: [{ scale: ringScale }],
					}}
				/>
			) : null}

			<Animated.View
				style={{
					width: size,
					height: size,
					borderRadius: radius,
					backgroundColor: accentColor,
					borderWidth: 1,
					borderColor: 'rgba(255, 255, 255, 0.2)',
					alignItems: 'center',
					justifyContent: 'center',
					transform: [{ scale: iconScale }],
				}}
			>
				{icon ? (
					<Image
						source={icon}
						style={{ width: iconSize, height: iconSize, tintColor: '#ffffff' }}
					/>
				) : null}
			</Animated.View>
		</View>
	);
}

type LiveStatusDotProps = {
	color: string;
	pulse?: boolean;
	size?: number;
	animated?: boolean;
};

export function LiveStatusDot({
	color,
	pulse = true,
	size = 8,
	animated,
}: LiveStatusDotProps) {
	const anim = useRef(new Animated.Value(0)).current;
	const allowAnim = areAnimationsAllowed(animated);

	useEffect(() => {
		if (!pulse || !allowAnim) {
			anim.setValue(0);
			return;
		}

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(anim, {
					toValue: 1,
					duration: 1200,
					easing: Easing.out(Easing.cubic),
					useNativeDriver: true,
				}),
				Animated.timing(anim, {
					toValue: 0,
					duration: 0,
					useNativeDriver: true,
				}),
				Animated.delay(450),
			]),
		);

		loop.start();

		return () => loop.stop();
	}, [pulse, allowAnim, anim]);

	const ringScale = anim.interpolate({
		inputRange: [0, 1],
		outputRange: [1, 2.2],
	});
	const ringOpacity = anim.interpolate({
		inputRange: [0, 1],
		outputRange: [0.65, 0],
	});

	return (
		<View
			style={{
				width: size + 6,
				height: size + 6,
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			{pulse && allowAnim ? (
				<Animated.View
					pointerEvents='none'
					style={{
						position: 'absolute',
						width: size,
						height: size,
						borderRadius: size / 2,
						backgroundColor: color,
						opacity: ringOpacity,
						transform: [{ scale: ringScale }],
					}}
				/>
			) : null}

			<View
				style={{
					width: size,
					height: size,
					borderRadius: size / 2,
					backgroundColor: color,
				}}
			/>
		</View>
	);
}

type ShimmerSkeletonProps = {
	label?: string;
	lines?: number;
	animated?: boolean;
};

const SKELETON_WIDTHS = ['92%', '78%', '56%', '84%'] as const;

export function ShimmerSkeleton({ label, lines = 3, animated }: ShimmerSkeletonProps) {
	const shimmer = useRef(new Animated.Value(0)).current;
	const allowAnim = areAnimationsAllowed(animated);

	useEffect(() => {
		if (!allowAnim) {
			shimmer.setValue(0.5);
			return;
		}

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(shimmer, {
					toValue: 1,
					duration: 680,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.timing(shimmer, {
					toValue: 0,
					duration: 680,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
			]),
		);

		loop.start();

		return () => loop.stop();
	}, [allowAnim, shimmer]);

	const barCount = Math.max(1, Math.min(SKELETON_WIDTHS.length, lines));

	return (
		<View style={{ gap: 10, paddingVertical: 4 }}>
			{label ? (
				<View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
					<LiveStatusDot color={BRAND_COLOR} pulse={allowAnim} size={7} animated={allowAnim} />
					<Discord.Text variant='text-xs/semibold' color='text-muted'>
						{label}
					</Discord.Text>
				</View>
			) : null}

			<View style={{ gap: 8 }}>
				{Array.from({ length: barCount }, (_, idx) => {
					const opacity = shimmer.interpolate({
						inputRange: [0, 1],
						outputRange: idx % 2 === 0 ? [0.22, 0.56] : [0.5, 0.2],
					});

					return (
						<Animated.View
							key={idx}
							style={{
								height: idx === 0 ? 13 : 11,
								width: SKELETON_WIDTHS[idx],
								borderRadius: 6,
								backgroundColor: 'rgba(138, 146, 178, 0.45)',
								opacity,
							}}
						/>
					);
				})}
			</View>
		</View>
	);
}

type AnimatedProgressBarProps = {
	progress: number;
	color?: string;
	height?: number;
	animated?: boolean;
};

export function AnimatedProgressBar({
	progress,
	color = BRAND_COLOR,
	height = 6,
	animated,
}: AnimatedProgressBarProps) {
	const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
	const widthAnim = useRef(new Animated.Value(clamped)).current;
	const allowAnim = areAnimationsAllowed(animated);

	useEffect(() => {
		if (!allowAnim) {
			widthAnim.setValue(clamped);
			return;
		}

		Animated.timing(widthAnim, {
			toValue: clamped,
			duration: 280,
			easing: Easing.out(Easing.cubic),
			useNativeDriver: false,
		}).start();
	}, [clamped, allowAnim, widthAnim]);

	const widthPercent = widthAnim.interpolate({
		inputRange: [0, 1],
		outputRange: ['0%', '100%'],
	});

	return (
		<View
			style={{
				height,
				borderRadius: height / 2,
				backgroundColor: 'rgba(128, 132, 142, 0.22)',
				overflow: 'hidden',
			}}
		>
			<Animated.View
				style={{
					height,
					borderRadius: height / 2,
					backgroundColor: color,
					width: widthPercent,
				}}
			/>
		</View>
	);
}

type FadeSlideViewProps = {
	triggerKey: string | number;
	children: ReactNode;
	distance?: number;
	duration?: number;
	animated?: boolean;
};

export function FadeSlideView({
	triggerKey,
	children,
	distance = 8,
	duration = 210,
	animated,
}: FadeSlideViewProps) {
	const opacity = useRef(new Animated.Value(1)).current;
	const translateY = useRef(new Animated.Value(0)).current;
	const isFirstRender = useRef(true);
	const allowAnim = areAnimationsAllowed(animated);

	useEffect(() => {
		if (!allowAnim) {
			opacity.setValue(1);
			translateY.setValue(0);
			return;
		}

		if (isFirstRender.current) {
			isFirstRender.current = false;
			return;
		}

		opacity.setValue(0);
		translateY.setValue(distance);

		Animated.parallel([
			Animated.timing(opacity, {
				toValue: 1,
				duration,
				easing: Easing.out(Easing.cubic),
				useNativeDriver: true,
			}),
			Animated.spring(translateY, {
				toValue: 0,
				tension: 110,
				friction: 13,
				useNativeDriver: true,
			}),
		]).start();
	}, [triggerKey, allowAnim, distance, duration, opacity, translateY]);

	return (
		<Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>
	);
}

export function ToastSparkleIcon() {
	const pulse = useRef(new Animated.Value(0)).current;
	const allowAnim = areAnimationsAllowed();
	const icon = assets.getIdByName('SparklesIcon') ?? assets.getIdByName('LanguageIcon');

	useEffect(() => {
		if (!allowAnim) return;

		const loop = Animated.loop(
			Animated.sequence([
				Animated.timing(pulse, {
					toValue: 1,
					duration: 620,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
				Animated.timing(pulse, {
					toValue: 0,
					duration: 620,
					easing: Easing.inOut(Easing.ease),
					useNativeDriver: true,
				}),
			]),
		);

		loop.start();

		return () => loop.stop();
	}, [allowAnim, pulse]);

	const scale = pulse.interpolate({
		inputRange: [0, 1],
		outputRange: [0.92, 1.12],
	});
	const opacity = pulse.interpolate({
		inputRange: [0, 1],
		outputRange: [0.72, 1],
	});

	return (
		<Animated.View
			style={{
				width: 24,
				height: 24,
				borderRadius: 7,
				backgroundColor: BRAND_COLOR,
				alignItems: 'center',
				justifyContent: 'center',
				opacity,
				transform: [{ scale }],
			}}
		>
			{icon ? (
				<Image source={icon} style={{ width: 14, height: 14, tintColor: '#ffffff' }} />
			) : null}
		</Animated.View>
	);
}
