// @vitest-environment jsdom
import { act, createElement, StrictMode, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { NuqsTestingAdapter } from 'nuqs/adapters/testing';
import { parseAsString, useQueryState, useQueryStates } from 'nuqs';

// A moved module must never let the room fixtures reach a live service.
beforeEach(() => {
  vi.stubGlobal('fetch', () => { throw new Error('Unexpected network request in trainer room test'); });
});

const { cubeEnabled, navigation, copied, memoryRendered, cubeConnection } = vi.hoisted(() => ({
  cubeEnabled: vi.fn(), navigation: { search: '', pathname: '/zh/alg/3x3/pll/run' }, copied: vi.fn(),
  memoryRendered: vi.fn(), cubeConnection: { connected: false, canAbandon: false, abandonAttempt: vi.fn() },
}));
vi.mock('next/navigation', async original => ({
  ...await original<typeof import('next/navigation')>(),
  useParams: () => ({ lang: 'zh', puzzle: '3x3', set: 'pll' }),
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock('next/link', () => ({
  useLinkStatus: () => ({ pending: false }),
  default: ({ children, ...props }: { children: ReactNode; href: string }) => createElement('a', props, children),
}));
vi.mock('@cuberoot/timer-ui/practice/trainer-room-api', () => ({ createRoom: vi.fn(), getRoom: vi.fn(), claimRoomBatch: vi.fn(), nextRoundRoom: vi.fn() }));
vi.mock('@cuberoot/timer-ui/practice/trainer-scramble', async original => ({
  ...await original<typeof import('@cuberoot/timer-ui/practice/trainer-scramble')>(), cstimerStyleScramble: vi.fn(async () => null),
}));
vi.mock('@cuberoot/timer-ui/practice/useCopy', () => ({ useCopy: () => ({ copied: false, copy: copied }) }));
vi.mock('@/lib/deskpet', () => ({ petReact: vi.fn() }));
type DeviceEvent = { state: string; solveTime?: number };
const timers = vi.hoisted(() => ({
  active: false,
  bluetooth: (_event: DeviceEvent) => {},
  stackmat: (_event: DeviceEvent) => {},
}));
vi.mock('@/app/[lang]/timer/_lib/bluetooth/timer', () => ({
  useBluetoothTimer: ({ onEvent }: { onEvent: typeof timers.bluetooth }) => {
    timers.bluetooth = onEvent;
    return { status: { connected: timers.active } };
  },
}));
vi.mock('@/app/[lang]/timer/_lib/stackmat', () => ({
  useStackmat: ({ onEvent }: { onEvent: typeof timers.stackmat }) => {
    timers.stackmat = onEvent;
    return { status: { listening: timers.active } };
  },
}));
vi.mock('@cuberoot/timer-ui/practice/TrainingSettings', () => ({
  SettingsPopover: ({ children, label, triggerClassName, open, onOpenChange }: {
    children: ReactNode; label: string; triggerClassName?: string;
    open?: boolean; onOpenChange?: (open: boolean) => void;
  }) => createElement('section', null,
    createElement('button', {
      type: 'button', className: triggerClassName, 'aria-label': label,
      'aria-expanded': !!open, onClick: () => onOpenChange?.(!open),
    }), children),
}));
vi.mock('@/app/[lang]/alg/_trainer/useTrainerCube', () => ({
  useTrainerCube: ({ enabled }: { enabled: boolean }) => ({
    enabled: cubeEnabled(enabled),
    armed: false,
    cube: { status: cubeConnection },
    practiceMode: 'manual',
    setPracticeMode: vi.fn(),
    canAbandon: cubeConnection.canAbandon,
    abandonAttempt: cubeConnection.abandonAttempt,
  }),
}));
vi.mock('@cuberoot/timer-ui/practice/trainer-components', () => ({
  TimerDisplay: ({ ms }: { ms: number }) => createElement('output', { 'data-clock': true }, ms), ScrambleHeader: () => null, SolveCard: () => null,
  TrainerSummary: () => null, StatsList: () => null, HistoryList: () => null, CaseMarkBar: () => null, DoubleZbllThumb: () => null,
}));
vi.mock('@/components/CaseThumb', () => ({ CaseThumb: () => null }));
vi.mock('@/components/AlgCaseMetaModal', () => ({ default: () => null }));
vi.mock('@/components/AlgPdfButton', () => ({ default: () => null }));
vi.mock('@cuberoot/timer-ui/practice/RoomQrModal', () => ({ RoomQrModal: () => null }));
vi.mock('@cuberoot/timer-ui/practice/MemoryTrainer', () => ({ default: (props: { paused: boolean }) => {
  memoryRendered(props);
  return null;
} }));
vi.mock('@/app/[lang]/alg/_trainer/SmartCubeRow', () => ({ default: () => null }));
vi.mock('@/app/[lang]/alg/_trainer/TrainerLiveCube', () => ({ default: () => null }));
vi.mock('@cuberoot/timer-ui/practice/TrainerSplitScreen', () => ({ default: () => null }));

import TrainerRunClient from '@/app/[lang]/alg/[puzzle]/[set]/run/TrainerRunClient';
import { getSettings, updateSettings } from '@/app/[lang]/timer/_lib/settings';
import { TrainingHostProvider } from '@/lib/training-host';
import { trainingQueryKey } from '@/lib/timer-training-location';
import { TimerState, useTrainerStore } from '@/lib/trainer-store';
import * as evidence from '@/lib/training-evidence';
import { useTrainerMarks } from '@/lib/trainer-marks';
import { caseKey } from '@/lib/trainer-case-key';
import * as roomApi from '@cuberoot/timer-ui/practice/trainer-room-api';
import type { AlgCase } from '@cuberoot/shared/alg';

const cases: AlgCase[] = [{
  name: 'A', subgroup: '', setup: 'R U', standard: "U' R'", algs: [[{ alg: "U' R'" }]],
  sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' },
}];
let container: HTMLDivElement;
let root: Root;
let originalKeyboardActions: Pick<ReturnType<typeof useTrainerStore.getState>, 'getTimerReady' | 'nextScramble'>;
// The trainer reads committed invites from Next navigation alongside nuqs.
const onUrlUpdate = vi.fn(({ searchParams }: { searchParams: URLSearchParams }) => {
  navigation.search = searchParams.toString();
});
let replaceInvite: (code: string | null) => Promise<URLSearchParams>;
let replaceInviteMulti: (code: string | null, multi: string | null) => Promise<URLSearchParams>;
let changePractice: (mode: string, timing: string) => Promise<URLSearchParams>;
let changeSplit: (value: string | null) => Promise<URLSearchParams>;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.clearAllMocks();
  timers.active = false;
  cubeConnection.connected = false;
  cubeConnection.canAbandon = false;
  cubeConnection.abandonAttempt.mockReset();
  const state = useTrainerStore.getState();
  // Unmount releases the previous surface. Own a scope while seeding this
  // fixture, then let the mounted trainer take over the same warm session.
  const release = state.activateSessionScope();
  originalKeyboardActions = { getTimerReady: state.getTimerReady, nextScramble: state.nextScramble };
  localStorage.clear();
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  vi.mocked(roomApi.getRoom).mockImplementation(async code => ({ code, puzzle: '3x3', set: 'pll', order: 'seq', round: 1, total: 1, claimed: 0, done: false }));
  vi.mocked(roomApi.claimRoomBatch).mockResolvedValue({ kind: 'done', round: 1, total: 1 });
  useTrainerStore.getState().loadSession('3x3', 'pll', cases);
  useTrainerStore.getState().setSelected(cases.map(caseKey));
  useTrainerStore.getState().setMode('recap');
  useTrainerStore.getState().setTiming(true);
  useTrainerStore.getState().setMultiScramble(false);
  useTrainerStore.getState().setScrambleKind('inv');
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
  return release;
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.restoreAllMocks();
  useTrainerStore.setState(originalKeyboardActions);
  vi.unstubAllGlobals();
});

const assignment = { organizationSlug: 'cube-school', assignmentId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa' };

async function renderTrainer(surface: boolean | 'assignment' | 'lsll', invite?: string, multi = false, strict = false, inputBlocked = false) {
  const hosted = !!surface;
  const key = trainingQueryKey('room', hosted);
  const set = surface === 'lsll' ? 'lsll' : 'pll';
  const path = '/alg/3x3/' + set + '/run';
  const initial = new URLSearchParams(hosted ? { event: '333', players: '2', room: '9876', training: path } : {});
  if (invite) initial.set(key, invite);
  if (multi) initial.set(trainingQueryKey('multi', hosted), '1');
  if (surface === 'assignment') {
    initial.set('trainingOrg', assignment.organizationSlug);
    initial.set('trainingAssignment', assignment.assignmentId);
  }
  navigation.search = initial.toString();
  navigation.pathname = hosted ? '/zh/timer' : '/zh/alg/3x3/pll/run';
  window.history.replaceState({}, '', `${navigation.pathname}?${initial}`);
  function QueryControl() {
    const [, setRoom] = useQueryState(key, parseAsString);
    const [, setMulti] = useQueryState(trainingQueryKey('multi', hosted), parseAsString);
    const [, setSplit] = useQueryState(trainingQueryKey('split', hosted), parseAsString);
    const [, setPractice] = useQueryStates({ mode: parseAsString, timing: parseAsString }, {
      urlKeys: { mode: trainingQueryKey('mode', hosted), timing: trainingQueryKey('timing', hosted) },
    });
    replaceInvite = setRoom;
    replaceInviteMulti = async (code, m) => {
      await setMulti(m);
      return await setRoom(code);
    };
    changeSplit = setSplit;
    changePractice = (mode, timing) => setPractice({ mode, timing });
    return null;
  }
  const page = createElement(TrainerRunClient);
  const tree = createElement(NuqsTestingAdapter, {
    searchParams: initial, hasMemory: true, onUrlUpdate,
    children: createElement('div', null,
      createElement(QueryControl),
      hosted ? createElement(TrainingHostProvider, {
        value: { inputBlocked, path, params: { puzzle: '3x3', set }, mapHref: href => href }, children: page,
      }) : page,
    ),
  });
  await act(async () => root.render(strict ? createElement(StrictMode, null, tree) : tree));
}

it('changes hosted practice method in place without replacing the session or its selected cases', async () => {
  await renderTrainer(true);
  const before = useTrainerStore.getState();
  const selected = [...before.selected];
  const solves = before.solves;
  await act(async () => { await changePractice('memo', '0'); });
  expect(useTrainerStore.getState().mode).toBe('memo');
  expect(useTrainerStore.getState().timing).toBe(false);
  await act(async () => { await changePractice('recap', '1'); });
  expect(useTrainerStore.getState().mode).toBe('recap');
  expect(useTrainerStore.getState().timing).toBe(true);
  expect(useTrainerStore.getState().set).toBe('pll');
  expect(useTrainerStore.getState().selected).toEqual(selected);
  expect(useTrainerStore.getState().solves).toBe(solves);
});

it('creates an LSLL room from training settings and receives its first assignment', async () => {
  const items = ['A', 'B', 'C'].map(name => ({ ...cases[0], name }));
  useTrainerStore.getState().loadSession('3x3', 'lsll:zbls', items, { defaultAll: true, noAufDefault: true });
  await renderTrainer('lsll');
  vi.mocked(roomApi.createRoom).mockResolvedValueOnce({
    code: '0123', puzzle: '3x3', set: 'lsll_zbls', order: 'shuffle', round: 1, total: items.length,
  });
  vi.mocked(roomApi.claimRoomBatch).mockResolvedValueOnce({
    kind: 'cases', cases: [{ caseKey: caseKey(items[1]), index: 0 }], round: 1, total: items.length,
  });
  expect(container.querySelector('.trainer-room-row input')).not.toBeNull();
  await act(async () => container.querySelector<HTMLButtonElement>('.trainer-room-row .trainer-opts-btn')!.click());
  expect(roomApi.createRoom).toHaveBeenCalledWith('3x3', 'lsll_zbls', expect.any(String), items.map(caseKey), 0);
  expect(container.querySelector('.trainer-room-badge-code')?.textContent).toBe('0123');
  expect(useTrainerStore.getState().currentKey).toBe(caseKey(items[1]));
});

it('keeps both timing controls available in LSLL and advances only the visible cases', async () => {
  const items = ['A', 'B', 'C', 'D', 'E'].map(name => ({ ...cases[0], name }));
  useTrainerStore.getState().loadSession('3x3', 'lsll:zbls', items, { defaultAll: true, noAufDefault: true });
  await renderTrainer('lsll');
  const toggle = (en: string, zh: string) => container.querySelector<HTMLButtonElement>(
    `[role="switch"][aria-label="${en}"], [role="switch"][aria-label="${zh}"]`)!;
  const rows = () => container.querySelectorAll('.trainer-scramble-row').length;
  await act(async () => toggle('Three at once', '三条').click());
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(rows()).toBe(3);
  await act(async () => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' })); });
  expect(rows()).toBe(2);
  expect(useTrainerStore.getState().hist.idx).toBe(3);
  await act(async () => toggle('Timing', '计时').click());
  expect(useTrainerStore.getState().timing).toBe(true);
  expect(toggle('Three at once', '三条').getAttribute('aria-checked')).toBe('false');
  expect(rows()).toBe(0);
});

it('remembers untimed practice and automatically times a smart-cube connection', async () => {
  localStorage.setItem('trainer:manual-timing', 'off');
  useTrainerStore.getState().setMultiScramble(true);
  await renderTrainer(true);
  expect(useTrainerStore.getState().timing).toBe(false);
  await act(async () => { await changePractice('train', '1'); });
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(container.querySelector('[role="switch"][aria-label="Timing"], [role="switch"][aria-label="计时"]')).not.toBeNull();
  const three = container.querySelector<HTMLButtonElement>('[role="switch"][aria-label="Three at once"], [role="switch"][aria-label="三条"]')!;
  await act(async () => three.click());
  expect(useTrainerStore.getState().multiScramble).toBe(false);
  cubeConnection.connected = true;
  await act(async () => { await changePractice('recap', '0'); });
  expect(useTrainerStore.getState().timing).toBe(true);
  cubeConnection.connected = false;
  cubeConnection.canAbandon = false;
  cubeConnection.abandonAttempt.mockReset();
  await act(async () => { await changePractice('train', '1'); });
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
});

it.each(['keyboard', 'pointer'] as const)('defaults to manual %s timing and restores that choice after a cube disconnects', async input => {
  await renderTrainer(true);
  const toggle = () => container.querySelector<HTMLButtonElement>('[role="switch"][aria-label="Timing"], [role="switch"][aria-label="计时"]')!;
  expect(useTrainerStore.getState().timing).toBe(true);
  const press = (down: boolean) => input === 'keyboard'
    ? window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: 'Space', bubbles: true }))
    : document.body.dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', { bubbles: true, button: 0 }));
  await act(async () => press(true));
  await vi.waitFor(() => expect(useTrainerStore.getState().timerState).toBe(TimerState.READY));
  await act(async () => press(false));
  expect(useTrainerStore.getState().timerState).toBe(TimerState.RUNNING);
  await act(async () => press(true));
  await act(async () => press(false));
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  cubeConnection.connected = true;
  await act(async () => { await changePractice('train', '0'); });
  expect(toggle().disabled).toBe(true);
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  cubeConnection.connected = false;
  cubeConnection.canAbandon = false;
  cubeConnection.abandonAttempt.mockReset();
  await act(async () => { await changePractice('recap', '0'); });
  expect(useTrainerStore.getState().timing).toBe(true);
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  expect(toggle().disabled).toBe(false);
  await act(async () => toggle().click());
  expect(useTrainerStore.getState().timing).toBe(false);
});

it('leaves completion to split view without forcing timing on when leaving it', async () => {
  localStorage.setItem('trainer:manual-timing', 'off');
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const splitCases = [...cases, { ...cases[0], name: 'B' }];
  useTrainerStore.getState().loadSession('3x3', 'pll', splitCases);
  useTrainerStore.getState().setSelected(splitCases.map(caseKey));
  await renderTrainer(true);
  expect(useTrainerStore.getState().timing).toBe(false);
  await act(async () => { await changeSplit('1'); });
  expect(useTrainerStore.getState().timing).toBe(false);
  await act(async () => { await changeSplit(null); });
  expect(useTrainerStore.getState().timing).toBe(false);
});

it.each(['pointercancel', 'blur'])('cancels a blank-area timer press on %s and ignores other pointers', async cancelEvent => {
  await renderTrainer(true);
  expect(useTrainerStore.getState().timing).toBe(true);
  const toggle = container.querySelector<HTMLButtonElement>('[role="switch"][aria-label="Timing"], [role="switch"][aria-label="计时"]')!;
  const pointer = (type: string, id: number) => {
    const event = new MouseEvent(type, { bubbles: true, button: 0 });
    Object.defineProperty(event, 'pointerId', { value: id });
    document.body.dispatchEvent(event);
  };
  await act(async () => pointer('pointerdown', 1));
  expect(useTrainerStore.getState().timerState).toBe(TimerState.AWAITING_READY);
  await act(async () => pointer('pointerup', 2));
  expect(useTrainerStore.getState().timerState).toBe(TimerState.AWAITING_READY);
  await act(async () => cancelEvent === 'blur' ? window.dispatchEvent(new Event('blur')) : pointer(cancelEvent, 1));
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  await act(async () => pointer('pointerup', 1));
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  expect(toggle.disabled).toBe(false);
});

it('keeps keyboard timing disabled and pauses next-case shortcuts and recall while settings are open', async () => {
  cubeConnection.connected = true;
  useTrainerStore.getState().setMode('train');
  useTrainerStore.getState().setTiming(true);
  useTrainerStore.getState().setTimerState(TimerState.NOT_RUNNING);
  const ready = vi.spyOn(useTrainerStore.getState(), 'getTimerReady').mockImplementation(() => {});
  const next = vi.spyOn(useTrainerStore.getState(), 'nextScramble');
  await renderTrainer(true);
  ready.mockClear();
  next.mockClear();
  next.mockImplementation(() => {});
  const gear = container.querySelector<HTMLButtonElement>('.trainer-opts-gear')!;
  await act(async () => {
    gear.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
    gear.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
    gear.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight', bubbles: true }));
  });
  expect(ready).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
  const press = (code: 'Space' | 'ArrowRight') => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code === 'Space' ? ' ' : code, bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code, key: code === 'Space' ? ' ' : code, bubbles: true }));
  };
  await act(async () => gear.click());
  await act(async () => { press('Space'); press('ArrowRight'); });
  expect(ready).not.toHaveBeenCalled();
  expect(next).not.toHaveBeenCalled();
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);

  await act(async () => gear.click());
  await act(async () => { press('Space'); press('ArrowRight'); });
  expect(ready).not.toHaveBeenCalled();
  expect(next).toHaveBeenCalledOnce();

  await act(async () => { await changePractice('memo', '1'); });
  expect(memoryRendered.mock.lastCall?.[0].paused).toBe(false);
  await act(async () => gear.click());
  expect(memoryRendered.mock.lastCall?.[0].paused).toBe(true);
  await act(async () => gear.click());
  expect(memoryRendered.mock.lastCall?.[0].paused).toBe(false);
});

