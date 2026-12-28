import {
  SMART_CUBE_RELAY_PATH,
  SMART_CUBE_RELAY_TOKEN_PATTERN,
  isSmartCubeRelayReady,
  isSmartCubeRelayPayload,
  type SmartCubeRelayEvent,
  type SmartCubeRelayHello,
} from '@cuberoot/shared/smart-cube/relay';
import { API_ORIGIN } from '../runtime-config';
import { miniProgramApi } from '../platform';
import { tr } from '../i18n';
import { connectGanV4 } from './gan-v4-ble';
import { connectGiiker } from './giiker-ble';
import { connectGoCube } from './gocube-ble';
import { connectMoyu } from './moyu-ble';
import { connectMoyu32 } from './moyu32-ble';
import { connectQiyi } from './qiyi-ble';
import {
  discoverSmartCubeDriver,
  type DetectableSmartCubeDriver,
  type DiscoveredSmartCube,
  type DiscoveredCubeAdapter,
} from './discover-driver';
import type { BleAbortSignal, DiscoveredDevice } from './ble-api';

export type SmartCubeDriverKind = 'gan-v4' | 'gocube' | 'giiker' | 'moyu' | 'moyu32' | 'qiyi' | 'simulator';
export type SmartCubeSessionPhase =
  | 'idle'
  | 'scanning'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

export interface SmartCubeSessionSnapshot {
  phase: SmartCubeSessionPhase;
  brand: SmartCubeDriverKind | '';
  deviceName: string;
  devices: SmartCubeCandidate[];
  battery: number | null;
  error: string;
  lastMove: string;
}

export interface SmartCubeCandidate {
  deviceId: string;
  deviceName: string;
  driver: DetectableSmartCubeDriver;
  driverLabel: string;
  rssi: number | null;
}

interface SocketTaskLike {
  close(options?: { code?: number; reason?: string }): void;
  onClose(callback: () => void): void;
  onError(callback: (error: { errMsg?: string }) => void): void;
  onMessage(callback: (message: { data: string | ArrayBuffer }) => void): void;
  onOpen(callback: () => void): void;
  send(options: {
    data: string;
    fail?(error: { errMsg?: string }): void;
    success?(): void;
  }): void;
}

interface CubeConnectionLike {
  readonly hasGyro?: boolean;
  readonly deviceName?: string;
  disconnect(): Promise<void>;
  requestBattery(): Promise<number | null>;
  resetDeviceState?(): Promise<void>;
}

const INITIAL_SNAPSHOT: SmartCubeSessionSnapshot = {
  phase: 'idle',
  brand: '',
  deviceName: '',
  devices: [],
  battery: null,
  error: '',
  lastMove: '',
};
const RELAY_HANDSHAKE_TIMEOUT_MS = 10_000;
const RELAY_SEND_TIMEOUT_MS = 5_000;

class SmartCubeRelaySendError extends Error {}

function supportsGyro(kind: SmartCubeDriverKind): boolean {
  return kind === 'gan-v4' || kind === 'gocube' || kind === 'moyu32' || kind === 'qiyi';
}

function relayUrl(): string {
  const origin = API_ORIGIN.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
  const base = origin.endsWith('/v1') ? origin.slice(0, -3) : origin;
  return `${base}${SMART_CUBE_RELAY_PATH}`;
}

function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : tr({ en: 'Connection failed. Try again.', zh: '连接失败，请重试' });
}

function smartCubeCandidatesEqual(
  left: SmartCubeCandidate[],
  right: SmartCubeCandidate[],
): boolean {
  return left.length === right.length && left.every((candidate, index) => {
    const other = right[index];
    return other !== undefined
      && candidate.deviceId === other.deviceId
      && candidate.deviceName === other.deviceName
      && candidate.driver === other.driver
      && candidate.driverLabel === other.driverLabel
      && candidate.rssi === other.rssi;
  });
}

interface BleCancellation {
  cancel(): void;
  drain(): Promise<void>;
  signal: BleAbortSignal;
  track(operation: Promise<unknown>): void;
}

