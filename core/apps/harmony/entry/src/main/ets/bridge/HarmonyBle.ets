import { access, ble, constant } from '@kit.ConnectivityKit';
import { BusinessError } from '@kit.BasicServicesKit';

const SCAN_TIMEOUT_MS = 8_000;
const CONNECT_TIMEOUT_MS = 12_000;
const DEFAULT_ATT_MTU = 23;
const REQUESTED_ATT_MTU = 517;
const ATT_WRITE_OVERHEAD = 3;
// Native bridge security boundary; services from shared smart-cube protocol and external-timer protocols.
const SUPPORTED_SERVICES: string[] = ["0000fd50-0000-1000-8000-00805f9b34fb","6e400001-b5a3-f393-e0a9-e50e24dc4179","8653000a-43e6-47b7-9cb0-5fc21d4ae340","00000010-0000-fff7-fff6-fff5fff4fff0","0783b03e-7735-b5a0-1760-a305d2795cb0","0000fff0-0000-1000-8000-00805f9b34fb","0000aadb-0000-1000-8000-00805f9b34fb","0000aaaa-0000-1000-8000-00805f9b34fb","6e400001-b5a3-f393-e0a9-e50e24dcca9e","00001000-0000-1000-8000-00805f9b34fb","0000180a-0000-1000-8000-00805f9b34fb"];

interface CharacteristicProperties { read: boolean; write: boolean; writeWithoutResponse: boolean; notify: boolean; indicate: boolean; }
interface CharacteristicInfo { uuid: string; properties: CharacteristicProperties; }
interface ServiceInfo { uuid: string; characteristics: CharacteristicInfo[]; }

export type BleEventSink = (name: string, detail: Object) => void;

interface ManufacturerDataEntry {
  companyId: number;
  value: number[];
}

export interface SelectedBleDevice {
  id: string;
  manufacturerData: ManufacturerDataEntry[];
  rssi: number;
  name: string;
}

interface BleConnectionEvent {
  deviceId: string;
  connectionId: string;
}

interface BleValueEvent extends BleConnectionEvent {
  characteristic: string;
  service: string;
  value: number[];
}

function bytes(value: ArrayBuffer): number[] {
  const data = new Uint8Array(value);
  const result: number[] = [];
  for (let index = 0; index < data.length; index++) result.push(data[index]);
  return result;
}

function arrayBuffer(value: number[]): ArrayBuffer {
  const data = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index++) data[index] = value[index];
  return data.buffer;
}

function sameUuid(left: string, right: string): boolean {
  return left.toLowerCase() === right.toLowerCase();
}

interface GattSession {
  connectionId: string;
  gatt: ble.GattClientDevice;
  connected: boolean;
  services: ble.GattService[];
  mtu: number;
  cancel?: (error: Error) => void;
}

export class HarmonyBle {
  private readonly sessions: Map<string, GattSession> = new Map();
  private readonly selectedDeviceIds: Set<string> = new Set();
  private eventSink: BleEventSink | undefined = undefined;

  setEventSink(sink: BleEventSink): void {
    this.eventSink = sink;
  }

  async initialize(): Promise<void> {
    let state: access.BluetoothState;
    try {
      state = access.getState();
    } catch (error) {
      throw error as Error;
    }
    if (state === access.BluetoothState.STATE_ON) return;
    await new Promise<void>((resolve, reject) => {
      let finished = false;
      const finish = (error?: Error): void => {
        if (finished) return;
        finished = true;
        clearTimeout(timeout);
        try {
          access.off('stateChange', onStateChange);
        } catch (_) {
        }
        if (error) reject(error);
        else resolve();
      };
      const onStateChange = (next: access.BluetoothState): void => {
        if (next === access.BluetoothState.STATE_ON) finish();
        else if (next === access.BluetoothState.STATE_OFF) finish(new Error('Bluetooth unavailable'));
      };
      const timeout = setTimeout(() => finish(new Error('Bluetooth enable timeout')), CONNECT_TIMEOUT_MS);
      access.on('stateChange', onStateChange);
      try {
        access.enableBluetooth();
      } catch (error) {
        finish(error as Error);
      }
    });
  }

