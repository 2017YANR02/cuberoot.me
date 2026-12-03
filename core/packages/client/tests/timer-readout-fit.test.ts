// @vitest-environment jsdom
import { act, createElement, createRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimingSurface, SegmentTime, shouldIgnoreTimerTarget } from '@cuberoot/timer-ui';

describe('shared timer complete-readout fitting', () => {
  let host: HTMLDivElement, root: Root;
  let notify: ResizeObserverCallback;
  let frames: FrameRequestCallback[];
  let available: number, natural: number, column: number;
  const disconnect = vi.fn();
  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    frames = []; available = 320; natural = 600; column = 0;
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) { notify = callback; }
      observe() {}
      disconnect = disconnect;
    });
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => { frames.push(callback); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    host = document.createElement('div'); document.body.append(host); root = createRoot(host);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('timing-surface-core') ? available
        : this.classList.contains('timer-display-wrap') ? column : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: natural * (Number(this.style.getPropertyValue('--timer-readout-fit')) || 1) } as DOMRect;
    });
  });
  afterEach(async () => { await act(async () => root.unmount()); host.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
  const render = (text: string) => act(async () => root.render(createElement(TimingSurface, {
    phase: 'stopped', colorClass: '', fontSize: '100px', surfaceRef: createRef<HTMLDivElement>(),
    digits: createElement(SegmentTime, { text }),
  })));
  const fit = () => Number(host.querySelector<HTMLElement>('.timer-display-value')!.style.getPropertyValue('--timer-readout-fit')) || 1;
  const resize = async () => act(async () => { notify([], {} as ResizeObserver); const pending = frames.splice(0); pending.forEach((callback) => callback(0)); });

  it('moves one preview between the canvas and footer on rotation without replacing the readout or leaking observers', async () => {
    const callbacks: ResizeObserverCallback[] = [];
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) { callbacks.push(callback); }
      observe() {}
      disconnect = disconnect;
    });
    const footer = document.createElement('div');
    document.body.append(footer);
    const draw = () => act(async () => root.render(createElement(TimingSurface, {
      layout: 'solo', phase: 'idle', colorClass: '', surfaceRef: createRef<HTMLDivElement>(),
      digits: '0.00', cornerSlot: createElement('span', null, 'preview'), previewHost: footer,
    })));
    try {
      await draw();
      const readout = host.querySelector('.timer-display-value');
      for (const docked of [true, true, false, true, false]) {
        footer.style.setProperty('--timer-preview-docked', docked ? '1' : '0');
        await act(async () => callbacks.forEach(callback => callback([], {} as ResizeObserver)));
        expect(document.querySelectorAll('.timing-surface-cube')).toHaveLength(1);
        expect(Boolean(footer.querySelector('.timing-surface-cube'))).toBe(docked);
        expect(host.querySelector('.timer-display-value')).toBe(readout);
      }
      expect(callbacks).toHaveLength(2);
      await act(async () => root.render(null));
      expect(disconnect).toHaveBeenCalledTimes(2);
      expect(footer.childElementCount).toBe(0);
    } finally { footer.remove(); }
  });

  it.each(['DNF', 'DNS'])('keeps %s as text while drawing its LCD capital D, then returns to numeric timing', async (penalty) => {
    await render(penalty);
    const readout = host.querySelector('.timer-display-value')!;
    expect(readout.textContent).toBe(penalty);
    expect(readout.querySelector('.timer-capital-d-text')?.textContent).toBe('D');
    expect(readout.querySelectorAll('.timer-capital-d-segments path')).toHaveLength(6);
    expect(readout.querySelector('.timer-capital-d-segments')?.getAttribute('aria-hidden')).toBe('true');
    await render('12.34');
    expect(readout.textContent).toBe('12.34');
    expect(readout.querySelector('svg')).toBeNull();
  });

  it.each(['solo', 'net', 'local'] as const)('owns %s scramble order, shared font scale and a timing-enabled stable preview frame', async (layout) => {
    const surfaceRef = createRef<HTMLDivElement>();
    const draw = (live: boolean) => act(async () => root.render(createElement(TimingSurface, {
      layout, phase: 'idle', colorClass: '', surfaceRef, fontScale: 1.2,
      digits: '0.00', scrambleSlot: createElement('span', null, 'R U'),
      cornerSlot: createElement('div', null, live ? 'live cube' : 'scramble preview'),
    })));
    await draw(false);
    const surface = surfaceRef.current!;
    const core = host.querySelector('.timing-surface-core');
    const frame = host.querySelector('.timing-surface-cube-frame');
    expect(surface.classList.contains(`timing-surface--${layout}`)).toBe(true);
    expect(surface.firstElementChild?.classList.contains('timing-surface-scramble-top')).toBe(true);
    expect(host.querySelector<HTMLElement>('.timer-display')!.style.fontSize)
      .toContain(layout === 'local' ? 'clamp(40px, 8vw, 80px)' : 'clamp(48px, 10vw, 132px)');
    expect(frame?.hasAttribute('data-no-timer')).toBe(false);
    expect(shouldIgnoreTimerTarget(frame!.firstElementChild)).toBe(false);
    await draw(true);
    expect(host.querySelector('.timing-surface-core')).toBe(core);
    expect(host.querySelector('.timing-surface-cube-frame')).toBe(frame);
    expect(frame?.textContent).toBe('live cube');
  });

  it.each(['48:13.98', '1:48:13.982', '1:48:13.982+'])('shrinks the complete %s while retaining every digit and punctuation node', async (text) => {
    await render(text);
    expect(fit()).toBe(0.53);
    expect(host.querySelector('.timer-display-value')!.textContent).toBe(text.replaceAll(':', ''));
    expect(host.querySelectorAll('.timer-colon')).toHaveLength(text.split(':').length - 1);
  });
  it('grows back to the requested size for a shorter time and refits on rotation/font-width changes', async () => {
    await render('48:13.98'); expect(fit()).toBe(0.53);
    natural = 150; await render('0.00'); await resize(); expect(fit()).toBe(1);
    natural = 400; available = 200; await resize(); expect(fit()).toBe(0.495);
    available = 800; await resize(); expect(fit()).toBe(1);
  });
  it('fits the assigned readout column without remounting, then restores full width when preview closes', async () => {
    available = 800; column = 300;
    const draw = (preview: boolean) => act(async () => root.render(createElement(TimingSurface, {
      layout: 'solo', phase: 'stopped', colorClass: '', surfaceRef: createRef<HTMLDivElement>(),
      digits: '1:48:13.982+', cornerSlot: preview ? createElement('span', null, 'cube') : undefined,
    })));
    await draw(true);
    const core = host.querySelector<HTMLElement>('.timing-surface-core')!;
    const readout = host.querySelector('.timer-display-value');
    expect(host.querySelector('.timing-surface')?.hasAttribute('data-cube-preview')).toBe(true);
    core.style.setProperty('--timer-readout-side-preview', '1');
    await resize(); expect(fit()).toBe(0.496666);
    await resize(); expect(fit()).toBe(0.496666);
    column = 220; await resize(); expect(fit()).toBe(0.363333);
    column = 0; await resize(); expect(fit()).toBe(1);
    column = 300; await resize(); expect(fit()).toBe(0.496666);
    await draw(false); core.style.removeProperty('--timer-readout-side-preview'); await resize();
    expect(host.querySelector('.timing-surface')?.hasAttribute('data-cube-preview')).toBe(false);
    expect(host.querySelector('.timing-surface-core')).toBe(core);
    expect(host.querySelector('.timer-display-value')).toBe(readout);
    expect(fit()).toBe(1);
  });
  it('ignores the content-sized wrapper in ordinary flow instead of shrinking again on every callback', async () => {
    await render('1:48:13.982+');
    expect(fit()).toBe(0.53);
    for (let pass = 0; pass < 4; pass++) {
      column = natural * fit();
      await resize();
      expect(fit()).toBe(0.53);
    }
  });
  it('does no per-tick fitting and cancels a queued resize when unmounted', async () => {
    await render('12.34');
    const measurements = vi.mocked(HTMLElement.prototype.getBoundingClientRect).mock.calls.length;
    await render('12.35');
    expect(vi.mocked(HTMLElement.prototype.getBoundingClientRect).mock.calls.length).toBe(measurements);
    notify([], {} as ResizeObserver);
    await act(async () => root.render(null));
    expect(disconnect).toHaveBeenCalled();
    expect(cancelAnimationFrame).toHaveBeenCalledWith(1);
  });

  it('keeps the upper scramble outside the readout and cube stack as its content changes', async () => {
    const surfaceRef = createRef<HTMLDivElement>();
    const draw = async (scramble: string) => act(async () => root.render(createElement(TimingSurface, {
      phase: 'idle', colorClass: '', fontSize: '100px', surfaceRef,
      digits: '0.00', scrambleAbove: true,
      scrambleSlot: createElement('div', { 'data-scramble': true }, scramble),
      cornerSlot: createElement('div', { 'data-cube': true }, 'cube'),
    })));
    await draw('R U');
    const core = host.querySelector('.timing-surface-core');
    const cube = host.querySelector('[data-cube]');
    expect(host.querySelector('.timing-surface-scramble-top')?.parentElement).toBe(surfaceRef.current);
    expect(core?.querySelector('[data-scramble]')).toBeNull();
    expect(core?.querySelector('[data-cube]')).toBe(cube);
    await draw('R U '.repeat(100));
    expect(host.querySelector('.timing-surface-core')).toBe(core);
    expect(host.querySelector('[data-cube]')).toBe(cube);
    expect(core?.querySelector('[data-scramble]')).toBeNull();
  });

  it('does not chase fractional font-layout rounding on its own resize notification', async () => {
    await render('48:13.98');
    const initial = fit();
    // Real glyph and colon spans are rounded separately by browser layout.
    // The old ratio-only tolerance oscillated at 60fps for a 375px viewport.
    vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockImplementation(() => ({ width: 317.984375 }) as DOMRect);
    await resize();
    expect(fit()).toBe(initial);
    await resize();
    expect(fit()).toBe(initial);
  });

  it('suppresses Apple long-press defaults on the solo pad and its outer space while allowing controls and scroll', async () => {
    vi.stubGlobal('CSS', { supports: (name: string) => name === '-webkit-touch-callout' });
    host.classList.add('timer-solo-main');
    await act(async () => root.render(createElement(TimingSurface, {
      layout: 'solo', phase: 'idle', colorClass: '', surfaceRef: createRef<HTMLDivElement>(),
      digits: '0.00', scrambleSlot: createElement('span', null, 'R U'),
      children: createElement('a', { href: '#competition' }, 'Competition'),
    })));
    const pad = host.querySelector('.timing-surface-core')!;
    const scramble = host.querySelector('.timing-surface-scramble-top')!;
    const link = host.querySelector('a')!;
    const dispatch = (target: Element, type: string) => target.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }));
    for (const type of ['touchstart', 'selectstart', 'contextmenu']) {
      expect(dispatch(host, type)).toBe(false);
      expect(dispatch(pad, type)).toBe(false);
      expect(dispatch(link, type)).toBe(true);
    }
    Object.defineProperty(scramble, 'scrollHeight', { value: 300 });
    expect(dispatch(scramble, 'touchstart')).toBe(true);
    host.setAttribute('data-layout-editing', '');
    expect(dispatch(pad, 'touchstart')).toBe(true);
    host.removeAttribute('data-layout-editing');
    await act(async () => root.render(null));
    expect(dispatch(host, 'touchstart')).toBe(true);
  });

  it('blocks native readout menus while preserving scramble scrolling, pointer input and text fields', async () => {
    const down = vi.fn();
    const up = vi.fn();
    await act(async () => root.render(createElement(TimingSurface, {
      phase: 'idle', colorClass: '', fontSize: '100px', surfaceRef: createRef<HTMLDivElement>(),
      digits: createElement(SegmentTime, { text: '1:23.45' }),
      onPointerDown: down, onPointerUp: up,
      scrambleSlot: createElement('span', { className: 'scramble-moves' }, 'R U'),
      children: createElement('textarea', { 'data-no-timer': true }),
    })));
    const colon = host.querySelector('.timer-colon')!;
    const moves = host.querySelector('.scramble-moves')!;
    const input = host.querySelector('textarea')!;
    for (const type of ['touchstart', 'selectstart', 'contextmenu']) {
      expect(colon.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))).toBe(false);
      expect(moves.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))).toBe(true);
      expect(input.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))).toBe(true);
    }
    colon.dispatchEvent(new Event('pointerdown', { bubbles: true, cancelable: true }));
    colon.dispatchEvent(new Event('pointerup', { bubbles: true, cancelable: true }));
    expect(down).toHaveBeenCalledTimes(1);
    expect(up).toHaveBeenCalledTimes(1);
    const stripAction = vi.fn();
    const strip = moves.parentElement!;
    strip.setAttribute('data-interactive', 'true');
    strip.addEventListener('click', stripAction);
    expect(moves.dispatchEvent(new Event('touchstart', { bubbles: true, cancelable: true }))).toBe(true);
    moves.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(stripAction).toHaveBeenCalledTimes(1);
    expect(moves.dispatchEvent(new Event('contextmenu', { bubbles: true, cancelable: true }))).toBe(true);
    await act(async () => root.render(null));
    expect(colon.dispatchEvent(new Event('contextmenu', { bubbles: true, cancelable: true }))).toBe(true);
  });
});
