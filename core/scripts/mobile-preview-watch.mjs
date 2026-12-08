// Monitor the precise inputs recorded by the last installation, including bundled JS.
// One generation per device; a new launch takes ownership even when its PID is reused.
import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { previewReceiptPath, previewRevisionReader } from './mobile-preview-install.mjs';

// aa start can return before the ability has a process, particularly on a cold boot.
export async function launchedPreviewPid(readPid) {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const pid = readPid();
      if (/^[1-9]\d*$/.test(pid)) return pid;
    } catch (error) {
      if (attempt === 29) throw error;
    }
    await delay(250);
  }
  throw new Error('设备已接受启动命令，但未找到开发预览进程。');
}

export async function startNativeWatch(session, { cache, script, startDetached }) {
  const receipt = previewReceiptPath(cache, session.platform, session.target);
  const generation = randomUUID();
  const tmp = receipt + '.' + generation;
  writeFileSync(tmp, generation);
  renameSync(tmp, receipt + '.session');
  await startDetached(process.execPath, [script, '--watch-native', JSON.stringify({ ...session, generation })],
    receipt + '.watch.log');
}

export async function watchNativePreview(session, context) {
  const { cache, core, run, alive, launch, busy } = context;
  const receipt = previewReceiptPath(cache, session.platform, session.target);
  const current = () => readFileSync(receipt + '.session', 'utf8') === session.generation;
  const installed = JSON.parse(readFileSync(receipt, 'utf8'));
  const revision = previewRevisionReader({ core, run, sdkVersion: context.sdkVersion, platform: session.platform });
  let previous;
  let failed;
  let nextHealthCheck = 0;
  while (current()) {
    if (Date.now() >= nextHealthCheck) {
      if (!alive(session)) return;
      nextHealthCheck = Date.now() + 60_000;
    }
    let next;
    try { next = revision(installed.runtime); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await delay(3000);
      continue;
    }
    if (next !== previous) failed = undefined;
    // Wait for consecutive identical snapshots so a multi-file save builds once.
    if (next !== installed.revision && next === previous && next !== failed && !busy()) {
      if (!current() || !alive(session)) return;
      console.log(new Date().toISOString(), '原生代码已更新，正在重新启动开发预览。');
      const status = launch(session);
      if (status === 0) return; // The successful launcher created the replacement watcher.
      if (status !== 75) failed = next; // A source fix gets another attempt.
    }
    previous = next;
    await delay(3000);
  }
}
