import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';
import { describe, expect, it, vi } from 'vitest';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { SmartCubeSoloTimerController, type SmartCubeSoloTimerControllerOptions } from '@cuberoot/shared/smart-cube/solo-timer';
import { SmartCubeAttemptProducer } from '@cuberoot/shared/timer/smart-cube-attempt';
import { shouldAutoRecap } from '@cuberoot/shared/timer/reconstruct/recap';
import {
  initialTimerMachineState, timerCanHandleAttemptPress, timerSmartCubeStartsAttemptOnTurn, timerSmartCubeAttemptScramble, timerSmartCubeTrainingOrientation,
  timerSupportsStageSplits, transitionTimer, type Solve, type TimerMachineAction,
} from '@cuberoot/shared/timer';

const source = ts.createSourceFile('SoloView.tsx', readFileSync(
  new URL('../app/[lang]/timer/_shell/SoloView.tsx', import.meta.url), 'utf8',
), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

// Execute the Web adapter's own callbacks: producer-only tests cannot catch a
// host resetting the recording immediately after useTimer invokes onStart.
function callback(find: (node: ts.Node) => ts.Node | undefined, context: Record<string, unknown>, file = source) {
  let match: ts.Node | undefined;
  const visit = (node: ts.Node) => {
    match ??= find(node);
    if (!match) ts.forEachChild(node, visit);
  };
  visit(file);
  if (!match) throw new Error('Web timer recording callback not found');
  const { outputText } = ts.transpileModule(`(${match.getText(file)})`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  });
  return runInNewContext(outputText, context) as (...args: unknown[]) => unknown;
}

function declaration(name: string) {
  return (node: ts.Node) => ts.isVariableDeclaration(node) && node.name.getText(source) === name
    ? node.initializer : undefined;
}

function hookOption(hook: string, property: string) {
  return (node: ts.Node) => {
    if (!ts.isCallExpression(node) || node.expression.getText(source) !== hook) return;
    const options = node.arguments[0];
    if (options && ts.isObjectLiteralExpression(options)) {
      const option = options.properties.find(prop => prop.name?.getText(source) === property);
      if (option && ts.isPropertyAssignment(option)) return option.initializer;
    }
  };
}

