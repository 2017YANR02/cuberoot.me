import { beforeEach, describe, expect, it, vi } from 'vitest';
const m = vi.hoisted(() => ({ platform: 'ios', native: vi.fn(), app: vi.fn(), pending: vi.fn(), launch: vi.fn(), remove: vi.fn() }));
vi.mock('@capacitor/core', () => ({ Capacitor: { getPlatform: () => m.platform, isNativePlatform: () => true }, registerPlugin: () => ({
  addListener: m.native, pendingNotification: m.pending,
}) }));
vi.mock('@capacitor/app', () => ({ App: { addListener: m.app, getLaunchUrl: m.launch } }));
import { notificationOpenUrl } from '@cuberoot/shared/notification-push';
const tap = { kind: 'comp_announcement' as const, notificationId: '42', recipientUid: '7', link: '/wca/comp/Test2026' };
let addNotificationOpenListener: typeof import('../src/native/notification-open').addNotificationOpenListener;
beforeEach(async () => {
  vi.clearAllMocks();
  // The appUrlOpen owner keeps module state, so every case starts from a fresh module graph.
  vi.resetModules();
  m.native.mockResolvedValue({ remove: m.remove }); m.app.mockResolvedValue({ remove: m.remove });
  m.pending.mockResolvedValue({ notification: tap }); m.launch.mockResolvedValue({ url: notificationOpenUrl('me.cuberoot.app', tap) });
  ({ addNotificationOpenListener } = await import('../src/native/notification-open'));
});
describe('native notification handoff', () => {
  it('attaches before reading iOS cold state and forwards foreground taps without opening a browser', async () => {
    m.platform = 'ios'; const listener = vi.fn();
    const handle = await addNotificationOpenListener(listener);
    expect(m.native.mock.invocationCallOrder[0]).toBeLessThan(m.pending.mock.invocationCallOrder[0]);
    expect(listener).toHaveBeenCalledWith(tap);
    m.native.mock.calls[0][1]({ ...tap, notificationId: '43' });
    m.native.mock.calls[0][1]({ ...tap, link: 'https://evil.test' });
    expect(listener).toHaveBeenCalledTimes(2);
    await handle.remove(); expect(m.remove).toHaveBeenCalledTimes(2);
  });
  it('uses the same Android callback for cold intents and appUrlOpen, excluding auth callbacks', async () => {
    m.platform = 'android'; const listener = vi.fn();
    const handle = await addNotificationOpenListener(listener);
    expect(m.app.mock.invocationCallOrder[0]).toBeLessThan(m.launch.mock.invocationCallOrder[0]);
    expect(listener).toHaveBeenCalledWith(tap);
    m.app.mock.calls[0][1]({ url: notificationOpenUrl('me.cuberoot.app.debug', { ...tap, notificationId: '43' }) });
    m.app.mock.calls[0][1]({ url: 'me.cuberoot.app://auth/callback?ticket=ignored' });
    expect(listener).toHaveBeenCalledTimes(2);
    await handle.remove(); expect(m.remove).not.toHaveBeenCalled();
  });
  it('replays an appUrlOpen that arrives before the consumer subscribes, once', async () => {
    m.platform = 'android'; m.launch.mockResolvedValue({});
    const { startAppUrlOpen, addAppUrlOpenListener } = await import('../src/native/app-url-open');
    startAppUrlOpen(); startAppUrlOpen();
    expect(m.app).toHaveBeenCalledOnce();
    m.app.mock.calls[0][1]({ url: 'me.cuberoot.app://notification/open?early=1' });
    const seen = vi.fn();
    const first = await addAppUrlOpenListener('late', seen);
    await Promise.resolve();
    expect(seen.mock.calls).toEqual([['me.cuberoot.app://notification/open?early=1']]);
    await first.remove();
    (await addAppUrlOpenListener('late', seen)); await Promise.resolve();
    expect(seen).toHaveBeenCalledOnce();
  });
  it('accepts Huawei Android cold and warm notifications but rejects lookalike packages', async () => {
    m.platform = 'android';
    const listener = vi.fn();
    const url = notificationOpenUrl('me.cuberoot.app.huawei', tap);
    m.launch.mockResolvedValueOnce({ url });
    const handle = await addNotificationOpenListener(listener);
    m.app.mock.calls[0][1]({ url: url.replace('42', '43') });
    m.app.mock.calls[0][1]({ url: url.replace('huawei:', 'huawei.other:') });
    expect(listener.mock.calls).toEqual([[tap], [{ ...tap, notificationId: '43' }]]);
    await handle.remove();
  });
  it('recovers an inbox tap on iOS resume even when the initial pending read failed', async () => {
    m.platform = 'ios'; m.pending.mockRejectedValueOnce(new Error('unavailable'));
    const listener = vi.fn();
    const handle = await addNotificationOpenListener(listener);
    const inbox = { ...tap, kind: 'inbox', link: '/notifications' };
    m.pending.mockResolvedValueOnce({ notification: inbox });
    expect(m.app.mock.calls[0][0]).toBe('appStateChange');
    m.app.mock.calls[0][1]({ isActive: false });
    expect(m.pending).toHaveBeenCalledOnce();
    m.app.mock.calls[0][1]({ isActive: true });
    await Promise.resolve();
    expect(listener).toHaveBeenCalledWith(inbox);
    await handle.remove();
    expect(m.remove).toHaveBeenCalledTimes(2);
  });
  it('deduplicates cold-start launchUrl even if an early subscriber already flushed the same appUrlOpen event', async () => {
    m.platform = 'android';
    const coldUrl = notificationOpenUrl('me.cuberoot.app', tap);
    let resolveLaunch!: (value: { url?: string }) => void;
    m.launch.mockImplementationOnce(() => new Promise(resolve => { resolveLaunch = resolve; }));
    const { startAppUrlOpen, addAppUrlOpenListener, getAppLaunchUrl } = await import('../src/native/app-url-open');
    startAppUrlOpen();
    const earlySeen = vi.fn();
    await addAppUrlOpenListener('early', earlySeen);
    m.app.mock.calls[0][1]({ url: coldUrl });
    await Promise.resolve();
    expect(earlySeen).toHaveBeenCalledTimes(1);
    resolveLaunch({ url: coldUrl });
    expect(await getAppLaunchUrl()).toBeUndefined();
    const lateSeen = vi.fn();
    await addAppUrlOpenListener('late', lateSeen);
    await Promise.resolve();
    expect(lateSeen).toHaveBeenCalledTimes(1);
  });
});
