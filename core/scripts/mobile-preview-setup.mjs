// Messages are shown in the device picker; detailed tool output stays on the host.
import { setTimeout as delay } from 'node:timers/promises';

export function previewStage(stage) {
  process.send?.({ stage });
}

export function setupError(reason, message) {
  return Object.assign(new Error(message), { previewReason: reason });
}

export function openOfficialPage(url, run) {
  if (process.platform === 'win32') run('rundll32.exe', ['url.dll,FileProtocolHandler', url]);
  else run('/usr/bin/open', [url]);
}

export async function waitForTool(find) {
  for (let i = 0; i < 300; i++) {
    const tool = find();
    if (tool) return tool;
    await delay(2000);
  }
}
