import { patcher } from '@unbound-app/api';

import { redrawOriginalText } from '~/lib/inline';
import { patchActionSheets } from '~/patches/action-sheets';
import { patchMessageRows } from '~/patches/message-rows';

export { SettingsPanel } from '~/settings';

export function start() {
	patchActionSheets();
	patchMessageRows();
}

export async function stop() {
	await redrawOriginalText();
	patcher.unpatchAll();
}
