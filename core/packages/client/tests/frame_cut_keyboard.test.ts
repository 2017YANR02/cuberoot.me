// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { CutPanel } from '@/app/[lang]/frame-count/CutPanel';
import { uncut } from '@/app/[lang]/frame-count/cut-project';

vi.mock('@/hooks/useT', () => ({ useT: () => (_zh: string, en: string) => en }));
vi.mock('@/components/Tooltip', () => ({ Tooltip: () => null }));

it('keeps a single clip keyboard binding through frame changes and edits at the live playhead', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const root = createRoot(document.createElement('div'));
  const target: EventTarget = window;
  const add = vi.spyOn(target, 'addEventListener');
  const remove = vi.spyOn(target, 'removeEventListener');
  const segments = [{ start: 0, end: 120 }];
  const props = { file: new File([], 'test.mp4'), total: 120, current: 0, segments, edit: vi.fn(), seek: vi.fn(),
    time: (n: number) => n / 30, onBusy: vi.fn(), folder: async () => null, notify: vi.fn() };
  const render = async (frame: number, dragging = false) => act(async () =>
    root.render(createElement(CutPanel, { ...props, frame, history: dragging ? { ...uncut, preview: segments } : uncut })));
  const split = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 's', cancelable: true }));
  try {
    await render(0);
    await render(10);
    await render(20, true);
    split();
    expect(props.edit).not.toHaveBeenCalled();
    await render(30);
    split();
    expect(props.edit).toHaveBeenCalledExactlyOnceWith({ type: 'split', frame: 30, total: 120 });
    expect(add.mock.calls.filter(([event]) => event === 'keydown')).toHaveLength(1);
    expect(remove.mock.calls.filter(([event]) => event === 'keydown')).toHaveLength(0);
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
  split();
  expect(props.edit).toHaveBeenCalledOnce();
});
