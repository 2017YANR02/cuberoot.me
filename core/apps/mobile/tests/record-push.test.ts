import { describe, expect, it, vi } from 'vitest';
import type { WebSession } from '@cuberoot/shared/auth/web-session';
import { RecordPushController, type RecordPushPort, type PushStatus } from '@cuberoot/app-ui/inbox-push';

const session = (uid: number): WebSession => ({ token: `token${uid}`, user: {
  uid, wcaId: null, name: 'Test', avatar: '', avatarSource: 'preset', avatarPreset: null, isAdmin: false,
} });
function setup() {
  const storage = new Map<string, string>();
  const status: PushStatus = { configured: true, enabled: true, clientId: 'cid' };
  const port: RecordPushPort = {
    storage: { getItem: async key => storage.get(key) ?? null,
      setItem: async (key, value) => { storage.set(key, value); },
      removeItem: async key => { storage.delete(key); } },
    appId: async () => 'me.cuberoot.app.debug',
    identity: () => ({ installationId: 'installation', secret: 'secret' }),
    request: vi.fn(async () => ({ enabled: true })),
    start: vi.fn(async () => status), status: async () => status, stop: vi.fn(async () => undefined),
  };
  return { controller: new RecordPushController(port), port, storage, status };
}
describe('native record push lifecycle', () => {
  it('keeps configuration and SDK startup behind local authorization, including retries', async () => {
    const { controller, port, storage } = setup();
    port.authorize = vi.fn(async () => false);
    await controller.prepareLaunch();
    expect(port.authorize).toHaveBeenCalledWith(false);
    expect(port.request).not.toHaveBeenCalled();
    await controller.sync(null);
    expect(port.authorize).toHaveBeenLastCalledWith(false);
    await controller.sync(null, true);
    expect(port.authorize).toHaveBeenLastCalledWith(true);
    expect(port.request).not.toHaveBeenCalled();
    expect(port.start).not.toHaveBeenCalled();
    expect(storage.size).toBe(0);
    vi.mocked(port.authorize).mockResolvedValue(true);
    await controller.sync(null);
    expect(vi.mocked(port.request).mock.calls.map(call => call[0])).toEqual(['GET', 'PUT']);
    expect(port.start).toHaveBeenCalledOnce();
    vi.mocked(port.authorize).mockResolvedValue(false);
    await controller.sync(null);
    expect(vi.mocked(port.request).mock.calls.map(call => call[0])).toEqual(['GET', 'PUT', 'DELETE']);
    expect(storage.size).toBe(0);
  });

  it('registers public competition push for a guest and revokes it on sign-in', async () => {
    const { controller, port, storage } = setup();
    await controller.sync(null);
    expect(JSON.parse(storage.get('record_push_device')!)).toMatchObject({ uid: 0, revoke: false });
    const requests = vi.mocked(port.request);
    expect(requests.mock.lastCall).toEqual(['PUT', '/notifications/push/device', expect.objectContaining({ guestCountries: null }), undefined]);

    requests.mockClear();
    await controller.sync(session(1));
    expect(requests.mock.calls.map(call => call[0])).toEqual(['DELETE', 'GET', 'PUT']);
    expect(requests.mock.lastCall?.[2]).not.toHaveProperty('guestCountries');
    expect(requests.mock.lastCall?.[3]).toBe('token1');
    expect(JSON.parse(storage.get('record_push_device')!)).toMatchObject({ uid: 1, revoke: false });
  });
  it('does not initialize when server configuration is absent', async () => {
    const { controller, port } = setup();
    vi.mocked(port.request).mockResolvedValue({ enabled: false });
    await controller.sync(session(1));
    expect(port.start).not.toHaveBeenCalled();
  });
  it('waits for asynchronous CID and refreshes without repeated registration', async () => {
    const { controller, port, status } = setup();
    status.clientId = '';
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.map(call => call[0])).toEqual(['GET']);
    status.clientId = 'ready';
    await controller.sync(session(1));
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.filter(call => call[0] === 'PUT')).toHaveLength(1);
  });
  it('keeps only device revocation credentials offline and retries before another account binds', async () => {
    const { controller, port, storage } = setup();
    await controller.sync(session(1));
    vi.mocked(port.request).mockImplementation(async method => {
      if (method === 'DELETE') throw new Error('offline');
      return { enabled: true };
    });
    await expect(controller.logout()).rejects.toThrow('offline');
    expect(JSON.parse(storage.get('record_push_device')!)).toMatchObject({ uid: 1, revoke: true });
    expect(storage.get('record_push_device')).not.toContain('token1');
    const previousCalls = vi.mocked(port.request).mock.calls.length;
    await controller.sync(session(1)); // Old render/poll cannot undo logout.
    expect(vi.mocked(port.request).mock.calls).toHaveLength(previousCalls);
    await expect(controller.sync(session(2))).rejects.toThrow('offline');
    vi.mocked(port.request).mockClear().mockResolvedValue({ enabled: true });
    await controller.sync(session(2));
    expect(vi.mocked(port.request).mock.calls.map(call => call[0])).toEqual(['DELETE', 'GET', 'PUT']);
    expect(vi.mocked(port.request).mock.calls[0][3]).toBeUndefined();
    expect(vi.mocked(port.request).mock.calls[2][3]).toBe('token2');
  });
  it('revokes the server binding even when the native unregister fails', async () => {
    const { controller, port, storage } = setup();
    await controller.sync(session(1));
    vi.mocked(port.stop).mockRejectedValue(new Error('native unregister failed'));
    await expect(controller.logout()).rejects.toThrow('native unregister failed');
    expect(vi.mocked(port.request).mock.calls.at(-1)?.[0]).toBe('DELETE');
    expect(JSON.parse(storage.get('record_push_device')!)).toMatchObject({ uid: 1, revoke: true });
    vi.mocked(port.stop).mockResolvedValue(undefined);
    await controller.sync(null);
    expect(JSON.parse(storage.get('record_push_device')!)).toMatchObject({ uid: 0, revoke: false });
    expect(vi.mocked(port.request).mock.calls.at(-1)?.[2]).toMatchObject({ guestCountries: null });
  });
  it('does not bind after logout while native consent is pending', async () => {
    const { controller, port, status } = setup();
    let complete!: (value: typeof status) => void;
    vi.mocked(port.start).mockImplementation(() => new Promise(resolve => { complete = resolve; }));
    const login = controller.sync(session(1));
    await vi.waitFor(() => expect(port.start).toHaveBeenCalled());
    const logout = controller.logout();
    complete(status);
    await Promise.all([login, logout]);
    expect(vi.mocked(port.request).mock.calls.some(call => call[0] === 'PUT')).toBe(false);
  });
  it('revokes a binding when system notification permission is removed', async () => {
    const { controller, port, status, storage } = setup();
    await controller.sync(session(1));
    status.enabled = false;
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.at(-1)?.[0]).toBe('DELETE');
    expect(storage.size).toBe(0);
  });
  it('registers APNs environment and rotates a token without creating a second installation', async () => {
    const { controller, port, status, storage } = setup();
    Object.assign(status, { provider: 'apns', environment: 'sandbox', clientId: 'aa'.repeat(32) });
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls[0][1]).toContain('provider=apns&environment=sandbox');
    expect(vi.mocked(port.request).mock.calls[1][2]).toMatchObject({ provider: 'apns', environment: 'sandbox', clientId: 'aa'.repeat(32) });
    const identity = storage.get('record_push_device');
    status.clientId = 'bb'.repeat(32);
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.at(-1)?.[2]).toMatchObject({ provider: 'apns', environment: 'sandbox', clientId: 'bb'.repeat(32) });
    expect(storage.get('record_push_device')).toBe(identity);
    status.environment = 'production';
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.at(-1)?.[2]).toMatchObject({ environment: 'production' });
  });
  it('re-registers after notification permission is granted again', async () => {
    const { controller, port, status } = setup();
    status.provider = 'apns';
    status.environment = 'production';
    status.enabled = false;
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.some(call => call[0] === 'PUT')).toBe(false);
    status.enabled = true;
    await controller.sync(session(1));
    expect(vi.mocked(port.request).mock.calls.at(-1)?.[0]).toBe('PUT');
  });

});