it.each(['bluetooth', 'stackmat'] as const)('records only the owning %s timer and advances once', async kind => {
  timers.active = true;
  const submit = vi.spyOn(evidence, 'submitTrainingEvidence').mockImplementation(() => {});
  await renderTrainer('assignment');
  await act(async () => { await changePractice('train', '0'); });
  const other = kind === 'bluetooth' ? 'stackmat' : 'bluetooth';
  const state = useTrainerStore.getState;
  expect(state().timing).toBe(true);
  const count = state().solves.length;
  const idx = state().hist.idx;
  await act(async () => timers[kind]({ state: 'RUNNING', solveTime: 20 }));
  expect(state().timerState).toBe(TimerState.RUNNING);
  await act(async () => {
    timers[other]({ state: 'RUNNING' });
    timers[other]({ state: 'STOPPED', solveTime: 999 });
    timers[kind]({ state: 'IDLE' });
  });
  expect(state().timerState).toBe(TimerState.NOT_RUNNING);
  expect(state().solves).toHaveLength(count);
  expect(submit).not.toHaveBeenCalled();
  await act(async () => {
    timers[kind]({ state: 'RUNNING' });
    timers[kind]({ state: 'STOPPED', solveTime: 1234 });
    timers[kind]({ state: 'STOPPED', solveTime: 1234 });
    await new Promise(resolve => setTimeout(resolve, 10));
  });
  expect(state().solves).toHaveLength(count + 1);
  expect(state().solves.at(-1)?.ms).toBe(1234);
  expect(state().hist.idx).toBe(idx + 1);
  expect(submit).toHaveBeenCalledExactlyOnceWith(assignment, expect.objectContaining({
    durationMs: 1234, payload: expect.objectContaining({ puzzle: '3x3', set: 'pll', mode: 'train' }),
  }));
});