  private scanCleanup: (() => void) | undefined = undefined;
  private scanId: string = '';
  private readonly discoveredIds: Set<string> = new Set();

  startScan(scanId: string, prefixes: string[], services: string[], onDevices: (devices: SelectedBleDevice[]) => void): void {
    if (this.scanCleanup) throw new Error('Bluetooth scan already active');
    const wantedServices: string[] = services.map((uuid: string): string => uuid.toLowerCase());
    if (wantedServices.some((uuid: string): boolean => !SUPPORTED_SERVICES.includes(uuid))) {
      throw new Error('Unsupported scan service');
    }
    this.discoveredIds.clear();
    const onFound = (results: ble.ScanResult[]): void => {
      if (this.scanId !== scanId) return;
      const devices: SelectedBleDevice[] = [];
      for (const result of results) {
        const name = result.deviceName || '';
        const matchesName = prefixes.some((prefix: string): boolean => name.startsWith(prefix));
        const matchesService = result.serviceUuids?.some((uuid: string): boolean => wantedServices.includes(uuid.toLowerCase()));
        if (!matchesName && !matchesService) continue;
        const manufacturerData: ManufacturerDataEntry[] = [];
        result.manufacturerDataMap?.forEach((value: Uint8Array, companyId: number) => {
          manufacturerData.push({ companyId, value: Array.from(value) });
        });
        this.discoveredIds.add(result.deviceId);
        devices.push({ id: result.deviceId, name: name || result.deviceId, rssi: result.rssi, manufacturerData });
      }
      if (devices.length) onDevices(devices);
    };
    this.scanId = scanId;
    this.scanCleanup = (): void => {
      try { ble.stopBLEScan(); } finally { ble.off('BLEDeviceFind', onFound); }
    };
    try {
      ble.on('BLEDeviceFind', onFound);
      ble.startBLEScan([], { interval: 0, dutyMode: ble.ScanDuty.SCAN_MODE_LOW_LATENCY,
        matchMode: ble.MatchMode.MATCH_MODE_AGGRESSIVE });
    } catch (error) {
      this.stopScan(scanId);
      throw error as Error;
    }
  }

  stopScan(scanId: string): void {
    if (scanId !== this.scanId) return;
    const cleanup = this.scanCleanup;
    this.scanCleanup = undefined;
    this.scanId = '';
    cleanup?.();
  }

  requestDevice(prefixes: string[]): Promise<SelectedBleDevice> {
    return new Promise((resolve, reject) => {
      let selected: SelectedBleDevice | undefined = undefined;
      const id = 'single-device';
      this.startScan(id, prefixes, [], (devices: SelectedBleDevice[]): void => {
        for (const device of devices) {
          if (!selected || device.rssi > selected.rssi) selected = device;
        }
      });
      setTimeout(() => {
        if (this.scanId !== id) { reject(new Error('Scan canceled')); return; }
        try {
          this.stopScan(id);
          if (selected) resolve(selected);
          else reject(new Error('No smart cube found'));
        } catch (error) { reject(error); }
      }, SCAN_TIMEOUT_MS);
    });
  }

