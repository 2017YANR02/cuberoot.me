// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Longform } from '@/app/[lang]/wca/prediction/_components/components/Longform';

const { loadChapter } = vi.hoisted(() => ({ loadChapter: vi.fn() }));
vi.mock('@/app/[lang]/wca/prediction/_components/data/longform/solver_software', () => {
  loadChapter();
  return { SOLVER_SOFTWARE_EN: '## Search\n\n**Example** with IDA*\n\nUnpaired ` marker' };
});

it('loads text on approach and consumes unmatched formatting characters as literals', async () => {
  let reveal!: () => void;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('IntersectionObserver', class {
    constructor(notify: (entries: { isIntersecting: boolean }[]) => void) {
      reveal = () => notify([{ isIntersecting: true }]);
    }
    observe() {}
    disconnect() {}
  });
  const host = document.createElement('div');
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(Longform, { chapter: 'solver_software' })));
    expect(host.querySelector('.pred-longform-placeholder')).toBeTruthy();
    expect(loadChapter).not.toHaveBeenCalled();
    await act(async () => reveal());
    await act(async () => vi.dynamicImportSettled());
    expect(loadChapter).toHaveBeenCalledOnce();
    expect(host.querySelector('strong')?.textContent).toBe('Example');
    expect(host.textContent).toContain('IDA*');
    expect(host.textContent).toContain('Unpaired ` marker');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});
