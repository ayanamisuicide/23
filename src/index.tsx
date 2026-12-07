import { patcher } from '@unbound-app/api';

import { redrawOriginalText } from '~/lib/inline';
import { scheduleAutoUpdate } from '~/lib/updater';
import { patchActionSheets } from '~/patches/action-sheets';
import { patchMessageRows } from '~/patches/message-rows';

export { SettingsPanel } from '~/settings';

export function start() {
	patchActionSheets();
	patchMessageRows();
	scheduleAutoUpdate();
}

export async function stop() {
	await redrawOriginalText();
	patcher.unpatchAll();
}
