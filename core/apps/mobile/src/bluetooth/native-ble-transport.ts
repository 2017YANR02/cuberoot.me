import {
  BleClient,
  ScanMode,
  type BleDevice,
  type BleService,
  type ConnectClientOptions,
  type DisplayStrings,
  type InitializeOptions,
  type RequestBleDeviceOptions,
  type ScanResult,
  type TimeoutOptions,
} from '@capacitor-community/bluetooth-le';
import { Capacitor, registerPlugin } from '@capacitor/core';

import type { BleDeviceRef, BleRequestOptions, BleServiceRef, BleTransport } from '@cuberoot/app-ui';
import { extractErrorInfo } from '@cuberoot/shared/user-error';

export interface NativeBleClientPort {
  connect(deviceId: string, onDisconnect?: (deviceId: string) => void, options?: ConnectClientOptions): Promise<void>;
  disconnect(deviceId: string): Promise<void>;
  getDevices(deviceIds: string[]): Promise<BleDevice[]>;
  getMtu(deviceId: string): Promise<number>;
  getServices(deviceId: string): Promise<BleService[]>;
  initialize(options?: InitializeOptions): Promise<void>;
  read(deviceId: string, service: string, characteristic: string, options?: TimeoutOptions): Promise<DataView>;
  requestDevice(options?: RequestBleDeviceOptions): Promise<BleDevice>;
  requestLEScan(options: RequestBleDeviceOptions, callback: (result: ScanResult) => void): Promise<void>;
  setDisplayStrings(displayStrings: DisplayStrings): Promise<void>;
  startNotifications(
    deviceId: string,
    service: string,
    characteristic: string,
    callback: (value: DataView) => void,
    options?: TimeoutOptions,
  ): Promise<void>;
  stopNotifications(deviceId: string, service: string, characteristic: string): Promise<void>;
  stopLEScan(): Promise<void>;
  write(
    deviceId: string,
    service: string,
    characteristic: string,
    value: DataView,
    options?: TimeoutOptions,
  ): Promise<void>;
  writeWithoutResponse(
    deviceId: string,
    service: string,
    characteristic: string,
    value: DataView,
    options?: TimeoutOptions,
  ): Promise<void>;
}

export interface NativeSmartCubePickerPort {
  requestDevice(options: {
    availableDevices: string;
    cancel: string;
    excludedDeviceIds: string[];
    namePrefixes: string[];
    services: string[];
    noDeviceFound: string;
    scanning: string;
  }): Promise<BleDevice>;
}

const SmartCubePicker = registerPlugin<NativeSmartCubePickerPort>('SmartCubePicker');

function dataView(bytes: Uint8Array): DataView {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return new DataView(copy.buffer);
}

function characteristicKey(service: string, characteristic: string): string {
  return `${service.toLowerCase()}/${characteristic.toLowerCase()}`;
}

function isMacAddress(value: string): boolean {
  return /^[0-9a-f]{2}(?::[0-9a-f]{2}){5}$/i.test(value);
}

