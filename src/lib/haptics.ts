import { settings } from '@unbound-app/settings';
import { NativeModules } from 'react-native';

type NativeHapticsLike = {
	trigger?: (type?: string, options?: Record<string, unknown>) => void;
	triggerHaptic?: (type?: string | number) => void;
	impact?: (style?: string | number) => void;
	notification?: (type?: string | number) => void;
	selection?: () => void;
};

let resolved = false;
let hapticsModule: NativeHapticsLike | undefined;

function getHaptics(): NativeHapticsLike | undefined {
	if (resolved) return hapticsModule;

	resolved = true;

	try {
		const modules = NativeModules as Record<string, NativeHapticsLike | undefined> | undefined;

		if (!modules) return undefined;

		hapticsModule =
			modules.DCDHapticFeedback ??
			modules.HapticFeedback ??
			modules.RNReactNativeHapticFeedback ??
			modules.RNHapticFeedback;
	} catch {
		hapticsModule = undefined;
	}

	return hapticsModule;
}

export function hapticLight(): void {
	if (settings.animationsEnabled === false) return;

	try {
		const mod = getHaptics();

		if (typeof mod?.selection === 'function') {
			mod.selection();
		} else if (typeof mod?.impact === 'function') {
			mod.impact('light');
		} else if (typeof mod?.triggerHaptic === 'function') {
			mod.triggerHaptic('selection');
		} else if (typeof mod?.trigger === 'function') {
			mod.trigger('selection');
		}
	} catch {
		// Haptics are strictly optional.
	}
}

export function hapticSuccess(): void {
	if (settings.animationsEnabled === false) return;

	try {
		const mod = getHaptics();

		if (typeof mod?.notification === 'function') {
			mod.notification('success');
		} else if (typeof mod?.impact === 'function') {
			mod.impact('light');
		} else if (typeof mod?.triggerHaptic === 'function') {
			mod.triggerHaptic('notificationSuccess');
		} else if (typeof mod?.trigger === 'function') {
			mod.trigger('notificationSuccess');
		}
	} catch {
		// Haptics are strictly optional.
	}
}

export function hapticError(): void {
	if (settings.animationsEnabled === false) return;

	try {
		const mod = getHaptics();

		if (typeof mod?.notification === 'function') {
			mod.notification('error');
		} else if (typeof mod?.impact === 'function') {
			mod.impact('medium');
		} else if (typeof mod?.triggerHaptic === 'function') {
			mod.triggerHaptic('notificationError');
		} else if (typeof mod?.trigger === 'function') {
			mod.trigger('notificationError');
		}
	} catch {
		// Haptics are strictly optional.
	}
}