describe('Web solo attempt recording lifecycle', () => {
  it('drops recorded moves and the live preview on cancellation and rejects late moves', () => {
    const producer = new SmartCubeAttemptProducer();
    const clearLiveSolve = vi.fn();
    const cancel = callback(node => ts.isCallExpression(node)
      && node.expression.getText(source) === 'useTimer' ? node.arguments[5] : undefined,
    { smartCubeAttemptProducerRef: { current: producer }, clearLiveSolve });
    producer.begin(100);
    expect(producer.recordMove('R', 150)).toBe(true);
    expect(producer.snapshotMoves()).toHaveLength(1);
    cancel();
    expect(producer.snapshotMoves()).toEqual([]);
    expect(producer.getLiveMetrics()).toBeNull();
    expect(producer.recordMove('U', 200)).toBe(false);
    expect(clearLiveSolve).toHaveBeenCalledOnce();
  });

  it.each(['smart cube', 'external timer', 'multi cube'])('preserves recording and replay eligibility after %s starts', (mode) => {
    const producer = new SmartCubeAttemptProducer();
    const ref = <T>(current: T) => ({ current });
    const entry = { scramble: 'R U', wca: null, scrambleSource: null, caseId: 'fixture' };
    const clearLiveSolve = vi.fn();
    const liveCompletionRef = ref<unknown>(null);
    const context: Record<string, unknown> = {
      syncedCameraAttempt: ref(false),
      performance: { now: () => 1_000 },
      competitionRef: ref({ enabled: false }),
      multiEnabledRef: ref(mode === 'multi cube'),
      multiTrainingRef: ref({ active: () => ({ context: { entry } }) }),
      trainingTimingModeRef: ref(() => undefined),
      scrambleHistRef: ref({ list: [mode === 'multi cube' ? { ...entry, scramble: 'F U', caseId: 'other-cube' } : entry], idx: 0 }),
      scrambleAtStartRef: ref(''),
      wcaAtStartRef: ref(null),
      scrambleSourceAtStartRef: ref(null),
      caseIdAtStartRef: ref(null),
      eventAtStartRef: ref('333'),
      simulationAttempt: ref(false),
      simulationFile: undefined,
      cameraOpen: false,
      attemptStartedAtRef: ref(0),
      liveCompletionRef,
      attemptSplitRecorder: { begin: vi.fn() },
      event: '333',
      isPllChain: false,
      supportsSmartCube: true,
      settings: { bldMemo: false, multiStage: false },
      getSettings: () => ({ preScrT: 'z2' }),
      timerSmartCubeAttemptScramble,
      bluetoothCubeRef: ref({ status: { connected: true, brand: 'gan-v4', deviceName: 'GAN16ui' } }),
      smartCubeAttemptProducerRef: ref(producer),
      clearLiveSolve,
      phaseSnapshotRef: ref('ready'),
      startingFromCubeMoveRef: ref(false),
      cubeStartedRef: ref(false),
      gyroStartRef: ref(0),
      timer: { phase: 'running' },
    };
    const onStart = callback(node => ts.isCallExpression(node)
      && node.expression.getText(source) === 'useTimer' ? node.arguments[1] : undefined, context);
    context.timerHandleRef = ref({ startFromCube: (timestamp: number) => {
      onStart(timestamp); // useTimer dispatch runs onStart synchronously.
      return true;
    } });
    const startFromCube = callback(node => ts.isPropertyAssignment(node)
      && node.name.getText(source) === 'startFromCube' ? node.initializer : undefined, context);
    const runningEffect = callback(node => ts.isCallExpression(node)
      && node.expression.getText(source) === 'useEffect'
      && node.arguments[0]?.getText(source).includes('cubeStartedRef.current = false')
      ? node.arguments[0] : undefined, context);

    for (const startedAt of [1_000, 2_000]) {
      liveCompletionRef.current = { context: 'previous-session', solve: { id: 'previous-solve' } };
      if (mode !== 'external timer') expect(startFromCube(startedAt)).toBe(true);
      else onStart(startedAt);
      expect(liveCompletionRef.current).toBeNull();
      // A move can arrive before the running-phase effect has flushed.
      expect(producer.recordMove('R', startedAt)).toBe(true);
      runningEffect();
      expect(producer.recordMove('U', startedAt + 125)).toBe(true);
      const recording = producer.finish();
      expect(recording.moves).toEqual([{ m: 'R', ts: 0 }, { m: 'U', ts: 125 }]);
      expect(recording.device).toEqual({ model: 'gan-v4', name: 'GAN16ui' });
      expect((context.scrambleAtStartRef as { current: string }).current).toBe(timerSmartCubeAttemptScramble('333', entry.scramble, 'z2'));
      expect((context.caseIdAtStartRef as { current: string }).current).toBe('fixture');
      expect(shouldAutoRecap(recording, { autoRecap: true })).toBe(true);
      expect(shouldAutoRecap(recording, { autoRecap: false })).toBe(false);
    }
    expect(clearLiveSolve).toHaveBeenCalledTimes(2);
  });

  function connectedHost(event: 'pll' | '333bld' | '333ni') {
    const ref = <T>(current: T) => ({ current });
    const producer = new SmartCubeAttemptProducer();
    const phaseSnapshotRef = ref('idle');
    const scrambleAtStartRef = ref('');
    const quat = { w: 1, x: 0, y: 0, z: 0 };
    const entry = { scramble: 'R', wca: null, scrambleSource: null, caseId: 'fixture' };
    let machine = initialTimerMachineState();
    let byEvent: Record<string, Solve[]> = {};
    const dispatch = (action: TimerMachineAction) => {
      const transition = transitionTimer(machine, action, { inspectionSec: 0 });
      machine = transition.state;
      phaseSnapshotRef.current = machine.phase;
      if (transition.effects.includes('run-started')) onStart(machine.startedAtMs, machine.cubeStart);
      if (transition.solve) recordSolve(transition.solve);
    };
    const timer = {
      cancelArm: vi.fn(() => dispatch({ type: 'cancel-arm' })),
      startNow: vi.fn((elapsedMs = 0) => dispatch({ type: 'start-now', nowMs: 1_000, elapsedMs })),
      stopExternal: vi.fn((timeMs: number, inspectionMs?: number) => dispatch({ type: 'stop-external', timeMs, inspectionMs })),
      reset: vi.fn(() => dispatch({ type: 'reset' })),
      onPressDown: () => dispatch({ type: 'press-down', nowMs: 600 }),
      onPressUp: () => dispatch({ type: 'press-up', nowMs: 1_000 }),
      stopFromCube: vi.fn((atMs: number) => {
        dispatch({ type: 'stop-from-cube', nowMs: atMs });
        return machine.phase === 'stopped';
      }),
    };
    const anyModalOpenRef = ref(false);
    const prefs = { preScrT: 'z2', timingEnabled: true, manualInput: false };
    const context: Record<string, unknown> = {
      syncedCameraAttempt: ref(false),
      anyModalOpenRef,
      timingOn: () => prefs.timingEnabled, assessmentRef: ref(undefined),
      timer, phaseSnapshotRef, scrambleAtStartRef,
      event, manualEntryOnly: false, isPllChain: false, supportsSmartCube: true, ordinaryLessonActive: false, lesson: undefined,
      cubeStartedRef: ref(false), trainingTimingModeRef: ref(() => undefined), timerSmartCubeStartsAttemptOnTurn,
      timerCanHandleAttemptPress, warmupSound: vi.fn(),
      attemptCanStartRef: ref(true), layoutEditingRef: ref(false), multiEnabledRef: ref(false),
      externalTimerActiveRef: ref(event === 'pll'), externalTimerOwnerRef: ref(null),
      scrambleHistRef: ref({ list: [entry], idx: 0 }),
      wcaAtStartRef: ref(null), scrambleSourceAtStartRef: ref(null), caseIdAtStartRef: ref(null),
      eventAtStartRef: ref(event), simulationAttempt: ref(false), simulationFile: undefined, cameraOpen: false,
      attemptStartedAtRef: ref(0), gyroStartRef: ref(0), liveCompletionRef: ref(null),
      settings: { bldMemo: false, multiStage: true, recordGyro: true, autoRecap: false },
      getSettings: () => prefs,
      timerSmartCubeAttemptScramble, timerSmartCubeTrainingOrientation, timerSupportsStageSplits,
      bluetoothCubeRef: ref({ status: { connected: true, brand: 'gan-v4', deviceName: 'GAN16ui' } }),
      scrambleGyroRef: ref(quat), gyroQuatRef: ref(quat), bluetoothSubscribersRef: ref(new Set()),
      smartCubeAttemptProducerRef: ref(producer), clearLiveSolve: vi.fn(), publishLiveSolve: vi.fn(),
      setScrambleGuidance: vi.fn(), timerHandleRef: ref(timer),
      attemptSplitRecorder: { begin: vi.fn(), observeMoves: vi.fn(), finish: () => ({}) },
      makeSolve: (fields: object) => ({ id: 'external-solve', ...fields }),
      stopCameraCapture: vi.fn(), reconstructionAnalyzer: { handoff: vi.fn() }, getActiveSessionId: () => 'session',
      byEventRef: ref(byEvent), bestSingle: () => null, bestAverageOfN: () => null, markOnCommit: vi.fn(),
      setByEvent: (update: (previous: typeof byEvent) => typeof byEvent) => { byEvent = update(byEvent); },
      trackFeatureUse: vi.fn(), submitTimerTrainingEvidence: vi.fn(), trainingDestinationRef: ref(null),
      abortingSmartCubeRef: ref(false), shouldAutoRecap, autoRecapDismissGestureRef: ref({ reset: vi.fn() }),
      autoRecapInputBlockedRef: ref(false), setRecapId: vi.fn(), nextScramble: vi.fn(),
    };
    const onStart = callback(node => ts.isCallExpression(node) && node.expression.getText(source) === 'useTimer'
      ? node.arguments[1] : undefined, context);
    const solveHandler = (name: string) => callback(node => {
      const initializer = declaration(name)(node);
      return initializer && ts.isCallExpression(initializer) ? initializer.arguments[0] : undefined;
    }, context);
    context.appendPracticeSolve = solveHandler('appendPracticeSolve');
    const recordSolve = solveHandler('recordSolve');
    const options = callback(node => {
      const initializer = declaration('smartCubeTimerOptions')(node);
      return initializer && ts.isCallExpression(initializer) ? initializer.arguments[0] : undefined;
    }, context)() as SmartCubeSoloTimerControllerOptions;
    const cube = new SmartCubeSoloTimerController(options);
    cube.setConnected(true);
    cube.setContext({ event, id: 1, scramble: entry.scramble,
      targetFacelets: smartCubeTargetFacelets(entry.scramble, timerSmartCubeTrainingOrientation(event, prefs.preScrT)) });
    context.smartCubeSoloController = cube;
    for (const name of ['claimExternalAttempt', 'setExternalCubeRunning', 'cancelExternalAttempt', 'stopExternalAttempt']) {
      context[name] = callback(declaration(name), context);
    }
    return { context, dispatch, cube, timer, producer, anyModalOpenRef, prefs, options, scrambleAtStartRef,
      get machine() { return machine; }, get byEvent() { return byEvent; } };
  }

  it.each(['333bld', '333ni'] as const)('accepts the web manual press for connected %s and records until solved', event => {
    const host = connectedHost(event);
    const { context, cube, dispatch } = host;
    const pressHandler = (name: string) => callback(node => {
      const initializer = declaration(name)(node);
      return initializer && ts.isCallExpression(initializer) ? initializer.arguments[0] : undefined;
    }, context);
    context.smartCubeInputBlocked = pressHandler('smartCubeInputBlocked');
    const down = pressHandler('onPressDown');
    const up = pressHandler('onPressUp');
    expect(down(true)).toBe(true);
    dispatch({ type: 'hold-ready' });
    expect(cube.move({ move: 'R', timestamp: 925, facelets: smartCubeTargetFacelets('R') }).started).toBe(false);
    expect(host.machine.phase).toBe('ready');
    expect(up()).toBe(true);
    expect(host.machine.phase).toBe('running');
    expect(down()).toBe(false);
    expect(host.producer.getLiveMetrics()).toBeNull();
    expect(cube.move({ move: "R'", timestamp: 1_750, facelets: smartCubeTargetFacelets('') }).recorded).toBe(true);
    expect(host.producer.getLiveMetrics()).toEqual({ count: 1, tps: 0 });
    expect(cube.solved(1_750)).toBe(true);
    expect(host.producer.getLiveMetrics()).toBeNull();
    expect(host.byEvent[event]).toMatchObject([{ timeMs: 750, moves: [{ m: "R'", ts: 750 }] }]);
  });

  it.each(['Bluetooth', 'Stackmat'])('saves the exact %s result with the cube recording and start orientation', (input) => {
    const host = connectedHost('pll');
    const { context, dispatch, cube, timer, anyModalOpenRef, prefs, options, scrambleAtStartRef } = host;
    const start = callback(hookOption('useTimerDeviceInput', 'onStart'), context);
    const externalStop = context.stopExternalAttempt as (kind: string, ms: number, inspection?: number) => void;
    dispatch({ type: 'arm-from-cube', nowMs: 900 });
    const run = () => input === 'Bluetooth' ? start('bluetooth', 20) : start('stackmat', 0);
    const stop = (ms: number) => input === 'Bluetooth' ? externalStop('bluetooth', ms, 300) : externalStop('stackmat', ms);
    for (const mode of ['covered', 'disabled', 'manual']) {
      anyModalOpenRef.current = mode === 'covered';
      prefs.timingEnabled = mode !== 'disabled';
      prefs.manualInput = mode === 'manual';
      run();
      stop(0);
      expect(timer.startNow).not.toHaveBeenCalled();
      expect(timer.cancelArm).not.toHaveBeenCalled();
      expect(host.byEvent).toEqual({});
      if (mode !== 'disabled') expect(options.isInputBlocked?.()).toBe(true);
    }
    prefs.manualInput = false;
    run();
    expect(timer.cancelArm).toHaveBeenCalledOnce();
    expect(scrambleAtStartRef.current).toBe('L');
    expect(cube.move({ facelets: smartCubeTargetFacelets(''), move: "L'", timestamp: 1_150 }).recorded).toBe(true);
    expect(cube.solved(1_150)).toBe(false);
    expect(timer.stopFromCube).not.toHaveBeenCalled();
    expect(host.byEvent).toEqual({});
    run();
    expect(timer.startNow).toHaveBeenCalledOnce();
    externalStop(input === 'Bluetooth' ? 'stackmat' : 'bluetooth', 5_000);
    expect(host.machine.phase).toBe('running');
    expect(host.byEvent).toEqual({});

    stop(1_234);
    stop(1_234);
    expect(host.machine.phase).toBe('stopped');
    expect(host.byEvent.pll).toHaveLength(1);
    expect(host.byEvent.pll[0]).toMatchObject({
      timeMs: 1_234, scramble: 'L', moves: [{ m: "L'", ts: input === 'Bluetooth' ? 170 : 150 }],
      device: { model: 'gan-v4', name: 'GAN16ui' }, gyro: expect.any(String),
      stageSegments: { solvedMs: 1_234 },
    });
    expect(host.byEvent.pll[0].trainingStartMode).toBeUndefined();
    expect(cube.move({ facelets: null, move: 'U', timestamp: 2_500 }).recorded).toBe(false);

    // The same hardware callbacks must route stage solves only to the test.
    const stage = { solves: [] as Solve[], blocked: false, onSolve: vi.fn() };
    context.assessmentRef = { current: stage };
    context.event = '333';
    const before = { ...host.byEvent };
    vi.mocked(context.nextScramble as () => void).mockClear();
    run();
    stop(12_345);
    expect(stage.onSolve).toHaveBeenCalledWith(expect.objectContaining({ event: '333', timeMs: 12_345 }));
    expect(context.nextScramble).toHaveBeenCalledTimes(1);
    stage.solves = Array(4).fill(stage.onSolve.mock.calls[0][0]);
    run();
    stop(12_346);
    expect(stage.onSolve).toHaveBeenCalledTimes(2);
    expect(context.nextScramble).toHaveBeenCalledTimes(1);
    stage.blocked = true;
    run();
    stop(12_347);
    expect(stage.onSolve).toHaveBeenCalledTimes(2);
    expect(context.submitTimerTrainingEvidence).toHaveBeenCalledTimes(1);
    expect(host.byEvent).toEqual(before);
  });
});