  async connect(deviceId: string, connectionId: string): Promise<void> {
    if (!this.discoveredIds.has(deviceId) && !this.selectedDeviceIds.has(deviceId)) throw new Error('Bluetooth device was not selected');
    if (this.sessions.has(deviceId)) throw new Error('Bluetooth connection already active for this device');
    this.selectedDeviceIds.add(deviceId);
    let gatt: ble.GattClientDevice;
    try {
      gatt = ble.createGattClientDevice(deviceId);
    } catch (error) {
      throw error as Error;
    }
    const session: GattSession = { connectionId, gatt, connected: false, services: [], mtu: DEFAULT_ATT_MTU };
    this.sessions.set(deviceId, session);
    try {
      gatt.on('BLECharacteristicChange', (value: ble.BLECharacteristic) => {
        if (this.sessions.get(deviceId) !== session) return;
        const event: BleValueEvent = {
          characteristic: value.characteristicUuid,
          deviceId,
          connectionId,
          service: value.serviceUuid,
          value: bytes(value.characteristicValue)
        };
        this.eventSink?.('cuberoot:ble-value', event);
      });
      let onMtuSettled: (() => void) | undefined;
      gatt.on('BLEMtuChange', (mtu: number) => {
        if (this.sessions.get(deviceId) !== session || !Number.isInteger(mtu) || mtu < DEFAULT_ATT_MTU) return;
        session.mtu = mtu;
        const done = onMtuSettled;
        onMtuSettled = undefined;
        done?.();
      });
      await new Promise<void>((resolve, reject) => {
        let settled = false;
        let mtuTimer: number = -1;
        const finish = (error?: Error): void => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          if (mtuTimer !== -1) {
            clearTimeout(mtuTimer);
            mtuTimer = -1;
          }
          onMtuSettled = undefined;
          session.cancel = undefined;
          if (error) reject(error);
          else resolve();
        };
        session.cancel = finish;
        const timeout = setTimeout(() => finish(new Error('Bluetooth connection timeout')), CONNECT_TIMEOUT_MS);
        gatt.on('BLEConnectionStateChange', (change: ble.BLEConnectionChangeState) => {
          if (this.sessions.get(deviceId) !== session) return;
          if (change.state === constant.ProfileConnectionState.STATE_CONNECTED) {
            gatt.getServices().then((services: ble.GattService[]): void => {
              if (settled || this.sessions.get(deviceId) !== session) return;
              session.services = services;
              session.connected = true;
              // Wait briefly for ATT MTU exchange before resolving so post-connect writes see the final MTU.
              onMtuSettled = () => finish();
              mtuTimer = setTimeout(() => finish(), 1000);
              try {
                gatt.setBLEMtuSize(REQUESTED_ATT_MTU);
              } catch (_) {
                finish();
              }
            }).catch((error: BusinessError) => {
              finish(error as Error);
            });
            return;
          }
          if (change.state === constant.ProfileConnectionState.STATE_DISCONNECTED) {
            if (!settled) finish(new Error('Bluetooth disconnected while connecting'));
            else if (session.connected) {
              this.sessions.delete(deviceId);
              this.closeGatt(gatt, false);
              const event: BleConnectionEvent = { deviceId, connectionId };
              this.eventSink?.('cuberoot:ble-disconnect', event);
            }
          }
        });
        try {
          gatt.connect();
        } catch (error) {
          finish(error as Error);
        }
      });
    } catch (error) {
      if (this.sessions.get(deviceId) === session) {
        await this.disconnect(deviceId, session.connectionId);
      }
      throw error as Error;
    }
  }

  async disconnect(deviceId: string, connectionId: string): Promise<void> {
    const session = this.sessions.get(deviceId);
    if (session?.connectionId !== connectionId) return;
    this.sessions.delete(deviceId);
    session.cancel?.(new Error('Bluetooth connection closed'));
    this.closeGatt(session.gatt, true);
  }

  private closeGatt(gatt: ble.GattClientDevice, shouldDisconnect: boolean): void {
    try {
      gatt.off('BLEConnectionStateChange');
    } catch (_) {
    }
    try {
      gatt.off('BLECharacteristicChange');
    } catch (_) {
    }
    try {
      gatt.off('BLEMtuChange');
    } catch (_) {
    }
    if (shouldDisconnect) {
      try {
        gatt.disconnect();
      } catch (_) {
      }
    }
    try {
      gatt.close();
    } catch (_) {
    }
  }

  async release(): Promise<void> {
    this.stopScan(this.scanId);
    this.discoveredIds.clear();
    for (const deviceId of this.sessions.keys()) {
      const session = this.sessions.get(deviceId);
      if (session) await this.disconnect(deviceId, session.connectionId);
    }
    this.eventSink = undefined;
    this.selectedDeviceIds.clear();
  }

  getServices(deviceId: string): ServiceInfo[] {
    return this.requireSession(deviceId).services.filter((service: ble.GattService): boolean => SUPPORTED_SERVICES.includes(service.serviceUuid.toLowerCase()))
      .map((service: ble.GattService): ServiceInfo => {
        const characteristics: CharacteristicInfo[] = service.characteristics.map((characteristic: ble.BLECharacteristic): CharacteristicInfo => {
          const properties: CharacteristicProperties = {
            read: !!characteristic.properties?.read, write: !!characteristic.properties?.write,
            writeWithoutResponse: !!characteristic.properties?.writeNoResponse,
            notify: !!characteristic.properties?.notify, indicate: !!characteristic.properties?.indicate
          };
          return { uuid: characteristic.characteristicUuid, properties };
        });
        return { uuid: service.serviceUuid, characteristics };
      });
  }

  getMtu(deviceId: string): number | null {
    const session = this.sessions.get(deviceId);
    return session?.connected ? session.mtu : null;
  }

  async read(deviceId: string, service: string, characteristic: string): Promise<number[]> {
    const session = this.requireSession(deviceId);
    const target = this.findCharacteristic(session, service, characteristic);
    try {
      const result = await session.gatt.readCharacteristicValue(target);
      return bytes(result.characteristicValue);
    } catch (error) {
      throw error as Error;
    }
  }

  async write(deviceId: string, service: string, characteristic: string, value: number[]): Promise<void> {
    const session = this.requireSession(deviceId);
    if (value.length < 1 || value.length > session.mtu - ATT_WRITE_OVERHEAD) throw new Error('Bluetooth write value too large');
    const target = this.findCharacteristic(session, service, characteristic);
    const outbound: ble.BLECharacteristic = {
      serviceUuid: target.serviceUuid,
      characteristicUuid: target.characteristicUuid,
      characteristicValue: arrayBuffer(value),
      descriptors: target.descriptors,
      properties: target.properties,
      characteristicValueHandle: target.characteristicValueHandle,
      permissions: target.permissions
    };
    const writeType = target.properties?.write === false && target.properties?.writeNoResponse
      ? ble.GattWriteType.WRITE_NO_RESPONSE
      : ble.GattWriteType.WRITE;
    try {
      await session.gatt.writeCharacteristicValue(outbound, writeType);
    } catch (error) {
      throw error as Error;
    }
  }

  async setNotification(
    deviceId: string,
    service: string,
    characteristic: string,
    enabled: boolean
  ): Promise<void> {
    const session = this.requireSession(deviceId);
    const target = this.findCharacteristic(session, service, characteristic);
    const indicateOnly = !!target.properties?.indicate && !target.properties?.notify;
    await new Promise<void>((resolve, reject) => {
      try {
        const done = (error: BusinessError): void => {
          if (error) reject(error);
          else resolve();
        };
        if (indicateOnly) session.gatt.setCharacteristicChangeIndication(target, enabled, done);
        else session.gatt.setCharacteristicChangeNotification(target, enabled, done);
      } catch (error) {
        reject(error as Error);
      }
    });
  }

  private requireSession(deviceId: string): GattSession {
    const session = this.sessions.get(deviceId);
    if (!session?.connected) throw new Error('Bluetooth device not connected');
    return session;
  }

  private findCharacteristic(session: GattSession, service: string, characteristic: string): ble.BLECharacteristic {
    if (!SUPPORTED_SERVICES.includes(service.toLowerCase())) throw new Error('Bluetooth characteristic denied');
    for (const candidateService of session.services) {
      if (!sameUuid(candidateService.serviceUuid, service)) continue;
      for (const candidate of candidateService.characteristics) {
        if (sameUuid(candidate.characteristicUuid, characteristic)) return candidate;
      }
    }
    throw new Error('Bluetooth characteristic unavailable');
  }
}
