// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import LiquidGlassChips from '@cuberoot/timer-ui/liquid-glass-chips';

it.each([
  ['competitions', '/zh/wca/comp/LishuiOpen2026'],
  ['all', '/zh/other'],
])('keeps Glisse until UIKit accepts and checks current typed keys in %s mode', async (scope, path) => {
  const doc = document.implementation.createHTMLDocument();
  Object.defineProperty(doc, 'hidden', { value: false });
  doc.documentElement.dataset.theme = 'light';
  const parent = { postMessage: vi.fn() };
  const postMessage = vi.fn(async (_message: unknown) => true);
  const win = Object.assign(new EventTarget(), {
    parent, top: parent, name: 'cuberoot-mobile-tools', visualViewport: Object.assign(new EventTarget(), { scale: 1 }),
    webkit: { messageHandlers: { cubeRootHomeToolbar: { postMessage } } },
  });
  class Observer { observe() {} unobserve() {} disconnect() {} }
  const context = {
    document: doc, window: win, getComputedStyle, location: new URL(path, 'https://cuberoot.me'),
    cubeRootSegmentScope: scope, innerWidth: 400, innerHeight: 800, scrollX: 0, scrollY: 0,
    MutationObserver: Observer, ResizeObserver: Observer, requestAnimationFrame: vi.fn(), setTimeout: vi.fn(),
    cubeRootSelectSegment: vi.fn(),
  };
  const root = createRoot(doc.body);
  const onChange = vi.fn();
  const onCommit = vi.fn();
  const render = (values: (string | number)[]) => act(async () => {
    root.render(<LiquidGlassChips<string | number> value={1} onChange={onChange} onCommit={onCommit}
      items={values.map(value => ({ value, label: String(value), disabled: value === 2 }))} />);
  });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', Observer);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  try {
    runInNewContext(readFileSync('apple/home-toolbar.js', 'utf8'), context);
    await render([1, '1', 2]);
    const host = doc.querySelector<HTMLElement>('.segment-viewport')!;
    host.getBoundingClientRect = host.firstElementChild!.getBoundingClientRect = () => new DOMRect(10, 80, 280, 32);
    doc.elementFromPoint = () => host;
    const present = (epoch: number) => win.dispatchEvent(Object.assign(new Event('message'), {
      source: parent, data: { type: 'cuberoot:home-toolbar:geometry', session: 'session', epoch,
        viewport: { x: 0, y: 62, width: 400, height: 800 } },
    }));
    present(1);
    expect(host.hasAttribute('data-apple-segments')).toBe(false);
    await Promise.resolve();
    expect(host.hasAttribute('data-apple-segments')).toBe(true);
    const { segments: [row] } = postMessage.mock.calls[0][0] as { segments: { id: string, selected: number }[] };
    expect(row.selected).toBe(0);
    const choose = () => context.cubeRootSelectSegment(row.id, 1, JSON.stringify('1'));
    await act(async () => { choose(); });
    expect(onChange).toHaveBeenCalledExactlyOnceWith('1');
    expect(onCommit).toHaveBeenCalledTimes(1);
    context.cubeRootSelectSegment(row.id, 2, '2');
    await render(['1', 1, 2]);
    choose();
    expect(onCommit).toHaveBeenCalledTimes(1);
    postMessage.mockResolvedValue(false);
    present(2);
    await Promise.resolve();
    expect(host.hasAttribute('data-apple-segments')).toBe(false);
    if (scope === 'competitions') {
      context.location.pathname = '/zh/other';
      postMessage.mockResolvedValue(true);
      present(3);
      await Promise.resolve();
      expect(postMessage).toHaveBeenLastCalledWith(expect.objectContaining({ clear: true }));
      expect(host.hasAttribute('data-apple-segments')).toBe(false);
    }
  } finally {
    await act(async () => root.unmount());
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
});

it('drops the local timer controls on start and ignores a late native acknowledgement', async () => {
  const doc = document.implementation.createHTMLDocument();
  Object.defineProperty(doc, 'hidden', { value: false });
  doc.documentElement.dataset.theme = 'dark';
  doc.body.innerHTML = '<main class="app-shell app-shell--timer"><div><div><button>A</button><button>B</button></div></div></main>';
  const shell = doc.querySelector('main')!;
  shell.style.overflowY = 'auto';
  Object.defineProperties(shell, { clientHeight: { value: 700 }, scrollHeight: { value: 860 } });
  shell.getBoundingClientRect = () => new DOMRect(0, 40, 400, 700);
  const host = doc.querySelector('div')!;
  host.dataset.crSegments = JSON.stringify({ name: 'Mode', selected: 0,
    items: ['A', 'B'].map(key => ({ key, label: key, disabled: false, icon: '' })) });
  host.getBoundingClientRect = host.firstElementChild!.getBoundingClientRect = () => new DOMRect(10, 50, 140, 32);
  doc.elementFromPoint = () => host;
  const replies: ((value: boolean) => void)[] = [];
  const postMessage = vi.fn(() => new Promise<boolean>(resolve => replies.push(resolve)));
  const win = new EventTarget();
  Object.assign(win, { top: win, visualViewport: Object.assign(new EventTarget(), { scale: 1 }),
    webkit: { messageHandlers: { cubeRootHomeToolbar: { postMessage } } } });
  let layout!: () => void;
  class Observer { observe() {} unobserve() {} }
  runInNewContext(readFileSync('apple/home-toolbar.js', 'utf8'), {
    document: doc, window: win, crypto, getComputedStyle, cubeRootSegmentScope: 'competitions+timer',
    innerWidth: 400, innerHeight: 800, MutationObserver: Observer, ResizeObserver: Observer,
    requestAnimationFrame: (callback: () => void) => { layout = callback; },
  });
  expect(postMessage).toHaveBeenCalledWith(expect.objectContaining({
    visible: false, segments: [expect.objectContaining({ name: 'Mode', fixed: true,
      scrollBox: { x: 0, y: 40, width: 400, height: 700 } })],
  }));
  shell.classList.add('is-solving');
  win.dispatchEvent(new Event('resize'));
  layout();
  expect(postMessage).toHaveBeenLastCalledWith({ session: expect.any(String), epoch: 2, visible: false, reuse: false });
  replies[0](true);
  await Promise.resolve();
  expect(host.hasAttribute('data-apple-segments')).toBe(false);
});
