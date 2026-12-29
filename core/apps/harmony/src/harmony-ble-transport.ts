import type {
  BleDeviceRef,
  BleServiceRef,
  BleRequestOptions,
  BleTransport,
} from '@cuberoot/app-ui';

import { bridgeCall, nativeBridge } from './harmony-native';

interface NativeManufacturerData {
  companyId: number;
  value: number[];
}

interface NativeBleDevice {
  id: string;
  manufacturerData: NativeManufacturerData[];
  rssi: number;
  name: string;
}

interface NativeBleConnectionEvent {
  deviceId: string;
  connectionId: string;
}

interface NativeBleValueEvent extends NativeBleConnectionEvent {
  characteristic: string;
  service: string;
  value: number[];
}

interface ConnectionLease {
  transport: HarmonyBleTransport;
  connectionId: string;
  onDisconnect?: () => void;
}

const connectionOwners = new Map<string, ConnectionLease>();
const valueListeners = new Map<string, Set<(value: DataView) => void>>();

function characteristicKey(deviceId: string, service: string, characteristic: string): string {
  return `${deviceId}/${service.toLowerCase()}/${characteristic.toLowerCase()}`;
}

function dataView(value: number[]): DataView {
  const bytes = Uint8Array.from(value);
  return new DataView(bytes.buffer);
}

function clearDeviceListeners(deviceId: string): void {
  const prefix = `${deviceId}/`;
  for (const key of valueListeners.keys()) {
    if (key.startsWith(prefix)) valueListeners.delete(key);
  }
}

window.addEventListener('cuberoot:ble-disconnect', (event) => {
  const detail = (event as CustomEvent<Partial<NativeBleConnectionEvent>>).detail;
  if (typeof detail?.deviceId !== 'string' || typeof detail.connectionId !== 'string') return;
  const { deviceId, connectionId } = detail;
  const owner = connectionOwners.get(deviceId);
  if (owner?.connectionId !== connectionId || !owner.onDisconnect) return;
  connectionOwners.delete(deviceId);
  clearDeviceListeners(deviceId);
  owner.onDisconnect();
});

window.addEventListener('cuberoot:ble-value', (event) => {
  const detail = (event as CustomEvent<Partial<NativeBleValueEvent>>).detail;
  if (typeof detail?.deviceId !== 'string'
    || typeof detail.connectionId !== 'string'
    || connectionOwners.get(detail.deviceId)?.connectionId !== detail.connectionId
    || typeof detail.service !== 'string'
    || typeof detail.characteristic !== 'string'
    || !Array.isArray(detail.value)) return;
  valueListeners.get(characteristicKey(detail.deviceId, detail.service, detail.characteristic))
    ?.forEach((listener) => listener(dataView(detail.value!)));
});

function deviceRef(selected: NativeBleDevice): BleDeviceRef {
  const manufacturerData = new Map(selected.manufacturerData.map(
    entry => [entry.companyId, Uint8Array.from(entry.value)] as const,
  ));
  return {
    id: selected.id,
    name: selected.name,
    rssi: selected.rssi,
    manufacturerData: manufacturerData.size ? manufacturerData : undefined,
  };
}

export class HarmonyBleTransport implements BleTransport {
  initialize(): Promise<void> {
    return bridgeCall<void>(nativeBridge().bleInitialize());
  }

  async requestDevice(options: BleRequestOptions): Promise<BleDeviceRef> {
    const selected = await bridgeCall<NativeBleDevice>(
      nativeBridge().bleRequestDevice(
        JSON.stringify(options.namePrefixes ?? [options.namePrefix]),
        JSON.stringify(options.services ?? []),
        JSON.stringify(options.excludedDeviceIds ?? []),
      ),
    );
    return deviceRef(selected);
  }

