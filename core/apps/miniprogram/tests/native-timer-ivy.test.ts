import { afterEach, expect, it, vi } from 'vitest';
import { ivyScrambleToRlub } from '@cuberoot/puzzle-solvers/ivy';
import { generateSeededTimerScramble } from '@cuberoot/shared/timer/seeded/generate';
import { resetTimerSyncSeed } from '@cuberoot/shared/timer/sync-seed';
import { NativeTimer } from '../src/lib/native-timer';
import { nativeTimerSettingPatch, nativeTimerSettingsModel } from '../src/lib/native-timer-settings';
import type { NativeTimerWorkerEnvelope, NativeWorker } from '../src/lib/native-timer-worker';

afterEach(() => vi.unstubAllGlobals());

function fixture() {
  const data = new Map<string, unknown>();
  const storage = {
    getStorageSync: (key: string) => data.get(key),
    setStorageSync: (key: string, value: unknown) => data.set(key, structuredClone(value)),
    removeStorageSync: (key: string) => data.delete(key),
  };
  return { timer: new NativeTimer(storage), storage };
}

function control(timer: NativeTimer) {
  return nativeTimerSettingsModel(timer, {}, 'zh').sections.flatMap(section => section.rows)
    .find(row => row.key === 'ivyMode');
}

it('keeps the selected Ivy notation through session switches, restarts and cloud imports without rewriting manual input', () => {
  const { timer, storage } = fixture();
  expect(control(timer)).toBeUndefined();
  expect(nativeTimerSettingPatch(timer, 'scramble', 'ivyMode', 'rlub')).toBeUndefined();
  timer.selectEvent('ivy');
  expect(control(timer)).toMatchObject({ selected: 'rldb', choices: [{ label: 'R L D B' }, { label: 'R L U B' }] });
  expect(nativeTimerSettingPatch(timer, 'scramble', 'ivyMode', 'invalid')).toBeUndefined();
  timer.updateSettings(nativeTimerSettingPatch(timer, 'scramble', 'ivyMode', 'rlub')!);
  expect(timer.scramble).not.toContain('D');
  const first = timer.activeSessionId;
  timer.createSession('Second');
  timer.selectEvent('ivy');
  timer.updateSettings({ ivyMode: 'rldb' });
  expect(timer.scramble).not.toContain('U');
  expect(timer.selectSession(first)).toBe(true);
  expect(control(timer)).toMatchObject({ selected: 'rlub' });
  const backup = timer.exportCloudBackup();
  timer.dispose();
  const restarted = new NativeTimer(storage);
  expect(control(restarted)).toMatchObject({ selected: 'rlub' });
  restarted.updateSettings({ ivyMode: 'rldb' });
  expect(restarted.restoreBackup(backup)).toBe(true);
  expect(control(restarted)).toMatchObject({ selected: 'rlub' });
  restarted.setManualScrambles("R D' B");
  expect(control(restarted)).toBeUndefined();
  expect(restarted.scramble).toBe("R D' B");
  restarted.dispose();
});

it('uses the web Ivy seed sequence through the native worker and invalidates history when notation changes', async () => {
  let request!: (message: NativeTimerWorkerEnvelope) => void;
  let deliver!: (message: unknown) => void;
  vi.stubGlobal('worker', {
    onMessage(callback: typeof request) { request = callback; },
    postMessage(message: NativeTimerWorkerEnvelope) { queueMicrotask(() => deliver(message)); },
  });
  await import('../src/workers/timer');
  const worker: NativeWorker = {
    onMessage(callback) { deliver = callback; },
    postMessage(message) { request(message); },
    terminate() {},
  };
  vi.stubGlobal('wx', { createWorker: () => worker });
  const { timer } = fixture();
  timer.selectEvent('ivy');
  const seed = 'Ivy-9';
  const web = (index: number) => generateSeededTimerScramble({ event: 'ivy', ticket: { seed, index, revision: 1 } }).scramble;
  timer.updateSettings(resetTimerSyncSeed(timer.settings, seed));
  await vi.waitFor(() => expect(timer.settings.syncSeedCounter).toBe(1));
  expect(timer.scramble).toBe(web(0));
  timer.nextScramble();
  await vi.waitFor(() => expect(timer.settings.syncSeedCounter).toBe(2));
  expect(timer.canPrevious).toBe(true);
  timer.updateSettings({ ivyMode: 'rlub' });
  await vi.waitFor(() => expect(timer.settings.syncSeedCounter).toBe(3));
  expect(timer.scramble).toBe(ivyScrambleToRlub(web(2)));
  expect(timer.canPrevious).toBe(false);
  timer.dispose();
});
