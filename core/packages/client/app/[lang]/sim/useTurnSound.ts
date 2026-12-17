import { useCallback, useEffect, useRef } from 'react';
import { speedTurnResponse, type MaglevSettings, type FactoryHardware, type SpeedPuzzle } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import Cube from './engine/nxn/cube';
import ClockBoard from './engine/clock/clockBoard';
import type { TwistAction } from './engine/nxn/twister';
import tweener from './engine/tweener';
import type { MaglevDials } from './maglevDials';
import { TurnSound } from './turnSound';

export function useTurnSound(cube: SpeedPuzzle | null, tuning?: MaglevSettings, dials?: MaglevDials,
                             inspect = false, factory?: FactoryHardware) {
  const voice = useRef<TurnSound | null>(null);
  const tuningRef = useRef(tuning);
  const factoryRef = useRef(factory);
  useEffect(() => {
    tuningRef.current = tuning;
    factoryRef.current = factory;
    if (voice.current) {
      voice.current.tuning = tuning;
      voice.current.factory = factory;
    }
  }, [tuning, factory]);

  useEffect(() => {
    if (!cube || typeof AudioContext === 'undefined') return;
    let ctx: AudioContext | undefined;
    // A persisted preference is not a user activation after a page reload.
    const unlock = () => {
      if (document.hidden || ctx?.state === 'running') return;
      try {
        if (!ctx) {
          ctx = new AudioContext({ latencyHint: 'interactive' });
          voice.current = new TurnSound(ctx, cube instanceof Cube ? cube.order : 0, tuningRef.current, factoryRef.current);
        }
        void ctx.resume().catch(() => {});
      } catch { /* An unavailable audio device must not interrupt the player. */ }
    };
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    for (const event of events) window.addEventListener(event, unlock, true);
    if (navigator.userActivation?.isActive) unlock();
    const onSettled = () => {
      if (ctx?.state === 'running' && !document.hidden) voice.current?.finish();
    };
    const unbind = dials?.listen((key, steps) => {
      if (!document.hidden && ctx && ctx.state !== 'closed') voice.current?.dial.play(key, steps);
    });
    const motion = (angle: number, target?: number, step?: number, done?: boolean) => {
      if (ctx?.state !== 'running' || document.hidden) return;
      voice.current?.motion(angle, target, step ?? speedTurnResponse(cube)?.step ?? 0, done);
    };
    const pin = () => {
      if (ctx?.state === 'running' && !document.hidden) voice.current?.pin();
    };
    if (!inspect && cube instanceof ClockBoard) cube.onPinPress = pin;
    if (!inspect && !(cube instanceof Cube)) cube.twister.onMotion = motion;
    if (!inspect && cube instanceof Cube) cube.callbacks.push(onSettled);
    const stop = !inspect && cube instanceof Cube && tweener.subscribeFrame((_, dt) => {
      if (ctx?.state === 'running' && !document.hidden) voice.current?.frame(cube, dt);
    });
    return () => {
      if (!(cube instanceof Cube) && cube.twister.onMotion === motion) cube.twister.onMotion = undefined;
      if (cube instanceof ClockBoard && cube.onPinPress === pin) cube.onPinPress = undefined;
      if (stop) stop();
      unbind?.();
      const index = cube.callbacks.indexOf(onSettled);
      if (index >= 0) cube.callbacks.splice(index, 1);
      for (const event of events) window.removeEventListener(event, unlock, true);
      voice.current?.disconnect();
      voice.current = null;
      void ctx?.close().catch(() => {});
    };
  }, [cube, dials, inspect]);

  return useCallback((action: TwistAction) => {
    if (cube instanceof Cube && !inspect && !document.hidden) voice.current?.instant(cube, action);
  }, [cube, inspect]);
}
