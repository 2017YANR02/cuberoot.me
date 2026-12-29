// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { OrdinaryAo5Attempt } from '@/components/competitions/CompetitionArena';

const api = vi.hoisted(() => ({
  setCompetitionArenaPhase: vi.fn(),
  completeCompetitionSelfAttempt: vi.fn(),
}));
vi.mock('@/lib/online-competition-api', () => api);
vi.mock('@/i18n/tr', async load => ({
  ...await load<typeof import('@/i18n/tr')>(), useLang: () => 'zh', tr: ({ zh }: { zh: string }) => zh,
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let host: HTMLDivElement;
let root: Root;
const refresh = vi.fn();
const mount = (supervised = false) => act(async () => {
  root.render(createElement(OrdinaryAo5Attempt, { id: 'seat', project: '222', number: 1, preview: null, supervised, refresh }));
});
const start = () => act(async () => host.querySelector<HTMLButtonElement>('.competition-timer-hotzone')!.click());
const giveUp = () => host.querySelector<HTMLButtonElement>('.competition-dnf-action')!;
async function abandon() {
  await act(async () => giveUp().click());
  await act(async () => giveUp().click());
}
const retry = () => act(async () => {
  Array.from(host.querySelectorAll('button')).find(b => b.textContent === '重试提交')!.click();
});

beforeEach(() => {
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  vi.resetAllMocks();
  api.setCompetitionArenaPhase.mockResolvedValue({});
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  localStorage.clear();
});

it.each([false, true])('syncs a lost start before abandoning, including after reload (%s)', async reload => {
  api.setCompetitionArenaPhase.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'));
  await mount();
  await start();
  await abandon();
  const calls = api.setCompetitionArenaPhase.mock.calls;
  expect(calls.map(call => call[2])).toEqual(['solving', 'solving']);
  expect(refresh).not.toHaveBeenCalled();
  if (reload) {
    await act(async () => root.unmount());
    root = createRoot(host);
    await mount();
  }
  await retry();
  expect(calls.map(call => call[2])).toEqual(['solving', 'solving', 'solving', 'abandoned']);
  expect(calls[0]).toEqual(calls[1]);
  expect(calls[1]).toEqual(calls[2]);
  expect(calls[3][3]).not.toEqual(calls[2][3]);
  expect(api.completeCompetitionSelfAttempt).not.toHaveBeenCalled();
  expect(localStorage.getItem('competition-arena-time:seat:1')).toBeNull();
  expect(refresh).toHaveBeenCalledTimes(1);
});

it('disables abandonment before a supervised start and submits a real DNF while solving', async () => {
  await mount(true);
  expect(giveUp().disabled).toBe(true);
  await abandon();
  expect(api.setCompetitionArenaPhase).not.toHaveBeenCalled();
  await start();
  expect(giveUp().disabled).toBe(false);
  await abandon();
  expect(api.setCompetitionArenaPhase.mock.calls.map(call => call[2])).toEqual(['solving', 'abandoned']);
});

it('shows the translated elapsed-time rejection and keeps the pending result', async () => {
  api.completeCompetitionSelfAttempt.mockRejectedValueOnce(new Error('The result exceeds the time since the attempt was issued'));
  await mount();
  await start();
  await act(async () => host.querySelector<HTMLButtonElement>('.competition-timer-hotzone')!.click());
  expect(host.querySelector('[role=alert]')?.textContent).toContain('实际时长');
  await retry();
  expect(api.completeCompetitionSelfAttempt.mock.calls[1]).toEqual(api.completeCompetitionSelfAttempt.mock.calls[0]);
  expect(refresh).toHaveBeenCalledTimes(1);
});
