// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { useGuardedTimerMenu } from './use-guarded-timer-menu';

it('serializes presentations, discards stale choices and unblocks on cancellation or failure', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  let running = false;
  const key = (type: string) => window.dispatchEvent(new KeyboardEvent(type, { code: 'Space', cancelable: true }));
  let finish!: (result?: string) => void;
  const present = vi.fn(() => new Promise<string | undefined>(resolve => { finish = resolve; }));
  let guarded!: ReturnType<typeof useGuardedTimerMenu>;
  function Probe() {
    guarded = useGuardedTimerMenu(present, () => running);
    return <button />;
  }
  try {
    await act(async () => root.render(<Probe />));
    const trigger = host.querySelector('button')!;
    const open = () => guarded.menu!(trigger, { groups: [] });
    for (const reason of ['disabled', 'running', 'dismissed', 'selected']) {
      let choice!: ReturnType<typeof open>;
      await act(async () => {
        choice = open();
        expect(guarded.pending.current).toBe(true);
        await expect(open()).resolves.toBeUndefined();
      });
      expect(guarded.open).toBe(true);
      expect(key('keydown')).toBe(false);
      expect(key('keyup')).toBe(false);
      expect(present).toHaveBeenCalledTimes(1);
      present.mockClear();
      trigger.disabled = reason === 'disabled';
      running = reason === 'running';
      await act(async () => {
        finish(reason === 'dismissed' ? undefined : '222');
        await expect(choice).resolves.toBe(reason === 'selected' ? '222' : undefined);
      });
      trigger.disabled = false;
      running = false;
      expect(guarded.open).toBe(false);
      expect(key('keydown')).toBe(true);
      expect(key('keyup')).toBe(true);
      expect(guarded.pending.current).toBe(false);
    }
    present.mockRejectedValueOnce(new Error('presentation failed'));
    await act(async () => { await expect(open()).resolves.toBeUndefined(); });
    expect(guarded.open).toBe(false);
    expect(guarded.pending.current).toBe(false);
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
  }
});
