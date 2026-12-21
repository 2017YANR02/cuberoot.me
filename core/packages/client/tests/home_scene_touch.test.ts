// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SceneEvent } from '@/components/home-scene-renderer';

const received: SceneEvent[] = [];
const playSound = vi.fn();

vi.mock('@/hooks/useHomeBackgroundChoice', () => ({
  readDropSound: () => true,
}));

vi.mock('@/components/home-water-sound', () => ({
  createDropSound: () => ({
    play: playSound,
    close: vi.fn(),
    dispose: vi.fn(),
  }),
}));

vi.mock('@/components/home-scene-renderer', () => ({
  createSceneRenderer: () => (event: SceneEvent) => {
    received.push(event);
  },
}));

vi.mock('@/components/home-tiles', () => ({
  tilePalette: () => ({ red: '#f00', blue: '#00f', dpr: 2 }),
}));

import { mountHomeScene } from '@/components/home-scene';

function wrapTrusted(listener: EventListenerOrEventListenerObject): EventListener {
  return (event: Event) => {
    const trusted = new Proxy(event, {
      get(target, prop) {
        if (prop === 'isTrusted') return true;
        const value = Reflect.get(target, prop, target);
        return typeof value === 'function' ? value.bind(target) : value;
      },
    });
    if (typeof listener === 'function') listener(trusted);
    else listener.handleEvent(trusted);
  };
}

function pointerEvent(
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  init: {
    clientX: number;
    clientY: number;
    pointerType?: string;
    pointerId?: number;
    isPrimary?: boolean;
    button?: number;
    ctrlKey?: boolean;
  },
) {
  const event = new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.clientX,
    clientY: init.clientY,
    button: init.button ?? 0,
    ctrlKey: init.ctrlKey ?? false,
  });
  Object.defineProperty(event, 'pointerType', { value: init.pointerType ?? 'touch' });
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 });
  Object.defineProperty(event, 'isPrimary', { value: init.isPrimary ?? true });
  return event as unknown as PointerEvent;
}

function clickEvent(clientX: number, clientY: number, detail = 1) {
  return new MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
    button: 0,
    detail,
  });
}

function contextMenuEvent(clientX: number, clientY: number) {
  return new MouseEvent('contextmenu', {
    bubbles: true,
    cancelable: true,
    clientX,
    clientY,
  });
}

