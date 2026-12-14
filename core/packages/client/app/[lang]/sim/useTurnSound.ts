import { useCallback, useEffect, useRef } from 'react';
import type { MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import type Cube from './engine/nxn/cube';
import type { TwistAction } from './engine/nxn/twister';
import tweener from './engine/tweener';
import { TurnSound } from './turnSound';

export function useTurnSound(cube: Cube | null, tuning?: MaglevSettings) {
  const voice = useRef<TurnSound | null>(null);
  const tuningRef = useRef(tuning);
  useEffect(() => {
    tuningRef.current = tuning;
    if (voice.current) voice.current.tuning = tuning;
  }, [tuning]);

  useEffect(() => {
    if (!cube || typeof AudioContext === 'undefined') return;
    let ctx: AudioContext | undefined;
    // A persisted preference is not a user activation after a page reload.
    const unlock = () => {
      if (document.hidden || ctx?.state === 'running') return;
      try {
        if (!ctx) {
          ctx = new AudioContext({ latencyHint: 'interactive' });
          voice.current = new TurnSound(ctx, cube.order, tuningRef.current);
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
    cube.callbacks.push(onSettled);
    const stop = tweener.subscribeFrame((_, dt) => {
      if (ctx?.state === 'running' && !document.hidden) voice.current?.frame(cube, dt);
    });
    return () => {
      stop();
      const index = cube.callbacks.indexOf(onSettled);
      if (index >= 0) cube.callbacks.splice(index, 1);
      for (const event of events) window.removeEventListener(event, unlock, true);
      voice.current?.disconnect();
      voice.current = null;
      void ctx?.close().catch(() => {});
    };
  }, [cube]);

  return useCallback((action: TwistAction) => {
    if (cube && !document.hidden) voice.current?.instant(cube, action);
  }, [cube]);
}

