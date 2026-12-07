import { patcher } from '@unbound-app/api';

import { startAutoTranslate, stopAutoTranslate } from '~/lib/auto-translate';
import { redrawOriginalText } from '~/lib/inline';
import { cancelAutoUpdate, scheduleAutoUpdate } from '~/lib/updater';
import { patchActionSheets, unpatchActionSheets } from '~/patches/action-sheets';
import { patchMessageRows } from '~/patches/message-rows';

export { SettingsPanel } from '~/settings';

export function start() {
	patchActionSheets();
	patchMessageRows();
	startAutoTranslate();
	scheduleAutoUpdate();
}

export async function stop() {
	cancelAutoUpdate();
	stopAutoTranslate();
	unpatchActionSheets();
	await redrawOriginalText();
	patcher.unpatchAll();
}