it('submits one homework attempt per cube finish even when a queue advances before rendering', async () => {
  const submit = vi.spyOn(evidence, 'submitTrainingEvidence').mockImplementation(() => {});
  cubeConnection.connected = true;
  await renderTrainer('assignment', undefined, false, true);
  await act(async () => { await changePractice('train', '1'); });
  const state = useTrainerStore.getState;
  await act(async () => {
    // Both the single cube and queue report a stop immediately followed by idle.
    for (const [clock, penalty] of [['manual:cube-a', 'ok'], ['virtual:cube-b', 'DNF']] as const) {
      state().startTimer(1000);
      state().stopTimer(1420, clock, penalty);
      state().setTimerState(TimerState.NOT_RUNNING);
    }
  });
  expect(submit).toHaveBeenCalledTimes(2);
  const drafts = submit.mock.calls.map(([, draft]) => draft);
  expect(drafts.map(draft => draft.metrics.success)).toEqual([true, false]);
  expect(drafts[0].sourceEventId).not.toBe(drafts[1].sourceEventId);
  await act(async () => state().clearSolves());
  expect(submit).toHaveBeenCalledTimes(2);
});

it('submits one homework attempt when rapid Space taps start and finish before the next render', async () => {
  const submit = vi.spyOn(evidence, 'submitTrainingEvidence').mockImplementation(() => {});
  const original = getSettings().holdMs;
  try {
    updateSettings({ holdMs: 0 });
    await renderTrainer('assignment');
    await act(async () => {
      for (const type of ['keydown', 'keyup', 'keydown', 'keyup']) {
        window.dispatchEvent(new KeyboardEvent(type, { code: 'Space' }));
      }
    });
    expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
    expect(submit).toHaveBeenCalledExactlyOnceWith(assignment, expect.objectContaining({
      source: 'alg-trainer', activity: 'algorithm_attempt',
    }));
  } finally {
    updateSettings({ holdMs: original });
  }
});

