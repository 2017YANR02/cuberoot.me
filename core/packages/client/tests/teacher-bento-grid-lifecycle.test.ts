// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TeacherBentoGrid } from '@/components/teacher-directory/TeacherBentoGrid';

it('ignores a queued grid resize after the grid has unmounted', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let notify!: () => void;
  const disconnect = vi.fn();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class {
    constructor(readonly callback: () => void) {}
    observe(element: Element) {
      if (element.matches('.teacher-bento-grid')) notify = this.callback;
    }
    disconnect = disconnect;
  });
  try {
    await act(async () => root.render(createElement(TeacherBentoGrid, { blocks: [], sections: [] })));
    expect(notify).toBeTypeOf('function');
    await act(async () => root.unmount());
    expect(disconnect).toHaveBeenCalled();
    const readStyle = vi.spyOn(window, 'getComputedStyle');
    try {
      expect(notify).not.toThrow();
      expect(readStyle).not.toHaveBeenCalled();
    } finally { readStyle.mockRestore(); }
  } finally {
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('uses the current breakpoint shape, reserves public canvas height and hides the grip during editing', async () => {
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const block = { kind: 'about' as const, grid: { x: 0, y: 0, w: 2, h: 1 }, mobileGrid: { x: 0, y: 0, w: 1, h: 1 } };
  const sections = [{ block, title: 'About', content: 'Bio', empty: false }];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  try {
    await act(async () => root.render(createElement(TeacherBentoGrid, { blocks: [block], sections })));
    expect(host.querySelector<HTMLElement>('.teacher-bento-grid')?.style.getPropertyValue('--canvas-rows')).toBe('1');
    expect(host.querySelector('#about')?.getAttribute('data-shape')).toBe('landscape');

    await act(async () => root.render(createElement(TeacherBentoGrid, { blocks: [block], sections,
      controls: { selectedId: 'about', edit: vi.fn(), change: vi.fn() } })));
    expect(host.querySelector('#about')?.textContent).toBe('Bio');
    expect(host.querySelector('.teacher-bento-grip')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});

it('remeasures a selected course feed when it shrinks at the same grid width', async () => {
  const host = document.createElement('div');
  host.innerHTML = '<style>.teacher-bento-grid { --bento-columns: 4; --tile-gap: 0px; }</style>';
  document.body.append(host);
  const output = document.createElement('div');
  host.append(output);
  const root = createRoot(output);
  const block = { kind: 'courses' as const, grid: { x: 0, y: 0, w: 2, h: 1.5 } };
  const controls = { selectedId: 'courses', edit: vi.fn(), change: vi.fn() };
  const rect = (width: number, height: number) => ({ width, height } as DOMRect);
  const original = HTMLElement.prototype.getBoundingClientRect;
  const measure = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.matches('.teacher-bento-grid')) return rect(1000, 0);
    if (this.matches('.teacher-bento-face')) return rect(0, Number(this.textContent));
    return original.call(this);
  });
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  const render = (height: number) => act(async () => root.render(createElement(TeacherBentoGrid, {
    blocks: [block], sections: [{ block, title: 'Courses', content: String(height), empty: false }], controls,
  })));
  const rows = () => output.querySelector<HTMLElement>('#courses')?.style.getPropertyValue('--tile-h');
  try {
    await render(600);
    expect(rows()).toBe('2.5');
    await render(370);
    // This exercises the in-cycle mutation observer, without changing the
    // content key, dimensions or selection to reset the sizing effect.
    await act(async () => { await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))); });
    expect(rows()).toBe('1.5');
  } finally {
    await act(async () => root.unmount());
    measure.mockRestore();
    host.remove();
    vi.unstubAllGlobals();
  }
});
