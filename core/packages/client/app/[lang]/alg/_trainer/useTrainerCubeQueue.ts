'use client';

import { trainingCubeMask } from '@cuberoot/puzzle-render-core/alg-thumb-plan';
import { findCaseByKey } from '@cuberoot/shared/practice/trainer-case-key';
import { useLayoutEffect, useRef, useState } from 'react';
import { MultiCubeTrainingController, type MultiCubeTrainingSnapshot } from '@/app/[lang]/timer/_lib/multi-cube-training';
import type { useTrainingCubes } from '@/app/[lang]/timer/_shared/useTrainingCubes';
import { getSettings } from '@/app/[lang]/timer/_lib/settings';
import { fixupScramble } from '@/app/[lang]/timer/_lib/bluetooth/scramble_fixup';
import { fromFaceletString } from '@cuberoot/shared/timer/reconstruct/state';
import type { SmartCubeSoloMove, SmartCubeSoloTimerContext } from '@cuberoot/shared/smart-cube/solo-timer';
import type { CubeStep } from '@cuberoot/shared/timer/reconstruct/steps';
import { purifyScramble } from '@/lib/trainer-scramble';
import { TimerState, useTrainerStore, type TrainerHistEntry } from '@/lib/trainer-store';
import { caseTargetFacelets, trainerPhysicalScramble, trainerStepComplete } from './smartcube';

interface Ticket extends SmartCubeSoloTimerContext {
  entry: TrainerHistEntry;
  trainingMask: ReturnType<typeof trainingCubeMask>;
}
export type TrainerCubeQueue = MultiCubeTrainingSnapshot<Ticket>;
type Pool = ReturnType<typeof useTrainingCubes>;
const store = useTrainerStore.getState;

// Retain the device assignment across a trip to another set without retaining the set itself.
const assigned = new WeakMap<TrainerHistEntry, string>();

