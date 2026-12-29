import { beforeEach, describe, expect, it, vi } from 'vitest';

const driverMocks = vi.hoisted(() => ({
  connectGanV4: vi.fn(),
  connectGiiker: vi.fn(),
  connectGoCube: vi.fn(),
  connectMoyu: vi.fn(),
  connectMoyu32: vi.fn(),
  connectQiyi: vi.fn(),
  discoverSmartCubeDriver: vi.fn(),
}));

vi.mock('../src/lib/smart-cube/discover-driver', () => ({
  discoverSmartCubeDriver: driverMocks.discoverSmartCubeDriver,
}));

vi.mock('../src/lib/smart-cube/gan-v4-ble', () => ({
  connectGanV4: driverMocks.connectGanV4,
}));

vi.mock('../src/lib/smart-cube/gocube-ble', () => ({
  connectGoCube: driverMocks.connectGoCube,
}));

vi.mock('../src/lib/smart-cube/giiker-ble', () => ({
  connectGiiker: driverMocks.connectGiiker,
}));

vi.mock('../src/lib/smart-cube/moyu-ble', () => ({
  connectMoyu: driverMocks.connectMoyu,
}));

vi.mock('../src/lib/smart-cube/moyu32-ble', () => ({
  connectMoyu32: driverMocks.connectMoyu32,
}));

vi.mock('../src/lib/smart-cube/qiyi-ble', () => ({
  connectQiyi: driverMocks.connectQiyi,
}));

import { SmartCubeSession } from '../src/lib/smart-cube/session';

class FakeSocketTask {
  readonly sent: string[] = [];
  deferSendPhase = '';
  failNextSend = '';
  failSendPhase = '';
  private deferredSendSuccess: (() => void) | null = null;
  private openListener: (() => void) | null = null;
  private closeListener: (() => void) | null = null;
  private errorListener: ((error: { errMsg?: string }) => void) | null = null;
  private messageListener: ((message: { data: string | ArrayBuffer }) => void) | null = null;

  close(): void {
    this.closeListener?.();
  }

  onClose(callback: () => void): void {
    this.closeListener = callback;
  }

  onError(callback: (error: { errMsg?: string }) => void): void {
    this.errorListener = callback;
  }

  onMessage(callback: (message: { data: string | ArrayBuffer }) => void): void {
    this.messageListener = callback;
  }

  onOpen(callback: () => void): void {
    this.openListener = callback;
  }

  send(options: {
    data: string;
    fail?(error: { errMsg?: string }): void;
    success?(): void;
  }): void {
    const phase = (JSON.parse(options.data) as { phase?: string }).phase ?? '';
    if (this.failNextSend || (this.failSendPhase && phase === this.failSendPhase)) {
      const errMsg = this.failNextSend;
      this.failNextSend = '';
      options.fail?.({ errMsg: errMsg || `${phase} send failed` });
      return;
    }
    this.sent.push(options.data);
    if (this.deferSendPhase && phase === this.deferSendPhase) {
      this.deferSendPhase = '';
      this.deferredSendSuccess = options.success ?? null;
      return;
    }
    options.success?.();
  }

  finishDeferredSend(): void {
    const success = this.deferredSendSuccess;
    this.deferredSendSuccess = null;
    success?.();
  }

  open(): void {
    this.openListener?.();
  }

  ready(lastMoveSeq = 0): void {
    this.message({ type: 'ready', role: 'source', lastMoveSeq });
  }

  message(payload: unknown): void {
    this.messageListener?.({ data: JSON.stringify(payload) });
  }

  remoteClose(): void {
    this.closeListener?.();
  }

  error(errMsg = 'socket failed'): void {
    this.errorListener?.({ errMsg });
  }
}

