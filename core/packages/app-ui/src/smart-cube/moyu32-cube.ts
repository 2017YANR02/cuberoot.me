import { createDeviceStateReset } from '@cuberoot/shared/smart-cube/device-reset';
import { createMoyu32ResetCommand, MOYU32_SOLVED_STATE, MOYU32_MESSAGE_MOVE } from '@cuberoot/shared/smart-cube/moyu32';
import {
  createMoyu32Cipher,
  createMoyu32Command,
  createMoyu32DecodeState,
  decodeMoyu32Notification,
  matchesMoyu32Name,
  MOYU32_MESSAGE_BATTERY,
  MOYU32_MESSAGE_GYRO_SWITCH,
  MOYU32_MESSAGE_STATE,
  MOYU32_NOTIFY_CHARACTERISTIC_UUID,
  MOYU32_SERVICE_UUID,
  MOYU32_WRITE_CHARACTERISTIC_UUID,
} from '@cuberoot/shared/smart-cube/moyu32';
import type { GyroSink } from '@cuberoot/shared/smart-cube/gan-crypto';

import { macStringToBytes } from '@cuberoot/shared/timer/external/mac';
import { resolveMoyu32Address, moyu32ManufacturerMac } from '@cuberoot/shared/smart-cube/moyu32';
import { cubieStateFromFacelets } from '@cuberoot/shared/smart-cube/cubie';

import type { BleDeviceRef, BleTransport } from './transport';

const KEY_ERROR_THRESHOLD = 6;

export interface Moyu32CubeStatus {
  protocol: 'moyu32';
  battery: number | null;
  moveCounter: number;
  pendingMoves: number;
  badFrames: number;
  stateReady: boolean;
}

export interface Moyu32CubeCallbacks {
  onVerifiedMac?(mac: string): void;
  onDisconnect(): void;
  onNeedMac?(deviceName: string): Promise<string | null>;
  onMove(move: string, deviceTimestamp?: number): void;
  onProtocolError(): void;
  onState?(facelets: string): void;
  onGyro?: GyroSink;
  onStatus?(status: Moyu32CubeStatus): void;
}

function bytesFromView(view: DataView): Uint8Array {
  const bytes = new Uint8Array(view.byteLength);
  bytes.set(new Uint8Array(view.buffer, view.byteOffset, view.byteLength));
  return bytes;
}

function hasCharacteristic(
  deviceServices: Awaited<ReturnType<NonNullable<BleTransport['getServices']>>>,
  serviceUuid: string,
  characteristicUuid: string,
): boolean {
  const service = deviceServices.find((item) => item.uuid.toLowerCase() === serviceUuid.toLowerCase());
  return service?.characteristics.some((characteristic) => (
    characteristic.uuid.toLowerCase() === characteristicUuid.toLowerCase()
  )) ?? false;
}

export class Moyu32CubeConnection {
  private calibration: ReturnType<typeof createDeviceStateReset> | null = null;
  private resetCommand: (() => Promise<void>) | null = null;
  private deviceId: string | null = null;
  private stopNotifications: (() => Promise<void>) | null = null;
  private sendCommand: ((command: Uint8Array, strict?: boolean) => Promise<void>) | null = null;
  private requestStateCommand: (() => Promise<void>) | null = null;
  private generation = 0;
  private setupDone: Promise<void> = Promise.resolve();
  private gyroEnabled = false;

  constructor(
    private readonly transport: BleTransport,
    private readonly callbacks: Moyu32CubeCallbacks,
  ) {}

  connect(device: BleDeviceRef): Promise<void> {
    const setup = this.connectDevice(device);
    this.setupDone = setup.then(() => undefined, () => undefined);
    return setup;
  }

