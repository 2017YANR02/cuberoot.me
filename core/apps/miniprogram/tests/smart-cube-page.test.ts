import { afterEach, describe, expect, it, vi } from 'vitest';

type SnapshotPhase = 'idle' | 'scanning' | 'choosing' | 'connecting' | 'connected' | 'error';

interface Snapshot {
  phase: SnapshotPhase;
  brand: string;
  deviceName: string;
  devices: unknown[];
  battery: number | null;
  error: string;
  lastMove: string;
}

interface SmartCubePage {
  data: Record<string, unknown>;
  onLoad(options: { token?: string; native?: string }): void;
  onUnload(): void;
  retryConnection(): void;
  selectDevice(event: { currentTarget: { dataset: { deviceId?: string } } }): void;
  returnToTimer(): void;
  setData(data: Record<string, unknown>): void;
}

const idleSnapshot: Snapshot = {
  phase: 'idle',
  brand: '',
  deviceName: '',
  devices: [],
  battery: null,
  error: '',
  lastMove: '',
};

async function loadPage(
  navigateBack: ReturnType<typeof vi.fn>,
  initialSnapshot: Snapshot = idleSnapshot,
  scan?: ReturnType<typeof vi.fn<() => Promise<void>>>,
  storedSession: unknown = {
    token: 't'.repeat(20),
    user: { uid: 42, name: 'CubeRoot user', wcaId: null, avatar: '' },
  },
  native = false,
) {
  let page: SmartCubePage | undefined;
  let listener: ((snapshot: Snapshot) => void) | undefined;
  const scanMock = scan ?? vi.fn(async (): Promise<void> => {
    listener?.(connectedSnapshot());
  });
  const session = {
    relayOpen: true,
    pairingGeneration: native ? 7 : 6,
    cancelPairing: vi.fn(async () => undefined),
    connect: vi.fn(async () => undefined),
    scan: scanMock,
    connectDevice: vi.fn(async () => {
      listener?.(connectedSnapshot());
    }),
    disconnect: vi.fn(async () => undefined),
    simulateMove: vi.fn(),
    start: vi.fn(async () => { session.pairingGeneration++; }),
    subscribe: vi.fn((nextListener: (snapshot: Snapshot) => void) => {
      listener = nextListener;
      nextListener(initialSnapshot);
      return vi.fn();
    }),
  };

  vi.doMock('../src/lib/smart-cube/session', () => ({ getSmartCubeSession: () => session }));
  const switchTab = vi.fn();
  vi.stubGlobal('wx', {
    getDeviceInfo: () => ({ platform: 'ios' }),
    getStorageSync: () => storedSession,
    navigateBack,
    removeStorageSync: vi.fn(),
    switchTab,
  });
  if (native) {
    vi.stubGlobal('__MINI_PROGRAM_TARGET__', 'douyin');
    vi.stubGlobal('tt', wx);
  }
  vi.stubGlobal('Page', (options: SmartCubePage) => {
    page = options;
  });

  await import('../src/pages/smart-cube/index');
  if (!page) throw new Error('smart-cube page was not registered');
  page.setData = function setData(data) {
    this.data = { ...this.data, ...data };
  };

  return {
    emit(snapshot: Snapshot) {
      if (!listener) throw new Error('smart-cube session was not subscribed');
      listener(snapshot);
    },
    page,
    session,
    switchTab,
  };
}

function connectedSnapshot(battery: number | null = null): Snapshot {
  return {
    ...idleSnapshot,
    phase: 'connected',
    brand: 'gan',
    deviceName: 'GAN16ui_C296',
    devices: [],
    battery,
  };
}

