// @vitest-environment jsdom
import { act, createElement, Fragment } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SmartCubeSessionController } from '@cuberoot/shared/smart-cube/session';
import { applyScramble, fromFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { LessonContinuity, type LessonContinuityLive } from '@/app/[lang]/timer/_shell/LessonContinuity';
import type { useBluetoothCube } from '@/lib/bluetooth';

const settings = { prefer3D: false, liveCubeView: '3d', gyroEnabled: false };
vi.mock('@/app/[lang]/timer/_lib/settings', () => ({ useSettings: () => settings }));
vi.mock('@/i18n/tr', () => ({ useLang: () => 'en' }));
vi.mock('@/app/[lang]/timer/_lib/cube', () => ({
  CubePreview: ({ event, scramble, visualization }: Record<string, string>) =>
    createElement('output', { 'data-event': event, 'data-view': visualization }, scramble),
}));
vi.mock('@/app/[lang]/timer/_components/LiveCubeState', () => ({
  default: ({ facelets, moves, mode }: { facelets: string; moves: string[]; mode: string }) =>
    createElement('output', { 'data-facelets': facelets, 'data-view': mode }, moves.join(' ')),
}));
vi.mock('@/components/BluetoothModal', () => ({ default: () => null }));
vi.mock('@/lib/bluetooth/useSmartCubeConnection', () => ({ useSmartCubeConnection: () => ({}) }));
let options: NonNullable<Parameters<typeof useBluetoothCube>[0]>;
const cube = new SmartCubeSessionController({ now: () => performance.now() });
vi.mock('@/lib/bluetooth', () => ({
  useBluetoothCube: (opts: typeof options) => {
    options = opts;
    return { status: { connected: true }, facelets: cube.getFacelets(), getFaces: () => fromFaceletString(cube.getFacelets()!) };
  },
}));

let root: Root;
let host: HTMLElement;
let state: LessonContinuityLive;
const finish = vi.fn();
function show(eventId: string, scramble: string) {
  act(() => root.render(createElement(LessonContinuity, {
    eventId, scramble, maxGapMs: 1000, maxTps: 2, onFinish: finish,
    children: live => {
      state = live;
      return createElement(Fragment, null, live.inputSelector, live.cornerSlot, live.controls);
    },
  })));
}
function click(label: string) {
  act(() => [...host.querySelectorAll('button')].find(node => node.textContent === label)!.click());
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  finish.mockClear();
  host = document.createElement('div');
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([2, 3, 4, 5, 6, 7])('keeps the %i-layer preview in sync with turns, settings and reset', order => {
  const event = String(order).repeat(3);
  const wide = order >= 6 ? '3Rw' : order >= 4 ? 'Rw' : 'R';
  const scramble = wide + ' F';
  settings.prefer3D = false;
  show(event, scramble);
  const preview = host.querySelector('output')!;
  expect(preview.dataset).toMatchObject({ event, view: '2D' });
  click("F'");
  act(() => { vi.advanceTimersByTime(300); });
  expect(state.elapsedMs).toBe(300);
  expect(preview.textContent).toBe(scramble + " F'");
  expect(applyScramble(order, preview.textContent!)).toEqual(state.run.faces);
  click('Reset attempt');
  expect(state.elapsedMs).toBe(0);
  expect(preview.textContent).toBe(scramble);
  settings.prefer3D = true;
  show(event, scramble);
  expect(preview.dataset.view).toBe('3D');
  click("F'");
  act(() => {
    vi.advanceTimersByTime(600);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: String(Math.floor(order / 2)) }));
  });
  click(wide + "'");
  expect(host.querySelector('output')).toBe(preview);
  expect(applyScramble(order, preview.textContent!)).toEqual(state.run.faces);
  expect(finish).toHaveBeenCalledWith({ moves: ["F'", wide + "'"], ms: 600, moveTimesMs: [0, 600] });
});

it('mirrors the actual smart cube before arming and scores only the verified solve', async () => {
  const device = cube.open();
  show('333', 'R U');
  click('Smart cube');
  await act(async () => { await vi.dynamicImportSettled(); });
  const preview = host.querySelector('output')!;
  expect(preview.dataset).toMatchObject({ view: '3d', facelets: cube.getFacelets() });
  expect(preview.textContent).toBe('');
  function turn(move: string, time: number) {
    const event = device.move(move, time)!;
    act(() => options.onMove?.(move, event.timestamp, event.facelets, undefined, event.clock));
    expect(preview.dataset.facelets).toBe(event.facelets);
  }
  turn('R', 100);
  turn('U', 400);
  expect(preview.textContent).toBe('R U');
  expect(state.run.trace.moves).toEqual([]);
  expect(state.scrambleSlot).toBeTruthy();
  click('Ready to time');
  expect(state.scrambleSlot).toBeUndefined();
  turn("U'", 600);
  turn("R'", 1400);
  expect(finish).toHaveBeenCalledWith({ moves: ["U'", "R'"], ms: 800, moveTimesMs: [0, 800] });
});