it('updates only the live digits across animation frames and cancels the clock at stop', async () => {
  await renderTrainer(true);
  const callbacks = new Map<number, FrameRequestCallback>();
  let id = 0;
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => { callbacks.set(++id, cb); return id; });
  vi.stubGlobal('cancelAnimationFrame', (key: number) => callbacks.delete(key));
  const date = vi.spyOn(Date, 'now').mockReturnValue(5000);
  await act(async () => useTrainerStore.getState().startTimer(4600));
  const clock = () => container.querySelector('[data-clock]')?.textContent;
  expect(clock()).toBe('400');
  cubeEnabled.mockClear();
  for (let i = 1; i <= 60; i++) {
    date.mockReturnValue(5000 + 16 * i);
    const frames = [...callbacks.values()];
    callbacks.clear();
    await act(async () => frames.forEach(callback => callback(i * 16)));
  }
  expect(clock()).toBe('1360');
  expect(cubeEnabled).not.toHaveBeenCalled();
  await act(async () => useTrainerStore.getState().setTimerState(TimerState.NOT_RUNNING));
  expect(callbacks.size).toBe(0);
});

it('leaves browser shortcuts alone during practice, holds and timing', async () => {
  const original = getSettings().holdMs;
  const key = (code: string, modifier = '', type = 'keydown') => {
    const event = new KeyboardEvent(type, { code, cancelable: true, [modifier]: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(!modifier);
  };
  const state = () => useTrainerStore.getState().timerState;
  try {
    updateSettings({ holdMs: 0 });
    await renderTrainer(true);
    const marks = useTrainerMarks.getState().marks;
    const hist = useTrainerStore.getState().hist;
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
      await act(async () => {
        for (const code of ['Digit1', 'Digit2', 'ArrowLeft', 'ArrowRight', 'Space']) key(code, modifier);
        key('Space', modifier, 'keyup');
      });
      expect(state()).toBe(TimerState.NOT_RUNNING);
      expect(useTrainerMarks.getState().marks).toBe(marks);
      expect(useTrainerStore.getState().hist).toBe(hist);
    }
    await act(async () => { key('Space'); key('Space', 'metaKey', 'keyup'); });
    expect(state()).toBe(TimerState.NOT_RUNNING);
    const tap = (modifier = '') => act(async () => { key('Space', modifier); key('Space', modifier, 'keyup'); });
    await tap();
    for (const modifier of ['ctrlKey', 'metaKey', 'altKey']) {
      await tap(modifier);
      expect(state()).toBe(TimerState.RUNNING);
    }
    await tap();
    expect(state()).toBe(TimerState.NOT_RUNNING);
  } finally {
    updateSettings({ holdMs: original });
  }
});

it.each([0, 500])('releases a %d ms Space hold when the toolbar takes input', async holdMs => {
  const original = getSettings().holdMs;
  const dispatch = (type: string) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', key: ' ' }));
  const state = () => useTrainerStore.getState().timerState;
  try {
    updateSettings({ holdMs });
    await renderTrainer(true);
    await act(async () => { dispatch('keydown'); });
    expect(state()).toBe(holdMs === 0 ? TimerState.READY : TimerState.AWAITING_READY);
    await renderTrainer(true, undefined, false, false, true);
    await act(async () => { dispatch('keyup'); });
    await renderTrainer(true);
    expect(state()).toBe(TimerState.NOT_RUNNING);

    // Down and up can arrive before React has rendered READY or STOPPING.
    const tap = () => act(async () => { dispatch('keydown'); dispatch('keyup'); });
    await tap();
    if (holdMs === 0) {
      expect(state()).toBe(TimerState.RUNNING);
      await tap();
    }
    expect(state()).toBe(TimerState.NOT_RUNNING);
  } finally {
    updateSettings({ holdMs: original });
  }
});

it('gates cube, key and touch input behind a hosted toolbar menu without discarding the session', async () => {
  await renderTrainer(true, undefined, false, false, true);
  const ready = vi.spyOn(useTrainerStore.getState(), 'getTimerReady');
  const { currentKey, hist } = useTrainerStore.getState();
  expect(cubeEnabled).toHaveBeenLastCalledWith(false);
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
    const stage = container.querySelector('.trainer-stage')!;
    stage.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    stage.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
  });
  expect(ready).not.toHaveBeenCalled();
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  await renderTrainer(true);
  expect(cubeEnabled).toHaveBeenLastCalledWith(true);
  expect(useTrainerStore.getState().currentKey).toBe(currentKey);
  expect(useTrainerStore.getState().hist).toBe(hist);
});