export function useTrainerCubeQueue(pool: Pool, options: {
  enabled: boolean;
  external: boolean;
  orientation: string;
  step: CubeStep;
  virtual: boolean;
  calibrate(): void;
}) {
  const latest = useRef(options);
  latest.current = options;
  const [snapshot, setSnapshot] = useState<TrainerCubeQueue | null>(null);
  const previous = useRef<TrainerHistEntry | null>(null);
  const serial = useRef(0);
  const settling = useRef(new Map<string, number>());
  const [queue] = useState(() => new MultiCubeTrainingController<Ticket>({
    onChange: setSnapshot,
    // The next render assigns the next pre-drawn entry. History advances only on a solve.
    onNeedScramble() {}, onDisplay() {}, onCancelArm() {}, onActive() {},
    timer: {
      getPhase: () => store().timerState === TimerState.RUNNING ? 'running' : 'ready',
      canStartAttempt: () => latest.current.enabled && store().timerState === TimerState.NOT_RUNNING,
      isExternalTimerActive: () => latest.current.external,
      isTimingEnabled: () => store().timing,
      armFromCube() {}, autoReadyOnScramble: () => true,
      correctionLimit: () => getSettings().smartCubeCorrectionLimit,
      solve: async (from, to) => {
        const a = fromFaceletString(from);
        const b = fromFaceletString(to);
        return a && b ? fixupScramble(a, b) : null;
      },
      startFromCube: timestamp => {
        store().startTimer(performance.timeOrigin + timestamp);
        return store().timerState === TimerState.RUNNING;
      },
      recordMove(event) {
        const st = store();
        if (st.set?.startsWith('lsll:')) st.recordChainTurn(event.move, performance.timeOrigin + event.timestamp, latest.current.orientation);
      },
      // Trainer completion uses the case's own step, including mixed sets.
      stopFromCube: () => false,
    },
  }));
  const connected = pool.connectedHandles;
  // At round end the store keeps the final history entry on screen. Release
  // the queue even when no next entry arrives to trigger the normal handoff.
  const roundDone = useTrainerStore(s => s.recapRoundDone);
  const enabled = options.enabled && connected.length > 1 && !roundDone;
  useLayoutEffect(() => {
    const handles = pool.handlesRef.current;
    return () => {
      queue.reset(false);
      previous.current = null;
      settling.current.clear();
      for (const handle of handles.values()) if (handle.hijacked) handle.clearHijack();
    };
  }, [queue, enabled, options.orientation, options.virtual, pool.handlesRef]);

  useLayoutEffect(() => {
    if (!enabled) { if (snapshot) setSnapshot(null); return; }
    const st = store();
    const current = st.hist.list[st.hist.idx];
    if (!current?.scramble) return;
    const before = queue.snapshot();
    if (previous.current && current !== previous.current) {
      if (before.cubes.some(c => c.context?.entry === current)) queue.finishActive();
      else queue.reset();
    }
    previous.current = current;
    const handles = [...pool.handlesRef.current].filter(([, h]) => h.status.connected);
    const ids = new Set(handles.map(([id]) => id));
    if (queue.snapshot().cubes.some(c => !ids.has(c.id))) {
      if (st.timerState === TimerState.RUNNING && !ids.has(queue.active()?.id ?? '')) st.setTimerState(TimerState.NOT_RUNNING);
      queue.reset();
    }
    const preferred = assigned.get(current);
    handles.sort(([a], [b]) => Number(b === preferred) - Number(a === preferred));
    for (const [id, cube] of handles) {
      queue.connect(id, true);
      if (cube.facelets && !cube.lastMoveMetadata?.futureHistory) queue.syncFacelets(id, cube.facelets);
    }
    if (options.external && st.timerState === TimerState.RUNNING && queue.active()?.stage === 'active') queue.startExternal();
    if (queue.active()?.stage === 'running' && st.timerState !== TimerState.RUNNING
      // A dismissal batched with completion can skip the roundDone render.
      && (st.recapRoundAcked || st.solves.at(-1)?.scramble !== current.scramble)) queue.reset();
    for (let i = 0; i < handles.length; i++) {
      const state = queue.snapshot();
      const id = state.scrambleId;
      if (!id) break;
      const slot = state.cubes.find(c => c.id === id);
      const handle = pool.handlesRef.current.get(id);
      if (!handle || !slot) break;
      if (!slot.context) {
        const offset = state.cubes.filter(c => c.context).length;
        const entry = st.trainingEntry(offset);
        if (!entry) break;
        const physical = trainerPhysicalScramble(entry.scramble, options.orientation);
        const targetFacelets = caseTargetFacelets(physical);
        if (!targetFacelets) break;
        assigned.set(entry, id);
        const item = findCaseByKey(st.cases, entry.key);
        queue.setContext({ id: ++serial.current, entry, event: '333', targetFacelets,
          trainingMask: entry.bottomKey ? undefined : trainingCubeMask(st.set ?? '', item),
          orientation: options.orientation, scramble: purifyScramble('3x3', entry.scramble) });
        if (options.virtual && handle.hijackTo(targetFacelets)) {
          settling.current.set(id, performance.now() + 500);
          queue.syncFacelets(id, targetFacelets);
        }
      }
      if (!handle.lastMoveMetadata?.futureHistory) queue.restoreReady(id);
      if (queue.snapshot().scrambleId === id) break;
    }
  });

  const move = (id: string, event: SmartCubeSoloMove) => {
    if (!enabled) return false;
    const active = queue.active();
    if (options.virtual && performance.now() < (settling.current.get(id) ?? 0)) {
      const target = queue.snapshot().cubes.find(c => c.id === id)?.context?.targetFacelets;
      if (target) pool.handlesRef.current.get(id)?.hijackTo(target);
      settling.current.set(id, performance.now() + 500);
      return true;
    }
    const outcome = queue.move(id, event);
    if (outcome?.guidanceCompleted && getSettings().autoCalibrateGyro) options.calibrate();
    if (outcome?.recorded && active?.id === id && !options.external && event.facelets
      && trainerStepComplete(options.step, event.facelets, options.orientation, active.context?.targetFacelets)) {
      const cube = pool.handlesRef.current.get(id);
      store().stopTimer(performance.timeOrigin + event.timestamp,
        cube?.status.deviceId ? `${options.virtual ? 'virtual' : 'manual'}:${cube.status.deviceId}` : 'unknown');
      store().setTimerState(TimerState.NOT_RUNNING);
    }
    return true;
  };
  return { snapshot: enabled ? snapshot : null, move };
}
