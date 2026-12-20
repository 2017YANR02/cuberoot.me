import { exportSimSvgSchematic } from '@cuberoot/puzzle-render-core/schematic';
import tweener from '@cuberoot/puzzle-render-core/engine/tweener';
import World from '@/app/[lang]/sim/engine/world';
import type FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';

/** Safari may expose a WebGL context without working shader precision queries.
 * Keep the same FtoCube, camera, piece colours and move list. Only project at
 * step boundaries, where the schematic renderer has a closed octahedron. */
export function mountFtoSchematic(host: HTMLElement, rotation?: { x: number; y: number; z: number }, maxEdge?: number) {
  const world = new World();
  world.setPuzzle('fto');
  world.faceHints.hide();
  if (rotation) {
    world.scene.rotation.set(rotation.x, rotation.y, rotation.z);
    world.scene.updateMatrix();
  }
  const invalidate = () => { world.dirty = true; };
  const resize = () => {
    world.width = Math.max(1, host.clientWidth);
    world.height = Math.max(1, host.clientHeight);
    if (maxEdge && maxEdge > 0) world.scale = Math.min(1, maxEdge / Math.min(world.width, world.height));
    world.resize();
    invalidate();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const unsubscribe = tweener.subscribeFrame(() => {
    if (!world.dirty && !world.cube.dirty) return;
    // The export contains only projected geometry and engine material colors.
    host.innerHTML = exportSimSvgSchematic({ world, inset: 0.07, cornerRound: 0.01 });
    world.dirty = false;
    world.cube.dirty = false;
  });
  return {
    world, invalidate,
    dispose() {
      unsubscribe();
      observer.disconnect();
      (world.cube as FtoCube).dispose();
      host.replaceChildren();
    },
  };
}
