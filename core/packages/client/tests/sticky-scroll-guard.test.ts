// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import StickyScrollGuard from '@/components/StickyScrollGuard';

let root: Root;
afterEach(async () => {
  await act(async () => root?.unmount());
  document.body.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function mountGuard(mobile: boolean) {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const media = { matches: mobile, addEventListener: vi.fn(), removeEventListener: vi.fn() };
  vi.stubGlobal('matchMedia', () => media);
  const frames = new Map<number, FrameRequestCallback>();
  let nextFrame = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++nextFrame, callback);
    return nextFrame;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  let resize: (entries: { target: Element }[]) => void;
  const observe = vi.fn();
  vi.stubGlobal('ResizeObserver', class {
    constructor(callback: typeof resize) { resize = callback; }
    observe = observe;
    disconnect() {}
  });
  const host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(createElement(StickyScrollGuard)));
  const viewportChanged = media.addEventListener.mock.calls[0][1] as () => void;
  const flush = () => {
    const pending = [...frames.values()]; frames.clear();
    for (const callback of pending) callback(0);
  };
  return { media, frames, resize: resize!, observe, viewportChanged, flush };
}

function createTable() {
  const tableHost = document.createElement('div');
  tableHost.className = 'sticky-scroll';
  const table = document.createElement('table');
  tableHost.append(table);
  const readWidth = vi.fn(() => 800);
  Object.defineProperties(tableHost, {
    scrollWidth: { get: readWidth },
    clientWidth: { get: () => 600 },
  });
  return { tableHost, table, readWidth };
}

it('skips mobile layout reads and restores desktop overflow after viewport or table changes', async () => {
  const { tableHost, table, readWidth } = createTable();
  document.body.append(tableHost);
  const { media, frames, resize, observe, viewportChanged, flush } = await mountGuard(true);
  table.append(document.createElement('tbody'));
  await Promise.resolve();
  expect(readWidth).not.toHaveBeenCalled();
  expect(observe).not.toHaveBeenCalled();
  media.matches = false;
  viewportChanged();
  resize([{ target: tableHost }, { target: table }]);
  expect(frames.size).toBe(1);
  expect(readWidth).not.toHaveBeenCalled();
  flush();
  expect(readWidth).toHaveBeenCalledTimes(1);
  expect(tableHost.classList.contains('stk-overflow')).toBe(true);

  readWidth.mockReturnValue(600);
  resize([{ target: table }]);
  flush();
  expect(tableHost.classList.contains('stk-overflow')).toBe(false);

  readWidth.mockReturnValue(900);
  resize([{ target: table }]);
  media.matches = true;
  viewportChanged();
  expect(frames.size).toBe(0);
  resize([{ target: table }]);
  expect(frames.size).toBe(0);
  expect(readWidth).toHaveBeenCalledTimes(2);

  media.matches = false;
  viewportChanged();
  flush();
  expect(tableHost.classList.contains('stk-overflow')).toBe(true);
});

it('limits DOM work to changed tables, including nested, moved and remounted ones', async () => {
  const { tableHost, readWidth } = createTable();
  document.body.append(tableHost);
  const { observe, frames, resize, flush } = await mountGuard(false);
  const update = async () => { await Promise.resolve(); flush(); };
  flush();
  expect(readWidth).toHaveBeenCalledTimes(1);
  // A toast, countdown, or remote status outside the table never invalidates it.
  const scan = vi.spyOn(document, 'querySelectorAll');
  const sidebar = document.createElement('aside');
  document.body.append(sidebar);
  sidebar.textContent = 'Loading';
  await Promise.resolve();
  expect(scan).not.toHaveBeenCalledWith('.sticky-scroll');
  expect(frames.size).toBe(0);
  scan.mockRestore();

  // Discovery works below the added root. Content edits only remeasure this table.
  const panel = document.createElement('section');
  const { tableHost: other, table: detail, readWidth: detailWidth } = createTable();
  panel.append(other);
  document.body.append(panel);
  await update();
  expect(observe).toHaveBeenCalledWith(detail);
  expect(other.classList.contains('stk-overflow')).toBe(true);
  detailWidth.mockReturnValue(500);
  detail.insertRow().insertCell().textContent = 'Updated';
  await update();
  expect(other.classList.contains('stk-overflow')).toBe(false);
  expect(readWidth).toHaveBeenCalledTimes(1);

  // Moving a connected nested host can change both inner and outer overflow.
  readWidth.mockReturnValue(500);
  detailWidth.mockReturnValue(800);
  tableHost.append(other);
  await update();
  expect(other.classList.contains('stk-overflow')).toBe(true);
  expect(tableHost.classList.contains('stk-overflow')).toBe(false);
  readWidth.mockReturnValue(900);
  detail.rows[0].cells[0].textContent = 'Nested update';
  await update();
  expect(tableHost.classList.contains('stk-overflow')).toBe(true);
  other.remove();
  readWidth.mockReturnValue(500);
  await update();
  expect(tableHost.classList.contains('stk-overflow')).toBe(false);
  panel.hidden = true;
  detailWidth.mockReturnValue(0);
  panel.append(other);
  await update();
  expect(other.classList.contains('stk-overflow')).toBe(false);
  panel.hidden = false;
  detailWidth.mockReturnValue(800);
  resize([{ target: detail }]);
  flush();
  expect(other.classList.contains('stk-overflow')).toBe(true);
});
