import { getRootBeastScene } from './deskpet-rootbeast';
import type { Player } from './rootbeast3d/player';

/** Drive the same B2 mesh as the gallery. The decoded B2 poster stays underneath until frame one. */
export function createDeskPetIdlePlayback(canvas: HTMLCanvasElement, onReady: () => void) {
  const clip = getRootBeastScene('rootbeast:idle')!;
  const gaze = { x: 0, y: 0 };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let player: Player | undefined;
  let disposed = false;
  let paused = true;
  function sync() {
    if (!player) return;
    const next = canvas.style.visibility === 'hidden' || document.hidden || reduced.matches;
    if (next !== paused) player.control(next, reduced.matches ? clip.poster * clip.durationMs : player.time());
    paused = next;
  }
  void import('./rootbeast3d/player').then(async ({ attach, ready }) => {
    await ready;
    if (disposed) return;
    player = attach(canvas, clip, false, true, gaze);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    onReady();
  }).catch(error => {
    if (!disposed) console.warn('Using the pre-rendered B2 idle pose', error);
  });
  return {
    sync,
    get ready() { return !!player; },
    look(x: number, y: number) { gaze.x = x; gaze.y = y; },
    time() { return (player?.time() ?? 0) / 1000; },
    restart() { player?.control(paused, reduced.matches ? clip.poster * clip.durationMs : 0); },
    dispose() {
      disposed = true;
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync);
      player?.dispose();
      player = undefined;
    },
  };
}
