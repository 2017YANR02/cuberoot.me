import { GanV4CubeConnection } from './gan-v4-cube';
import { createGanV1Session, GAN_V1_SERVICE_UUID, GAN_V1_META_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v1';
import { GIIKER_DATA_SERVICE_UUID } from '@cuberoot/shared/smart-cube/giiker';
import { createLegacyCubeSession } from '@cuberoot/shared/smart-cube/legacy-session';
import { createDeviceStateReset } from '@cuberoot/shared/smart-cube/device-reset';
import { createGanV2ResetCommand } from '@cuberoot/shared/smart-cube/gan-v2';
import { createGanV3ResetCommand } from '@cuberoot/shared/smart-cube/gan-v3';
import {
  GAN_V2_NOTIFY_CHARACTERISTIC_UUID,
  GAN_V2_SERVICE_UUID,
  GAN_V2_WRITE_CHARACTERISTIC_UUID,
  scheduleGanBatteryRetry,
  createGanV2BatteryCommand,
  createGanV2Cipher,
  createGanV2DecodeState,
  createGanV2FaceletsCommand,
  createGanV2HardwareInfoCommand,
  decodeGanV2Frame,
  matchesGanV2Name,
} from '@cuberoot/shared/smart-cube/gan-v2';
import {
  GAN_V3_NOTIFY_CHARACTERISTIC_UUID,
  GAN_V3_SERVICE_UUID,
  GAN_V3_WRITE_CHARACTERISTIC_UUID,
  createGanV3BatteryCommand,
  createGanV3Cipher,
  createGanV3DecodeState,
  createGanV3FaceletsCommand,
  createGanV3HardwareInfoCommand,
  createGanV3HistoryCommand,
  decodeGanV3Frame,
  matchesGanV3Name,
} from '@cuberoot/shared/smart-cube/gan-v3';
import { GAN_V4_SERVICE_UUID, createGanV4IdleStateChecks, matchesGanV4Name } from '@cuberoot/shared/smart-cube/gan-v4';
import type { GyroSink } from '@cuberoot/shared/smart-cube/gan-crypto';

import { resolveCubeMac } from './mac';

import type { BleDeviceRef, BleServiceRef, BleTransport } from './transport';

export type GanCubeProtocol = 'gan-v1' | 'gan-v2' | 'gan-v3' | 'gan-v4';

export interface GanCubeStatus {
  protocol: GanCubeProtocol | 'giiker';
  battery: number | null;
  moveCounter: number;
  pendingMoves: number;
  badFrames: number;
  stateReady: boolean;
}

export interface GanCubeCallbacks {
  onDisconnect(): void;
  onNeedMac?(deviceName: string): Promise<string | null>;
  onMove(move: string, deviceTimestamp?: number, metadata?: { delayed?: boolean }): void;
  onProtocolError(): void;
  onState?(facelets: string): void;
  onGyro?: GyroSink;
  onStatus?(status: GanCubeStatus): void;
}

function bytesFromView(view: DataView): Uint8Array {
  const bytes = new Uint8Array(view.byteLength);
  bytes.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
  return bytes;
}

function hasService(services: ReadonlyArray<BleServiceRef>, uuid: string): boolean {
  return services.some((service) => service.uuid.toLowerCase() === uuid.toLowerCase());
}

export function ganProtocolForServices(services: ReadonlyArray<BleServiceRef>): GanCubeProtocol | null {
  // Prefer the newest service if a firmware exposes stale compatibility services.
  if (hasService(services, GAN_V4_SERVICE_UUID)) return 'gan-v4';
  if (hasService(services, GAN_V3_SERVICE_UUID)) return 'gan-v3';
  if (hasService(services, GAN_V2_SERVICE_UUID)) return 'gan-v2';
  if (hasService(services, GAN_V1_SERVICE_UUID) && hasService(services, GAN_V1_META_SERVICE_UUID)) return 'gan-v1';
  return null;
}

export class GanCubeConnection {
  private v4: GanV4CubeConnection | null = null;
  private v1: ReturnType<typeof createGanV1Session> | null = null;
  private legacy: ReturnType<typeof createLegacyCubeSession> | null = null;
  private calibration: ReturnType<typeof createDeviceStateReset> | null = null;
  private deviceId: string | null = null;
  private protocol: GanCubeProtocol | 'giiker' | null = null;
  private stopNotifications: (() => Promise<void>) | null = null;
  private sendCommand: ((command: Uint8Array) => Promise<void>) | null = null;
  private requestStateCommand: (() => Promise<void>) | null = null;
  private disposeTimers: (() => void) | null = null;
  private generation = 0;
  private setupDone: Promise<void> = Promise.resolve();

  constructor(
    private readonly transport: BleTransport,
    private readonly callbacks: GanCubeCallbacks,
    private readonly forcedProtocol?: GanCubeProtocol,
  ) {}

  connect(device: BleDeviceRef): Promise<void> {
    const setup = this.connectDevice(device);
    // Disconnect must also wait for a subscription that has not returned its
    // stop handle yet; otherwise that late handle can tear down a new session.
    this.setupDone = setup.then(() => undefined, () => undefined);
    return setup;
  }

  private async connectDevice(device: BleDeviceRef): Promise<void> {
    const namedProtocol = this.protocolForName(device.name);
    if (this.forcedProtocol && namedProtocol !== this.forcedProtocol) {
      throw new Error('unsupported GAN protocol');
    }
    if (!this.forcedProtocol && !namedProtocol && !this.transport.getServices) throw new Error('unsupported GAN protocol');

    const generation = ++this.generation;

    if (generation !== this.generation) throw new Error('smart cube connection closed');


    this.deviceId = device.id;
    const current = () => this.generation === generation && this.deviceId === device.id;
    const onDisconnect = () => {
      if (!current()) return;
      void this.v4?.disconnect(); this.v4 = null;
      this.v1?.dispose(); this.v1 = null;
      this.calibration?.dispose();
      this.calibration = null;
      this.generation++;
      this.deviceId = null;
      this.protocol = null;
      this.stopNotifications = null;
      this.sendCommand = null;
      this.requestStateCommand = null;
      this.disposeTimers?.();
      this.disposeTimers = null;
      this.callbacks.onDisconnect();
    };

    await this.transport.connect(device.id, onDisconnect);
    if (!current()) throw new Error('smart cube connection closed');

    if (!this.forcedProtocol && /^Gi/i.test(device.name)) {
      const services = await this.transport.getServices?.(device.id);
      if (!current()) throw new Error('smart cube connection closed');
      if (services?.some(service => service.uuid.toLowerCase() === GIIKER_DATA_SERVICE_UUID)) {
        this.protocol = 'giiker';
        let stateReady = false;
        let moveCounter = 0;
        const session = createLegacyCubeSession('giiker', {
          read: (service, characteristic) => this.transport.read(device.id, service, characteristic),
          write: (service, characteristic, bytes) => this.transport.write(device.id, service, characteristic, bytes),
          subscribe: (service, characteristic, receive) => this.transport.subscribe(device.id, service, characteristic, receive),
        }, {
          onMove: move => { if (current()) { moveCounter++; this.callbacks.onMove(move); } },
          onState: facelets => { if (current()) { stateReady = true; this.callbacks.onState?.(facelets); } },
          onBattery: battery => { if (current()) this.callbacks.onStatus?.({ protocol: 'giiker', battery, moveCounter, pendingMoves: 0, badFrames: 0, stateReady }); },
        });
        this.legacy = session;
        this.requestStateCommand = session.requestState;
        await session.start();
        if (!current()) throw new Error('smart cube connection closed');
        this.callbacks.onStatus?.({ protocol: 'giiker', battery: null, moveCounter, pendingMoves: 0, badFrames: 0, stateReady });
        void session.battery();
        return;
      }
    }
    const protocol = this.forcedProtocol ?? await this.detectProtocol(device, namedProtocol);
    if (!current()) throw new Error('smart cube connection closed');
    this.protocol = protocol;
    this.emitStatus(protocol, null, 0, 0, 0, false);
    if (protocol === 'gan-v1') {
      let stateReady = false, moveCounter = 0;
      const status = (battery: number | null) => this.callbacks.onStatus?.({ protocol, battery, moveCounter, pendingMoves: 0, badFrames: 0, stateReady });
      status(null);
      this.v1 = createGanV1Session((service, characteristic) => this.transport.read(device.id, service, characteristic), {
        onState: facelets => { if (current()) { stateReady = true; this.callbacks.onState?.(facelets); } },
        onMove: (move, time, metadata) => { if (current()) { moveCounter++; this.callbacks.onMove(move, time, metadata); } },
        onBattery: battery => { if (current()) status(battery); },
        onError: () => { if (current()) this.callbacks.onProtocolError(); },
      });
      await this.v1.start();
      return;
    }
    const mac = await resolveCubeMac(device, 'gan', this.callbacks.onNeedMac);
    if (!current()) throw new Error('smart cube connection closed');
    if (protocol === 'gan-v2') {
      await this.startV2(device, mac, current);
    } else if (protocol === 'gan-v3') {
      await this.startV3(device, mac, current);
    } else {
      await this.startV4(device, mac, current);
    }
  }

  private protocolForName(name: string): GanCubeProtocol | null {
    if (matchesGanV4Name(name)) return 'gan-v4';
    if (matchesGanV3Name(name)) return 'gan-v3';
    if (matchesGanV2Name(name)) return 'gan-v2';
    return null;
  }

  private async detectProtocol(
    device: BleDeviceRef,
    namedProtocol: GanCubeProtocol | null,
  ): Promise<GanCubeProtocol> {
    const services = await this.transport.getServices?.(device.id);
    const discovered = services ? ganProtocolForServices(services) : null;
    // Native hosts are expected to expose discovery. Name fallback keeps older
    // test/host adapters usable and mirrors Web's family-name fallback.
    return discovered ?? namedProtocol ?? (() => { throw new Error('unsupported GAN protocol service'); })();
  }

  private createSender(
    device: BleDeviceRef,
    current: () => boolean,
    service: string,
    characteristic: string,
    cipher: { encrypt(command: Uint8Array): Uint8Array },
  ): (command: Uint8Array, strict?: boolean, begin?: () => boolean) => Promise<void> {
    let writeTail: Promise<void> = Promise.resolve();
    return (command, strict = true, begin) => {
      const encrypted = cipher.encrypt(command);
      const task = writeTail.then(() => {
        if (!current()) throw new Error('smart cube connection closed');
        if (begin && !begin()) return;
        return this.transport.write(device.id, service, characteristic, encrypted);
      });
      writeTail = task.catch(() => undefined);
      return strict ? task : task.catch(() => undefined);
    };
  }

  private async subscribe(
    device: BleDeviceRef,
    current: () => boolean,
    service: string,
    characteristic: string,
    onValue: (value: DataView) => void,
  ): Promise<void> {
    const stop = await this.transport.subscribe(device.id, service, characteristic, onValue);
    if (!current()) {
      await stop().catch(() => undefined);
      throw new Error('smart cube connection closed');
    }
    this.stopNotifications = stop;
  }

  private reportProtocolError(current: () => boolean, reported: { value: boolean }): void {
    if (reported.value || !current()) return;
    reported.value = true;
    this.disposeTimers?.();
    this.disposeTimers = null;
    this.callbacks.onProtocolError();
  }

  private emitStatus(
    protocol: GanCubeProtocol,
    battery: number | null,
    moveCounter: number,
    pendingMoves: number,
    badFrames: number,
    stateReady: boolean,
  ): void {
    this.callbacks.onStatus?.({ protocol, battery, moveCounter, pendingMoves, badFrames, stateReady });
  }

  private async startV2(
    device: BleDeviceRef,
    mac: Uint8Array,
    current: () => boolean,
  ): Promise<void> {
    const cipher = createGanV2Cipher(mac, device.name);
    const send = this.createSender(
      device, current, GAN_V2_SERVICE_UUID, GAN_V2_WRITE_CHARACTERISTIC_UUID, cipher,
    );
    this.sendCommand = (command) => send(command);
    let stateReady = false;
    const decodeState = createGanV2DecodeState({
      onState: (facelets) => {
        stateReady = true;
        this.calibration?.observe(facelets); this.callbacks.onState?.(facelets);
      },
    });
    const protocolError = { value: false };
    await this.subscribe(device, current, GAN_V2_SERVICE_UUID, GAN_V2_NOTIFY_CHARACTERISTIC_UUID, (value) => {
      if (!current() || protocolError.value) return;
      let plain: Uint8Array;
      try {
        plain = cipher.decrypt(bytesFromView(value));
      } catch {
        return;
      }
      const moves = decodeGanV2Frame(plain, decodeState, this.callbacks.onGyro);
      if (decodeState.historyLost) { this.reportProtocolError(current, protocolError); return; }
      for (const move of moves) {
        this.callbacks.onMove(move);
      }
      this.emitStatus(
        'gan-v2', decodeState.battery, decodeState.prevMoveCnt, 0,
        decodeState.badFrames, stateReady,
      );
      if (decodeState.badFrames >= 3) this.reportProtocolError(current, protocolError);
    });
    this.calibration = createDeviceStateReset({
      sendReset: begin => send(createGanV2ResetCommand(), true, begin),
      prepareSnapshot: () => { decodeState.prevMoveCnt = -1; decodeState.prevMoves = []; },
      requestSnapshot: () => send(createGanV2FaceletsCommand()),
    });
    this.requestStateCommand = async () => {
      await send(createGanV2FaceletsCommand());
      await send(createGanV2BatteryCommand());
    };
    await send(createGanV2BatteryCommand(), false);
    await send(createGanV2FaceletsCommand());
    await send(createGanV2HardwareInfoCommand());
    this.disposeTimers = scheduleGanBatteryRetry(decodeState, pending => send(createGanV2BatteryCommand(), false, pending));
  }

  private async startV3(
    device: BleDeviceRef,
    mac: Uint8Array,
    current: () => boolean,
  ): Promise<void> {
    const cipher = createGanV3Cipher(mac);
    const send = this.createSender(
      device, current, GAN_V3_SERVICE_UUID, GAN_V3_WRITE_CHARACTERISTIC_UUID, cipher,
    );
    this.sendCommand = (command) => send(command);
    let stateReady = false;
    let protocolError = { value: false };
    const decodeState = createGanV3DecodeState({
      requestHistory: (startMoveCounter, numberOfMoves) => {
        void send(createGanV3HistoryCommand(startMoveCounter, numberOfMoves), false);
      },
      onWedged: () => this.reportProtocolError(current, protocolError),
      onState: (facelets) => {
        stateReady = true;
        this.calibration?.observe(facelets); this.callbacks.onState?.(facelets);
      },
    });
    const idleChecks = createGanV4IdleStateChecks({
      schedule: (callback, delay) => setTimeout(callback, delay),
      cancel: (handle) => clearTimeout(handle),
      requestState: () => { void send(createGanV3FaceletsCommand(), false); },
    });
    this.disposeTimers = () => idleChecks.dispose();
    await this.subscribe(device, current, GAN_V3_SERVICE_UUID, GAN_V3_NOTIFY_CHARACTERISTIC_UUID, (value) => {
      if (!current() || protocolError.value) return;
      let plain: Uint8Array;
      try {
        plain = cipher.decrypt(bytesFromView(value));
      } catch {
        return;
      }
      const recovering = decodeState.sync.pending > 0 || plain[1] === 6;
      const moves = decodeGanV3Frame(plain, decodeState);
      if (protocolError.value || !current()) return;
      for (const move of moves) {
        if (recovering) this.callbacks.onMove(move.mv, move.ts, { delayed: true });
        else this.callbacks.onMove(move.mv, move.ts);
      }
      if (moves.length > 0) idleChecks.afterMoves();
      this.emitStatus(
        'gan-v3', decodeState.battery, decodeState.sync.counter, decodeState.sync.pending,
        decodeState.badFrames, stateReady,
      );
      if (decodeState.badFrames >= 6) this.reportProtocolError(current, protocolError);
    });
    this.calibration = createDeviceStateReset({
      sendReset: begin => send(createGanV3ResetCommand(), true, begin),
      prepareSnapshot: () => { decodeState.sync.reset(); },
      requestSnapshot: () => send(createGanV3FaceletsCommand()),
    });
    this.requestStateCommand = async () => {
      await send(createGanV3FaceletsCommand());
      await send(createGanV3BatteryCommand());
    };
    await send(createGanV3BatteryCommand(), false);
    await send(createGanV3FaceletsCommand());
    await send(createGanV3HardwareInfoCommand());
    const cancelBatteryRetry = scheduleGanBatteryRetry(decodeState, pending => send(createGanV3BatteryCommand(), false, pending));
    this.disposeTimers = () => { idleChecks.dispose(); cancelBatteryRetry(); };
  }

  private async startV4(device: BleDeviceRef, mac: Uint8Array, current: () => boolean): Promise<void> {
    // Discovery/physical connection belongs to this owner; keep the proven v4
    // recovery driver as the single implementation for Watch and native hosts.
    const transport: BleTransport = {
      connect: async () => {}, disconnect: async () => {},
      initialize: () => this.transport.initialize(),
      getMtu: device => this.transport.getMtu(device),
      requestDevice: options => this.transport.requestDevice(options),
      read: (...args) => this.transport.read(...args),
      write: (...args) => this.transport.write(...args),
      subscribe: (...args) => this.transport.subscribe(...args),
    };
    const driver = new GanV4CubeConnection(transport, this.callbacks, true);
    this.v4 = driver;
    await driver.connect({ ...device, macAddress: Array.from(mac, byte => byte.toString(16).padStart(2, '0')).join(':') });
    if (!current()) { await driver.disconnect(); throw new Error('smart cube connection closed'); }
    this.requestStateCommand = () => driver.requestState();
  }

  getProtocol(): GanCubeProtocol | 'giiker' | null {
    return this.protocol;
  }

  async requestState(): Promise<void> {
    if (!this.requestStateCommand) throw new Error('smart cube is not connected');
    await this.requestStateCommand();
  }

  async resetDeviceState(): Promise<void> {
    if (this.v4) { await this.v4.resetDeviceState(); return; }
    if (!this.calibration) throw new Error('smart cube is not connected');
    await this.calibration.run();
  }

  async disconnect(): Promise<void> {
    const v4 = this.v4; this.v4 = null;
    this.v1?.dispose(); this.v1 = null;
    this.calibration?.dispose();
    this.calibration = null;
    const deviceId = this.deviceId;
    this.deviceId = null;
    this.protocol = null;
    this.generation++;
    this.sendCommand = null;
    this.requestStateCommand = null;
    this.disposeTimers?.();
    this.disposeTimers = null;
    await v4?.disconnect();
    await this.legacy?.dispose();
    this.legacy = null;
    const stop = this.stopNotifications;
    this.stopNotifications = null;
    await stop?.().catch(() => undefined);
    await this.setupDone;
    if (deviceId) await this.transport.disconnect(deviceId).catch(() => undefined);
  }
}