describe('mountHomeScene touch long-press and tap interactions', () => {
  let resizeCallback: ResizeObserverCallback | undefined;
  let originalResizeObserver: typeof ResizeObserver | undefined;
  let originalMatchMedia: typeof window.matchMedia | undefined;
  let originalGetContext: typeof HTMLCanvasElement.prototype.getContext;
  let originalAddEventListener: typeof window.addEventListener;
  let originalRemoveEventListener: typeof window.removeEventListener;
  let wrappedListeners: Map<string, WeakMap<EventListenerOrEventListenerObject, EventListener>>;
  let cleanup: (() => void) | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    received.length = 0;
    playSound.mockReset();

    wrappedListeners = new Map();
    originalAddEventListener = window.addEventListener.bind(window);
    originalRemoveEventListener = window.removeEventListener.bind(window);
    window.addEventListener = ((type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | AddEventListenerOptions) => {
      if (!listener) return;
      const byType = wrappedListeners.get(type) ?? new WeakMap<EventListenerOrEventListenerObject, EventListener>();
      wrappedListeners.set(type, byType);
      const wrapped = wrapTrusted(listener);
      byType.set(listener, wrapped);
      originalAddEventListener(type, wrapped, options);
    }) as typeof window.addEventListener;
    window.removeEventListener = ((type: string, listener: EventListenerOrEventListenerObject | null, options?: boolean | EventListenerOptions) => {
      if (!listener) return;
      const wrapped = wrappedListeners.get(type)?.get(listener) ?? listener;
      originalRemoveEventListener(type, wrapped, options);
    }) as typeof window.removeEventListener;

    originalResizeObserver = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class MockResizeObserver {
      constructor(cb: ResizeObserverCallback) { resizeCallback = cb; }
      observe() { resizeCallback?.([], this as unknown as ResizeObserver); }
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;

    originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));

    originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = vi.fn().mockReturnValue({}) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  });

  afterEach(() => {
    cleanup?.();
    cleanup = undefined;
    window.addEventListener = originalAddEventListener;
    window.removeEventListener = originalRemoveEventListener;
    document.body.innerHTML = '';
    HTMLCanvasElement.prototype.getContext = originalGetContext;
    if (originalResizeObserver) globalThis.ResizeObserver = originalResizeObserver;
    if (originalMatchMedia) window.matchMedia = originalMatchMedia;
    vi.useRealTimers();
  });

  function setupLanding(demo = false) {
    const page = document.createElement('div');
    page.className = 'landing-page';
    const canvas = document.createElement('canvas');
    canvas.className = demo ? 'water-experiment' : 'home-scene';
    canvas.dataset.scene = 'tide';
    if (demo) canvas.setAttribute('data-demo', '');
    canvas.getBoundingClientRect = () => ({
      left: 0, top: 0, right: 400, bottom: 800, width: 400, height: 800, x: 0, y: 0, toJSON: () => ({}),
    });
    const card = document.createElement('a');
    card.className = 'landing-card';
    card.href = '/timer';
    page.append(canvas, card);
    document.body.appendChild(page);
    cleanup = mountHomeScene(canvas, 'tide');
    received.length = 0;
    return { page, canvas, card };
  }

  it('creates a persistent wave source on touch long-press and survives release', () => {
    const { page } = setupLanding();

    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 120, clientY: 200, pointerType: 'touch' }));
    vi.advanceTimersByTime(499);
    expect(received.filter(e => e.type === 'sources')).toHaveLength(0);

    vi.advanceTimersByTime(1);
    const sourceEvents = received.filter(e => e.type === 'sources');
    expect(sourceEvents).toHaveLength(1);
    expect(sourceEvents[0]).toEqual({ type: 'sources', sources: [{ u: 0.3, v: 0.25 }] });
    expect(playSound).toHaveBeenCalledTimes(1);

    // Releasing the finger and any compatibility click must keep the new source alive.
    page.dispatchEvent(pointerEvent('pointerup', { clientX: 120, clientY: 200, pointerType: 'touch' }));
    page.dispatchEvent(clickEvent(120, 200));
    expect(received.filter(e => e.type === 'sources')).toHaveLength(1);
    expect(received.filter(e => e.type === 'pointer')).toHaveLength(0);
  });

  it('removes a persistent wave source on touch tap even without a compatibility click', () => {
    const { page } = setupLanding();

    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 120, clientY: 200, pointerType: 'touch' }));
    vi.advanceTimersByTime(500);
    page.dispatchEvent(pointerEvent('pointerup', { clientX: 120, clientY: 200, pointerType: 'touch' }));
    received.length = 0;
    playSound.mockReset();

    // Tap near the source (within touchSourceRadius = 28px) without dispatching click (iOS WebKit behavior).
    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 144, clientY: 200, pointerType: 'touch', pointerId: 2 }));
    vi.advanceTimersByTime(80);
    page.dispatchEvent(pointerEvent('pointerup', { clientX: 144, clientY: 200, pointerType: 'touch', pointerId: 2 }));

    expect(received).toEqual([{ type: 'sources', sources: [] }]);
    expect(playSound).toHaveBeenCalledTimes(1);

    // A trailing compatibility click must not double-trigger a drop.
    page.dispatchEvent(clickEvent(144, 200));
    expect(received).toHaveLength(1);
    expect(playSound).toHaveBeenCalledTimes(1);
  });

  it('prevents browser contextmenu from aborting a touch long-press on open water', () => {
    const { page } = setupLanding();

    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 300, pointerType: 'touch' }));
    vi.advanceTimersByTime(400);
    const menuDuringHold = contextMenuEvent(100, 300);
    page.dispatchEvent(menuDuringHold);
    expect(menuDuringHold.defaultPrevented).toBe(true);

    vi.advanceTimersByTime(100);
    expect(received.filter(e => e.type === 'sources')).toEqual([
      { type: 'sources', sources: [{ u: 0.25, v: 0.375 }] },
    ]);

    const trailingMenu = contextMenuEvent(100, 300);
    page.dispatchEvent(trailingMenu);
    expect(trailingMenu.defaultPrevented).toBe(true);
  });

  it('cancels touch long-press on drag or multi-touch', () => {
    const { page } = setupLanding();

    // Drag beyond threshold cancels hold.
    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 100, pointerType: 'touch', pointerId: 1 }));
    page.dispatchEvent(pointerEvent('pointermove', { clientX: 100, clientY: 120, pointerType: 'touch', pointerId: 1 }));
    vi.advanceTimersByTime(600);
    expect(received.filter(e => e.type === 'sources')).toHaveLength(0);

    // Second finger cancels hold without starting a new one.
    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 100, clientY: 100, pointerType: 'touch', pointerId: 2, isPrimary: true }));
    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 200, clientY: 200, pointerType: 'touch', pointerId: 3, isPrimary: false }));
    vi.advanceTimersByTime(600);
    expect(received.filter(e => e.type === 'sources')).toHaveLength(0);
  });

  it('preserves native long-press and contextmenu on foreground cards', () => {
    const { card } = setupLanding();

    card.dispatchEvent(pointerEvent('pointerdown', { clientX: 80, clientY: 120, pointerType: 'touch' }));
    const menu = contextMenuEvent(80, 120);
    card.dispatchEvent(menu);
    vi.advanceTimersByTime(600);

    expect(menu.defaultPrevented).toBe(false);
    expect(received.filter(e => e.type === 'sources')).toHaveLength(0);
  });

  it('supports touch long-press and tap removal on /water demo canvas', () => {
    const { canvas } = setupLanding(true);

    canvas.dispatchEvent(pointerEvent('pointerdown', { clientX: 200, clientY: 400, pointerType: 'touch' }));
    vi.advanceTimersByTime(500);
    canvas.dispatchEvent(pointerEvent('pointerup', { clientX: 200, clientY: 400, pointerType: 'touch' }));
    expect(received).toEqual([{ type: 'sources', sources: [{ u: 0.5, v: 0.5 }] }]);

    received.length = 0;
    canvas.dispatchEvent(pointerEvent('pointerdown', { clientX: 200, clientY: 400, pointerType: 'touch', pointerId: 2 }));
    canvas.dispatchEvent(pointerEvent('pointerup', { clientX: 200, clientY: 400, pointerType: 'touch', pointerId: 2 }));
    expect(received).toEqual([{ type: 'sources', sources: [] }]);
  });

  it('keeps mouse long-press and single-click removal working identically', () => {
    const { page } = setupLanding();

    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 160, clientY: 240, pointerType: 'mouse' }));
    vi.advanceTimersByTime(500);
    expect(received).toEqual([{ type: 'sources', sources: [{ u: 0.4, v: 0.3 }] }]);

    page.dispatchEvent(pointerEvent('pointerup', { clientX: 160, clientY: 240, pointerType: 'mouse' }));
    page.dispatchEvent(clickEvent(160, 240));
    expect(received).toHaveLength(1);

    received.length = 0;
    page.dispatchEvent(pointerEvent('pointerdown', { clientX: 160, clientY: 240, pointerType: 'mouse' }));
    page.dispatchEvent(pointerEvent('pointerup', { clientX: 160, clientY: 240, pointerType: 'mouse' }));
    // Mouse completes on click, not pointerup.
    expect(received).toHaveLength(0);
    page.dispatchEvent(clickEvent(160, 240));
    expect(received).toEqual([{ type: 'sources', sources: [] }]);
  });
});
