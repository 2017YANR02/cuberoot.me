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
      controls: { selectedId: 'about', editor: 'Editing', edit: vi.fn(), change: vi.fn() } })));
    expect(host.querySelector('#about')?.textContent).toBe('Editing');
    expect(host.querySelector('.teacher-bento-grip')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
