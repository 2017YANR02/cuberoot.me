import type { HomeScene } from '@cuberoot/shared/appearance';
import { createWater } from './home-water';
import { createTiles } from './home-tiles';

/** Listen through the page without capturing clicks or scroll gestures. */
export function mountHomeScene(canvas: HTMLCanvasElement, scene: HomeScene) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  let surface: ReturnType<typeof createWater> | ReturnType<typeof createTiles> | undefined;
  let frame = 0;
  let lastDraw = 0;
  let lastInput = -Infinity;
  let lastPoint: { x: number; y: number; id: number } | undefined;

  const reset = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lastPoint = undefined;
    surface = undefined;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width < 2 || height < 2 || document.hidden) return;
    const style = getComputedStyle(canvas);
    const dark = style.getPropertyValue('--site-color-scheme').trim() === 'dark';
    surface = scene === 'tide'
      ? createWater(ctx, width, height, dark)
      : createTiles(ctx, width, height, style);
    surface.draw(0, Infinity);
    lastDraw = performance.now();
    if (!reduce.matches) frame = requestAnimationFrame(draw);
  };

  function draw(now: number) {
    if (!surface) return;
    frame = requestAnimationFrame(draw);
    const idle = (now - lastInput) / 1000;
    // A calmer frame rate for ambient light, full responsiveness for gestures.
    const elapsed = now - lastDraw;
    if (elapsed < 1000 / (idle > 1.5 ? 30 : 60) - 1) return;
    lastDraw = now;
    surface.draw(Math.min(0.065, elapsed / 1000), idle);
  }

  function pointer(e: PointerEvent) {
    const tap = e.type === 'pointerdown';
    if (!surface || reduce.matches || (tap && e.button !== 0)) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || x > rect.width || y < 0 || y > rect.height) return;
    const now = performance.now();
    const previous = !tap && lastPoint?.id === e.pointerId && now - lastInput < 110 ? lastPoint : null;
    const dx = previous ? x - previous.x : 0;
    const dy = previous ? y - previous.y : 0;
    const distance = Math.hypot(dx, dy);
    if (previous && distance < 1) return;
    // Resample short strokes by distance. Never connect separate taps or a
    // cursor that just returned from outside the page.
    const count = scene === 'tide' && distance < 240 ? Math.max(1, Math.ceil(distance / 7)) : 1;
    for (let i = 0; i < count; i++) {
      surface.input(x - dx * i / count, y - dy * i / count, tap, previous ? distance / count : 8);
    }
    lastPoint = { x, y, id: e.pointerId };
    lastInput = now;
  }

  const leave = () => { lastPoint = undefined; };
  const resize = new ResizeObserver(reset);
  resize.observe(canvas);
  const theme = new MutationObserver(reset);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette', 'data-palette-scheme'] });
  systemDark.addEventListener('change', reset);
  reduce.addEventListener('change', reset);
  document.addEventListener('visibilitychange', reset);
  window.addEventListener('pointermove', pointer, { passive: true });
  window.addEventListener('pointerdown', pointer, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('pointercancel', leave);
  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    theme.disconnect();
    systemDark.removeEventListener('change', reset);
    reduce.removeEventListener('change', reset);
    document.removeEventListener('visibilitychange', reset);
    window.removeEventListener('pointermove', pointer);
    window.removeEventListener('pointerdown', pointer);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointercancel', leave);
  };
}
