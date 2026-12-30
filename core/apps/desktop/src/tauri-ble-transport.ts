import { Channel, invoke } from '@tauri-apps/api/core';
import type {
  BleDeviceRef,
  BleRequestOptions,
  BleServiceRef,
  BleTransport,
} from '@cuberoot/app-ui';

interface BleDevice {
  address: string;
  name: string;
  serviceMatch?: boolean;
  rssi: number | null;
  manufacturerData: Record<string, number[]>;
}

interface BleService {
  uuid: string;
  characteristics: { uuid: string; properties: number }[];
}

const NEAREST_DEVICE_WINDOW_MS = 8_000;
const CHAR_READ = 0x02;
const CHAR_WRITE_WITHOUT_RESPONSE = 0x04;
const CHAR_WRITE = 0x08;
const CHAR_NOTIFY = 0x10;
const CHAR_INDICATE = 0x20;

function namePrefixes(options: BleRequestOptions): readonly string[] {
  return options.namePrefixes?.length ? options.namePrefixes : [options.namePrefix];
}

function toDeviceRef(device: BleDevice): BleDeviceRef {
  return {
    id: device.address,
    name: device.name || device.address,
    rssi: device.rssi ?? undefined,
    manufacturerData: new Map(Object.entries(device.manufacturerData)
      .map(([companyId, value]) => [Number(companyId), Uint8Array.from(value)])),
  };
}

function mapServices(services: BleService[]): BleServiceRef[] {
  return services.map((service) => ({
    uuid: service.uuid,
    characteristics: service.characteristics.map((characteristic) => ({
      uuid: characteristic.uuid,
      properties: {
        indicate: Boolean(characteristic.properties & CHAR_INDICATE),
        notify: Boolean(characteristic.properties & CHAR_NOTIFY),
        read: Boolean(characteristic.properties & CHAR_READ),
        write: Boolean(characteristic.properties & CHAR_WRITE),
        writeWithoutResponse: Boolean(characteristic.properties & CHAR_WRITE_WITHOUT_RESPONSE),
      },
    })),
  }));
}

export function namedDevices(devices: BleDevice[], prefixes: readonly string[]): BleDevice[] {
  const normalized = prefixes.map((prefix) => prefix.toLocaleLowerCase());
  const byAddress = new Map<string, BleDevice>();
  for (const device of devices) {
    const name = device.name.trim();
    if (!device.serviceMatch && (!name || !normalized.some((prefix) => name.toLocaleLowerCase().startsWith(prefix)))) continue;
    const previous = byAddress.get(device.address);
    if (!previous || (device.rssi ?? -Infinity) > (previous.rssi ?? -Infinity)) byAddress.set(device.address, { ...device, name });
  }
  return [...byAddress.values()].sort((left, right) => (right.rssi ?? -Infinity) - (left.rssi ?? -Infinity));
}

export function nearestNamedDevice(devices: BleDevice[], namePrefix: string): BleDevice | undefined {
  return namedDevices(devices, [namePrefix])[0];
}

export class TauriBleTransport implements BleTransport {
  private readonly connections = new Map<string, { sessionId: string; lost: () => void }>();
  private readonly disconnectTails = new Map<string, Promise<void>>();
  private readonly onPageHide = () => {
    for (const deviceId of this.connections.keys()) void this.disconnect(deviceId).catch(() => undefined);
  };

  private forget(deviceId: string): void {
    this.connections.delete(deviceId);
    if (!this.connections.size) globalThis.removeEventListener?.('pagehide', this.onPageHide);
  }

