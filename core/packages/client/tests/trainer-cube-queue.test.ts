// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { AlgCase } from '@cuberoot/shared/alg';
import { applyScramble, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { caseKey } from '@/lib/trainer-case-key';
import { TimerState, useTrainerStore } from '@/lib/trainer-store';
import { useTrainerCubeQueue } from '@/app/[lang]/alg/_trainer/useTrainerCubeQueue';
import { caseTargetFacelets } from '@/app/[lang]/alg/_trainer/smartcube';

const store = useTrainerStore.getState;
const handles = new Map(['A', 'B'].map(deviceId => [deviceId, {
  status: { connected: true, deviceId }, facelets: '',
}]));
const pool = { connectedHandles: [...handles.values()], handlesRef: { current: handles } } as unknown as Parameters<typeof useTrainerCubeQueue>[0];
let root: Root;
let queue: ReturnType<typeof useTrainerCubeQueue>;
function Trainer() {
  useTrainerStore(s => s.hist);
  useTrainerStore(s => s.timerState);
  useTrainerStore(s => s.recapRoundDone);
  useTrainerStore(s => s.recapRoundAcked);
  queue = useTrainerCubeQueue(pool, {
    enabled: true, external: false, virtual: false, orientation: '', step: 'solved', calibrate() {},
  });
  return null;
}

beforeEach(async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  localStorage.clear();
  const cases = ['A', 'B'].map(name => ({
    subgroup: 'T', name, standard: "R U R' U'", algs: [], sticker: { kind: 'pll' },
  } as unknown as AlgCase));
  store().loadSession('3x3', 'pll', cases);
  store().setSelected(cases.map(caseKey));
  store().setMode('recap');
  store().setRecapOrder('seq');
  store().setShowRecapRoundEnd(true);
  useTrainerStore.setState({ timing: true, multiScramble: false, solves: [] });
  const { hist, peek } = store();
  // Identical scrambles must still count as two distinct attempts.
  const scramble = 'R U';
  useTrainerStore.setState({ currentScramble: scramble,
    hist: { list: [{ ...hist.list[hist.idx], scramble }], idx: 0 }, peek: { ...peek!, scramble } });
  for (const cube of handles.values()) cube.facelets = caseTargetFacelets(scramble)!;
  root = createRoot(document.createElement('div'));
  await act(async () => { root.render(createElement(Trainer)); });
});

afterEach(async () => {
  await act(async () => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function attempt(id: string, abandon: boolean, dismissImmediately = false) {
  expect(queue.snapshot?.activeId).toBe(id);
  const cube = handles.get(id)!;
  await act(async () => {
    cube.facelets = caseTargetFacelets('R')!;
    queue.move(id, { move: "U'", facelets: cube.facelets, timestamp: 1000 });
  });
  expect(store().timerState).toBe(TimerState.RUNNING);
  await act(async () => {
    if (abandon) {
      store().stopTimer(performance.timeOrigin + 2000, 'manual:' + id, 'DNF');
      store().setTimerState(TimerState.NOT_RUNNING);
    } else {
      cube.facelets = toFaceletString(applyScramble(3, ''));
      queue.move(id, { move: "R'", facelets: cube.facelets, timestamp: 2000 });
    }
  });
  await act(async () => {
    vi.advanceTimersByTime(0);
    if (dismissImmediately) store().dismissRecapRound();
  });
  expect(store().solves.at(-1)?.penalty).toBe(abandon ? 'DNF' : 'ok');
}

it.each([false, true])('releases both cube tickets at recap end and resumes after continue or dismissal (abandon=%s)', async abandon => {
  expect(queue.snapshot?.queue).toEqual(['B']);
  await attempt('A', !abandon);
  expect(store().recapRoundDone).toBe(false);
  await attempt('B', abandon);
  expect(store().recapRoundDone).toBe(true);
  expect(queue.snapshot?.activeId ?? null).toBeNull();
  expect(store().solves).toHaveLength(2);
  await act(async () => {
    if (abandon) store().dismissRecapRound();
    else store().continueRecapRound();
  });
  expect(queue.snapshot?.cubes.some(c => c.stage === 'running')).toBe(false);
  if (abandon) await act(async () => { store().nextScramble(); });
  expect(store().hist.list[store().hist.idx].recap?.pos).toBe(1);
  const next = queue.snapshot!.cubes.find(c => c.context?.entry === store().hist.list[store().hist.idx])!;
  await act(async () => {
    handles.get(next.id)!.facelets = next.context!.targetFacelets!;
    root.render(createElement(Trainer));
  });
  expect(queue.snapshot?.activeId).toBe(next.id);
});

it('releases the final cube if the summary is dismissed before the next render', async () => {
  await attempt('A', false);
  await attempt('B', true, true);
  expect(store().recapRoundAcked).toBe(true);
  expect(queue.snapshot?.cubes.some(c => c.stage === 'running')).toBe(false);
  await act(async () => { store().nextScramble(); });
  expect(store().hist.list[store().hist.idx].recap?.pos).toBe(1);
});