it('ignores keyboard and pointer timer input during connected-cube practice', async () => {
  cubeConnection.connected = true;
  await renderTrainer(true);
  const ready = vi.spyOn(useTrainerStore.getState(), 'getTimerReady');
  const start = vi.spyOn(useTrainerStore.getState(), 'startTimer');
  const stop = vi.spyOn(useTrainerStore.getState(), 'stopTimer');
  const press = () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ', bubbles: true }));
    for (const target of [document.body, container.querySelector('.trainer-stage')!]) {
      target.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
      target.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, button: 0 }));
    }
  };
  await act(async () => press());
  expect(useTrainerStore.getState().timerState).toBe(TimerState.NOT_RUNNING);
  await act(async () => useTrainerStore.getState().setTimerState(TimerState.RUNNING));
  await act(async () => press());
  expect(useTrainerStore.getState().timerState).toBe(TimerState.RUNNING);
  expect(ready).not.toHaveBeenCalled();
  expect(start).not.toHaveBeenCalled();
  expect(stop).not.toHaveBeenCalled();
});

it('shows an abandon button and handles Esc/ArrowRight during an active smart-cube attempt', async () => {
  cubeConnection.connected = true;
  cubeConnection.canAbandon = true;
  await renderTrainer(true);
  const abandonBtn = container.querySelector<HTMLButtonElement>('.trainer-abandon-btn');
  expect(abandonBtn).not.toBeNull();
  await act(async () => abandonBtn!.click());
  expect(cubeConnection.abandonAttempt).toHaveBeenCalledTimes(1);
  await act(async () => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', key: 'ArrowRight', bubbles: true }));
  });
  expect(cubeConnection.abandonAttempt).toHaveBeenCalledTimes(3);
});

