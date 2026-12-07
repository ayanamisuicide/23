import { metro } from '@unbound-app/api';
import { settings } from '@unbound-app/settings';

type HapticFeedbackModule = {
	triggerHaptic?: (type?: string | number) => void;
	impact?: (style?: string | number) => void;
	notification?: (type?: string | number) => void;
	selection?: () => void;
};

let resolved = false;
let hapticsModule: HapticFeedbackModule | undefined;

function getHaptics(): HapticFeedbackModule | undefined {
	if (resolved) return hapticsModule;

	resolved = true;

	try {
		const byTrigger = metro.findByProps('triggerHaptic', {
			lazy: false,
		}) as HapticFeedbackModule | null | undefined;

		if (byTrigger) {
			hapticsModule = byTrigger;
			return hapticsModule;
		}

		const byImpact = metro.findByProps('impact', 'notification', {
			lazy: false,
		}) as HapticFeedbackModule | null | undefined;

		if (byImpact) {
			hapticsModule = byImpact;
		}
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
		}
	} catch {
		// Haptics are strictly optional.
	}
}
