// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { URL as NodeURL } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { forwardWaterGesture, waterGesture, waterGestureEvent } from './water-gesture';
import type { SceneEvent } from './home-scene-renderer';

const received: SceneEvent[] = [];
const playSound = vi.fn();

vi.mock('./drop-sound', () => ({
  readDropSound: () => true,
}));

vi.mock('./home-water-sound', () => ({
  createDropSound: () => ({
    play: playSound,
    close: vi.fn(),
    dispose: vi.fn(),
  }),
}));

vi.mock('./home-scene-renderer', () => ({
  createSceneRenderer: () => (event: SceneEvent) => {
    received.push(event);
  },
}));

vi.mock('./home-tiles', () => ({
  tilePalette: () => ({ red: '#f00', blue: '#00f', dpr: 2 }),
}));

import { mountHomeScene } from './home-scene';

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

  it.each([
    ['tools', '/zh', 'landing-page'],
    ['competition', '/en/wca/comp', 'calendar-page'],
    ['competition', '/zh/wca/comp/LishuiOpen2026?view=podium', 'comp-detail-page'],
  ])('maps %s taps on %s to the host canvas and ignores controls, drags and hidden frames', (tab, path, pageClass) => {
    const { page, card } = setupLanding();
    page.className = 'app-shell app-shell--' + tab;
    const content = document.createElement('div');
    content.className = pageClass;
    page.append(content);
    content.append(card);
    const frame = document.createElement('iframe');
    frame.getBoundingClientRect = () => new DOMRect(20, 60, 360, 720);
    page.append(frame);
    const origin = 'capacitor://localhost';
    const parent = { postMessage(data: { type: string }, destination: string) {
      if (data.type === waterGestureEvent && destination === origin) forwardWaterGesture(frame, data);
    } };
    const handlers: Record<string, (event: unknown) => void> = {};
    const script = readFileSync(new NodeURL('../embedded-layout.js', import.meta.url), 'utf8');
    const embedded = document.implementation.createHTMLDocument();
    Object.defineProperty(embedded, 'hidden', { value: false });
    runInNewContext(`(() => { ${script} })()`, {
      location: new URL(path, 'https://cuberoot.me'), URL, styles: '', parentOrigins: [origin],
      document: embedded, MutationObserver,
      window: { name: 'cuberoot-mobile-tools', parent, innerWidth: 720, innerHeight: 1440,
        setTimeout, clearTimeout, addEventListener(type: string, fn: (event: unknown) => void) { handlers[type] = fn; } },
    });
    const init = (enabled: boolean) => handlers.message({ source: parent, origin, data: {
      type: 'cuberoot:mobile:init', surface: 'tools', hostBackdrop: true, waterGesture: { ...waterGesture, enabled },
    } });
    init(true);
    const touch = { target: content, isTrusted: true, isPrimary: true, pointerType: 'touch', pointerId: 3, button: 0, clientX: 180, clientY: 360 };
    const prevented = (type: 'selectstart' | 'contextmenu') => {
      const event = new Event(type, { cancelable: true });
      handlers[type](event);
      return event.defaultPrevented;
    };
    handlers.pointerdown(touch);
    handlers.pointerup(touch);
    expect(received).toEqual([expect.objectContaining({ type: 'pointer', tap: true, x: 110, y: 240 })]);
    handlers.pointerdown({ ...touch, target: card });
    expect(prevented('contextmenu')).toBe(false);
    expect(prevented('selectstart')).toBe(false);
    handlers.pointerup(touch);
    const heading = document.createElement('h2');
    heading.textContent = 'Recent competitions';
    content.append(heading);
    handlers.pointerdown({ ...touch, target: heading });
    expect(prevented('selectstart')).toBe(false);
    handlers.pointerup(touch);
    const table = document.createElement('table');
    content.append(table);
    handlers.pointerdown({ ...touch, target: table.insertRow().insertCell() });
    expect(prevented('selectstart')).toBe(false);
    handlers.pointerup(touch);
    handlers.pointerdown(touch);
    handlers.pointermove({ ...touch, clientX: 210 });
    handlers.pointerup(touch);
    handlers.pointerdown(touch);
    handlers.scroll({});
    expect(prevented('selectstart')).toBe(false);
    expect(content.hasAttribute('data-home-blank-press')).toBe(false);
    handlers.pointerup(touch);
    frame.hidden = true;
    handlers.pointerdown(touch);
    handlers.pointerup(touch);
    expect(received).toHaveLength(1);
    frame.hidden = false;
    handlers.pointerdown(touch);
    expect(content.hasAttribute('data-home-blank-press')).toBe(true);
    expect(prevented('selectstart')).toBe(true);
    vi.advanceTimersByTime(waterGesture.holdMs);
    expect(prevented('contextmenu')).toBe(true);
    expect(prevented('selectstart')).toBe(true);
    handlers.pointerup(touch);
    expect(content.hasAttribute('data-home-blank-press')).toBe(false);
    expect(prevented('selectstart')).toBe(false);
    expect(received[1]).toEqual({ type: 'sources', sources: [{ u: 110 / 400, v: 240 / 800 }] });
    init(false);
    handlers.pointerdown(touch);
    vi.advanceTimersByTime(waterGesture.holdMs);
    expect(prevented('selectstart')).toBe(true);
    handlers.pointercancel(touch);
    expect(prevented('selectstart')).toBe(false);
    expect(received).toHaveLength(2);
  });

  it('only drops on open water on the standalone competition page', () => {
    const { page } = setupLanding();
    page.className = 'comp-detail-page';
    const table = document.createElement('table');
    const heading = document.createElement('h2');
    heading.textContent = 'Podium';
    page.append(table, heading);
    const point = { clientX: 240, clientY: 300 };
    for (const target of [table.insertRow().insertCell(), heading, page]) {
      target.dispatchEvent(pointerEvent('pointerdown', point));
      target.dispatchEvent(pointerEvent('pointerup', point));
    }
    expect(playSound).toHaveBeenCalledTimes(1);
    expect(received).toEqual([expect.objectContaining({ type: 'pointer', tap: true, x: 240, y: 300 })]);
  });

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
    expect(playSound).not.toHaveBeenCalled();

    // A trailing compatibility click must not double-trigger a drop.
    page.dispatchEvent(clickEvent(144, 200));
    expect(received).toHaveLength(1);
    expect(playSound).not.toHaveBeenCalled();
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

  it.each(['touch', 'mouse'])('keeps %s taps on homepage controls silent without triggering waves', pointerType => {
    const { page, card } = setupLanding();
    card.removeAttribute('href');
    page.insertAdjacentHTML('beforeend', '<a><span>Link</span></a><button>Go</button><form role="search"><input></form>');
    const point = { clientX: 80, clientY: 120, pointerType };
    for (const target of page.querySelectorAll('.landing-card, a span, button, form, input')) {
      target.dispatchEvent(pointerEvent('pointerdown', point));
      target.dispatchEvent(pointerEvent('pointerup', point));
      target.dispatchEvent(clickEvent(80, 120));
    }
    expect(received).toHaveLength(0);
    expect(playSound).not.toHaveBeenCalled();

    page.dispatchEvent(pointerEvent('pointerdown', point));
    page.dispatchEvent(pointerEvent('pointerup', point));
    page.dispatchEvent(clickEvent(80, 120));
    expect(received).toEqual([expect.objectContaining({ type: 'pointer', tap: true })]);
    expect(playSound).toHaveBeenCalledTimes(1);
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