it('keeps a three-at-once room untimed without allowing a memory request to replace the room mode', async () => {
  await renderTrainer(true, '0123', true);
  await act(async () => { await changePractice('memo', '1'); });
  expect(useTrainerStore.getState().mode).toBe('recap');
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(useTrainerStore.getState().room?.code).toBe('0123');
});

it('retains hosted settings for an empty selection so formula recall remains reachable', async () => {
  useTrainerStore.getState().setSelected([]);
  await renderTrainer(true);
  const gear = container.querySelector<HTMLButtonElement>('.trainer-opts-gear');
  expect(gear).not.toBeNull();
  await act(async () => { await changePractice('memo', '1'); });
  expect(memoryRendered).toHaveBeenCalled();
  expect(container.querySelector('.trainer-opts-gear')).not.toBeNull();
});

it.each([false, true])('joins a four-digit code from the actual input, copies an invite and leaves/rejoins (hosted=%s)', async hosted => {
  await renderTrainer(hosted);
  const input = container.querySelector<HTMLInputElement>('input.trainer-coop-code')!;
  expect(input).not.toBeNull();
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '0-123');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await vi.waitFor(() => expect(roomApi.getRoom).toHaveBeenCalledWith('0123'));
  expect(roomApi.getRoom).toHaveBeenCalledOnce();
  expect(useTrainerStore.getState().room?.code).toBe('0123');
  await vi.waitFor(() => expect(onUrlUpdate).toHaveBeenCalled());
  expect(onUrlUpdate.mock.lastCall![0].searchParams.get(trainingQueryKey('room', hosted))).toBe('0123');
  if (hosted) expect(onUrlUpdate.mock.lastCall![0].searchParams.get('room')).toBe('9876');
  await act(async () => container.querySelector<HTMLButtonElement>('.trainer-room-badge')!.click());
  const copiedUrl = new URL(copied.mock.lastCall![0]);
  expect(copiedUrl.searchParams.get(hosted ? 'trainingRoom' : 'room')).toBe('0123');
  if (hosted) expect(copiedUrl.searchParams.get('room')).toBe('9876');
  const leave = container.querySelector<HTMLButtonElement>('.trainer-room-row .is-ghost')!;
  await act(async () => leave.click());
  expect(useTrainerStore.getState().room).toBeNull();
  await act(async () => { await replaceInvite('0123'); });
  expect(useTrainerStore.getState().room?.code).toBe('0123');
  expect(roomApi.getRoom).toHaveBeenCalledTimes(2);
});

