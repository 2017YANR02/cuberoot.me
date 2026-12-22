import { afterEach, expect, it, vi } from 'vitest';
import { presentTimerMenu } from './native-timer-menu';

const present = vi.hoisted(() => vi.fn());
vi.mock('@capacitor/core', () => ({ registerPlugin: () => ({ present }) }));

afterEach(() => vi.unstubAllGlobals());

it('treats a payload-free iOS dismissal as cancellation and allows reopening', async () => {
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => 'light' }));
  const anchor = { isConnected: true, getBoundingClientRect: () => ({ x: 10, y: 20, width: 80, height: 44 }) } as HTMLElement;
  const menu = { groups: [{ label: '', items: [{ id: '0', label: '1P' }, { id: '1', label: '2P' }] }], selected: '0' };
  present.mockResolvedValueOnce(undefined).mockResolvedValueOnce({ id: '1' });
  await expect(presentTimerMenu(anchor, menu)).resolves.toBeUndefined();
  await expect(presentTimerMenu(anchor, menu)).resolves.toBe('1');
});