  async getDeviceMac(deviceId: string): Promise<string | null> {
    // Windows already supplies the real address. Only Apple UUID identities
    // need the optional native lookup; never replace the system connection ID.
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(deviceId)) return null;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        invoke<string | null>('ble_device_mac', { deviceId }).catch(() => null),
        new Promise<null>((resolve) => { timeout = setTimeout(() => resolve(null), 4_000); }),
      ]);
    } finally {
      if (timeout !== undefined) clearTimeout(timeout);
    }
  }

  initialize(): Promise<void> {
    return invoke('ble_initialize');
  }

  async scanDevices(
    options: BleRequestOptions,
    onDevices: (devices: readonly BleDeviceRef[]) => void,
  ): Promise<() => Promise<void>> {
    const scanId = crypto.randomUUID();
    const prefixes = namePrefixes(options);
    const excluded = new Set(options.excludedDeviceIds?.map(id => id.toLowerCase()));
    const seen = new Map<string, BleDevice>();
    const onDevicesChannel = new Channel<BleDevice[]>();
    let active = true;
    onDevicesChannel.onmessage = (devices) => {
      if (!active) return;
      for (const device of devices) {
        if (excluded.has(device.address.toLowerCase())) continue;
        const previous = seen.get(device.address);
        seen.set(device.address, {
          ...device,
          name: device.name.trim() || previous?.name || '',
          serviceMatch: device.serviceMatch || previous?.serviceMatch,
          manufacturerData: { ...previous?.manufacturerData, ...device.manufacturerData },
        });
      }
      onDevices(namedDevices([...seen.values()], prefixes).map(toDeviceRef));
    };
    const stop = async () => {
      if (!active) return;
      active = false;
      globalThis.removeEventListener?.('pagehide', onPageHide);
      await invoke('ble_stop_scan', { scanId });
    };
    const onPageHide = () => { void stop().catch(() => undefined); };
    await invoke('ble_start_scan', { scanId, prefixes, services: options.services ?? [], onDevices: onDevicesChannel });
    globalThis.addEventListener?.('pagehide', onPageHide);
    return stop;
  }

  async requestDevice(options: BleRequestOptions): Promise<BleDeviceRef> {
    let selected: BleDeviceRef | undefined;
    const stop = await this.scanDevices(options, (devices) => {
      const next = devices[0];
      if (!next || selected && (next.rssi ?? Number.NEGATIVE_INFINITY)
        <= (selected.rssi ?? Number.NEGATIVE_INFINITY)) return;
      selected = next;
    });
    try {
      await new Promise<void>((resolve) => globalThis.setTimeout(resolve, NEAREST_DEVICE_WINDOW_MS));
    } finally {
      await stop().catch(() => undefined);
    }
    if (!selected) throw new Error(options.pickerLabels.noDeviceFound);
    return selected;
  }

  async connect(deviceId: string, onDisconnect: () => void): Promise<void> {
    await this.disconnectTails.get(deviceId);
    if (this.connections.has(deviceId)) throw new Error('Bluetooth connection already active for this device');
    const sessionId = crypto.randomUUID();
    const channel = new Channel<void>();
    const lost = () => {
      if (this.connections.get(deviceId)?.lost !== lost) return;
      void this.disconnect(deviceId).catch(() => undefined);
      onDisconnect();
    };
    channel.onmessage = lost;
    this.connections.set(deviceId, { sessionId, lost });
    if (this.connections.size === 1) globalThis.addEventListener?.('pagehide', this.onPageHide);
    try {
      await invoke('ble_connect', { deviceId, sessionId, onDisconnect: channel });
    } catch (error) {
      if (this.connections.get(deviceId)?.lost === lost) this.forget(deviceId);
      throw error;
    }
  }

  disconnect(deviceId: string): Promise<void> {
    const pending = this.disconnectTails.get(deviceId);
    const owner = this.connections.get(deviceId);
    if (!owner) return pending ?? Promise.resolve();
    this.forget(deviceId);
    const cleanup = invoke<void>('ble_disconnect', { deviceId, sessionId: owner.sessionId }).finally(() => {
      if (this.disconnectTails.get(deviceId) === barrier) this.disconnectTails.delete(deviceId);
    });
    const barrier = cleanup.catch(() => undefined);
    this.disconnectTails.set(deviceId, barrier);
    return cleanup;
  }

  async getServices(deviceId: string): Promise<BleServiceRef[]> {
    return mapServices(await invoke<BleService[]>('ble_services', { deviceId }));
  }

  getMtu(deviceId: string): Promise<number> {
    return invoke('ble_mtu', { deviceId });
  }

  async read(deviceId: string, service: string, characteristic: string): Promise<DataView> {
    const bytes = Uint8Array.from(await invoke<number[]>('ble_read', { deviceId, service, characteristic }));
    return new DataView(bytes.buffer);
  }

  async subscribe(
    deviceId: string,
    service: string,
    characteristic: string,
    onValue: (value: DataView) => void,
  ): Promise<() => Promise<void>> {
    let active = true;
    const owner = this.connections.get(deviceId);
    if (!owner) throw new Error('Bluetooth device not connected');
    const onData = new Channel<number[]>();
    onData.onmessage = (value) => {
      if (!active || this.connections.get(deviceId) !== owner) return;
      const bytes = Uint8Array.from(value);
      onValue(new DataView(bytes.buffer));
    };
    const onError = new Channel<void>();
    onError.onmessage = () => {
      if (!active) return;
      active = false;
      owner.lost();
    };
    try {
      await invoke('ble_subscribe', { deviceId, characteristic, service, onData, onError });
    } catch (error) {
      active = false;
      throw error;
    }
    return async () => {
      if (!active) return;
      active = false;
      if (this.connections.get(deviceId) === owner) await invoke('ble_unsubscribe', { deviceId, characteristic, service });
    };
  }

  write(
    deviceId: string,
    service: string,
    characteristic: string,
    value: Uint8Array,
  ): Promise<void> {
    return invoke('ble_write', { deviceId, characteristic, service, value: Array.from(value) });
  }
}
