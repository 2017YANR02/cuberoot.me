import type { HomeScene } from '@cuberoot/shared/appearance';
import { readDropSound } from '@/hooks/useHomeBackgroundChoice';
import { createDropSound } from './home-water-sound';
import type { WaterSource } from './home-water';
import { createSceneRenderer, type SceneEvent, type SceneMessage } from './home-scene-renderer';
import { tilePalette } from './home-tiles';

// React can reconnect effects on the same DOM node after hydration or
// navigation. Terminating its worker does not make a canvas transferable again.
const transferred = new WeakSet<HTMLCanvasElement>();
const holdMs = 500;
const dragThreshold = 10;
const sourceRadius = 20;

/** Listen through the page without consuming clicks or scroll gestures. */
export function mountHomeScene(canvas: HTMLCanvasElement, scene: HomeScene, retry?: (reason: 'reconnect' | 'fallback') => void) {
  if (retry && transferred.has(canvas)) {
    retry('reconnect');
    return;
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const demo = canvas.hasAttribute('data-demo');
  const sound = scene === 'tide' ? createDropSound() : undefined;
  const sources: WaterSource[] = [];
  let down: PointerEvent | undefined;
  let soundOnly = false;
  let hold: number | undefined;
  let paused = false;
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  let worker: Worker | undefined;
  let send: ((event: SceneEvent) => void) | undefined;
  let rect: DOMRect | undefined;

  function start() {
    // Wait for a visible size. An effect cleaned up before its first layout
    // (including React Strict Mode) must not consume the transferable canvas.
    if (retry && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined'
      && typeof canvas.transferControlToOffscreen === 'function') {
      try {
        // Turbopack loads the worker chunks using importScripts.
        const thread = new Worker(new URL('./home-scene.worker.ts', import.meta.url));
        worker = thread;
        thread.onmessage = event => {
          if (event.data === 'fallback') retry('fallback');
        };
        thread.onerror = event => {
          event.preventDefault();
          thread.terminate();
          retry('fallback');
        };
        const offscreen = canvas.transferControlToOffscreen();
        transferred.add(canvas);
        thread.postMessage({ type: 'init', canvas: offscreen, demo } satisfies SceneMessage, [offscreen]);
        return (event: SceneEvent) => thread.postMessage(event);
      } catch {
        worker?.terminate();
        retry('fallback');
        return;
      }
    }
    const ctx = canvas.getContext('2d');
    if (ctx) return createSceneRenderer(ctx);
  }

  function configure() {
    rect = undefined;
    cancelPress();
    paused = demo ? canvas.hasAttribute('data-paused') : reduce.matches;
    if (document.hidden || paused) sound?.close();
    if (!document.hidden) {
      const bounds = canvas.getBoundingClientRect();
      if (bounds.width >= 2 && bounds.height >= 2) rect = bounds;
    }
    if (!rect) {
      send?.({ type: 'pause' });
      return;
    }
    send ??= start();
    const style = getComputedStyle(canvas);
    send?.({ type: 'configure', options: {
      scene, width: rect.width, height: rect.height, reduced: paused, demo,
      dark: style.getPropertyValue('--site-color-scheme').trim() === 'dark',
      ...tilePalette(style),
    } });
    if (!paused && sources.length) send?.({ type: 'sources', sources });
  }

  function clearHold() {
    window.clearTimeout(hold);
    hold = undefined;
  }

  function cancelPress() {
    clearHold();
    down = undefined;
  }

  function sourceAt(x: number, y: number, bounds: DOMRect) {
    let closest = -1;
    let radius = sourceRadius;
    for (let i = 0; i < sources.length; i++) {
      const distance = Math.hypot(x - sources[i].u * bounds.width, y - sources[i].v * bounds.height);
      if (distance <= radius) {
        closest = i;
        radius = distance;
      }
    }
    return closest;
  }

  function press(e: PointerEvent, bounds: DOMRect) {
    cancelPress();
    const target = e.target;
    if (!e.isTrusted || e.defaultPrevented || !(target instanceof Element)) return;
    if (demo ? target !== canvas : !target.closest('.landing-page') || target.closest('.water-sound')) return;
    // Foreground controls get the drop, but retain their own long-press and drag behavior.
    soundOnly = !demo && !!target.closest(
      'a,button,input,textarea,select,label,summary,video,audio,[contenteditable],[role="button"],[role="dialog"],[role="menu"],.card,.landing-card,.appearance-menu',
    );
    const x = e.clientX - bounds.left;
    const y = e.clientY - bounds.top;
    if (x < 0 || x > bounds.width || y < 0 || y > bounds.height) return;
    down = e;
    if (soundOnly || e.pointerType !== 'mouse' || e.ctrlKey || sourceAt(x, y, bounds) >= 0) return;
    hold = window.setTimeout(() => {
      // Consume the press before mouseup generates its click. The new
      // source must survive release, and its next click turns it off.
      down = undefined;
      hold = undefined;
      const u = x / bounds.width;
      const v = y / bounds.height;
      sources.push({ u, v });
      send?.({ type: 'sources', sources });
      if (readDropSound()) sound?.play(u, v);
    }, holdMs);
  }

  function pointer(e: PointerEvent) {
    const tap = e.type === 'pointerdown';
    if (!rect || paused || (tap && e.button !== 0)) return;
    if (scene === 'tide' && tap) return press(e, rect);
    if (down && e.pointerId === down.pointerId) {
      if (Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) > dragThreshold) cancelPress();
      else if (hold !== undefined) return;
    }
    // In the tank, movement cancels a pending hold but never draws a wake.
    if (demo) return;
    // The canvas is fixed to the viewport. Never force layout on pointermove.
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || x > rect.width || y < 0 || y > rect.height) return;
    send?.({ type: 'pointer', x, y, tap, id: e.pointerId, time: e.timeStamp });
  }

  // Listen in capture so client-side navigation cannot swallow a completed tap.
  function click(e: MouseEvent) {
    const start = down;
    cancelPress();
    if (!rect || !start || paused || !e.isTrusted || e.defaultPrevented || e.detail === 0 ||
        e.button !== 0 || Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > dragThreshold) return;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || x > rect.width || y < 0 || y > rect.height) return;
    if (readDropSound()) sound?.play(x / rect.width, y / rect.height);
    if (soundOnly) return;
    const index = sourceAt(x, y, rect);
    if (index >= 0) {
      sources.splice(index, 1);
      send?.({ type: 'sources', sources });
      return;
    }
    send?.({ type: 'pointer', x, y, tap: true, id: start.pointerId, time: e.timeStamp });
  }

  const leave = (event: PointerEvent) => {
    // Touch pointerleave can precede the compatibility click.
    if (event.type === 'pointercancel' || event.pointerType === 'mouse') cancelPress();
    send?.({ type: 'leave' });
  };
  const resize = new ResizeObserver(configure);
  resize.observe(canvas);
  const theme = new MutationObserver(configure);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-palette', 'data-palette-scheme'] });
  if (demo) theme.observe(canvas, { attributes: true, attributeFilter: ['data-paused'] });
  systemDark.addEventListener('change', configure);
  reduce.addEventListener('change', configure);
  document.addEventListener('visibilitychange', configure);
  window.addEventListener('pointermove', pointer, { passive: true });
  window.addEventListener('pointerdown', pointer, { passive: true, capture: !!sound });
  if (sound) {
    window.addEventListener('pointerup', clearHold, true);
    window.addEventListener('blur', cancelPress);
    window.addEventListener('scroll', cancelPress);
    window.addEventListener('contextmenu', cancelPress, true);
    window.addEventListener('click', click, { passive: true, capture: true });
  }
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('pointercancel', leave);
  return () => {
    cancelPress();
    sound?.dispose();
    if (worker) {
      worker.onmessage = null;
      // A pending importScripts failure can arrive after unmount.
      worker.onerror = event => event.preventDefault();
      worker.terminate();
    } else send?.({ type: 'pause' });
    resize.disconnect();
    theme.disconnect();
    systemDark.removeEventListener('change', configure);
    reduce.removeEventListener('change', configure);
    document.removeEventListener('visibilitychange', configure);
    window.removeEventListener('pointermove', pointer);
    window.removeEventListener('pointerdown', pointer, !!sound);
    window.removeEventListener('pointerup', clearHold, true);
    window.removeEventListener('blur', cancelPress);
    window.removeEventListener('scroll', cancelPress);
    window.removeEventListener('contextmenu', cancelPress, true);
    window.removeEventListener('click', click, true);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointercancel', leave);
  };
}
