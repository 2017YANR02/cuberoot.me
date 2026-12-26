import type { HomeScene } from '@cuberoot/shared/appearance';
import { readDropSound } from './drop-sound';
import { createDropSound } from './home-water-sound';
import type { WaterSource } from './home-water';
import { createSceneRenderer, type SceneEvent, type SceneMessage } from './home-scene-renderer';
import { tilePalette } from './home-tiles';
import { competitionWaterPages, waterGesture, waterGestureEvent, type WaterGesture } from './water-gesture';

// React can reconnect effects on the same DOM node after hydration or
// navigation. Terminating its worker does not make a canvas transferable again.
const transferred = new WeakSet<HTMLCanvasElement>();
const { holdMs, dragThreshold } = waterGesture;
const sourceRadius = 20;
const touchSourceRadius = 28;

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
  let heldAt = -Infinity;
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
        // Vite serves the worker's imports as ES modules in installed previews.
        const thread = new Worker(new URL('./home-scene.worker.ts', import.meta.url), { type: 'module' });
        worker = thread;
        thread.onmessage = event => {
          if (event.data === 'software') canvas.dataset.rendering = 'software';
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
    if (!demo) canvas.dataset.rendering = 'software';
    const ctx = canvas.getContext('2d');
    if (ctx) return createSceneRenderer(ctx);
  }

  function configure() {
    rect = undefined;
    heldAt = -Infinity;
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

  function sourceAt(x: number, y: number, bounds: DOMRect, pointerType?: string) {
    let closest = -1;
    let radius = pointerType === 'touch' ? touchSourceRadius : sourceRadius;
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
    heldAt = -Infinity;
    cancelPress();
    const target = e.target;
    if (!e.isTrusted || !e.isPrimary || e.defaultPrevented || !(target instanceof Element)) return;
    if (demo) {
      if (target !== canvas) return;
    } else {
      const page = target.closest(waterGesture.pages + ',.app-shell--appearance,.app-shell--account');
      if (!page || target.closest('.water-sound')) return;
      // Keep home control sounds, but leave results and selectable competition text alone.
      soundOnly = !!target.closest(waterGesture.controls);
      if (page.matches(competitionWaterPages) && (soundOnly ||
        Array.from(target.childNodes).some(node => node.nodeType === 3 && node.textContent?.trim()))) return;
    }
    const x = e.clientX - bounds.left;
    const y = e.clientY - bounds.top;
    if (x < 0 || x > bounds.width || y < 0 || y > bounds.height) return;
    down = e;
    if (soundOnly || e.ctrlKey || sourceAt(x, y, bounds, e.pointerType) >= 0) return;
    hold = window.setTimeout(() => {
      // Consume the press before release generates its tap or click. The new
      // source must survive release, and its next tap turns it off.
      const touchHold = down?.pointerType !== 'mouse';
      down = undefined;
      hold = undefined;
      if (touchHold) heldAt = performance.now();
      addSource(x, y, bounds);
    }, holdMs);
  }

  function addSource(x: number, y: number, bounds: DOMRect) {
    const u = x / bounds.width;
    const v = y / bounds.height;
    sources.push({ u, v });
    send?.({ type: 'sources', sources });
    if (readDropSound()) sound?.play(u, v);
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

  function finishTap(e: PointerEvent | MouseEvent, start: PointerEvent) {
    if (!rect || paused || !e.isTrusted || e.defaultPrevented ||
        e.button !== 0 || Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > dragThreshold) return;
    drop(e.clientX, e.clientY, start.pointerType, start.pointerId, e.timeStamp, soundOnly);
  }

  function drop(clientX: number, clientY: number, pointerType: string, id: number, time: number, onlySound: boolean) {
    if (!rect || paused) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || x > rect.width || y < 0 || y > rect.height) return;
    if (readDropSound()) sound?.play(x / rect.width, y / rect.height);
    if (onlySound) return;
    const index = sourceAt(x, y, rect, pointerType);
    if (index >= 0) {
      sources.splice(index, 1);
      send?.({ type: 'sources', sources });
      return;
    }
    send?.({ type: 'pointer', x, y, tap: true, id, time });
  }

  function embeddedGesture(event: Event) {
    if (!rect || paused) return;
    const { clientX, clientY, pointerType, hold } = (event as CustomEvent<WaterGesture>).detail;
    if (!hold) return drop(clientX, clientY, pointerType, -1, event.timeStamp, false);
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height && sourceAt(x, y, rect, pointerType) < 0) {
      addSource(x, y, rect);
    }
  }

  function pointerUp(e: PointerEvent) {
    if (down && e.pointerId !== down.pointerId) return;
    const start = down;
    const wasSoundOnly = soundOnly;
    clearHold();
    // Touch/pen taps on non-interactive water regions may not dispatch a
    // compatibility click in iOS WebKit, so complete them on pointerup.
    if (start && start.pointerType !== 'mouse' && !wasSoundOnly) {
      down = undefined;
      finishTap(e, start);
    }
  }

  function contextMenu(e: MouseEvent) {
    // Touch/pen long-press on open water places a source rather than opening a
    // browser context menu or cancelling the pending hold.
    if (!soundOnly && ((down && down.pointerType !== 'mouse') || performance.now() - heldAt < 400)) {
      e.preventDefault();
      return;
    }
    cancelPress();
  }

  // Listen in capture so client-side navigation cannot swallow a completed tap.
  function click(e: MouseEvent) {
    const start = down;
    cancelPress();
    if (!start || e.detail === 0) return;
    finishTap(e, start);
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
    if (!demo) canvas.addEventListener(waterGestureEvent, embeddedGesture);
    window.addEventListener('pointerup', pointerUp, true);
    window.addEventListener('blur', cancelPress);
    window.addEventListener('scroll', cancelPress, { capture: true, passive: true });
    window.addEventListener('contextmenu', contextMenu, true);
    window.addEventListener('click', click, { passive: true, capture: true });
  }
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('pointercancel', leave);
  return () => {
    cancelPress();
    sound?.dispose();
    canvas.removeEventListener(waterGestureEvent, embeddedGesture);
    if (worker) {
      worker.onmessage = null;
      // A pending worker load failure can arrive after unmount.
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
    window.removeEventListener('pointerup', pointerUp, true);
    window.removeEventListener('blur', cancelPress);
    window.removeEventListener('scroll', cancelPress, true);
    window.removeEventListener('contextmenu', contextMenu, true);
    window.removeEventListener('click', click, true);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointercancel', leave);
  };
}