function copyManufacturerData(
  source: ScanResult['manufacturerData'],
): ReadonlyMap<number, Uint8Array> | undefined {
  if (!source) return undefined;
  const entries = Object.entries(source).flatMap(([companyId, value]) => {
    const parsedId = Number(companyId);
    if (!Number.isInteger(parsedId) || parsedId < 0 || parsedId > 0xffff) return [];
    const bytes = new Uint8Array(value.byteLength);
    bytes.set(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
    return [[parsedId, bytes] as const];
  });
  return entries.length > 0 ? new Map(entries) : undefined;
}

const ADVERTISEMENT_CAPTURE_TIMEOUT_MS = 3_000;
const clientInitialization = new WeakMap<NativeBleClientPort, Promise<void>>();
const activeDevicePickers = new WeakSet<NativeBleClientPort>();

export class NativeBleTransport implements BleTransport {
  private readonly writeModes = new Map<string, Map<string, 'response' | 'without-response'>>();

  constructor(
    private readonly client: NativeBleClientPort = BleClient,
    private readonly smartCubePicker: NativeSmartCubePickerPort = SmartCubePicker,
    private readonly platform: string = Capacitor.getPlatform(),
  ) {}

  initialize(): Promise<void> {
    const initialized = clientInitialization.get(this.client);
    if (initialized) return initialized;
    // The iOS plugin replaces its CBCentralManager on initialize, which would
    // invalidate connections already held by other players.
    const pending = this.client.initialize({ androidNeverForLocation: true }).catch(error => {
      clientInitialization.delete(this.client);
      // Android's plugin reports the same denial for legacy location and nearby devices.
      if (this.platform === 'android' && /^permission denied\.?$/i.test(extractErrorInfo(error).message)) {
        throw Object.assign(new Error('Bluetooth permission is required'), {
          code: 'BLUETOOTH_PERMISSION_DENIED', raw: error,
        });
      }
      throw error;
    });
    clientInitialization.set(this.client, pending);
    return pending;
  }

  async requestDevice(options: BleRequestOptions): Promise<BleDeviceRef> {
    // The native picker and the follow-up manufacturer data scan are shared.
    if (activeDevicePickers.has(this.client)) {
      throw new Error('Bluetooth device selection already in progress');
    }
    activeDevicePickers.add(this.client);
    try {
      return await this.pickDevice(options);
    } catch (error) {
      // After a permission or location-service failure, the next attempt must run initialize()
      // again instead of reusing the earlier successful result.
      const code = (error as { code?: unknown } | null)?.code;
      if (code === 'BLUETOOTH_PERMISSION_DENIED' || code === 'LOCATION_DISABLED') clientInitialization.delete(this.client);
      throw error;
    } finally {
      activeDevicePickers.delete(this.client);
    }
  }

  private async pickDevice(options: BleRequestOptions): Promise<BleDeviceRef> {
    await this.client.setDisplayStrings(options.pickerLabels);
    const namePrefixes = options.namePrefixes?.length
      ? options.namePrefixes
      : [options.namePrefix];
    const requiresMultiplePrefixes = namePrefixes.length > 1;
    const device = (this.platform === 'ios' || this.platform === 'android') && requiresMultiplePrefixes
      ? await this.smartCubePicker.requestDevice({
          namePrefixes: [...namePrefixes],
          services: [...(options.services ?? [])],
          excludedDeviceIds: [...(options.excludedDeviceIds ?? [])],
          ...options.pickerLabels,
        })
      : await this.client.requestDevice({
          // Smart cubes commonly expose their GATT service only after connection. Service
          // filters would discard those advertisements before the picker sees them.
          ...(requiresMultiplePrefixes
            ? { scanMode: ScanMode.SCAN_MODE_LOW_LATENCY }
            : { namePrefix: namePrefixes[0] }),
          ...(!requiresMultiplePrefixes && options.services?.length
            ? { services: [...options.services] }
            : {}),
          optionalServices: options.optionalServices,
        });
    if (this.platform === 'ios' && requiresMultiplePrefixes) {
      // The picker owns a separate CBCentralManager. Register its UUID with the
      // connection plugin even when no further advertisement is received.
      const devices = await this.client.getDevices([device.deviceId]);
      if (!devices.some(candidate => candidate.deviceId === device.deviceId)) {
        throw new Error('Selected Bluetooth device is unavailable');
      }
    }
    const selected = { id: device.deviceId, name: device.name?.trim() || device.deviceId };
    if (!options.captureManufacturerData || isMacAddress(selected.id)) return selected;

    const manufacturerData = await new Promise<ReadonlyMap<number, Uint8Array> | undefined>((resolve) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      const finish = (value: ReadonlyMap<number, Uint8Array> | undefined) => {
        if (settled) return;
        settled = true;
        if (timer !== undefined) clearTimeout(timer);
        void this.client.stopLEScan().catch(() => undefined).finally(() => resolve(value));
      };

      void this.client.requestLEScan({
        ...(selected.name === device.deviceId ? {} : { name: selected.name }),
        optionalServices: options.optionalServices,
        allowDuplicates: true,
      }, (result) => {
        if (result.device.deviceId !== selected.id) return;
        const captured = copyManufacturerData(result.manufacturerData);
        if (captured && [...captured.values()].some(payload => payload.length >= 6)) finish(captured);
      }).then(() => {
        if (!settled) timer = setTimeout(() => finish(undefined), ADVERTISEMENT_CAPTURE_TIMEOUT_MS);
      }).catch(() => finish(undefined));
    });

    return { ...selected, manufacturerData };
  }

  async connect(deviceId: string, onDisconnect: () => void): Promise<void> {
    await this.client.connect(deviceId, onDisconnect);
    const services = await this.client.getServices(deviceId);
    const modes = new Map<string, 'response' | 'without-response'>();
    for (const service of services) {
      for (const characteristic of service.characteristics) {
        const mode = characteristic.properties.writeWithoutResponse && !characteristic.properties.write
          ? 'without-response'
          : 'response';
        modes.set(characteristicKey(service.uuid, characteristic.uuid), mode);
      }
    }
    this.writeModes.set(deviceId, modes);
  }

  async disconnect(deviceId: string): Promise<void> {
    try {
      await this.client.disconnect(deviceId);
    } finally {
      this.writeModes.delete(deviceId);
    }
  }

  async getServices(deviceId: string): Promise<BleServiceRef[]> {
    const services = await this.client.getServices(deviceId);
    return services.map((service) => ({
      uuid: service.uuid,
      characteristics: service.characteristics.map((characteristic) => ({
        uuid: characteristic.uuid,
        properties: {
          notify: characteristic.properties.notify,
          indicate: characteristic.properties.indicate,
          read: characteristic.properties.read,
          write: characteristic.properties.write,
          writeWithoutResponse: characteristic.properties.writeWithoutResponse,
        },
      })),
    }));
  }

  async getMtu(deviceId: string): Promise<number | null> {
    try {
      return await this.client.getMtu(deviceId);
    } catch {
      return null;
    }
  }

  read(deviceId: string, service: string, characteristic: string): Promise<DataView> {
    return this.client.read(deviceId, service, characteristic);
  }

  async write(
    deviceId: string,
    service: string,
    characteristic: string,
    value: Uint8Array,
  ): Promise<void> {
    const view = dataView(value);
    const mode = this.writeModes.get(deviceId)?.get(characteristicKey(service, characteristic));
    if (mode === 'without-response') {
      await this.client.writeWithoutResponse(deviceId, service, characteristic, view);
      return;
    }
    await this.client.write(deviceId, service, characteristic, view);
  }

  async subscribe(
    deviceId: string,
    service: string,
    characteristic: string,
    onValue: (value: DataView) => void,
  ): Promise<() => Promise<void>> {
    await this.client.startNotifications(deviceId, service, characteristic, onValue);
    let active = true;
    return async () => {
      if (!active) return;
      active = false;
      await this.client.stopNotifications(deviceId, service, characteristic);
    };
  }
}