describe('SmartCubeSession', () => {
  let socket: FakeSocketTask;

  beforeEach(() => {
    driverMocks.connectGanV4.mockReset();
    driverMocks.connectGiiker.mockReset();
    driverMocks.connectGoCube.mockReset();
    driverMocks.connectMoyu.mockReset();
    driverMocks.connectMoyu32.mockReset();
    driverMocks.connectQiyi.mockReset();
    driverMocks.discoverSmartCubeDriver.mockReset();
    driverMocks.discoverSmartCubeDriver.mockResolvedValue([{
      device: { deviceId: 'gan-1', name: 'GAN16ui Test' },
      driver: 'gan-v4',
    }]);
    socket = new FakeSocketTask();
    vi.stubGlobal('wx', {
      connectSocket: vi.fn(() => socket),
    });
  });

  async function startSession(session: SmartCubeSession, token = 'a'.repeat(32)): Promise<void> {
    const startPromise = session.start(token);
    await vi.waitFor(() => expect(wx.connectSocket).toHaveBeenCalledOnce());
    socket.open();
    socket.ready();
    await startPromise;
  }

  it.each([true, false])('aborts discovery and releases its transport on pairing exit (native: %s)', async native => {
    const session = new SmartCubeSession();
    const receive = vi.fn();
    if (native) await session.startLocal(receive);
    else await startSession(session);
    const close = vi.spyOn(socket, 'close');
    const cancelled = vi.fn();
    driverMocks.discoverSmartCubeDriver.mockImplementation(({ signal }) => new Promise((_resolve, reject) => {
      signal.onAbort(() => {
        cancelled();
        reject(new Error('cancelled'));
      });
    }));
    const scan = session.scan();
    await vi.waitFor(() => expect(driverMocks.discoverSmartCubeDriver).toHaveBeenCalledOnce());
    await session.cancelPairing(session.pairingGeneration);
    await scan;
    expect(cancelled).toHaveBeenCalledOnce();
    expect(session.relayOpen).toBe(false);
    if (native) expect(receive).toHaveBeenCalledWith({ type: 'status', phase: 'disconnected' });
    else expect(close).toHaveBeenCalledOnce();
  });

  it('closes an unfinished handshake and ignores a late ready message on exit', async () => {
    const session = new SmartCubeSession();
    const close = vi.spyOn(socket, 'close');
    const start = expect(session.start('a'.repeat(32))).rejects.toThrow();
    await vi.waitFor(() => expect(wx.connectSocket).toHaveBeenCalledOnce());
    socket.open();
    await session.cancelPairing(session.pairingGeneration);
    socket.ready();
    await start;
    expect(close).toHaveBeenCalledOnce();
    expect(session.relayOpen).toBe(false);
  });

  it('keeps newer pairing and confirmed connections alive on stale page exit', async () => {
    const session = new SmartCubeSession();
    await session.startLocal(vi.fn());
    const previous = session.pairingGeneration;
    await session.startLocal(vi.fn());
    await session.cancelPairing(previous);
    await session.connect('simulator');
    await session.cancelPairing(session.pairingGeneration);
    expect(session.relayOpen).toBe(true);
    await session.stopLocal();
  });

  it('delivers native connection and moves without opening a WebSocket', async () => {
    const session = new SmartCubeSession();
    const receive = vi.fn();
    await session.startLocal(receive);
    await session.connect('simulator');
    session.simulateMove('R');
    expect(wx.connectSocket).not.toHaveBeenCalled();
    expect(receive).toHaveBeenCalledWith(expect.objectContaining({ type: 'status', phase: 'connected' }));
    expect(receive).toHaveBeenCalledWith(expect.objectContaining({ type: 'move', move: 'R' }));
    await session.stopLocal();
    expect(session.relayOpen).toBe(false);
  });

  it('does not revive a local receiver after unload cancels startup', async () => {
    const session = new SmartCubeSession();
    const start = session.startLocal(vi.fn());
    await session.stopLocal(); await start;
    expect(session.relayOpen).toBe(false);
  });

  it('waits for the server acknowledgement before accepting BLE work', async () => {
    const session = new SmartCubeSession();
    let started = false;
    const startPromise = session.start('a'.repeat(32)).then(() => {
      started = true;
    });
    await vi.waitFor(() => expect(wx.connectSocket).toHaveBeenCalledOnce());
    socket.open();
    await Promise.resolve();
    expect(started).toBe(false);
    await expect(session.connect('simulator')).rejects.toThrow('请先从计时器打开连接页');

    socket.ready();
    await startPromise;
    expect(started).toBe(true);
  });

  it('advertises calibration, deduplicates commands and waits for hardware confirmation', async () => {
    let confirm!: () => void;
    const resetDeviceState = vi.fn(() => new Promise<void>(resolve => { confirm = resolve; }));
    driverMocks.connectGanV4.mockResolvedValue({ disconnect: async () => {}, requestBattery: async () => null, resetDeviceState });
    const session = new SmartCubeSession(); await startSession(session); await session.connect('gan-v4');
    expect(socket.sent.map(x => JSON.parse(x))).toContainEqual(expect.objectContaining({ phase: 'connected', canResetDevice: true }));
    const command = { type: 'command', command: 'reset-device', requestId: 'a'.repeat(32) };
    socket.message(command); socket.message(command);
    await vi.waitFor(() => expect(resetDeviceState).toHaveBeenCalledOnce());
    expect(socket.sent.map(x => JSON.parse(x)).filter(x => x.type === 'command-result')).toEqual([]);
    confirm();
    await vi.waitFor(() => expect(socket.sent.map(x => JSON.parse(x))).toContainEqual({ type: 'command-result', requestId: command.requestId, ok: true }));
    socket.message({ ...command, requestId: 'b'.repeat(32) });
    await vi.waitFor(() => expect(resetDeviceState).toHaveBeenCalledTimes(2));
    await session.disconnect(); confirm(); await Promise.resolve();
    expect(socket.sent.map(x => JSON.parse(x)).filter(x => x.type === 'command-result')).toHaveLength(1);
  });

  it('relays Giiker moves, state and battery without claiming gyro support', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'i'.repeat(32));
    driverMocks.connectGiiker.mockImplementation(async (options: {
      onBattery(level: number): void;
      onMove(move: string): void;
      onState(facelets: string): void;
    }) => {
      options.onMove('R');
      options.onState('U'.repeat(54));
      options.onBattery(72);
      return {
        deviceName: 'Gi123456',
        disconnect: async () => {},
        requestBattery: async () => 72,
      };
    });

    await session.connect('giiker');

    expect(driverMocks.connectGiiker).toHaveBeenCalledOnce();
    const payloads = socket.sent.map((data) => JSON.parse(data) as {
      hasGyro?: boolean;
      level?: number;
      move?: string;
      phase?: string;
      type?: string;
    });
    expect(payloads).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'move', move: 'R' }),
      expect.objectContaining({ type: 'battery', level: 72 }),
      expect.objectContaining({ type: 'status', phase: 'connected', hasGyro: false }),
    ]));
  });

  it('relays MoYu moves without inventing battery or gyro support', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'm'.repeat(32));
    driverMocks.connectMoyu.mockImplementation(async (options: {
      onMove(move: string): void;
    }) => {
      options.onMove('R');
      return {
        deviceName: 'MHC Cube',
        disconnect: async () => {},
        requestBattery: async () => null,
      };
    });

    await session.connect('moyu');
    await Promise.resolve();

    expect(driverMocks.connectMoyu).toHaveBeenCalledOnce();
    const payloads = socket.sent.map((data) => JSON.parse(data) as {
      brand?: string;
      hasGyro?: boolean;
      move?: string;
      phase?: string;
      type?: string;
    });
    expect(payloads).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'move', move: 'R' }),
      expect.objectContaining({
        type: 'status',
        phase: 'connected',
        brand: 'moyu',
        hasGyro: false,
      }),
    ]));
    expect(payloads.some((payload) => payload.type === 'battery')).toBe(false);
  });

  it('waits for connected status delivery before completing a BLE connection', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'q'.repeat(32));
    socket.deferSendPhase = 'connected';

    const connection = session.connect('simulator');
    let connected = false;
    const observed = connection.then(() => {
      connected = true;
    });
    await vi.waitFor(() => {
      const payloads = socket.sent.map((data) => JSON.parse(data) as { phase?: string });
      expect(payloads.at(-1)?.phase).toBe('connected');
    });
    expect(connected).toBe(false);

    socket.finishDeferredSend();
    await observed;
    expect(connected).toBe(true);
  });

  it('rejects a BLE connection when connected status delivery fails', async () => {
    const session = new SmartCubeSession();
    const snapshots: Array<{ error: string; phase: string }> = [];
    session.subscribe((snapshot) => snapshots.push({
      error: snapshot.error,
      phase: snapshot.phase,
    }));
    await startSession(session, 'r'.repeat(32));
    socket.failSendPhase = 'connected';

    const connection = session.connect('simulator');

    await expect(connection).rejects.toThrow('connected send failed');
    expect(snapshots.at(-1)).toEqual({
      error: 'connected send failed',
      phase: 'error',
    });
  });

  it('rejects immediately when the relay hello cannot be sent', async () => {
    const session = new SmartCubeSession();
    const startPromise = session.start('b'.repeat(32));
    await vi.waitFor(() => expect(wx.connectSocket).toHaveBeenCalledOnce());
    socket.failNextSend = 'send failed';
    socket.open();

    await expect(startPromise).rejects.toThrow('send failed');
  });

  it('rejects a relay start that is replaced by a newer session', async () => {
    const session = new SmartCubeSession();
    const firstSocket = new FakeSocketTask();
    const secondSocket = new FakeSocketTask();
    vi.mocked(wx.connectSocket)
      .mockReturnValueOnce(firstSocket as never)
      .mockReturnValueOnce(secondSocket as never);

    const firstStart = session.start('1'.repeat(32));
    await vi.waitFor(() => expect(wx.connectSocket).toHaveBeenCalledTimes(1));
    firstSocket.open();
    const secondStart = session.start('2'.repeat(32));

    await expect(firstStart).rejects.toThrow('计时器连接已被新的会话替代');
    await vi.waitFor(() => expect(wx.connectSocket).toHaveBeenCalledTimes(2));
    secondSocket.open();
    secondSocket.ready();
    await expect(secondStart).resolves.toBeUndefined();
  });

  it('disconnects a BLE connection that resolves after the session was cancelled', async () => {
    const session = new SmartCubeSession();
    await startSession(session);

    const disconnect = vi.fn(async () => {});
    let finishConnect!: (connection: {
      deviceName: string;
      disconnect: () => Promise<void>;
      requestBattery: () => Promise<number | null>;
    }) => void;
    driverMocks.connectGanV4.mockReturnValue(new Promise((resolve) => {
      finishConnect = resolve;
    }));

    const pendingConnect = session.connect('gan-v4');
    await vi.waitFor(() => expect(driverMocks.connectGanV4).toHaveBeenCalledOnce());
    let disconnected = false;
    const pendingDisconnect = session.disconnect().then(() => {
      disconnected = true;
    });
    const options = driverMocks.connectGanV4.mock.calls[0]?.[0] as {
      signal: { aborted: boolean };
    };
    expect(options.signal.aborted).toBe(true);
    await Promise.resolve();
    expect(disconnected).toBe(false);
    finishConnect({
      deviceName: 'GAN16ui Test',
      disconnect,
      requestBattery: async () => 80,
    });
    await Promise.all([pendingConnect, pendingDisconnect]);

    expect(disconnect).toHaveBeenCalledOnce();
    const payloads = socket.sent.map((data) => JSON.parse(data) as { phase?: string });
    expect(payloads.some((payload) => payload.phase === 'connected')).toBe(false);
  });

  it('drains late BLE callbacks before starting a replacement scan', async () => {
    const session = new SmartCubeSession();
    await startSession(session, '0'.repeat(32));

    let finishLateCallback!: () => void;
    driverMocks.connectGanV4.mockImplementation((options: {
      signal: {
        onAbort(listener: () => void): () => void;
        track(operation: Promise<unknown>): void;
      };
    }) => new Promise((_resolve, reject) => {
      options.signal.track(new Promise<void>((resolve) => {
        finishLateCallback = resolve;
      }));
      options.signal.onAbort(() => reject(new Error('cancelled')));
    }));
    driverMocks.connectGoCube.mockResolvedValue({
      deviceName: 'GoCube Test',
      disconnect: async () => {},
      requestBattery: async () => 70,
    });

    const firstConnect = session.connect('gan-v4');
    await vi.waitFor(() => expect(driverMocks.connectGanV4).toHaveBeenCalledOnce());
    const disconnect = session.disconnect();
    const replacementConnect = session.connect('gocube');
    await Promise.resolve();
    expect(driverMocks.connectGoCube).not.toHaveBeenCalled();

    finishLateCallback();
    await Promise.all([firstConnect, disconnect, replacementConnect]);

    expect(driverMocks.connectGoCube).not.toHaveBeenCalled();
  });

  it('cancels an in-flight BLE search without waiting for its scan timeout', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'c'.repeat(32));

    driverMocks.connectGanV4.mockImplementation((options: {
      signal: { onAbort(listener: () => void): () => void };
    }) => new Promise((_resolve, reject) => {
      options.signal.onAbort(() => reject(new Error('cancelled')));
    }));

    const pendingConnect = session.connect('gan-v4');
    await vi.waitFor(() => expect(driverMocks.connectGanV4).toHaveBeenCalledOnce());
    await session.disconnect();
    await expect(pendingConnect).resolves.toBeUndefined();

    const payloads = socket.sent.map((data) => JSON.parse(data) as { phase?: string });
    expect(payloads.at(-1)?.phase).toBe('disconnected');
  });

  it('coalesces rapid repeated connect taps into one BLE attempt', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'e'.repeat(32));

    let finishConnect!: (connection: {
      deviceName: string;
      disconnect: () => Promise<void>;
      requestBattery: () => Promise<number | null>;
    }) => void;
    driverMocks.connectGanV4.mockReturnValue(new Promise((resolve) => {
      finishConnect = resolve;
    }));

    const first = session.connect('gan-v4');
    const second = session.connect('gan-v4');
    await vi.waitFor(() => expect(driverMocks.connectGanV4).toHaveBeenCalledOnce());
    finishConnect({
      deviceName: 'GAN16ui Test',
      disconnect: async () => {},
      requestBattery: async () => 80,
    });
    await Promise.all([first, second]);

    expect(driverMocks.connectGanV4).toHaveBeenCalledOnce();
  });

  it('keeps a visible driver label for devices without a broadcast name', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'j'.repeat(32));
    driverMocks.discoverSmartCubeDriver.mockResolvedValue([
      { device: { deviceId: 'cube-1', name: ' ', localName: '' }, driver: 'gan-v4' },
    ]);
    const labels: string[] = [];
    session.subscribe(snapshot => labels.push(...snapshot.devices.map(device => device.deviceName)));
    await session.scan();
    expect(labels.at(-1)).toBe('GAN');
  });

  it('scans and exposes all nearby devices without connecting one automatically', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'j'.repeat(32));
    driverMocks.discoverSmartCubeDriver.mockResolvedValue([
      { device: { deviceId: 'gan-1', name: 'GAN16ui Test', RSSI: -42 }, driver: 'gan-v4' },
      { device: { deviceId: 'cube-1', name: 'GoCube Edge', RSSI: -60 }, driver: 'gocube' },
    ]);
    const snapshots: Array<{ phase: string; devices: string[] }> = [];
    session.subscribe((snapshot) => snapshots.push({
      phase: snapshot.phase,
      devices: snapshot.devices.map((device) => device.deviceId),
    }));

    await session.scan();

    expect(driverMocks.discoverSmartCubeDriver).toHaveBeenCalledOnce();
    expect(snapshots.at(-1)).toEqual({ phase: 'choosing', devices: ['gan-1', 'cube-1'] });
    expect(driverMocks.connectGoCube).not.toHaveBeenCalled();
    expect(driverMocks.connectGanV4).not.toHaveBeenCalled();
    await session.scan();
    expect(driverMocks.discoverSmartCubeDriver).toHaveBeenCalledTimes(2);
  });

  it.each([
    { driver: 'gocube', name: 'GoCube Edge', connectDriver: driverMocks.connectGoCube },
    { driver: 'gan-v4', name: 'GAN16ui', connectDriver: driverMocks.connectGanV4 },
    { driver: 'qiyi', name: 'QY-QYSC-S-0BE5', connectDriver: driverMocks.connectQiyi },
  ] as const)('waits for incremental scan cleanup before connecting $driver', async ({ driver, name, connectDriver }) => {
    const session = new SmartCubeSession();
    await startSession(session, 'v'.repeat(32));
    const found = {
      device: { deviceId: 'cube-1', name, RSSI: -48 },
      driver,
    };
    const closeAdapter = vi.fn(async () => {});
    const adapter = { api: {}, lease: {}, close: closeAdapter };
    let finishScanCleanup!: () => void;
    driverMocks.discoverSmartCubeDriver.mockImplementation((options: {
      onUpdate?(devices: typeof found[]): void;
      onAdapterRetained?(value: typeof adapter): void;
      signal: { onAbort(listener: () => void): () => void };
    }) => {
      options.onUpdate?.([found]);
      return new Promise<typeof found[]>((_resolve, reject) => {
        options.signal.onAbort(() => {
          void new Promise<void>((resolve) => {
            finishScanCleanup = resolve;
          }).then(() => {
            options.onAdapterRetained?.(adapter);
            reject(new Error('cancelled'));
          });
        });
      });
    });
    connectDriver.mockResolvedValue({
      deviceName: name,
      disconnect: async () => {},
      requestBattery: async () => 65,
    });
    const snapshots: Array<{ phase: string; devices: string[] }> = [];
    session.subscribe((snapshot) => snapshots.push({
      phase: snapshot.phase,
      devices: snapshot.devices.map((device) => device.deviceId),
    }));

    const scan = session.scan();
    await vi.waitFor(() => {
      expect(snapshots.at(-1)).toEqual({ phase: 'scanning', devices: ['cube-1'] });
    });

    const connection = session.connectDevice('cube-1');
    await vi.waitFor(() => expect(finishScanCleanup).toBeTypeOf('function'));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(connectDriver).not.toHaveBeenCalled();

    finishScanCleanup();
    await Promise.all([scan, connection]);
    expect(connectDriver).toHaveBeenCalledWith(expect.objectContaining({
      device: found.device,
    }));
    expect(connectDriver).toHaveBeenCalledWith(expect.objectContaining({ adapter }));
    expect(closeAdapter).not.toHaveBeenCalled();
  });

  it.each(['relay', 'local'])('hands a retained scan adapter to GAN and releases it if selection is cancelled (%s)', async (transport) => {
    const session = new SmartCubeSession();
    if (transport === 'local') await session.startLocal(vi.fn());
    else await startSession(session);
    const close = vi.fn(async () => {});
    const adapter = { api: {}, lease: {}, close };
    const device = { deviceId: 'gan-1', name: 'GAN16ui' };
    driverMocks.discoverSmartCubeDriver.mockImplementation(async (options) => {
      options.onAdapterRetained(adapter);
      return [{ device, driver: 'gan-v4' }];
    });
    const disconnect = vi.fn(async () => {});
    driverMocks.connectGanV4.mockResolvedValue({ deviceName: device.name, disconnect,
      requestBattery: async () => 80 });
    await session.scan();
    await session.connectDevice(device.deviceId);
    expect(driverMocks.connectGanV4).toHaveBeenCalledWith(expect.objectContaining({ adapter, device }));
    expect(close).not.toHaveBeenCalled();
    await session.scan();
    await session.disconnect();
    expect(close).toHaveBeenCalledOnce();
    expect(disconnect).toHaveBeenCalledOnce();
  });

  it('connects only the device selected from the scan result', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'k'.repeat(32));
    const device = { deviceId: 'cube-1', name: 'GoCube Edge', RSSI: -55 };
    driverMocks.discoverSmartCubeDriver.mockResolvedValue([{ device, driver: 'gocube' }]);
    driverMocks.connectGoCube.mockResolvedValue({
      deviceName: 'GoCube Edge',
      disconnect: async () => {},
      requestBattery: async () => 65,
    });

    await session.scan();
    await session.connectDevice('cube-1');

    expect(driverMocks.discoverSmartCubeDriver).toHaveBeenCalledOnce();
    expect(driverMocks.connectGoCube).toHaveBeenCalledOnce();
    expect(driverMocks.connectGoCube.mock.calls[0]?.[0]).toEqual(expect.objectContaining({ device }));
    expect(driverMocks.connectGanV4).not.toHaveBeenCalled();
  });

  it('routes selected MoYu32 and QiYi devices to their own drivers', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'p'.repeat(32));
    driverMocks.discoverSmartCubeDriver.mockResolvedValue([
      { device: { deviceId: 'moyu32-1', name: 'WCU_MY32_12AF' }, driver: 'moyu32' },
      { device: { deviceId: 'qiyi-1', name: 'QY-QYSC-X-12AF' }, driver: 'qiyi' },
    ]);
    const connection = {
      deviceName: 'QY-QYSC-X-12AF',
      disconnect: async () => {},
      requestBattery: async () => null,
    };
    driverMocks.connectQiyi.mockResolvedValue(connection);

    await session.scan();
    await session.connectDevice('qiyi-1');

    expect(driverMocks.connectQiyi).toHaveBeenCalledWith(expect.objectContaining({
      device: { deviceId: 'qiyi-1', name: 'QY-QYSC-X-12AF' },
    }));
    expect(driverMocks.connectMoyu32).not.toHaveBeenCalled();
    expect(driverMocks.connectGanV4).not.toHaveBeenCalled();
  });

  it('relays QiYi future-history metadata to the timer', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'h'.repeat(32));
    const device = { deviceId: 'qiyi-1', name: 'QY-QYSC-X-12AF' };
    driverMocks.discoverSmartCubeDriver.mockResolvedValue([{ device, driver: 'qiyi' }]);
    driverMocks.connectQiyi.mockImplementation(async (options: {
      onMove(
        move: string,
        timestamp?: number,
        metadata?: { futureHistory?: boolean },
      ): void;
    }) => {
      options.onMove('R', 200, { futureHistory: true });
      return {
        deviceName: device.name,
        disconnect: async () => {},
        requestBattery: async () => null,
      };
    });

    await session.scan();
    await session.connectDevice(device.deviceId);

    const payloads = socket.sent.map((data) => JSON.parse(data) as {
      deviceTs?: number;
      futureHistory?: boolean;
      move?: string;
      type?: string;
    });
    expect(payloads).toContainEqual({
      type: 'move',
      move: 'R',
      deviceTs: 200,
      futureHistory: true,
    });
  });

  it('publishes an actionable error when scanning finds no cube', async () => {
    const session = new SmartCubeSession();
    const snapshots: Array<{ error: string; phase: string }> = [];
    session.subscribe((snapshot) => snapshots.push({
      error: snapshot.error,
      phase: snapshot.phase,
    }));
    await startSession(session, 'l'.repeat(32));
    driverMocks.discoverSmartCubeDriver.mockRejectedValue(new Error(
      '未发现智能魔方，请转动魔方将它唤醒后重试',
    ));

    await expect(session.scan()).rejects.toThrow('未发现智能魔方');

    expect(snapshots.at(-1)).toEqual({
      error: '未发现智能魔方，请转动魔方将它唤醒后重试',
      phase: 'error',
    });
    expect(driverMocks.connectGanV4).not.toHaveBeenCalled();
    expect(driverMocks.connectGoCube).not.toHaveBeenCalled();
  });

  it('preserves the BLE failure when the timer subsequently closes its relay', async () => {
    const session = new SmartCubeSession();
    const snapshots: Array<{ error: string; phase: string }> = [];
    session.subscribe(({ error, phase }) => snapshots.push({ error, phase }));
    await startSession(session);
    driverMocks.discoverSmartCubeDriver.mockRejectedValue(new Error('蓝牙用途未声明'));
    await expect(session.scan()).rejects.toThrow('蓝牙用途未声明');
    socket.error();
    socket.remoteClose();
    expect(session.relayOpen).toBe(false);
    expect(snapshots.at(-1)).toEqual({ phase: 'error', error: '蓝牙用途未声明' });
    await expect(session.scan()).rejects.toThrow('请先从计时器打开连接页');
  });

  it('does not start a new BLE scan after disconnecting during prior hardware cleanup', async () => {
    const session = new SmartCubeSession();
    await startSession(session, '9'.repeat(32));

    let finishDisconnect!: () => void;
    driverMocks.connectGanV4.mockResolvedValue({
      deviceName: 'GAN16ui Test',
      disconnect: () => new Promise<void>((resolve) => {
        finishDisconnect = resolve;
      }),
      requestBattery: async () => 80,
    });
    await session.connect('gan-v4');

    const nextConnect = session.connect('gocube');
    await vi.waitFor(() => expect(finishDisconnect).toBeTypeOf('function'));
    const disconnect = session.disconnect();
    finishDisconnect();
    await Promise.all([nextConnect, disconnect]);

    expect(driverMocks.connectGoCube).not.toHaveBeenCalled();
  });

  it('publishes a disconnected snapshot when the physical cube drops', async () => {
    const session = new SmartCubeSession();
    const snapshots: Array<{ phase: string; deviceName: string }> = [];
    session.subscribe((snapshot) => snapshots.push({
      phase: snapshot.phase,
      deviceName: snapshot.deviceName,
    }));
    await startSession(session, 'd'.repeat(32));

    let physicalDisconnect!: (message: string) => void;
    driverMocks.connectGanV4.mockImplementation(async (options: {
      onDisconnect(message: string): void;
    }) => {
      physicalDisconnect = options.onDisconnect;
      return {
        deviceName: 'GAN16ui Test',
        disconnect: async () => {},
        requestBattery: async () => 88,
      };
    });
    await session.connect('gan-v4');

    physicalDisconnect('GAN 智能魔方连接已断开');

    expect(snapshots.at(-1)).toEqual({
      phase: 'disconnected',
      deviceName: 'GAN 智能魔方连接已断开',
    });
    const payloads = socket.sent.map((data) => JSON.parse(data) as { phase?: string });
    expect(payloads.at(-1)?.phase).toBe('disconnected');
  });

  it('disconnects hardware and ignores late BLE callbacks after relay loss', async () => {
    const session = new SmartCubeSession();
    const snapshots: Array<{ phase: string; battery: number | null }> = [];
    session.subscribe((snapshot) => snapshots.push({
      phase: snapshot.phase,
      battery: snapshot.battery,
    }));
    await startSession(session, 'f'.repeat(32));

    const disconnect = vi.fn(async () => {});
    let lateBattery!: (level: number) => void;
    driverMocks.connectGanV4.mockImplementation(async (options: {
      onBattery(level: number): void;
    }) => {
      lateBattery = options.onBattery;
      return {
        deviceName: 'GAN16ui Test',
        disconnect,
        requestBattery: async () => null,
      };
    });
    await session.connect('gan-v4');

    socket.remoteClose();
    await vi.waitFor(() => expect(disconnect).toHaveBeenCalledOnce());
    lateBattery(99);

    expect(snapshots.at(-1)).toEqual({ phase: 'error', battery: null });
  });

  it('disconnects hardware when an established relay send fails', async () => {
    const session = new SmartCubeSession();
    const snapshots: Array<{ phase: string; error: string }> = [];
    session.subscribe((snapshot) => snapshots.push({
      phase: snapshot.phase,
      error: snapshot.error,
    }));
    await startSession(session, 'g'.repeat(32));
    await session.connect('simulator');

    socket.failNextSend = 'relay write failed';
    session.simulateMove('R');

    await vi.waitFor(() => expect(snapshots.at(-1)).toEqual({
      phase: 'error',
      error: 'relay write failed',
    }));
    await expect(session.connect('simulator')).rejects.toThrow('请先从计时器打开连接页');
  });

  it('honors a disconnect command from the timer sink', async () => {
    const session = new SmartCubeSession();
    await startSession(session, 'h'.repeat(32));
    await session.connect('simulator');

    socket.message({ type: 'command', command: 'disconnect' });

    await vi.waitFor(() => {
      const payloads = socket.sent.map((data) => JSON.parse(data) as { phase?: string });
      expect(payloads.at(-1)?.phase).toBe('disconnected');
    });
  });
});