function createBleCancellation(): BleCancellation {
  let aborted = false;
  const listeners = new Set<() => void>();
  const operations = new Set<Promise<void>>();
  const track = (operation: Promise<unknown>): void => {
    let tracked!: Promise<void>;
    tracked = operation.then(
      () => {},
      () => {},
    ).finally(() => operations.delete(tracked));
    operations.add(tracked);
  };
  const cancellation: BleCancellation = {
    cancel(): void {
      if (aborted) return;
      aborted = true;
      for (const listener of [...listeners]) listener();
      listeners.clear();
    },
    async drain(): Promise<void> {
      while (operations.size > 0) {
        await Promise.all([...operations]);
      }
    },
    signal: {
      get aborted(): boolean {
        return aborted;
      },
      onAbort(listener: () => void): () => void {
        if (aborted) {
          listener();
          return () => {};
        }
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      track,
    },
    track,
  };
  return cancellation;
}

export class SmartCubeSession {
  private snapshot: SmartCubeSessionSnapshot = { ...INITIAL_SNAPSHOT };
  private readonly listeners = new Set<(snapshot: SmartCubeSessionSnapshot) => void>();
  private socket: SocketTaskLike | null = null;
  private socketOpen = false;
  private token = '';
  private socketGeneration = 0;
  private connectionGeneration = 0;
  private connection: CubeConnectionLike | null = null;
  private discoveredDevices = new Map<string, DiscoveredSmartCube>();
  private discoveryAdapter: DiscoveredCubeAdapter | null = null;
  private pendingConnection: BleCancellation | null = null;
  private hardwareCleanup: Promise<void> = Promise.resolve();
  private cancelPendingStart: (() => void) | null = null;
  private localReceiver: ((event: SmartCubeRelayEvent) => void) | null = null;

  /** Native pages consume the existing BLE drivers without a WebView relay. */
  async startLocal(receiver: (event: SmartCubeRelayEvent) => void): Promise<void> {
    if (this.localReceiver === receiver) return;
    const generation = ++this.socketGeneration;
    ++this.connectionGeneration;
    this.cancelPendingStart?.();
    this.cancelPendingStart = null;
    this.localReceiver = null;
    const socket = this.socket;
    this.socket = null;
    this.socketOpen = false;
    socket?.close({ code: 1000, reason: 'native timer' });
    await this.disconnectHardware();
    if (generation !== this.socketGeneration) return;
    this.localReceiver = receiver;
    this.discoveredDevices.clear();
    this.setSnapshot({ ...INITIAL_SNAPSHOT });
  }

  async stopLocal(): Promise<void> {
    ++this.socketGeneration;
    if (!this.localReceiver) return;
    const receiver = this.localReceiver;
    await this.disconnect();
    if (this.localReceiver === receiver) this.localReceiver = null;
  }

  get pairingGeneration(): number {
    return this.socketGeneration;
  }

  /** The timer takes over a confirmed connection. Abandoned pairing owns nothing after unload. */
  async cancelPairing(generation: number): Promise<void> {
    if (generation !== this.socketGeneration || this.snapshot.phase === 'connected') return;
    ++this.socketGeneration;
    ++this.connectionGeneration;
    const cleanup = this.disconnectHardware();
    const cancelStart = this.cancelPendingStart;
    const socket = this.socket;
    this.cancelPendingStart = null;
    this.socket = null;
    this.socketOpen = false;
    this.token = '';
    this.discoveredDevices.clear();
    const receiver = this.localReceiver;
    this.localReceiver = null;
    this.setSnapshot({ ...INITIAL_SNAPSHOT });
    receiver?.({ type: 'status', phase: 'disconnected' });
    // Closing the source also delivers disconnected to the WebView sink.
    if (cancelStart) cancelStart();
    else socket?.close({ code: 1000, reason: 'pairing cancelled' });
    await cleanup;
  }

  get relayOpen(): boolean {
    return this.localReceiver !== null || this.socketOpen;
  }

  subscribe(listener: (snapshot: SmartCubeSessionSnapshot) => void): () => void {
    this.listeners.add(listener);
    listener({ ...this.snapshot });
    return () => this.listeners.delete(listener);
  }

  async start(token: string): Promise<void> {
    if (!SMART_CUBE_RELAY_TOKEN_PATTERN.test(token)) {
      throw new Error(tr({
        en: 'The connection credential is invalid. Return to the timer and try again.',
        zh: '连接凭证无效，请返回计时器重试',
      }));
    }
    if (this.socket && this.socketOpen && this.token === token) return;
    this.localReceiver = null;

    const socketGeneration = ++this.socketGeneration;
    ++this.connectionGeneration;
    const cancelPreviousStart = this.cancelPendingStart;
    this.cancelPendingStart = null;
    cancelPreviousStart?.();
    const previousSocket = this.socket;
    this.socket = null;
    this.socketOpen = false;
    previousSocket?.close({ code: 1000, reason: 'new relay session' });
    this.setSnapshot({ ...INITIAL_SNAPSHOT });
    await this.disconnectHardware();
    if (socketGeneration !== this.socketGeneration) {
      throw new Error(tr({ en: 'The timer connection was replaced by a new session', zh: '计时器连接已被新的会话替代' }));
    }
    this.token = token;
    this.discoveredDevices.clear();

    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const task = miniProgramApi().connectSocket({ url: relayUrl() }) as unknown as SocketTaskLike;
      this.socket = task;
      let cancelStart: () => void;
      const clearPendingStart = (): void => {
        if (this.cancelPendingStart === cancelStart) this.cancelPendingStart = null;
      };
      const handshakeTimer = setTimeout(() => {
        if (settled || socketGeneration !== this.socketGeneration) return;
        settled = true;
        clearPendingStart();
        task.close({ code: 1008, reason: 'relay handshake timeout' });
        reject(new Error(tr({ en: 'The timer relay handshake timed out. Return and try again.', zh: '计时器中继握手超时，请返回重试' })));
      }, RELAY_HANDSHAKE_TIMEOUT_MS);

      const rejectHandshake = (message: string): void => {
        if (settled) return;
        settled = true;
        clearTimeout(handshakeTimer);
        clearPendingStart();
        task.close({ code: 1011, reason: 'relay handshake failed' });
        reject(new Error(message));
      };
      cancelStart = (): void => rejectHandshake(tr({ en: 'The timer connection was replaced by a new session', zh: '计时器连接已被新的会话替代' }));
      this.cancelPendingStart = cancelStart;

      task.onOpen(() => {
        if (socketGeneration !== this.socketGeneration) return;
        const hello: SmartCubeRelayHello = { type: 'hello', role: 'source', token };
        try {
          task.send({
            data: JSON.stringify(hello),
            fail: (error) => rejectHandshake(error.errMsg || tr({ en: 'Unable to send the timer relay handshake', zh: '无法发送计时器中继握手' })),
          });
        } catch (error) {
          rejectHandshake(errorMessage(error));
        }
      });
      task.onMessage((message) => {
        if (socketGeneration !== this.socketGeneration || typeof message.data !== 'string') return;
        let payload: unknown;
        try {
          payload = JSON.parse(message.data) as unknown;
        } catch {
          return;
        }
        if (isSmartCubeRelayReady(payload) && payload.role === 'source') {
          if (settled) return;
          settled = true;
          clearTimeout(handshakeTimer);
          clearPendingStart();
          this.socketOpen = true;
          resolve();
          return;
        }
        if (isSmartCubeRelayPayload(payload)
          && payload.type === 'command'
          && payload.command === 'reset-device') {
          void this.resetDevice(payload.requestId);
        } else if (isSmartCubeRelayPayload(payload) && payload.type === 'command' && payload.command === 'disconnect') {
          void this.disconnect(tr({ en: 'The timer disconnected the smart cube', zh: '计时器已断开智能魔方' }));
        }
      });
      task.onError((error) => {
        if (socketGeneration !== this.socketGeneration) return;
        if (!settled) {
          rejectHandshake(error.errMsg || tr({ en: 'Unable to connect to the timer relay', zh: '无法连接计时器中继' }));
        }
        this.socketOpen = false;
        ++this.connectionGeneration;
        if (this.snapshot.phase !== 'error' || !this.snapshot.error) {
          this.setSnapshot({ phase: 'error', error: tr({ en: 'The timer connection was interrupted. Return and try again.', zh: '计时器连接已中断，请返回重试' }) });
        }
        void this.disconnectHardware();
      });
      task.onClose(() => {
        if (socketGeneration !== this.socketGeneration) return;
        this.socketOpen = false;
        if (!settled) {
          settled = true;
          clearTimeout(handshakeTimer);
          clearPendingStart();
          reject(new Error(tr({ en: 'The timer connection was closed', zh: '计时器连接已关闭' })));
        }
        ++this.connectionGeneration;
        // The timer closes its relay after a BLE failure. Keep that actionable
        // cause instead of replacing it with the resulting transport closure.
        if (this.snapshot.phase !== 'disconnected'
          && !(this.snapshot.phase === 'error' && this.snapshot.error)) {
          this.setSnapshot({ phase: 'error', error: tr({ en: 'The timer connection was closed. Return and try again.', zh: '计时器连接已关闭，请返回重试' }) });
        }
        void this.disconnectHardware();
      });
    });
  }

  async connect(kind: SmartCubeDriverKind): Promise<void> {
    if (!this.relayOpen) throw new Error(tr({ en: 'Open the connection page from the timer first', zh: '请先从计时器打开连接页' }));
    if (this.snapshot.phase === 'scanning' || this.snapshot.phase === 'connecting') return;
    await this.connectSelected(kind);
  }

  async scan(options: { scanTimeoutMs?: number } = {}): Promise<void> {
    if (!this.relayOpen) throw new Error(tr({ en: 'Open the connection page from the timer first', zh: '请先从计时器打开连接页' }));
    if (this.snapshot.phase === 'scanning' || this.snapshot.phase === 'connecting') {
      return;
    }

    this.setSnapshot({
      phase: 'scanning',
      brand: '',
      deviceName: '',
      battery: null,
      error: '',
      lastMove: '',
      devices: [],
    });
    this.discoveredDevices.clear();
    this.send({ type: 'status', phase: 'scanning' });

    const generation = ++this.connectionGeneration;
    await this.disconnectHardware();
    if (generation !== this.connectionGeneration) return;
    const cancellation = createBleCancellation();
    this.pendingConnection = cancellation;

    const updateDiscoveredDevices = (foundDevices: DiscoveredSmartCube[]): void => {
      if (generation !== this.connectionGeneration) return;
      this.discoveredDevices = new Map(foundDevices.map((item) => [item.device.deviceId, item]));
      const devices = foundDevices.map(({ device, driver }) => this.toCandidate(device, driver));
      if (smartCubeCandidatesEqual(this.snapshot.devices, devices)) return;
      this.setSnapshot({ phase: 'scanning', devices, error: '' });
    };

    let found: DiscoveredSmartCube[];
    try {
      const discovery = discoverSmartCubeDriver({
        scanTimeoutMs: options.scanTimeoutMs,
        signal: cancellation.signal,
        onUpdate: updateDiscoveredDevices,
        onAdapterRetained: (adapter) => { this.discoveryAdapter = adapter; },
      });
      cancellation.track(discovery);
      found = await discovery;
    } catch (error) {
      if (this.pendingConnection === cancellation) this.pendingConnection = null;
      if (generation !== this.connectionGeneration) return;
      const message = errorMessage(error);
      this.publishStatus({ type: 'status', phase: 'error', error: message });
      ++this.connectionGeneration;
      await this.disconnectHardware();
      throw error;
    }

    if (this.pendingConnection === cancellation) this.pendingConnection = null;
    if (generation !== this.connectionGeneration) return;
    updateDiscoveredDevices(found);
  }

  async connectDevice(deviceId: string): Promise<void> {
    if (!this.relayOpen) throw new Error(tr({ en: 'Open the connection page from the timer first', zh: '请先从计时器打开连接页' }));
    if (this.snapshot.phase === 'connected' || this.snapshot.phase === 'connecting') return;
    const selected = this.discoveredDevices.get(deviceId);
    if (!selected) {
      throw new Error(tr({ en: 'That smart cube is no longer available. Search again.', zh: '该智能魔方已不可用，请重新扫描' }));
    }
    await this.connectSelected(selected.driver, selected.device);
  }

  private async connectSelected(kind: SmartCubeDriverKind, selectedDevice?: DiscoveredDevice): Promise<void> {
    const deviceName = kind === 'gan-v4'
      ? tr({ en: 'GAN v1 to v4 device', zh: 'GAN v1 至 v4 协议设备' })
      : kind === 'gocube'
        ? tr({ en: "GoCube or Rubik's Connected", zh: "GoCube、Rubik's Connected" })
        : kind === 'giiker'
          ? tr({ en: 'Giiker or Mi Smart Cube', zh: 'Giiker、米家智能魔方' })
          : kind === 'moyu'
            ? tr({ en: 'MoYu AI (legacy MHC protocol)', zh: 'MoYu AI（MHC 旧协议）' })
            : kind === 'moyu32'
              ? tr({ en: 'MoYu32 smart cube', zh: 'MoYu32 智能魔方' })
              : kind === 'qiyi'
                ? tr({ en: 'QiYi / Tornado V4 smart cube', zh: 'QiYi / Tornado V4 智能魔方' })
            : tr({ en: 'DevTools simulated cube', zh: '开发者工具仿真魔方' });
    this.publishStatus({
      type: 'status',
      phase: 'connecting',
      brand: kind,
      deviceName: selectedDevice?.name ?? selectedDevice?.localName ?? deviceName,
      hasGyro: supportsGyro(kind),
    });
    this.setSnapshot({
      phase: 'connecting',
      devices: [],
      deviceName: selectedDevice?.name ?? selectedDevice?.localName ?? deviceName,
      error: '',
    });

    const generation = ++this.connectionGeneration;
    const reuseScanAdapter = Boolean(selectedDevice) && (kind === 'gan-v4' || kind === 'qiyi');
    await this.disconnectHardware(reuseScanAdapter);
    if (generation !== this.connectionGeneration) return;
    const adapter = reuseScanAdapter ? this.discoveryAdapter ?? undefined : undefined;
    if (reuseScanAdapter) this.discoveryAdapter = null;
    const cancellation = createBleCancellation();
    this.pendingConnection = cancellation;

    let connection: CubeConnectionLike | null = null;
    try {
      if (kind === 'simulator') {
        connection = {
          deviceName,
          disconnect: async () => {},
          requestBattery: async () => 100,
        };
      } else if (kind === 'gan-v4') {
        const operation = connectGanV4({
          adapter,
          device: selectedDevice,
          signal: cancellation.signal,
          onDisconnect: (message) => this.handleHardwareDisconnect(generation, kind, message),
          onMove: (move, deviceTs) => this.publishMove(generation, move, deviceTs),
          onState: (facelets) => this.publishFor(generation, { type: 'state', facelets }),
          onBattery: (level) => this.publishBattery(generation, level),
          onGyro: (quaternion, velocity) => this.publishFor(generation, {
            type: 'gyro', quaternion, velocity,
          }),
        });
        cancellation.track(operation);
        connection = await operation;
      } else if (kind === 'gocube') {
        const operation = connectGoCube({
          device: selectedDevice,
          signal: cancellation.signal,
          onDisconnect: (message) => this.handleHardwareDisconnect(generation, kind, message),
          onMove: (move) => this.publishMove(generation, move),
          onState: (facelets) => this.publishFor(generation, { type: 'state', facelets }),
          onBattery: (level) => this.publishBattery(generation, level),
          onGyro: (quaternion) => this.publishFor(generation, { type: 'gyro', quaternion }),
        });
        cancellation.track(operation);
        connection = await operation;
      } else if (kind === 'giiker') {
        const operation = connectGiiker({
          device: selectedDevice,
          signal: cancellation.signal,
          onDisconnect: (message) => this.handleHardwareDisconnect(generation, kind, message),
          onMove: (move) => this.publishMove(generation, move),
          onState: (facelets) => this.publishFor(generation, { type: 'state', facelets }),
          onBattery: (level) => this.publishBattery(generation, level),
        });
        cancellation.track(operation);
        connection = await operation;
      } else if (kind === 'moyu') {
        const operation = connectMoyu({
          device: selectedDevice,
          signal: cancellation.signal,
          onDisconnect: (message) => this.handleHardwareDisconnect(generation, kind, message),
          onMove: (move) => this.publishMove(generation, move),
        });
        cancellation.track(operation);
        connection = await operation;
      } else if (kind === 'moyu32') {
        const operation = connectMoyu32({
          device: selectedDevice,
          signal: cancellation.signal,
          onDisconnect: (message) => this.handleHardwareDisconnect(generation, kind, message),
          onMove: (move, deviceTs) => this.publishMove(generation, move, deviceTs),
          onState: (facelets) => this.publishFor(generation, { type: 'state', facelets }),
          onBattery: (level) => this.publishBattery(generation, level),
          onGyro: (quaternion) => this.publishFor(generation, { type: 'gyro', quaternion }),
        });
        cancellation.track(operation);
        connection = await operation;
      } else {
        const operation = connectQiyi({
          adapter,
          device: selectedDevice,
          signal: cancellation.signal,
          onDisconnect: (message) => this.handleHardwareDisconnect(generation, kind, message),
          onMove: (move, deviceTs, metadata) => {
            this.publishMove(generation, move, deviceTs, metadata);
          },
          onState: (facelets) => this.publishFor(generation, { type: 'state', facelets }),
          onBattery: (level) => this.publishBattery(generation, level),
          onGyro: (quaternion) => this.publishFor(generation, { type: 'gyro', quaternion }),
        });
        cancellation.track(operation);
        connection = await operation;
      }
      if (this.pendingConnection === cancellation) {
        this.pendingConnection = null;
      }
      if (generation !== this.connectionGeneration) {
        await connection.disconnect().catch(() => {});
        return;
      }
      this.connection = connection;
      this.resetRequests.clear();
      this.calibrating = false;
      const connectedName = connection.deviceName ?? deviceName;
      await this.publishConnectedStatus({
        type: 'status',
        phase: 'connected',
        brand: kind,
        deviceName: connectedName,
        canResetDevice: !!connection.resetDeviceState,
        hasGyro: connection.hasGyro ?? supportsGyro(kind),
      });
      void connection.requestBattery()
        .then((level) => {
          if (level !== null) this.publishBattery(generation, level);
        })
        .catch(() => {});
    } catch (error) {
      if (this.pendingConnection === cancellation) {
        this.pendingConnection = null;
      }
      if (error instanceof SmartCubeRelaySendError) throw error;
      if (generation !== this.connectionGeneration) return;
      const message = errorMessage(error);
      this.publishStatus({ type: 'status', phase: 'error', brand: kind, error: message });
      ++this.connectionGeneration;
      await this.disconnectHardware();
      throw error;
    }
  }

  simulateMove(move: string): void {
    if (this.snapshot.phase !== 'connected' || this.snapshot.brand !== 'simulator') return;
    this.publishMove(this.connectionGeneration, move, Date.now());
  }

  async disconnect(message = tr({ en: 'Smart cube disconnected', zh: '已断开智能魔方' })): Promise<void> {
    ++this.connectionGeneration;
    await this.disconnectHardware();
    this.discoveredDevices.clear();
    this.publishStatus({ type: 'status', phase: 'disconnected' });
    this.setSnapshot({ error: '', deviceName: message, battery: null, lastMove: '', devices: [] });
  }

  private toCandidate(device: DiscoveredDevice, driver: DetectableSmartCubeDriver): SmartCubeCandidate {
    const driverLabel = driver === 'gan-v4'
      ? tr({ en: 'GAN', zh: 'GAN' })
      : driver === 'gocube'
        ? tr({ en: "GoCube / Rubik's Connected", zh: "GoCube / Rubik's Connected" })
        : driver === 'giiker'
          ? tr({ en: 'Giiker / Mi Smart Cube', zh: 'Giiker / 米家智能魔方' })
          : driver === 'moyu32'
            ? tr({ en: 'MoYu32', zh: 'MoYu32' })
            : driver === 'qiyi'
              ? tr({ en: 'QiYi / Tornado V4', zh: 'QiYi / Tornado V4' })
              : tr({ en: 'MoYu AI', zh: '魔域 AI' });
    return {
      deviceId: device.deviceId,
      deviceName: device.name ?? device.localName ?? driverLabel,
      driver,
      driverLabel,
      rssi: typeof device.RSSI === 'number' ? device.RSSI : null,
    };
  }

  private async disconnectHardware(preserveDiscoveryAdapter = false): Promise<void> {
    this.calibrating = false;
    const cancellation = this.pendingConnection;
    this.pendingConnection = null;
    cancellation?.cancel();
    const connection = this.connection;
    this.connection = null;
    const cleanup = this.hardwareCleanup.then(async () => {
      await cancellation?.drain();
      if (!preserveDiscoveryAdapter) {
        const adapter = this.discoveryAdapter;
        this.discoveryAdapter = null;
        await adapter?.close().catch(() => {});
      }
      if (connection) await connection.disconnect().catch(() => {});
    });
    this.hardwareCleanup = cleanup.catch(() => {});
    await cleanup;
  }

  private handleHardwareDisconnect(
    generation: number,
    brand: SmartCubeDriverKind,
    message: string,
  ): void {
    if (generation !== this.connectionGeneration) return;
    ++this.connectionGeneration;
    this.pendingConnection?.cancel();
    void this.disconnectHardware();
    this.publishStatus({ type: 'status', phase: 'disconnected', brand });
    this.setSnapshot({ battery: null, deviceName: message, error: '', lastMove: '' });
  }

  private publishMove(
    generation: number,
    move: string,
    deviceTs?: number,
    metadata?: { futureHistory?: boolean },
  ): void {
    this.publishFor(generation, {
      type: 'move',
      move,
      deviceTs,
      futureHistory: metadata?.futureHistory,
    });
    if (generation === this.connectionGeneration) this.setSnapshot({ lastMove: move });
  }

  private publishBattery(generation: number, level: number): void {
    this.publishFor(generation, { type: 'battery', level });
    if (generation === this.connectionGeneration) this.setSnapshot({ battery: level });
  }

  private publishStatus(status: Extract<SmartCubeRelayEvent, { type: 'status' }>): void {
    if (!this.send(status)) return;
    this.setSnapshot({
      phase: status.phase === 'connecting' ? 'connecting' : status.phase,
      brand: (status.brand as SmartCubeDriverKind | undefined) ?? this.snapshot.brand,
      deviceName: status.deviceName ?? this.snapshot.deviceName,
      error: status.error ?? '',
    });
  }

  private calibrating = false;
  private resetRequests = new Set<string>();
  /** Native UI uses the same guarded calibration command as the Web relay. */
  async resetLocalDevice(): Promise<void> {
    if (this.localReceiver) await this.resetDevice(`native-${Date.now()}`);
  }
  private async resetDevice(requestId: string): Promise<void> {
    // Never replay a destructive command, including while its first write is pending.
    if (this.resetRequests.has(requestId)) return;
    if (this.resetRequests.size >= 128) return;
    this.resetRequests.add(requestId);
    if (this.calibrating) {
      this.send({ type: 'command-result', requestId, ok: false, error: 'Device calibration already in progress' });
      return;
    }
    const generation = this.connectionGeneration;
    const connection = this.connection;
    const status = (calibrating: boolean): SmartCubeRelayEvent => ({
      type: 'status', phase: 'connected', brand: this.snapshot.brand,
      deviceName: this.snapshot.deviceName, hasGyro: connection?.hasGyro ?? supportsGyro(this.snapshot.brand as SmartCubeDriverKind),
      canResetDevice: !!connection?.resetDeviceState, calibrating,
    });
    try {
      if (!connection?.resetDeviceState) throw new Error('Device calibration unavailable');
      this.calibrating = true;
      await this.sendConfirmed(status(true));
      if (generation !== this.connectionGeneration || connection !== this.connection) return;
      await connection.resetDeviceState();
      if (generation === this.connectionGeneration && connection === this.connection)
        this.send({ type: 'command-result', requestId, ok: true });
    } catch (error) {
      if (generation === this.connectionGeneration && connection === this.connection)
        this.send({ type: 'command-result', requestId, ok: false, error: errorMessage(error).slice(0, 256) });
    } finally {
      if (generation === this.connectionGeneration && connection === this.connection) {
        this.calibrating = false;
        if (connection?.resetDeviceState) this.send(status(false));
      }
    }
  }

  private async publishConnectedStatus(
    status: Extract<SmartCubeRelayEvent, { type: 'status' }> & { phase: 'connected' },
  ): Promise<void> {
    await this.sendConfirmed(status);
    this.setSnapshot({
      phase: 'connected',
      brand: (status.brand as SmartCubeDriverKind | undefined) ?? this.snapshot.brand,
      deviceName: status.deviceName ?? this.snapshot.deviceName,
      error: '',
    });
  }

  private publishFor(generation: number, event: SmartCubeRelayEvent): void {
    if (generation === this.connectionGeneration) this.send(
      this.calibrating && (event.type === 'state' || event.type === 'move') ? { ...event, calibration: true } : event,
    );
  }

  private send(payload: SmartCubeRelayEvent): boolean {
    if (this.localReceiver) {
      this.localReceiver(payload);
      return true;
    }
    if (!this.socketOpen || !this.socket) return false;
    const socket = this.socket;
    let accepted = true;
    try {
      socket.send({
        data: JSON.stringify(payload),
        fail: (error) => {
          accepted = false;
          this.handleRelaySendFailure(socket, error.errMsg);
        },
      });
    } catch (error) {
      accepted = false;
      this.handleRelaySendFailure(socket, errorMessage(error));
    }
    return accepted && socket === this.socket && this.socketOpen;
  }

  private sendConfirmed(payload: SmartCubeRelayEvent): Promise<void> {
    if (this.localReceiver) {
      this.localReceiver(payload);
      return Promise.resolve();
    }
    if (!this.socketOpen || !this.socket) {
      return Promise.reject(new SmartCubeRelaySendError(tr({ en: 'The timer connection has expired. Return and try again.', zh: '计时器连接已失效，请返回重试' })));
    }
    const socket = this.socket;
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finishFailure = (message?: string): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timeout);
        this.handleRelaySendFailure(socket, message);
        reject(new SmartCubeRelaySendError(
          message || tr({ en: 'Unable to send smart cube data to the timer. Return and try again.', zh: '无法向计时器发送智能魔方数据，请返回重试' }),
        ));
      };
      const timeout = setTimeout(
        () => finishFailure(tr({ en: 'Sending connection status to the timer timed out. Return and try again.', zh: '向计时器发送连接状态超时，请返回重试' })),
        RELAY_SEND_TIMEOUT_MS,
      );
      try {
        socket.send({
          data: JSON.stringify(payload),
          fail: (error) => finishFailure(error.errMsg),
          success: () => {
            if (settled) return;
            if (socket !== this.socket || !this.socketOpen) {
              finishFailure(tr({ en: 'The timer connection has expired. Return and try again.', zh: '计时器连接已失效，请返回重试' }));
              return;
            }
            settled = true;
            clearTimeout(timeout);
            resolve();
          },
        });
      } catch (error) {
        finishFailure(errorMessage(error));
      }
    });
  }

  private handleRelaySendFailure(socket: SocketTaskLike, message?: string): void {
    if (socket !== this.socket || !this.socketOpen) return;
    this.socketOpen = false;
    this.socket = null;
    ++this.socketGeneration;
    ++this.connectionGeneration;
    socket.close({ code: 1011, reason: 'relay send failed' });
    this.setSnapshot({
      phase: 'error',
      error: message || tr({ en: 'Unable to send smart cube data to the timer. Return and try again.', zh: '无法向计时器发送智能魔方数据，请返回重试' }),
    });
    void this.disconnectHardware();
  }

  private setSnapshot(patch: Partial<SmartCubeSessionSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener({ ...this.snapshot });
  }
}

let fallbackSession: SmartCubeSession | undefined;
/** Each page is bundled separately; the App instance owns the one hardware session. */
export function getSmartCubeSession(): SmartCubeSession {
  if (typeof getApp === 'function') {
    const app = getApp<{ cubeSession?: SmartCubeSession }>();
    if (app) return app.cubeSession ??= new SmartCubeSession();
  }
  return fallbackSession ??= new SmartCubeSession();
}
