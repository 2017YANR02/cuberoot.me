import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { smartCubeTargetFacelets } from '@cuberoot/shared/smart-cube/cubie';
import { createSmartCubeGuidanceController, type SmartCubeGuidanceState } from '@cuberoot/shared/smart-cube/scramble-guidance';
import type { TimerSmartCubeSettings } from '@cuberoot/shared/timer';
import { createTimerAutoReadyController } from '@cuberoot/shared/timer/auto-ready';
import { solveMobileSmartCubeFixup } from './smart-cube/fixup';

type ReadyMode = TimerSmartCubeSettings['bluetoothAutoReady'];
interface BattleCubeOptions {
  id: string;
  scramble: string;
  facelets?: string | null;
  device?: string | null;
  correctionLimit?: number;
  mode?: ReadyMode;
  canArm: boolean;
  onReady(): void;
}

/** One move stream per seat. Reset pending stillness and solver work on handoff or round change. */
export function useBattleCube({ id, scramble, device, facelets, correctionLimit,
  mode = 'scrambled', canArm, onReady }: BattleCubeOptions) {
  const [state, setState] = useState<SmartCubeGuidanceState>({ correctionActive: false, hint: null, match: null });
  const guidance = useRef<ReturnType<typeof createSmartCubeGuidanceController> | null>(null);
  const gesture = useRef<ReturnType<typeof createTimerAutoReadyController> | null>(null);
  const arm = useRef(onReady);
  useLayoutEffect(() => { arm.current = onReady; });
  useLayoutEffect(() => {
    const targetFacelets = device && scramble ? smartCubeTargetFacelets(scramble) : null;
    if (!targetFacelets) {
      setState(previous => previous.match === null && !previous.hint ? previous : { correctionActive: false, hint: null, match: null });
      return;
    }
    const controller = createSmartCubeGuidanceController({
      onChange: setState,
      solve: solveMobileSmartCubeFixup,
      correctionLimit: () => correctionLimit,
    });
    controller.setConnected(true);
    controller.setContext({ id, scramble, targetFacelets });
    guidance.current = controller;
    return () => { controller.dispose(); guidance.current = null; };
  }, [id, device, scramble, correctionLimit]);
  useLayoutEffect(() => {
    if (facelets) guidance.current?.syncFacelets(facelets);
  }, [facelets, device, id, scramble, correctionLimit]);
  useLayoutEffect(() => {
    if (!canArm || !device || !scramble || mode === 'scrambled') return;
    const controller = createTimerAutoReadyController(() => arm.current());
    controller.setMode(mode);
    gesture.current = controller;
    return () => { controller.dispose(); gesture.current = null; };
  }, [canArm, device, id, scramble, mode]);
  const observe = useCallback((move: string, current: string) => {
    const observation = guidance.current?.observe(current, move);
    if (!canArm) return;
    if (mode === 'scrambled') {
      if (observation?.state.match) arm.current();
    } else gesture.current?.move(move);
  }, [canArm, mode]);
  const disconnect = useCallback(() => {
    guidance.current?.setConnected(false);
    gesture.current?.dispose();
  }, []);
  return { ...state, observe, disconnect };
}