  async scanDevices(options: BleRequestOptions, onDevices: (devices: readonly BleDeviceRef[]) => void): Promise<() => Promise<void>> {
    const id = crypto.randomUUID();
    const found = new Map<string, BleDeviceRef>();
    const excluded = new Set(options.excludedDeviceIds?.map(id => id.toLowerCase()));
    const onScan = (event: Event) => {
      const detail = (event as CustomEvent<{ id: string; devices: NativeBleDevice[] }>).detail;
      if (detail?.id !== id) return;
      for (const entry of detail.devices) {
        if (excluded.has(entry.id.toLowerCase())) continue;
        const device = deviceRef(entry);
        const previous = found.get(device.id);
        if (!device.name?.trim() || device.name === device.id) device.name = previous?.name || device.id;
        device.manufacturerData ??= previous?.manufacturerData;
        found.set(device.id, device);
      }
      onDevices([...found.values()]);
    };
    window.addEventListener('cuberoot:ble-scan', onScan);
    try {
      const prefixes = options.namePrefixes ?? (options.namePrefix ? [options.namePrefix] : []);
      await bridgeCall<void>(nativeBridge().bleStartScan(id, JSON.stringify(prefixes), JSON.stringify(options.services ?? [])));
    } catch (error) {
      window.removeEventListener('cuberoot:ble-scan', onScan);
      throw error;
    }
    return async () => {
      window.removeEventListener('cuberoot:ble-scan', onScan);
      await bridgeCall<void>(nativeBridge().bleStopScan(id));
    };
  }

  async connect(deviceId: string, onDisconnect: () => void): Promise<void> {
    if (connectionOwners.has(deviceId)) throw new Error('Bluetooth connection already active for this device');
    const lease = { transport: this, connectionId: crypto.randomUUID(), onDisconnect };
    connectionOwners.set(deviceId, lease);
    try {
      await bridgeCall<void>(nativeBridge().bleConnect(deviceId, lease.connectionId));
    } catch (error) {
      if (connectionOwners.get(deviceId) === lease) connectionOwners.delete(deviceId);
      throw error;
    }
  }

  async disconnect(deviceId: string): Promise<void> {
    const lease = connectionOwners.get(deviceId);
    if (lease?.transport !== this) return;
    lease.onDisconnect = undefined;
    clearDeviceListeners(deviceId);
    try {
      await bridgeCall<void>(nativeBridge().bleDisconnect(deviceId, lease.connectionId));
    } finally {
      if (connectionOwners.get(deviceId) === lease) connectionOwners.delete(deviceId);
    }
  }

  private requireConnection(deviceId: string): void {
    if (connectionOwners.get(deviceId)?.transport !== this) {
      throw new Error('No active Bluetooth connection');
    }
  }

  getServices(deviceId: string): Promise<BleServiceRef[]> {
    this.requireConnection(deviceId);
    return bridgeCall<BleServiceRef[]>(nativeBridge().bleGetServices(deviceId));
  }

  getMtu(deviceId: string): Promise<number | null> {
    this.requireConnection(deviceId);
    return bridgeCall<number | null>(nativeBridge().bleGetMtu(deviceId));
  }

  async read(deviceId: string, service: string, characteristic: string): Promise<DataView> {
    this.requireConnection(deviceId);
    return dataView(await bridgeCall<number[]>(nativeBridge().bleRead(deviceId, service, characteristic)));
  }

  async write(
    deviceId: string,
    service: string,
    characteristic: string,
    value: Uint8Array,
  ): Promise<void> {
    this.requireConnection(deviceId);
    await bridgeCall<void>(nativeBridge().bleWrite(
      deviceId,
      service,
      characteristic,
      JSON.stringify(Array.from(value)),
    ));
  }

  async subscribe(
    deviceId: string,
    service: string,
    characteristic: string,
    onValue: (value: DataView) => void,
  ): Promise<() => Promise<void>> {
    this.requireConnection(deviceId);
    const lease = connectionOwners.get(deviceId);
    const key = characteristicKey(deviceId, service, characteristic);
    const listeners = valueListeners.get(key) ?? new Set<(value: DataView) => void>();
    listeners.add(onValue);
    valueListeners.set(key, listeners);
    try {
      await bridgeCall<void>(nativeBridge().bleSubscribe(deviceId, service, characteristic));
    } catch (error) {
      listeners.delete(onValue);
      if (listeners.size === 0) valueListeners.delete(key);
      throw error;
    }
    let active = true;
    return async () => {
      if (!active) return;
      active = false;
      listeners.delete(onValue);
      if (listeners.size || valueListeners.get(key) !== listeners || connectionOwners.get(deviceId) !== lease) return;
      valueListeners.delete(key);
      await bridgeCall<void>(nativeBridge().bleUnsubscribe(deviceId, service, characteristic));
    };
  }
}