describe('native smart-cube page', () => {
  it.each([true, false])('cancels unfinished pairing on unload (native: %s)', async native => {
    const scan = vi.fn(async () => undefined);
    const { page, session } = await loadPage(vi.fn(), idleSnapshot, scan, undefined, native);
    page.onLoad(native ? { native: '1' } : { token: 'relay-token' });
    await vi.waitFor(() => expect(scan).toHaveBeenCalledOnce());
    expect(scan).toHaveBeenCalledWith(native ? { scanTimeoutMs: 30_000 } : undefined);
    page.onUnload();
    expect(session.cancelPairing).toHaveBeenCalledWith(7);
  });

  it('does not restart scanning when a handshake settles after unload', async () => {
    const { page, session } = await loadPage(vi.fn());
    page.onLoad({ token: 'relay-token' });
    page.onUnload();
    await Promise.resolve();
    expect(session.scan).not.toHaveBeenCalled();
    expect(session.cancelPairing).toHaveBeenCalledOnce();
  });

  it('retries a native scan in place with a wake-up window while preserving its receiver', async () => {
    const navigateBack = vi.fn();
    const scan = vi.fn(async () => undefined);
    const { emit, page, session } = await loadPage(navigateBack, idleSnapshot, scan, null, true);
    page.onLoad({ native: '1' });
    await vi.waitFor(() => expect(scan).toHaveBeenCalledOnce());
    emit({ ...idleSnapshot, phase: 'error', error: 'No smart cube found' });
    page.retryConnection();
    await vi.waitFor(() => expect(scan).toHaveBeenCalledTimes(2));
    expect(scan).toHaveBeenNthCalledWith(1, { scanTimeoutMs: 30_000 });
    expect(scan).toHaveBeenNthCalledWith(2, { scanTimeoutMs: 30_000 });
    expect(session.start).not.toHaveBeenCalled();
    expect(navigateBack).not.toHaveBeenCalled();
    page.onUnload();
  });

  it.each([true, false])('returns to the timer after a failed connection (relay open: %s)', async (relayOpen) => {
    const navigateBack = vi.fn();
    const scan = vi.fn(async () => undefined);
    const { emit, page, session } = await loadPage(navigateBack, idleSnapshot, scan);
    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(scan).toHaveBeenCalledOnce());
    emit({ ...idleSnapshot, phase: 'error', error: '蓝牙用途未声明' });
    session.relayOpen = relayOpen;

    page.retryConnection();

    expect(navigateBack).toHaveBeenCalledOnce();
    expect(session.start).toHaveBeenCalledOnce();
    expect(scan).toHaveBeenCalledOnce();
    page.onUnload();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetModules();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('returns to the website timer immediately after a relayed connection succeeds', async () => {
    vi.useFakeTimers();
    const navigateBack = vi.fn();
    const { emit, page, session } = await loadPage(navigateBack);

    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(navigateBack).toHaveBeenCalledTimes(1));
    emit(connectedSnapshot(100));

    expect(navigateBack).toHaveBeenCalledTimes(1);
    expect(navigateBack).toHaveBeenCalledWith({ fail: expect.any(Function) });
    page.onUnload();
    expect(session.cancelPairing).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('opens the existing account login before starting Bluetooth when signed out', async () => {
    const navigateBack = vi.fn();
    const { page, session, switchTab } = await loadPage(
      navigateBack,
      idleSnapshot,
      undefined,
      null,
    );

    page.onLoad({ token: 'relay token' });

    expect(switchTab).toHaveBeenCalledWith({ url: '/pages/account/index', fail: expect.any(Function) });
    expect(session.subscribe).not.toHaveBeenCalled();
    expect(session.start).not.toHaveBeenCalled();
    expect(session.scan).not.toHaveBeenCalled();
  });

  it('keeps the success page when it was not opened by the website relay', async () => {
    const navigateBack = vi.fn();
    const { page } = await loadPage(navigateBack);

    page.onLoad({});
    await vi.waitFor(() => expect(page.data.phase).toBe('idle'));

    expect(navigateBack).not.toHaveBeenCalled();
  });

  it('does not return for a stale connected snapshot before this attempt completes', async () => {
    let finishConnection!: () => void;
    const scan = vi.fn(() => new Promise<void>((resolve) => {
      finishConnection = resolve;
    }));
    const navigateBack = vi.fn();
    const { emit, page } = await loadPage(
      navigateBack,
      connectedSnapshot(100),
      scan,
    );

    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(scan).toHaveBeenCalledOnce());
    expect(navigateBack).not.toHaveBeenCalled();

    emit({ ...idleSnapshot, phase: 'scanning' });
    emit(connectedSnapshot(100));
    finishConnection();
    await vi.waitFor(() => expect(navigateBack).toHaveBeenCalledOnce());
  });

  it('does not return when an existing scan finishes the call without connecting', async () => {
    const scan = vi.fn(async (): Promise<void> => {});
    const navigateBack = vi.fn();
    const { page } = await loadPage(
      navigateBack,
      { ...idleSnapshot, phase: 'scanning' },
      scan,
    );

    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(scan).toHaveBeenCalledOnce());

    expect(navigateBack).not.toHaveBeenCalled();
  });

  it('allows rescanning a finished nonempty list without consuming another relay token', async () => {
    const scan = vi.fn(async () => {});
    const { emit, page, session } = await loadPage(vi.fn(), idleSnapshot, scan);
    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(scan).toHaveBeenCalledOnce());
    emit({ ...idleSnapshot, phase: 'choosing', devices: [{ deviceId: 'old' }] });
    expect(page.data).toMatchObject({ phase: 'choosing', busy: false, devices: [{ deviceId: 'old' }] });
    page.retryConnection();
    await vi.waitFor(() => expect(scan).toHaveBeenCalledTimes(2));
    expect(session.start).toHaveBeenCalledOnce();
  });

  it('connects the device selected from the scan result', async () => {
    const navigateBack = vi.fn();
    const { emit, page, session } = await loadPage(navigateBack);

    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(session.scan).toHaveBeenCalledOnce());
    emit({
      ...idleSnapshot,
      phase: 'scanning',
      devices: [{ deviceId: 'cube-1', deviceName: 'GoCube Edge' }],
    });

    page.selectDevice({ currentTarget: { dataset: { deviceId: 'cube-1' } } });

    await vi.waitFor(() => expect(session.connectDevice).toHaveBeenCalledWith('cube-1'));
    await vi.waitFor(() => expect(navigateBack).toHaveBeenCalledOnce());
  });

  it('stays on the native page when the connected status cannot reach the timer', async () => {
    const scan = vi.fn(async () => {
      throw new Error('无法向计时器发送智能魔方数据，请返回重试');
    });
    const navigateBack = vi.fn();
    const { page } = await loadPage(navigateBack, idleSnapshot, scan);

    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(page.data.error).toBe(
      '无法向计时器发送智能魔方数据，请返回重试',
    ));

    expect(navigateBack).not.toHaveBeenCalled();
  });

  it('keeps manual return available when automatic navigation fails', async () => {
    const navigateBack = vi.fn((options: { fail?(): void }) => options.fail?.());
    const { page } = await loadPage(navigateBack);

    page.onLoad({ token: 'relay-token' });
    await vi.waitFor(() => expect(navigateBack).toHaveBeenCalledOnce());
    page.returnToTimer();

    expect(navigateBack).toHaveBeenCalledTimes(2);
  });
});