  private async connectDevice(device: BleDeviceRef): Promise<void> {
    if (!matchesMoyu32Name(device.name) && !this.transport.getServices) throw new Error('unsupported MoYu32 protocol');
    const generation = ++this.generation;
    if (generation !== this.generation) throw new Error('smart cube connection closed');

    this.deviceId = device.id;
    const current = () => this.generation === generation && this.deviceId === device.id;
    const onDisconnect = () => {
      if (!current()) return;
      this.calibration?.dispose();
      this.calibration = null;
      this.resetCommand = null;
      this.generation++;
      this.deviceId = null;
      this.stopNotifications = null;
      this.sendCommand = null;
      this.requestStateCommand = null;
      this.gyroEnabled = false;
      this.callbacks.onDisconnect();
    };

    await this.transport.connect(device.id, onDisconnect);
    if (!current()) throw new Error('smart cube connection closed');

    const services = await this.transport.getServices?.(device.id);
    if (services && (!hasCharacteristic(
      services, MOYU32_SERVICE_UUID, MOYU32_NOTIFY_CHARACTERISTIC_UUID,
    ) || !hasCharacteristic(
      services, MOYU32_SERVICE_UUID, MOYU32_WRITE_CHARACTERISTIC_UUID,
    ))) {
      throw new Error('MoYu32 service or characteristic unavailable');
    }

    let cipher: ReturnType<typeof createMoyu32Cipher> | null = null;
    let negotiating: ((frame: Uint8Array) => void) | undefined;
    let writeTail: Promise<void> = Promise.resolve();
    const send = (command: Uint8Array, strict = true, begin?: () => boolean): Promise<void> => {
      if (!cipher) return Promise.reject(new Error('Cube address not verified'));
      const encrypted = cipher.encrypt(command);
      const task = writeTail.then(() => {
        if (!current()) throw new Error('smart cube connection closed');
        if (begin && !begin()) return;
        return this.transport.write(
          device.id,
          MOYU32_SERVICE_UUID,
          MOYU32_WRITE_CHARACTERISTIC_UUID,
          encrypted,
        );
      });
      writeTail = task.catch(() => undefined);
      return strict ? task : task.catch(() => undefined);
    };
    this.sendCommand = send;

    let stateReady = false;
    const protocolError = { value: false };
    const decodeState = createMoyu32DecodeState();
    const reportProtocolError = () => {
      if (protocolError.value || !current()) return;
      protocolError.value = true;
      this.callbacks.onProtocolError();
    };

    let resetting = false;
    let confirmed: { facelets: string; counter: number } | null = null;
    let pending: Uint8Array[] = [];
    const apply = (plain: Uint8Array) => {
        if (protocolError.value || !current()) return;
        const notification = decodeMoyu32Notification(plain, decodeState);
        if (decodeState.historyLost) { reportProtocolError(); return; }
        if (notification.state) {
          if (!cubieStateFromFacelets(notification.state)) { reportProtocolError(); return; }
          stateReady = true;
          this.callbacks.onState?.(notification.state);
        }
        for (const move of notification.moves) this.callbacks.onMove(move.mv, move.ts);
        if (notification.gyro) this.callbacks.onGyro?.(notification.gyro);
        this.callbacks.onStatus?.({
          protocol: 'moyu32',
          battery: decodeState.battery,
          moveCounter: decodeState.prevMoveCount,
          pendingMoves: 0,
          badFrames: decodeState.badFrames,
          stateReady,
        });
        if (decodeState.badFrames >= KEY_ERROR_THRESHOLD) reportProtocolError();
    };
    this.calibration = createDeviceStateReset({
      automaticReply: true,
      sendReset: begin => send(createMoyu32ResetCommand(), true, begin),
      prepareSnapshot() {},
      requestSnapshot: async () => {},
    });
    const calibration = this.calibration;
    this.resetCommand = async () => {
      if (resetting) throw new Error('Device calibration already in progress');
      resetting = true; confirmed = null; pending = [];
      try {
        await calibration.run();
        if (!current()) throw new Error('smart cube connection closed');
        const snapshot = confirmed as { facelets: string; counter: number } | null;
        if (!snapshot) throw new Error('Missing confirmed cube state');
        decodeState.prevMoveCount = snapshot.counter;
        decodeState.deviceTime = 0;
        this.callbacks.onState?.(snapshot.facelets);
      } finally {
        resetting = false;
        if (current()) for (const packet of pending) {
          const diff = (packet[11] - decodeState.prevMoveCount) & 0xff;
          if (diff === 0 || diff >= 128) continue;
          apply(packet);
        }
        pending = [];
      }
    };
    const unsubscribe = await this.transport.subscribe(
      device.id,
      MOYU32_SERVICE_UUID,
      MOYU32_NOTIFY_CHARACTERISTIC_UUID,
      (value) => {
        if (!current() || protocolError.value) return;
        const raw = bytesFromView(value);
        if (negotiating) { negotiating(raw); return; }
        if (!cipher) return;
        let plain: Uint8Array;
        try {
          plain = cipher.decrypt(raw);
        } catch {
          return;
        }

        if (resetting && plain[0] === MOYU32_MESSAGE_STATE) {
          const snapshotState = createMoyu32DecodeState();
          const snapshot = decodeMoyu32Notification(plain, snapshotState);
          if (this.calibration?.waiting && snapshot.state === MOYU32_SOLVED_STATE) {
            confirmed = { facelets: snapshot.state, counter: snapshotState.prevMoveCount };
            this.calibration.observe(snapshot.state);
          }
          return;
        }
        if (resetting && plain[0] === MOYU32_MESSAGE_MOVE) {
          if (pending.length >= 128) this.calibration?.cancel(new Error('Too many moves during calibration'));
          else pending.push(plain);
          return;
        }
        apply(plain);
      },
    );
    let stopped: Promise<void> | undefined;
    const stopNotifications = () => stopped ??= unsubscribe();
    if (!current()) {
      await stopNotifications().catch(() => undefined);
      throw new Error('smart cube connection closed');
    }
    this.stopNotifications = stopNotifications;

    this.requestStateCommand = async () => {
      decodeState.prevMoveCount = -1;
      await send(createMoyu32Command(MOYU32_MESSAGE_STATE));
      await send(createMoyu32Command(MOYU32_MESSAGE_BATTERY));
    };

    try {
      await resolveMoyu32Address({
        id: device.id, name: device.name,
        hints: [device.id, moyu32ManufacturerMac(device.manufacturerData), device.macAddress],
        requestMac: () => this.callbacks.onNeedMac?.(device.name) ?? Promise.resolve(null),
        onVerified: mac => {
          cipher = createMoyu32Cipher(macStringToBytes(mac));
          this.callbacks.onVerifiedMac?.(mac);
        },
        onFrame: apply,
        io: {
          current,
          write: frame => this.transport.write(device.id, MOYU32_SERVICE_UUID, MOYU32_WRITE_CHARACTERISTIC_UUID, frame),
          // Only swap the handler; retain the native subscription throughout.
          subscribe: async receive => {
            negotiating = receive;
            return async () => { negotiating = undefined; };
          },
        },
      });
    } catch (error) {
      await stopNotifications().catch(() => undefined);
      this.stopNotifications = null;
      this.calibration?.dispose();
      this.resetCommand = null;
      throw error;
    }
    if (this.callbacks.onGyro) {
      await send(createMoyu32Command(MOYU32_MESSAGE_GYRO_SWITCH, 0x00, 0x01));
      this.gyroEnabled = true;
    }
  }

  async requestState(): Promise<void> {
    if (!this.requestStateCommand) throw new Error('smart cube is not connected');
    await this.requestStateCommand();
  }

  async resetDeviceState(): Promise<void> {
    if (!this.resetCommand) throw new Error('smart cube is not connected');
    await this.resetCommand();
  }

  async disconnect(): Promise<void> {
    this.calibration?.dispose();
    this.calibration = null;
    this.resetCommand = null;
    const deviceId = this.deviceId;
    const disableGyro = this.gyroEnabled && this.sendCommand;
    if (disableGyro) await disableGyro(
      createMoyu32Command(MOYU32_MESSAGE_GYRO_SWITCH, 0x00, 0x00),
      false,
    );

    this.deviceId = null;
    this.generation++;
    this.sendCommand = null;
    this.requestStateCommand = null;
    this.gyroEnabled = false;
    const stop = this.stopNotifications;
    this.stopNotifications = null;
    await stop?.().catch(() => undefined);
    await this.setupDone;
    if (deviceId) await this.transport.disconnect(deviceId).catch(() => undefined);
  }
}
