// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import LiquidGlassChips from '@cuberoot/timer-ui/liquid-glass-chips';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('does not let a held selection mask an external value change', async () => {
  vi.useFakeTimers();
  class Observer { observe() {} unobserve() {} disconnect() {} }
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('ResizeObserver', Observer);
  vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const onChange = vi.fn();
  const render = (value: number) => act(async () => {
    root.render(<LiquidGlassChips<number> value={value} onChange={onChange}
      items={[1, 2, 3].map(item => ({ value: item, label: String(item) }))} />);
  });
  const selected = () => host.querySelector('button[data-selected]')?.textContent;
  await render(1);
  expect(selected()).toBe('1');
  const buttons = () => Array.from(host.querySelectorAll<HTMLButtonElement>('button'));
  // The parent declines the click, then an unrelated source changes the value.
  await act(async () => { buttons()[1].click(); });
  expect(onChange).toHaveBeenCalledWith(2);
  await render(3);
  expect(selected()).toBe('3');
  // Clicking the already selected option never holds anything.
  onChange.mockClear();
  await act(async () => { buttons()[2].click(); });
  await render(1);
  expect(selected()).toBe('1');
  await act(async () => { root.unmount(); });
});
