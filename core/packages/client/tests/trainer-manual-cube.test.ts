// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { invertAlg } from '@cuberoot/shared/alg-transform';
import { TRAINER_CUBE_ORIENTATION, trainerPhysicalScramble, trainerStepComplete } from '@/app/[lang]/alg/_trainer/smartcube';
import { applyScramble, fromFaceletString, toFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import { SmartCubeSessionController } from '@cuberoot/shared/smart-cube/session';
import { useTrainerCube, type TrainerCubeState, type UseTrainerCubeOpts } from '@/app/[lang]/alg/_trainer/useTrainerCube';

const rig = vi.hoisted(() => ({ opts: {} as any, cube: {} as any, store: {} as any }));
vi.mock('@/lib/bluetooth', () => ({ useBluetoothCube: (opts: any) => { rig.opts = opts; return rig.cube; } }));
vi.mock('@/lib/bluetooth/fake_cube', () => ({ installFakeCube: vi.fn() }));
vi.mock('@/lib/kociemba/random_state', () => ({ solve333: vi.fn(async () => { throw Error('Unexpected anchor solve'); }) }));
vi.mock('@/lib/trainer-store', () => ({
  TimerState: { NOT_RUNNING: 0, RUNNING: 1, STOPPING: 2 },
  useTrainerStore: Object.assign((selector: any) => selector(rig.store), { getState: () => rig.store }),
}));

const facelets = (alg = '') => toFaceletString(applyScramble(3, trainerPhysicalScramble(alg) ?? ''));
const deviceMove = (token: string) => normalizeWcaScramble(`${TRAINER_CUBE_ORIENTATION} ${token}`)!;
let root: Root, host: HTMLDivElement, state: TrainerCubeState, options: UseTrainerCubeOpts;
function Harness() { state = useTrainerCube(options); return null; }
const draw = () => act(async () => { root.render(createElement(Harness)); });
const move = (token: string, alg: string, timestamp = 1000) => {
  rig.cube.facelets = facelets(alg);
  rig.opts.onMove(deviceMove(token), timestamp, rig.cube.facelets);
};

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  localStorage.clear(); localStorage.setItem('trainer:smart-cube-practice', 'manual');
  rig.store = { timerState: 0,
    startTimer: vi.fn(() => { rig.store.timerState = 1; }),
    stopTimer: vi.fn(() => { rig.store.timerState = 2; }),
    setTimerState: vi.fn((next: number) => { rig.store.timerState = next; }), nextScramble: vi.fn(),
  };
  rig.cube = { status: { connected: true, deviceId: 'test' }, facelets: facelets(), hijacked: false,
    hijackTo: vi.fn(() => true), clearHijack: vi.fn(), getFaces: () => fromFaceletString(rig.cube.facelets),
    connect: vi.fn(), disconnect: vi.fn(),
  };
  options = { enabled: true, timing: true, puzzle: '3x3', sessionSet: 'zbll', currentCase: null,
    currentKey: 'test', currentScramble: 'R U', currentAttempt: {} };
  host = document.createElement('div'); document.body.append(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('manual smart-cube training', () => {
  it.each(['manual', 'virtual'] as const)('cancels the previous timer before preparing a newly connected cube (%s)', async practice => {
    localStorage.setItem('trainer:smart-cube-practice', practice);
    rig.cube.status.connected = false;
    await draw();
    rig.store.timerState = 1;
    rig.cube.facelets = facelets('R U');
    rig.cube.status.connected = true;
    await draw();
    expect(rig.store.timerState).toBe(0);
    expect(state.armed).toBe(true);
    if (practice === 'virtual') expect(rig.cube.hijackTo).toHaveBeenCalledWith(facelets('R U'), 'solved');
    rig.store.timerState = 1;
    rig.cube.status.connected = false;
    await draw();
    expect(rig.store.timerState).toBe(0);
    expect(state.armed).toBe(false);
  });
  it.each(['manual', 'virtual'] as const)('uses the diagram grip for the physical target, raw moves and partial OLL finish (%s)', async practice => {
    const algorithm = "R U R' U R U2 R'";
    const pll = "R U R' U' R' F R2 U' R' U' R U R' F'";
    options.sessionSet = 'oll';
    options.currentScramble = `${pll} ${invertAlg(algorithm)}`;
    localStorage.setItem('trainer:smart-cube-practice', practice);
    if (practice === 'virtual') vi.useFakeTimers();
    const session = new SmartCubeSessionController({
      onChange: snapshot => { rig.cube.facelets = snapshot.facelets; },
      onMove: event => rig.opts.onMove(event.move, event.timestamp, event.facelets),
    }).open();
    await draw();
    expect(TRAINER_CUBE_ORIENTATION).toBe("z2 y'");
    expect(trainerPhysicalScramble('R U F')).toBe('F D R');
    expect(state.physicalScramble).toBe(trainerPhysicalScramble(options.currentScramble));
    expect(trainerStepComplete('oll', facelets(options.currentScramble))).toBe(false);
    if (practice === 'virtual') {
      expect(rig.cube.hijackTo).toHaveBeenCalledWith(facelets(options.currentScramble), 'oll');
      session.adoptFacelets(facelets(options.currentScramble));
      await act(async () => vi.advanceTimersByTime(500));
    } else {
      for (const token of options.currentScramble.split(' ')) {
        await act(async () => { session.move(deviceMove(token)); });
      }
      expect(state.reason).toBe('ready');
      expect(rig.store.startTimer).not.toHaveBeenCalled();
    }
    const solution = algorithm.split(' ').map(deviceMove);
    for (const [index, token] of solution.entries()) {
      await act(async () => { session.move(token, 2000 + index * 100); });
    }
    expect(rig.store.startTimer).toHaveBeenCalledTimes(1);
    expect(rig.store.stopTimer).toHaveBeenCalledTimes(1);
    expect(rig.cube.facelets).toBe(facelets(pll));
    expect(rig.cube.facelets).not.toBe(facelets());
    expect(state.moves).toEqual(solution);
  });

  it('uses timer guidance for half turns, undo, mismatch and completion, then hides it while solving', async () => {
    options.timing = false;
    options.currentScramble = 'R2 U';
    await draw();
    expect(state.scrambleHint).toEqual({ done: [], current: 'R2', pending: ['U'], complete: false });
    await act(async () => move('R', 'R'));
    expect(state.scrambleHint?.current).toBe('R2');
    await act(async () => move('R', 'R2'));
    expect(state.scrambleHint).toEqual({ done: ['R2'], current: 'U', pending: [], complete: false });
    await act(async () => move("R'", 'R'));
    expect(state.scrambleHint?.current).toBe('R2');
    await act(async () => move('F', 'R F'));
    expect(state.scrambleHint?.corrections).toEqual(["F'"]);
    await act(async () => { move("F'", 'R'); move('R', 'R2'); move('U', 'R2 U'); });
    expect(state.scrambleHint?.complete).toBe(true);
    expect(state.reason).toBe('ready');
    await act(async () => move("U'", 'R2'));
    expect(state.reason).toBe('running');
    expect(state.scrambleHint).toBeNull();
  });

  it('recognizes the reported double-ZBLL scramble through the real Bluetooth state tracker', async () => {
    options.timing = false;
    options.currentScramble = "R B2 D' L' D B2 D' B2 R' B2 F2 L U L' F2 D' B2 L";
    const session = new SmartCubeSessionController({
      onChange: snapshot => { rig.cube.facelets = snapshot.facelets; },
      onMove: event => rig.opts.onMove(event.move, event.timestamp, event.facelets),
      onSolved: timestamp => rig.opts.onSolved?.(timestamp),
    }).open();
    await draw();
    const tokens = options.currentScramble.split(' ');
    for (const token of tokens) {
      await act(async () => { session.move(deviceMove(token)); });
      await draw();
    }
    expect(state.reason).toBe('ready');
    for (const token of tokens.reverse()) {
      await act(async () => { session.move(deviceMove(token.endsWith('2') ? token : token.endsWith("'") ? token[0] : `${token}'`)); });
      await draw();
    }
    expect(rig.store.nextScramble).toHaveBeenCalledTimes(1);
  });

  it('uses the selected timer orientation, including an empty rotation', async () => {
    options.orientation = '';
    await draw();
    expect(state.physicalScramble).toBe('R U');
    const turn = (token: string, alg: string) => act(async () => {
      rig.cube.facelets = toFaceletString(applyScramble(3, alg));
      rig.opts.onMove(token, 1000, rig.cube.facelets);
    });
    await turn('R', 'R');
    await turn('U', 'R U');
    expect(state.reason).toBe('ready');
    await turn("U'", 'R');
    await turn("R'", '');
    expect(rig.store.stopTimer).toHaveBeenCalledOnce();
  });

  it('keeps guidance but leaves the clock to the external timer even on cube disconnect', async () => {
    options.externalTimerActive = true;
    await draw();
    await act(async () => { move('R', 'R'); move('U', 'R U'); });
    expect(state.reason).toBe('ready');
    rig.store.timerState = 1;
    await draw();
    await act(async () => { move("U'", 'R'); move("R'", ''); });
    expect(state.canAbandon).toBe(false);
    rig.cube.status.connected = false;
    await draw();
    expect(rig.store.timerState).toBe(1);
    expect(rig.store.startTimer).not.toHaveBeenCalled();
    expect(rig.store.stopTimer).not.toHaveBeenCalled();
    expect(rig.store.nextScramble).not.toHaveBeenCalled();
  });

  it('keeps the real solved cube, ignores scrambling, starts on the next turn and finishes once', async () => {
    localStorage.clear();
    await draw();
    expect(state.practiceMode).toBe('manual');
    expect(state.reason).toBe('scrambling');
    expect(state.armed).toBe(false);
    expect(rig.cube.hijackTo).not.toHaveBeenCalled();
    expect(state.physicalMoves).toEqual([]);
    await act(async () => { move('R', 'R'); move('U', 'R U', 1100); });
    expect(state.armed).toBe(true);
    expect(state.reason).toBe('ready');
    expect(rig.store.startTimer).not.toHaveBeenCalled();
    expect(state.physicalMoves).toEqual(['F', 'D']);
    await act(async () => { move("U'", 'R', 1300); });
    expect(rig.store.startTimer).toHaveBeenCalledTimes(1);
    expect(rig.store.startTimer).toHaveBeenCalledWith(performance.timeOrigin + 1300);
    await act(async () => { move("R'", '', 1700); rig.opts.onSolved?.(1700); rig.opts.onSolved?.(1700); });
    expect(rig.store.stopTimer).toHaveBeenCalledTimes(1);
    expect(rig.store.stopTimer).toHaveBeenCalledWith(performance.timeOrigin + 1700, 'manual:test');
    expect(state.armed).toBe(false);
    // A new draw can repeat the exact same case and scramble.
    options = { ...options, currentAttempt: {} }; await draw();
    expect(state.reason).toBe('scrambling');
    await act(async () => { move('R', 'R'); move('U', 'R U'); });
    expect(state.reason).toBe('ready');
  });

  it('does not advance on a wrong scramble or a solved state-only resync', async () => {
    options.timing = false; await draw();
    await act(async () => { move('F', 'F'); rig.opts.onSolved?.(1000); });
    expect(state.armed).toBe(false);
    expect(rig.store.nextScramble).not.toHaveBeenCalled();
    await act(async () => { move('U', 'R U'); });
    await act(async () => { move("U'", 'R'); rig.opts.onSolved?.(); });
    expect(rig.store.nextScramble).not.toHaveBeenCalled();
    await act(async () => { move("R'", ''); rig.opts.onSolved?.(1500); });
    expect(rig.store.nextScramble).toHaveBeenCalledTimes(1);
    expect(rig.store.startTimer).not.toHaveBeenCalled();
    expect(rig.store.stopTimer).not.toHaveBeenCalled();
  });

  it('preserves virtual mode and persists switching back to manual without hijacking the next target', async () => {
    localStorage.setItem('trainer:smart-cube-practice', 'virtual'); await draw();
    expect(state.practiceMode).toBe('virtual');
    expect(rig.cube.hijackTo).toHaveBeenCalledWith(facelets('R U'), 'solved');
    expect(state.scrambleHint).toBeNull();
    await act(async () => state.setPracticeMode('manual'));
    expect(localStorage.getItem('trainer:smart-cube-practice')).toBe('manual');
    expect(state.reason).toBe('scrambling');
    expect(rig.cube.clearHijack).toHaveBeenCalled();
    rig.cube.hijackTo.mockClear();
    options = { ...options, currentScramble: 'F R', currentAttempt: {} }; await draw();
    expect(rig.cube.hijackTo).not.toHaveBeenCalled();
  });

  it('does not allow mode changes during an untimed physical solve and disarms on disconnect', async () => {
    options.timing = false; await draw();
    await act(async () => { move('U', 'R U'); move("U'", 'R'); });
    await act(async () => state.setPracticeMode('virtual'));
    expect(state.practiceMode).toBe('manual');
    rig.cube.status.connected = false; await draw();
    expect(state.reason).toBe('disconnected');
    expect(state.armed).toBe(false);
    rig.cube.status.connected = true; await draw();
    expect(state.reason).toBe('scrambling');
  });

  it('does not arm or time turns recovered ahead of a device snapshot', async () => {
    await draw();
    await act(async () => {
      rig.cube.lastMoveMetadata = { futureHistory: true };
      rig.cube.facelets = facelets('R U');
      rig.opts.onMove(deviceMove('U'), 1000, rig.cube.facelets, rig.cube.lastMoveMetadata);
    });
    await draw();
    expect(state.armed).toBe(false);
    rig.cube.lastMoveMetadata = undefined;
    await draw();
    expect(state.armed).toBe(true);
    await act(async () => rig.opts.onMove(deviceMove("U'"), 1200, facelets('R'), { futureHistory: true }));
    expect(rig.store.startTimer).not.toHaveBeenCalled();
  });

  it('waits for the first device state and pauses virtual turns while a dialog is open', async () => {
    vi.useFakeTimers();
    localStorage.setItem('trainer:smart-cube-practice', 'virtual');
    rig.cube.facelets = null;
    await draw();
    expect(state.armed).toBe(false);
    expect(state.view).toBe('timer');
    rig.cube.facelets = facelets();
    await draw();
    expect(state.armed).toBe(true);
    options.enabled = false;
    await draw();
    await act(async () => { vi.advanceTimersByTime(600); move('R', 'R'); });
    expect(rig.store.startTimer).not.toHaveBeenCalled();
    expect(rig.cube.disconnect).not.toHaveBeenCalled();
    options.enabled = true;
    await draw();
    expect(state.reason).toBe('settling');
    await act(async () => vi.advanceTimersByTime(500));
    expect(state.reason).toBe('ready');
  });

  it('ignores tail turns before the next draw, even if they match the previous target', async () => {
    await draw();
    await act(async () => {
      move('U', 'R U'); move("U'", 'R'); move("R'", '');
      move('R', 'R'); move('U', 'R U'); move("U'", 'R');
    });
    expect(rig.store.startTimer).toHaveBeenCalledOnce();
    expect(rig.store.stopTimer).toHaveBeenCalledOnce();
    expect(state.armed).toBe(false);
  });

  it('revokes readiness when an authoritative state resync no longer matches the target', async () => {
    await draw();
    await act(async () => { move('U', 'R U'); });
    expect(state.reason).toBe('ready');
    rig.cube.facelets = facelets('F'); await draw();
    expect(state.armed).toBe(false);
    expect(state.reason).toBe('scrambling');
    await act(async () => move('R', 'F R'));
    expect(rig.store.startTimer).not.toHaveBeenCalled();
  });

  it.each(['manual', 'virtual'] as const)('abandons a timed running smart-cube attempt as DNF and disarms (%s)', async practice => {
    localStorage.setItem('trainer:smart-cube-practice', practice);
    if (practice === 'virtual') vi.useFakeTimers();
    await draw();
    expect(state.canAbandon).toBe(false);
    if (practice === 'virtual') {
      await act(async () => vi.advanceTimersByTime(500));
    } else {
      await act(async () => { move('R', 'R'); move('U', 'R U'); });
    }
    await act(async () => { move('F', 'R U F', 1400); });
    expect(rig.store.startTimer).toHaveBeenCalledTimes(1);
    expect(state.canAbandon).toBe(true);
    await act(async () => state.abandonAttempt());
    expect(rig.store.stopTimer).toHaveBeenCalledTimes(1);
    expect(rig.store.stopTimer).toHaveBeenCalledWith(expect.any(Number), `${practice}:test`, 'DNF');
    expect(rig.store.setTimerState).toHaveBeenCalledWith(0);
    expect(state.armed).toBe(false);
    expect(state.canAbandon).toBe(false);
    expect(state.moves).toEqual([]);
  });

  it.each(['manual', 'virtual'] as const)('skips an untimed smart-cube attempt directly to the next case (%s)', async practice => {
    options.timing = false;
    localStorage.setItem('trainer:smart-cube-practice', practice);
    if (practice === 'virtual') vi.useFakeTimers();
    await draw();
    if (practice === 'virtual') {
      await act(async () => vi.advanceTimersByTime(500));
    } else {
      await act(async () => { move('R', 'R'); move('U', 'R U'); });
    }
    expect(state.canAbandon).toBe(false);
    await act(async () => { move('F', 'R U F', 1400); });
    expect(state.canAbandon).toBe(true);
    await act(async () => state.abandonAttempt());
    expect(rig.store.stopTimer).not.toHaveBeenCalled();
    expect(rig.store.nextScramble).toHaveBeenCalledTimes(1);
    expect(state.armed).toBe(false);
    expect(state.canAbandon).toBe(false);
  });
});