it.each([false, true])('automatically joins each invite when the room changes on the same training page (hosted=%s)', async hosted => {
  await renderTrainer(hosted, '0123', true);
  expect(useTrainerStore.getState().room?.code).toBe('0123');
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(useTrainerStore.getState().multiScramble).toBe(true);
  await act(async () => {
    useTrainerStore.getState().setTiming(true);
    useTrainerStore.getState().setMultiScramble(false);
  });
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(useTrainerStore.getState().multiScramble).toBe(false);
  await act(async () => { await replaceInvite('4567'); });
  expect(roomApi.getRoom).toHaveBeenLastCalledWith('4567');
  expect(useTrainerStore.getState().room?.code).toBe('4567');
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(useTrainerStore.getState().multiScramble).toBe(true);
  expect(roomApi.getRoom).toHaveBeenCalledTimes(2);
});

it.each([false, true])('shows an invalid invitation error instead of waiting when no cases are selected (hosted=%s)', async hosted => {
  useTrainerStore.getState().setSelected([]);
  await renderTrainer(hosted, '12345');
  expect(roomApi.getRoom).not.toHaveBeenCalled();
  expect(useTrainerStore.getState().roomError).toBe('invalid code');
  expect(container.textContent).toContain('invalid code');
  expect(container.textContent).not.toMatch(/Joining room|正在加入房间/);
});

it.each([false, true])('retries a warm-session invitation after the StrictMode effect cleanup (hosted=%s)', async hosted => {
  useTrainerStore.getState().setSelected([]);
  await renderTrainer(hosted, '0123', true, true);
  expect(roomApi.getRoom).toHaveBeenCalledTimes(2);
  expect(roomApi.claimRoomBatch).toHaveBeenCalledOnce();
  expect(useTrainerStore.getState().room?.code).toBe('0123');
  expect(useTrainerStore.getState().timing).toBe(false);
  expect(useTrainerStore.getState().multiScramble).toBe(true);
  expect(container.textContent).not.toMatch(/Joining room|正在加入房间/);
});

