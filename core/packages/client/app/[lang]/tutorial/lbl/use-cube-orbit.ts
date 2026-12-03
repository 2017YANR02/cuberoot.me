import { useEffect, useRef, useState, type RefObject } from 'react';
import type { AlgPlayerHandle } from '@/components/AlgPlayer/AlgPlayer';
import { LBL_INITIAL_VIEW } from './content';

const ORBIT_PERIOD_MS = 23_000;

/** LBL slow, view-only tour; touching the cube pauses it. */
export function useCubeOrbit(player: RefObject<AlgPlayerHandle | null>, identity: string) {
  const [orbitPlaying, setOrbitPlaying] = useState(false);
  const orbitTime = useRef(0);
  useEffect(() => {
    orbitTime.current = 0;
    setOrbitPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [identity]);
  useEffect(() => {
    if (!orbitPlaying) return;
    let frame = 0;
    let last: number | undefined;
    const tick = (now: number) => {
      // Lazy-loaded players must be ready before the tour starts advancing.
      if (!player.current?.setSceneRotation || player.current.isUserMovePending?.()) {
        last = undefined;
        frame = requestAnimationFrame(tick);
        return;
      }
      const elapsed = last === undefined ? 0 : Math.min(now - last, 50);
      last = now;
      orbitTime.current = (orbitTime.current + elapsed) % ORBIT_PERIOD_MS;
      const phase = orbitTime.current / ORBIT_PERIOD_MS * Math.PI * 2;
      // Sweep across the front face so its highlighted sticker stays in view.
      player.current.setSceneRotation({
        x: LBL_INITIAL_VIEW.x + Math.PI / 24 * Math.sin(phase),
        y: LBL_INITIAL_VIEW.y * Math.cos(phase),
        z: LBL_INITIAL_VIEW.z,
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [identity, orbitPlaying]);
  return () => setOrbitPlaying(false);
}
