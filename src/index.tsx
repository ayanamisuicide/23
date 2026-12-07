import { patcher } from '@unbound-app/api';

import { startAutoTranslate, stopAutoTranslate } from '~/lib/auto-translate';
import { redrawOriginalText } from '~/lib/inline';
import { cancelAutoUpdate, scheduleAutoUpdate } from '~/lib/updater';
import { patchActionSheets, unpatchActionSheets } from '~/patches/action-sheets';
import { registerCommands, unregisterCommands } from '~/patches/commands';
import { patchMessageRows } from '~/patches/message-rows';
import { patchOutgoingMessages, unpatchOutgoingMessages } from '~/patches/outgoing';

export { SettingsPanel } from '~/settings';

export function start() {
	patchActionSheets();
	patchMessageRows();
	patchOutgoingMessages();
	registerCommands();
	startAutoTranslate();
	scheduleAutoUpdate();
}

export async function stop() {
	cancelAutoUpdate();
	stopAutoTranslate();
	unregisterCommands();
	unpatchOutgoingMessages();
	unpatchActionSheets();
	await redrawOriginalText();
	patcher.unpatchAll();
}
