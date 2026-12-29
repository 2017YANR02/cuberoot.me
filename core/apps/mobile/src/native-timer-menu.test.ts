import { afterEach, expect, it, vi } from 'vitest';
import { initializeTimerMenuAnchors, presentTimerMenu } from './native-timer-menu';

const present = vi.hoisted(() => vi.fn());
const listen = vi.hoisted(() => vi.fn());
vi.mock('@capacitor/core', () => ({ registerPlugin: () => ({
  present, needsTouchAnchors: async () => ({ needed: true }), setTouchAnchors: vi.fn(), addListener: listen,
}) }));

afterEach(() => vi.unstubAllGlobals());

it('treats a payload-free iOS dismissal as cancellation and allows reopening', async () => {
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => 'light' }));
  const anchor = { isConnected: true, getBoundingClientRect: () => ({ x: 10, y: 20, width: 80, height: 44 }) } as HTMLElement;
  const menu = { groups: [{ label: '', items: [{ id: '0', label: '1P' }, { id: '1', label: '2P' }] }], selected: '0' };
  present.mockResolvedValueOnce(undefined).mockResolvedValueOnce({ id: '1' });
  await expect(presentTimerMenu(anchor, menu)).resolves.toBeUndefined();
  await expect(presentTimerMenu(anchor, menu)).resolves.toBe('1');
});

it('finishes deferred iOS anchor taps rejected during timing and supplies accepted menus just once', async () => {
  const trigger = {
    isConnected: true, disabled: false, matches: () => false, closest: () => null,
    contains: () => true, getAttribute: () => 'Players', click: vi.fn(),
    getBoundingClientRect: () => ({ x: 0, y: 0, width: 44, height: 44 }),
  };
  vi.stubGlobal('window', { addEventListener: vi.fn() });
  vi.stubGlobal('document', { querySelectorAll: () => [trigger], elementFromPoint: vi.fn(), addEventListener: vi.fn() });
  vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => 'light' }));
  vi.stubGlobal('ResizeObserver', class { observe() {} });
  vi.stubGlobal('MutationObserver', class { observe() {} });
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => callback());
  await initializeTimerMenuAnchors();
  const request = listen.mock.calls[0][1];
  present.mockClear();
  request({ key: 1 }); // No presenter claims a blocked click.
  expect(present).toHaveBeenCalledWith({ key: 1, groups: [] });
  const groups = [{ label: 'Players', items: [{ id: '1', label: '1P' }] }];
  trigger.click.mockImplementation(() => presentTimerMenu(trigger as unknown as HTMLElement, { groups }));
  request({ key: 1 });
  expect(present).toHaveBeenLastCalledWith(expect.objectContaining({ key: 1, groups }));
  expect(present).toHaveBeenCalledTimes(2);
});
