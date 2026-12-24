import type { createSceneGL } from './home-scene-gl';
import type { HomeScene } from '@cuberoot/shared/appearance';
import { createTiles } from './home-tiles';
import { createWater, type WaterSource } from './home-water';
import { createRippleTank } from './ripple-tank';

export type SceneContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | ReturnType<typeof createSceneGL>;
export type SceneOptions = {
  scene: HomeScene; width: number; height: number; reduced: boolean; demo: boolean;
  dark: boolean; red: string; blue: string; dpr: number;
};
export type SceneEvent =
  | { type: 'configure'; options: SceneOptions }
  | { type: 'sources'; sources: WaterSource[] }
  | { type: 'pause' | 'leave' }
  | { type: 'pointer'; x: number; y: number; tap: boolean; id: number; time: number };
export type SceneMessage = { type: 'init'; canvas: OffscreenCanvas; demo: boolean } | SceneEvent;

/** The worker and the in-page fallback use the same clock and simulation. */
export function createSceneRenderer(ctx: SceneContext) {
  let surface: ReturnType<typeof createWater> | ReturnType<typeof createRippleTank> | ReturnType<typeof createTiles> | undefined;
  let config: SceneOptions | undefined;
  let frame = 0;
  let lastDraw = 0;
  let due = 0;
  let lastInput = -Infinity;
  let lastPoint: Extract<SceneEvent, { type: 'pointer' }> | undefined;

  function pause() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastPoint = undefined;
    lastInput = -Infinity;
  }

  function draw(now: number) {
    if (!surface) return;
    frame = requestAnimationFrame(draw);
    if (now < due - 1) return;
    const idle = (now - lastInput) / 1000;
    // Ambient rain keeps moving between taps. Keep GPU water at the same
    // cadence and retain the idle budget for software rendering and tiles.
    const gpuWater = config?.scene === 'tide' && 'water' in ctx;
    const active = gpuWater || idle <= 1.5 || config?.demo || ('driven' in surface && surface.driven);
    const period = 1000 / (active ? 60 : 30);
    // Keep the display cadence when a vsync arrives a little late. Never
    // queue catch-up paints after a stall or a tab switch.
    due = Math.max(due + period, now + period / 2);
    surface.draw(Math.min(0.065, Math.max(0, now - lastDraw) / 1000), idle);
    lastDraw = now;
  }

  return (event: SceneEvent) => {
    if (event.type === 'pause') return pause();
    if (event.type === 'configure') {
      pause();
      const o = event.options;
      if (!config || config.width !== o.width || config.height !== o.height ||
        config.scene !== o.scene || config.dark !== o.dark || config.dpr !== o.dpr ||
        config.red !== o.red || config.blue !== o.blue || config.demo !== o.demo ||
        (!o.demo && config.reduced !== o.reduced)) {
        surface = o.demo && 'putImageData' in ctx ? createRippleTank(ctx, o.width, o.height)
          : o.scene === 'tide'
            ? createWater(ctx, o.width, o.height, o.dark)
            : createTiles(ctx, o.width, o.height, o);
        // A visitor who prefers reduced motion gets a developed, still pattern.
        surface.draw(o.demo && o.reduced ? 3.5 : 0, Infinity);
      }
      config = o;
      lastDraw = performance.now();
      due = lastDraw + 1000 / 30;
      if (!o.reduced) frame = requestAnimationFrame(draw);
      return;
    }
    if (event.type === 'leave') { lastPoint = undefined; return; }
    if (event.type === 'sources' && surface && 'setSources' in surface) {
      surface.setSources(event.sources);
      lastPoint = undefined;
      lastInput = performance.now();
      return;
    }
    if (event.type !== 'pointer' || !frame || !surface) return;
    const { x, y, tap, id, time } = event;
    const previous = !tap && lastPoint?.id === id && time - lastPoint.time < 110 ? lastPoint : null;
    const dx = previous ? x - previous.x : 0;
    const dy = previous ? y - previous.y : 0;
    const distance = Math.hypot(dx, dy);
    if (previous && distance < 1) return;
    const count = config?.scene === 'tide' && distance < 240 ? Math.max(1, Math.ceil(distance / 7)) : 1;
    for (let i = 0; i < count; i++) {
      surface.input(x - dx * i / count, y - dy * i / count, tap, previous ? distance / count : 8);
    }
    lastPoint = event;
    lastInput = performance.now();
    due = Math.min(due, lastDraw + 1000 / 60);
  };
}