describe('Web solo stopped readout', () => {
  const hook = ts.createSourceFile('useTimer.ts', readFileSync(
    new URL('../app/[lang]/timer/_shared/useTimer.ts', import.meta.url), 'utf8',
  ), ts.ScriptTarget.Latest, true);
  const timed = { event: '333', id: 'timed', penalty: 'DNF', timeMs: 0 };
  const manual = { ...timed, id: 'manual', penalty: '+2' };
  it.each([
    { operation: 'append manual +2', solves: [timed, manual], expected: 'DNF' },
    { operation: 'edit displayed penalty', solves: [{ ...timed, penalty: '+2' }, manual], expected: '+2' },
    { operation: 'delete or move displayed solve', solves: [manual], expected: null },
    { operation: 'bulk clear', solves: [], expected: null },
  ])('$operation', ({ solves, expected }) => {
    const timer = { phase: 'stopped', reset: vi.fn() };
    const setLastPenalty = vi.fn();
    const liveCompletionRef = { current: { context: 'solo', solve: timed } };
    const phaseSnapshotRef = { current: 'stopped' };
    const reconcile = callback(node => ts.isCallExpression(node) && node.expression.getText(source) === 'useLayoutEffect'
      && node.arguments[0]?.getText(source).includes('liveCompletionRef.current') && node.arguments[0]?.getText(source).includes('solves.find')
      ? node.arguments[0] : undefined, {
      timer, setLastPenalty, liveCompletionRef, phaseSnapshotRef, solves, testing: false, activeSessionId: 'solo', event: '333',
    });
    reconcile();
    expect(setLastPenalty).toHaveBeenCalledWith(expected);
    expect(timer.reset).toHaveBeenCalledTimes(expected ? 0 : 1);
    expect(phaseSnapshotRef.current).toBe(expected ? 'stopped' : 'idle');
    expect(liveCompletionRef.current).toEqual(expected ? { context: 'solo', solve: { ...timed, penalty: expected } } : null);
  });

  it.each([0, 1, 2345])('restores %d ms only until the next clock transition', lastMs => {
    const stopped = { ...initialTimerMachineState(), phase: 'stopped' as const, lastMs };
    const machineRef = { current: { ...stopped } as ReturnType<typeof initialTimerMachineState> };
    const setDisplayMs = vi.fn();
    const discard = callback(node => ts.isVariableDeclaration(node) && node.name.getText(hook) === 'discardStopped'
      && node.initializer && ts.isCallExpression(node.initializer) ? node.initializer.arguments[0] : undefined, {
      machineRef, setDisplayMs,
      reset: () => { machineRef.current = initialTimerMachineState(); },
      commitState: (next: typeof machineRef.current) => { machineRef.current = next; },
    }, hook) as () => (() => boolean);
    const restore = discard();
    expect(machineRef.current.lastMs).toBeNull();
    expect(restore()).toBe(true);
    expect(machineRef.current).toEqual(stopped);
    expect(setDisplayMs).toHaveBeenCalledWith(lastMs);
    const staleRestore = discard();
    machineRef.current = initialTimerMachineState();
    expect(staleRestore()).toBe(false);
    expect(setDisplayMs).toHaveBeenCalledOnce();
  });
});