it('keeps the shared room and split settings visible in double practice', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  await renderTrainer(true);
  await act(async () => { useTrainerStore.setState({ doubleZbll: true }); });
  expect(container.querySelector('.trainer-room-row')).not.toBeNull();
  expect(container.querySelector('input.trainer-coop-code')).not.toBeNull();
  expect(container.querySelector('.trainer-split-setting')).not.toBeNull();
  await act(async () => { useTrainerStore.setState({ doubleZbll: false }); });
});

it('keeps randomPair=1 in train mode across Split View toggles and offers rooms in single view', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const f2lCases: AlgCase[] = [
    { name: 'F2L 1', subgroup: '', setup: 'R U', standard: "U' R'", algs: [[{ alg: "U' R'" }]], sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' } },
    { name: 'F2L 2', subgroup: '', setup: 'L U', standard: "U' L'", algs: [[{ alg: "U' L'" }]], sticker: { kind: 'face', us: '', ub: '', uf: '', ul: '', ur: '' } },
  ];
  const initRelease = useTrainerStore.getState().activateSessionScope();
  useTrainerStore.getState().loadSession('3x3', 'f2l', f2lCases);
  useTrainerStore.getState().setSelected([caseKey(f2lCases[0]!)]);
  initRelease();

  const initial = new URLSearchParams({
    event: '333',
    training: '/alg/3x3/f2l/run',
    [trainingQueryKey('mode', true)]: 'train',
    [trainingQueryKey('randomPair', true)]: '1',
  });
  navigation.search = initial.toString();
  navigation.pathname = '/zh/timer';
  window.history.replaceState({}, '', `${navigation.pathname}?${initial}`);
  let setSplitParam!: (v: string | null) => Promise<URLSearchParams>;
  function SplitControl() {
    const [, setSplit] = useQueryState(trainingQueryKey('split', true), parseAsString);
    setSplitParam = setSplit;
    return null;
  }
  try {
    await act(async () => {
      root.render(createElement(NuqsTestingAdapter, {
        searchParams: initial,
        hasMemory: true,
        onUrlUpdate,
        children: createElement('div', null,
          createElement(SplitControl),
          createElement(TrainingHostProvider, {
            value: { path: '/alg/3x3/f2l/run', params: { puzzle: '3x3', set: 'f2l' }, mapHref: href => href },
            children: createElement(TrainerRunClient),
          }),
        ),
      }));
    });

    expect(useTrainerStore.getState().set).toBe('f2l');
    expect(useTrainerStore.getState().randomPairKeys).toEqual(f2lCases.map(caseKey));

    // Opening settings must not force a random session into recap.
    expect(useTrainerStore.getState().mode).toBe('train');
    expect(container.querySelector('.trainer-room-row')).not.toBeNull();

    // Toggling Split View ON then OFF must restore mode='train' (never corrupting to 'recap').
    await act(async () => { await setSplitParam('1'); });
    await act(async () => { await setSplitParam(null); });
    expect(useTrainerStore.getState().mode).toBe('train');
    expect(useTrainerStore.getState().randomPairKeys).toEqual(f2lCases.map(caseKey));

    vi.mocked(roomApi.createRoom).mockResolvedValueOnce({
      code: '0123', puzzle: '3x3', set: 'f2l', order: 'shuffle', round: 1, total: 2,
    });
    await act(async () => container.querySelector<HTMLButtonElement>('.trainer-room-row .trainer-opts-btn')!.click());
    expect(roomApi.createRoom).toHaveBeenCalledWith('3x3', 'f2l', 'shuffle', f2lCases.map(caseKey), 0);
    await act(async () => container.querySelector<HTMLButtonElement>('.trainer-room-row .is-ghost')!.click());
    expect(useTrainerStore.getState().mode).toBe('train');
    expect(useTrainerStore.getState().randomPairKeys).toEqual(f2lCases.map(caseKey));
    expect(useTrainerStore.getState().selected).toEqual([caseKey(f2lCases[0])]);
  } finally {
    // Restore the shared pll session while a scope is active so subsequent tests stay warm.
    await act(async () => root.render(null));
    const release = useTrainerStore.getState().activateSessionScope();
    useTrainerStore.getState().loadSession('3x3', 'pll', cases);
    useTrainerStore.getState().setSelected(cases.map(caseKey));
    release();
  }
});

it('clears manualTiming when a ?multi=1 invite arrives in-place so timing does not flip back on', async () => {
  await renderTrainer(true);
  expect(useTrainerStore.getState().timing).toBe(true);

  // Now apply a ?room=0123&multi=1 invite in-place on the SAME mounted instance.
  await act(async () => { await replaceInviteMulti('0123', '1'); });
  await vi.waitFor(() => expect(useTrainerStore.getState().room?.code).toBe('0123'));
  expect(useTrainerStore.getState().multiScramble).toBe(true);
  expect(useTrainerStore.getState().timing).toBe(false);
});
