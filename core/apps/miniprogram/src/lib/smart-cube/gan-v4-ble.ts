import { createGanV1Session, GAN_V1_SERVICE_UUID, GAN_V1_META_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v1';
import { createDeviceStateReset } from '@cuberoot/shared/smart-cube/device-reset';
import { miniProgramApi } from '../platform';
import { normalizeBleMac } from './encrypted-ble';
import { tr } from '../i18n';
import {
  GAN_V4_NOTIFY_CHARACTERISTIC_UUID,
  GAN_V4_SERVICE_UUID,
  GAN_V4_WRITE_CHARACTERISTIC_UUID,
  createGanV4BatteryCommand,
  createGanV4ResetCommand,
  createGanV4Cipher,
  createGanV4FaceletsCommand,
  createGanV4HardwareInfoCommand,
  createGanV4HistoryCommand,
  createGanV4DecodeState,
  createGanV4IdleStateChecks,
  decodeGanV4Frame,
  extractGanV4MacFromAdvertisement,
  matchesGanV4Name,
} from '@cuberoot/shared/smart-cube/gan-v4';
import {
  GAN_V2_NOTIFY_CHARACTERISTIC_UUID,
  GAN_V2_SERVICE_UUID,
  GAN_V2_WRITE_CHARACTERISTIC_UUID,
  scheduleGanBatteryRetry,
  createGanV2BatteryCommand,
  createGanV2ResetCommand,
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
  createGanV3ResetCommand,
  createGanV3Cipher,
  createGanV3DecodeState,
  createGanV3FaceletsCommand,
  createGanV3HardwareInfoCommand,
  createGanV3HistoryCommand,
  decodeGanV3Frame,
  matchesGanV3Name,
} from '@cuberoot/shared/smart-cube/gan-v3';
import {
  beginBleResourceCleanup,
  bleRuntimeInfo,
  bluetoothAdapterErrorMessage,
  claimBleResourceLease,
  createBleDiagnostic,
  createBleNativeOperationQueue,
  describeBleDevice,
  getBleSubscriptionType,
  ignoreBleFailure,
  invokeBle,
  invokeBleCleanupForLease,
  invokeBleForLease,
  invokeBleWithLateCleanupForLease,
  normalizeBleUuid,
  raceBleAbort,
  raceBleAbortWithLateCleanup,
  safeBleCallback,
  waitForBleCleanupDrain,
  BleApiError,
  BleOperationAbortedError,
  type BleAbortSignal,
  type CharacteristicValueChange,
  type BleConnectionStateChange,
  type BleCharacteristic,
  type BleService,
  type DiscoveredDevice,
  type MiniProgramBleApi,
  type BleResourceLease,
  type BleSubscriptionType,
} from './ble-api';

// Keep the historical v4 file/API name stable for session callers; this adapter
// now selects the compatible GAN v1 through v4 protocol from the discovered GATT service.
export interface GanV4BleConnection {
  readonly deviceId: string;
  readonly deviceName: string;
  disconnect(): Promise<void>;
  requestBattery(): Promise<number | null>;
  readonly hasGyro?: boolean;
  resetDeviceState?(): Promise<void>;
}

export interface ConnectGanV4Options {
  api?: MiniProgramBleApi;
  adapter?: import('./discover-driver').DiscoveredCubeAdapter;
  device?: DiscoveredDevice;
  signal?: BleAbortSignal;
  onBattery?(level: number): void;
  onDisconnect?(message: string): void;
  onGyro?(
    quaternion: { w: number; x: number; y: number; z: number },
    velocity: { x: number; y: number; z: number },
  ): void;
  onMove?(move: string, deviceTs?: number): void;
  onState?(facelets: string): void;
  scanTimeoutMs?: number;
}

export class GanV4BleError extends Error {
  constructor(
    public readonly code:
      | 'adapter-unavailable'
      | 'connection-failed'
      | 'device-not-found'
      | 'gatt-unavailable'
      | 'mac-unavailable'
      | 'protocol-error',
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'GanV4BleError';
  }
}

interface GanDiscovery {
  device: DiscoveredDevice;
  mac: Uint8Array | null;
}

type GanProtocolFamily = 'v2' | 'v3' | 'v4';

interface GanProtocolGatt {
  family: GanProtocolFamily;
  notifyCharacteristicUuid: string;
  serviceUuid: string;
  writeCharacteristicUuid: string;
}

const GAN_PROTOCOLS: readonly GanProtocolGatt[] = [
  {
    family: 'v4',
    notifyCharacteristicUuid: GAN_V4_NOTIFY_CHARACTERISTIC_UUID,
    serviceUuid: GAN_V4_SERVICE_UUID,
    writeCharacteristicUuid: GAN_V4_WRITE_CHARACTERISTIC_UUID,
  },
  {
    family: 'v3',
    notifyCharacteristicUuid: GAN_V3_NOTIFY_CHARACTERISTIC_UUID,
    serviceUuid: GAN_V3_SERVICE_UUID,
    writeCharacteristicUuid: GAN_V3_WRITE_CHARACTERISTIC_UUID,
  },
  {
    family: 'v2',
    notifyCharacteristicUuid: GAN_V2_NOTIFY_CHARACTERISTIC_UUID,
    serviceUuid: GAN_V2_SERVICE_UUID,
    writeCharacteristicUuid: GAN_V2_WRITE_CHARACTERISTIC_UUID,
  },
] as const;

const GAN_V3_IDLE_STATE_CHECK_MS = [650, 1600, 3200] as const;

function matchesGanName(name: string | undefined): boolean {
  return matchesGanV4Name(name) || matchesGanV3Name(name) || matchesGanV2Name(name);
}

function macFromText(value: string | undefined): Uint8Array | null {
  if (value && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)) return null;
  const match = value?.match(/(?:^|[-_:])([0-9a-f]{2})[-_:]?([0-9a-f]{2})[-_:]?([0-9a-f]{2})[-_:]?([0-9a-f]{2})[-_:]?([0-9a-f]{2})[-_:]?([0-9a-f]{2})$/i);
  if (!match) return null;
  return Uint8Array.from(match.slice(1).map((part) => Number.parseInt(part, 16)));
}

function androidDeviceMac(deviceId: string): Uint8Array | null {
  const mac = normalizeBleMac(deviceId);
  if (!mac) return null;
  // Only Android exposes hardware addresses here. iOS peripheral IDs are opaque.
  let platform: string | undefined;
  try { platform = miniProgramApi().getDeviceInfo?.().platform; } catch { /* older runtime */ }
  return (platform ?? bleRuntimeInfo().platform) === 'android' ? macFromText(mac) : null;
}

function ganMac(device: DiscoveredDevice): Uint8Array | null {
  return extractGanV4MacFromAdvertisement(device.advertisData, 'manufacturer-data')
    ?? extractGanV4MacFromAdvertisement(device.advertisData, 'full-ad')
    ?? macFromText(device.name)
    ?? macFromText(device.localName)
    ?? androidDeviceMac(device.deviceId);
}

async function findGan(
  api: MiniProgramBleApi,
  lease: BleResourceLease,
  timeoutMs: number,
  signal: BleAbortSignal | undefined,
  selectedDevice?: DiscoveredDevice,
  selectedInCurrentAdapter = false,
): Promise<GanDiscovery> {
  const diagnostic = createBleDiagnostic('gan-scan');
  diagnostic.info('start', { selected: selectedDevice ? describeBleDevice(selectedDevice) : null });
  if (selectedDevice) {
    const mac = ganMac(selectedDevice);
    if (!selectedDevice.deviceId) {
      throw new GanV4BleError(
        'mac-unavailable',
        tr({
          en: 'The selected GAN did not provide its device address. Keep the cube awake and search again.',
          zh: '所选 GAN 未提供设备地址，请让魔方保持唤醒后重新扫描',
        }),
      );
    }
    if (selectedInCurrentAdapter) return { device: selectedDevice, mac };
    // A standalone picker may close its adapter. Reopening can discard the platform's
    // peripheral cache (Douyin iOS reports "no device" for the old ID), so the
    // selected cube must be observed again in this adapter session.
  }

  return new Promise<GanDiscovery>((resolve, reject) => {
    let settled = false;
    let sawGan = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let offAbort = (): void => {};
    const loggedDevices = new Set<string>();

    const finish = (result: GanDiscovery | Error): void => {
      if (settled) return;
      settled = true;
      diagnostic.info('finish', result instanceof Error
        ? { error: result.message, seenDeviceCount: loggedDevices.size }
        : { device: describeBleDevice(result.device) });
      if (timer !== undefined) clearTimeout(timer);
      offAbort();
      api.offBluetoothDeviceFound(onFound);
      void ignoreBleFailure(
        () => invokeBleCleanupForLease(lease, (callbacks) => {
          api.stopBluetoothDevicesDiscovery(callbacks);
        }),
      );
      if (result instanceof Error) reject(result);
      else resolve(result);
    };

    const onFound = (result: { devices: DiscoveredDevice[] }): void => {
      for (const device of result.devices) {
        const description = describeBleDevice(device);
        delete description['RSSI'];
        const signature = JSON.stringify(description);
        if (!loggedDevices.has(signature)) {
          loggedDevices.add(signature);
          diagnostic.info('device-found', description);
        }
        if (selectedDevice && device.deviceId !== selectedDevice.deviceId) continue;
        if (!device.deviceId
          || !(matchesGanName(device.name) || matchesGanName(device.localName))) continue;
        sawGan = true;
        const mac = ganMac(device) ?? (selectedDevice ? ganMac(selectedDevice) : null);
        // A Gen1 cube uses its GATT hardware ID, not an advertised address.
        // Keep waiting for manufacturer data when scanning modern GAN devices.
        if (mac || selectedDevice || [device.name, device.localName].some(name => /^GAN[ -]?356[ -]?i(?![0-9])/i.test(name ?? ''))) {
          finish({ device, mac });
          return;
        }
      }
    };

    api.onBluetoothDeviceFound(onFound);
    offAbort = signal?.onAbort(() => finish(new BleOperationAbortedError())) ?? offAbort;
    if (settled) return;
    timer = setTimeout(() => finish(new GanV4BleError(
      sawGan ? 'mac-unavailable' : 'device-not-found',
      sawGan
        ? tr({
          en: 'GAN was found, but its device address could not be read. Keep the cube awake and search again.',
          zh: '已发现 GAN，但未读取到设备地址。请让魔方保持唤醒并重新搜索',
        })
        : tr({
          en: 'No GAN smart cube found. Wake the cube and try again.',
          zh: '未发现 GAN 智能魔方，请唤醒魔方后重试',
        }),
    )), timeoutMs);

    const stopDiscovery = (): Promise<unknown> => invokeBleCleanupForLease(
      lease,
      (callbacks) => api.stopBluetoothDevicesDiscovery(callbacks),
    );
    const startDiscovery = invokeBleWithLateCleanupForLease(
      lease,
      (callbacks) => api.startBluetoothDevicesDiscovery({
        ...callbacks,
        allowDuplicatesKey: true,
      }),
      stopDiscovery,
    );
    void raceBleAbortWithLateCleanup(
      startDiscovery,
      signal,
      stopDiscovery,
    ).then(() => diagnostic.info('discovery-started')).catch((error: unknown) => {
      if (error instanceof BleOperationAbortedError) {
        finish(error);
        return;
      }
      finish(new GanV4BleError(
        'adapter-unavailable',
        error instanceof Error ? error.message : tr({
          en: 'Unable to start searching for a GAN smart cube',
          zh: '无法开始搜索 GAN 智能魔方',
        }),
        { cause: error },
      ));
    });
  });
}

export async function connectGanV4(
  options: ConnectGanV4Options = {},
): Promise<GanV4BleConnection> {
  const api = options.adapter?.api ?? options.api ?? (miniProgramApi() as unknown as MiniProgramBleApi);
  const scanTimeoutMs = options.scanTimeoutMs ?? 12_000;
  if (!Number.isFinite(scanTimeoutMs) || scanTimeoutMs < 1_000 || scanTimeoutMs > 30_000) {
    throw new RangeError('scanTimeoutMs must be between 1000 and 30000.');
  }
  const lease = options.adapter?.lease ?? claimBleResourceLease(api);
  const diagnostic = createBleDiagnostic('gan');

  let adapterOpen = Boolean(options.adapter);
  let active = false;
  let connectedDeviceId: string | null = null;
  let deviceName = tr({ en: 'GAN smart cube', zh: 'GAN 智能魔方' });
  let serviceId: string | null = null;
  let writeCharacteristicId: string | null = null;
  let notifyCharacteristicId: string | null = null;
  let notifySubscriptionType: BleSubscriptionType | null = null;
  let notificationsEnabled = false;
  let notificationListener: ((result: CharacteristicValueChange) => void) | null = null;
  let connectionStateListener: ((result: BleConnectionStateChange) => void) | null = null;
  let disconnectPromise: Promise<void> | null = null;
  let closing = false;
  const writeQueue = createBleNativeOperationQueue(lease);
  let cancelBatteryRetry: (() => void) | undefined;
  let lastBattery: number | null = null;
  let calibration: ReturnType<typeof createDeviceStateReset> | null = null;
  let protocolCleanup = (): void => {};
  const batteryWaiters = new Set<(level: number | null) => void>();

  const disconnect = (): Promise<void> => {
    if (disconnectPromise) return disconnectPromise;
    disconnectPromise = (async () => {
      const releaseCleanupBarrier = beginBleResourceCleanup(lease);
      closing = true;
      active = false;
      const pendingWrites = writeQueue.drain();
      cancelBatteryRetry?.();
      calibration?.dispose();
      protocolCleanup();
      for (const resolve of batteryWaiters) resolve(lastBattery);
      batteryWaiters.clear();
      if (notificationListener) {
        api.offBLECharacteristicValueChange(notificationListener);
        notificationListener = null;
      }
      if (connectionStateListener) {
        api.offBLEConnectionStateChange?.(connectionStateListener);
        connectionStateListener = null;
      }
      const finishCleanup = async (): Promise<void> => {
        try {
          // WeChat cannot cancel a write already handed to native code. Keep the
          // transport quarantined until its real callback arrives, even if the
          // public write promise has already timed out.
          await pendingWrites;
          const subscriptionType = notifySubscriptionType;
          if (notificationsEnabled && connectedDeviceId && serviceId && notifyCharacteristicId && subscriptionType) {
            await ignoreBleFailure(
              () => invokeBleCleanupForLease(lease, (callbacks) => api.notifyBLECharacteristicValueChange({
                ...callbacks,
                characteristicId: notifyCharacteristicId as string,
                deviceId: connectedDeviceId as string,
                serviceId: serviceId as string,
                state: false,
                type: subscriptionType,
              })),
            );
            notificationsEnabled = false;
          }
          if (connectedDeviceId) {
            await ignoreBleFailure(() => invokeBleCleanupForLease(lease, (callbacks) => api.closeBLEConnection({
              ...callbacks,
              deviceId: connectedDeviceId as string,
            })));
          }
          if (adapterOpen) {
            await ignoreBleFailure(
              () => invokeBleCleanupForLease(lease, (callbacks) => api.closeBluetoothAdapter(callbacks)),
            );
          }
        } finally {
          releaseCleanupBarrier();
        }
      };
      const cleanup = finishCleanup();
      if (await waitForBleCleanupDrain(pendingWrites)) await cleanup;
      else void cleanup.catch(() => {});
    })();
    return disconnectPromise;
  };

  const reportUnexpectedDisconnect = (message: string): void => {
    if (!active || closing) return;
    safeBleCallback(options.onDisconnect ? () => options.onDisconnect?.(message) : undefined);
    void disconnect();
  };

  try {
    try {
      const closeAdapter = (): Promise<unknown> => invokeBleCleanupForLease(
        lease,
        (callbacks) => api.closeBluetoothAdapter(callbacks),
      );
      if (!adapterOpen) await raceBleAbortWithLateCleanup(
        invokeBleWithLateCleanupForLease(
          lease,
          (callbacks) => api.openBluetoothAdapter(callbacks),
          closeAdapter,
        ),
        options.signal,
        closeAdapter,
      );
      adapterOpen = true;
    } catch (error) {
      if (error instanceof BleOperationAbortedError) throw error;
      throw new GanV4BleError('adapter-unavailable', bluetoothAdapterErrorMessage(error), {
        cause: error,
      });
    }

    const discovery = await findGan(api, lease, scanTimeoutMs, options.signal, options.device, Boolean(options.adapter));
    connectedDeviceId = discovery.device.deviceId;
    deviceName = discovery.device.name ?? discovery.device.localName ?? deviceName;
    try {
      const closeConnection = (): Promise<unknown> => invokeBleCleanupForLease(
        lease,
        (callbacks) => api.closeBLEConnection({
          ...callbacks,
          deviceId: discovery.device.deviceId,
        }),
      );
      await raceBleAbortWithLateCleanup(
        invokeBleWithLateCleanupForLease(
          lease,
          (callbacks) => api.createBLEConnection({
            ...callbacks,
            deviceId: discovery.device.deviceId,
            timeout: 10_000,
          }),
          closeConnection,
        ),
        options.signal,
        closeConnection,
      );
    } catch (error) {
      if (error instanceof BleOperationAbortedError) throw error;
      createBleDiagnostic('gan').error('connection-failed', {
        message: error instanceof Error ? error.message : String(error),
        ...(error instanceof Error ? { name: error.name } : {}),
        ...(error instanceof BleApiError ? {
          errCode: error.errCode,
          errNo: error.errNo,
          errorCode: error.errorCode,
        } : {}),
      });
      throw new GanV4BleError('connection-failed', tr({
        en: 'Failed to connect to the GAN smart cube',
        zh: 'GAN 智能魔方连接失败',
      }), { cause: error });
    }
    active = true;
    diagnostic.info('connected');
    connectionStateListener = (result): void => {
      if (result.deviceId === connectedDeviceId && !result.connected) {
        reportUnexpectedDisconnect(tr({
          en: 'GAN smart cube disconnected',
          zh: 'GAN 智能魔方连接已断开',
        }));
      }
    };
    api.onBLEConnectionStateChange?.(connectionStateListener);

    const services = await raceBleAbort(invokeBleForLease<{ services: BleService[] }>(lease, (callbacks) => api.getBLEDeviceServices({
      ...callbacks,
      deviceId: discovery.device.deviceId,
    })), options.signal);
    diagnostic.info('gatt-services', { result: JSON.stringify(services.services) });
    const protocol = GAN_PROTOCOLS.find((candidate) => services.services.some((serviceCandidate) =>
      normalizeBleUuid(serviceCandidate.uuid) === candidate.serviceUuid));
    const gen1Services = [GAN_V1_META_SERVICE_UUID, GAN_V1_SERVICE_UUID].map(uuid =>
      services.services.find(candidate => normalizeBleUuid(candidate.uuid) === uuid));
    if (!protocol && gen1Services.every(service => !!service)) {
      if (!api.readBLECharacteristicValue) {
        throw new GanV4BleError('gatt-unavailable', tr({ en: 'Bluetooth reads are unavailable', zh: '当前设备不支持蓝牙读取' }));
      }
      // Discover both services and preserve the platform's short UUIDs on native calls.
      const endpoints = new Map<string, { serviceId: string; characteristicId: string }>();
      for (const { uuid } of gen1Services) {
        const { characteristics } = await raceBleAbort(invokeBleForLease<{ characteristics: BleCharacteristic[] }>(
          lease, callbacks => api.getBLEDeviceCharacteristics({
            ...callbacks, deviceId: discovery.device.deviceId, serviceId: uuid,
          }),
        ), options.signal);
        for (const entry of characteristics) {
          if (entry.properties?.read === false) continue;
          endpoints.set(normalizeBleUuid(uuid) + '/' + normalizeBleUuid(entry.uuid),
            { serviceId: uuid, characteristicId: entry.uuid });
        }
      }

      // WeChat delivers the payload via onBLECharacteristicValueChange separately
      // from the read acknowledgement. Either may arrive first.
      let cancelRead: (() => void) | undefined;
      let acceptValue: ((value: CharacteristicValueChange) => void) | undefined;
      notificationListener = event => acceptValue?.(event);
      api.onBLECharacteristicValueChange(notificationListener);
      const session = createGanV1Session(async (service, characteristic) => {
        if (!active) throw new BleOperationAbortedError();
        const endpoint = endpoints.get(service + '/' + characteristic);
        if (!endpoint) throw new GanV4BleError('gatt-unavailable', tr({
          en: 'GAN communication characteristic is unavailable', zh: 'GAN 通信特征不可用',
        }));
        const value = invokeBle<DataView>(callbacks => {
          cancelRead = () => callbacks.fail?.({ errMsg: 'GAN read cancelled' });
          acceptValue = event => {
            if (active && event.deviceId === connectedDeviceId
              && normalizeBleUuid(event.serviceId) === service
              && normalizeBleUuid(event.characteristicId) === characteristic) {
              callbacks.success?.(new DataView(event.value));
            }
          };
        });
        try {
          const ack = invokeBleForLease(lease, callbacks => api.readBLECharacteristicValue?.({
            ...callbacks, ...endpoint, deviceId: discovery.device.deviceId,
          }));
          const [view] = await raceBleAbort(Promise.all([value, ack]), options.signal);
          return view;
        } finally {
          cancelRead?.();
          cancelRead = undefined;
          acceptValue = undefined;
        }
      }, {
        onState: state => safeBleCallback(() => options.onState?.(state)),
        onMove: (move, time) => safeBleCallback(() => options.onMove?.(move, time)),
        onBattery: battery => {
          lastBattery = battery;
          safeBleCallback(() => options.onBattery?.(battery));
        },
        onError: () => reportUnexpectedDisconnect(tr({
          en: 'Unable to read GAN moves. Reconnect the cube.', zh: '读取 GAN 转动失败，请重新连接魔方',
        })),
      });
      protocolCleanup = () => { session.dispose(); cancelRead?.(); };
      try {
        await session.start();
      } catch (error) {
        if (error instanceof BleOperationAbortedError || error instanceof GanV4BleError) throw error;
        throw new GanV4BleError('protocol-error', tr({
          en: 'Keep the GAN cube still and reconnect.', zh: '请保持 GAN 魔方静止后重新连接',
        }), { cause: error });
      }
      return {
        deviceId: discovery.device.deviceId, deviceName, disconnect, hasGyro: false,
        async requestBattery() { return lastBattery; },
      };
    }
    if (!discovery.mac) throw new GanV4BleError('mac-unavailable', tr({
      en: 'The selected GAN did not provide its device address. Keep the cube awake and search again.',
      zh: '所选 GAN 未提供设备地址，请让魔方保持唤醒后重新扫描',
    }));
    const service = protocol
      ? services.services.find((candidate) =>
        normalizeBleUuid(candidate.uuid) === protocol.serviceUuid)
      : undefined;
    if (!service) throw new GanV4BleError('gatt-unavailable', tr({ en: 'GAN communication service is unavailable', zh: 'GAN 通信服务不可用' }));
    if (!protocol) throw new GanV4BleError('gatt-unavailable', tr({ en: 'GAN protocol was not recognized', zh: 'GAN 协议不可识别' }));
    serviceId = service.uuid;

    const characteristics = await raceBleAbort(invokeBleForLease<{ characteristics: BleCharacteristic[] }>(lease, (callbacks) => api.getBLEDeviceCharacteristics({
      ...callbacks,
      deviceId: discovery.device.deviceId,
      serviceId: service.uuid,
    })), options.signal);
    diagnostic.info('gatt-characteristics', {
      family: protocol.family,
      writeUuid: protocol.writeCharacteristicUuid,
      notifyUuid: protocol.notifyCharacteristicUuid,
      result: JSON.stringify(characteristics.characteristics),
    });
    const writeCharacteristic = characteristics.characteristics.find((candidate) =>
      normalizeBleUuid(candidate.uuid) === protocol.writeCharacteristicUuid
      && Boolean(candidate.properties?.write || candidate.properties?.writeNoResponse));
    const notifyCharacteristic = characteristics.characteristics.find((candidate) =>
      normalizeBleUuid(candidate.uuid) === protocol.notifyCharacteristicUuid
      && Boolean(getBleSubscriptionType(candidate)));
    const subscriptionType = notifyCharacteristic
      ? getBleSubscriptionType(notifyCharacteristic)
      : undefined;
    if (!writeCharacteristic || !notifyCharacteristic || !subscriptionType) {
      throw new GanV4BleError('gatt-unavailable', tr({ en: 'GAN communication characteristic is unavailable', zh: 'GAN 通信特征不可用' }));
    }
    writeCharacteristicId = writeCharacteristic.uuid;
    notifyCharacteristicId = notifyCharacteristic.uuid;
    notifySubscriptionType = subscriptionType;

    const cipher = protocol.family === 'v4'
      ? createGanV4Cipher(discovery.mac)
      : protocol.family === 'v3'
        ? createGanV3Cipher(discovery.mac)
        : createGanV2Cipher(discovery.mac, deviceName);
    const sendCommand = (command: Uint8Array, begin?: () => boolean): Promise<void> => {
      return writeQueue.enqueue(() => {
        if (closing || !connectedDeviceId || !serviceId || !writeCharacteristicId) {
          throw new GanV4BleError('connection-failed', tr({ en: 'GAN smart cube disconnected', zh: 'GAN 智能魔方连接已断开' }));
        }
        if (begin && !begin()) throw new Error('Device calibration cancelled');
        const encrypted = cipher.encrypt(command);
        return invokeBleForLease(lease, (callbacks) => api.writeBLECharacteristicValue({
          ...callbacks,
          characteristicId: writeCharacteristicId as string,
          deviceId: connectedDeviceId as string,
          serviceId: serviceId as string,
          value: new Uint8Array(encrypted).buffer,
        })).then(() => undefined);
      }, options.signal);
    };

    const publishState = (facelets: string): void => {
      calibration?.observe(facelets);
      safeBleCallback(options.onState ? () => options.onState?.(facelets) : undefined);
    };
    const publishMove = (move: string, deviceTs?: number): void => safeBleCallback(
      options.onMove ? () => options.onMove?.(move, deviceTs) : undefined,
    );
    const publishGyro = (
      quaternion: { w: number; x: number; y: number; z: number },
      velocity?: { x: number; y: number; z: number },
    ): void => safeBleCallback(options.onGyro
      ? () => options.onGyro?.(quaternion, velocity ?? { x: 0, y: 0, z: 0 })
      : undefined);

    let badFrameCount = (): number => 0;
    let recordDecodeFailure = (): void => {};
    let readProtocolBattery = (): number | null => null;
    let decodeNotification: (frame: Uint8Array) => void;
    let batteryCommand: () => Uint8Array;
    let initialCommands: readonly Uint8Array[];

    if (protocol.family === 'v4') {
      const requestSnapshot = () => sendCommand(createGanV4FaceletsCommand());
      const checks = createGanV4IdleStateChecks<ReturnType<typeof setTimeout>>({
        schedule: (callback, delay) => setTimeout(callback, delay),
        cancel: handle => clearTimeout(handle),
        requestState: () => { void requestSnapshot().catch(() => {}); },
      });
      protocolCleanup = checks.dispose;
      const decodeState = createGanV4DecodeState({
        requestHistory: (startMoveCounter, numberOfMoves) => {
          void sendCommand(createGanV4HistoryCommand(startMoveCounter, numberOfMoves)).catch(() => {});
        },
        onWedged: () => {
          // A wedged serial buffer would treat even the fresh snapshot as another gap.
          decodeState.sync.reset();
          void requestSnapshot().catch(() => {});
        },
        onState: publishState,
      });
      decodeNotification = (frame): void => {
        const moves = decodeGanV4Frame(frame, decodeState, publishGyro);
        for (const move of moves) publishMove(move.mv, move.ts);
        if (moves.length > 0 || frame[0] === 0x01) checks.afterMoves();
      };
      badFrameCount = () => decodeState.badFrames;
      recordDecodeFailure = () => { decodeState.badFrames++; };
      readProtocolBattery = () => decodeState.battery;
      calibration = createDeviceStateReset({
        sendReset: begin => sendCommand(createGanV4ResetCommand(), begin),
        prepareSnapshot: () => { decodeState.sync.reset(); },
        requestSnapshot,
      });
      batteryCommand = createGanV4BatteryCommand;
      initialCommands = [
        createGanV4HardwareInfoCommand(),
        createGanV4FaceletsCommand(),
        createGanV4BatteryCommand(),
      ];
    } else if (protocol.family === 'v3') {
      const idleStateChecks = new Set<ReturnType<typeof setTimeout>>();
      const clearIdleStateChecks = (): void => {
        for (const timer of idleStateChecks) clearTimeout(timer);
        idleStateChecks.clear();
      };
      const scheduleIdleStateChecks = (): void => {
        clearIdleStateChecks();
        for (const delay of GAN_V3_IDLE_STATE_CHECK_MS) {
          const timer = setTimeout(() => {
            idleStateChecks.delete(timer);
            if (!closing) void sendCommand(createGanV3FaceletsCommand()).catch(() => {});
          }, delay);
          idleStateChecks.add(timer);
        }
      };
      let decodeState!: ReturnType<typeof createGanV3DecodeState>;
      decodeState = createGanV3DecodeState({
        requestHistory: (startMoveCounter, numberOfMoves) => {
          void sendCommand(createGanV3HistoryCommand(startMoveCounter, numberOfMoves)).catch(() => {});
        },
        onWedged: () => {
          decodeState.sync.reset();
          void sendCommand(createGanV3FaceletsCommand()).catch(() => {});
        },
        onState: publishState,
      });
      decodeNotification = (frame): void => {
        const moves = decodeGanV3Frame(frame, decodeState);
        for (const move of moves) publishMove(move.mv, move.ts);
        if (moves.length > 0) scheduleIdleStateChecks();
      };
      badFrameCount = () => decodeState.badFrames;
      recordDecodeFailure = () => { decodeState.badFrames++; };
      readProtocolBattery = () => decodeState.battery;
      calibration = createDeviceStateReset({
        sendReset: begin => sendCommand(createGanV3ResetCommand(), begin),
        prepareSnapshot: () => { decodeState.sync.reset(); },
        requestSnapshot: () => sendCommand(createGanV3FaceletsCommand()),
      });
      batteryCommand = createGanV3BatteryCommand;
      initialCommands = [
        createGanV3BatteryCommand(),
        createGanV3FaceletsCommand(),
        createGanV3HardwareInfoCommand(),
      ];
      protocolCleanup = clearIdleStateChecks;
    } else {
      const decodeState = createGanV2DecodeState({ onState: publishState });
      decodeNotification = (frame): void => {
        for (const move of decodeGanV2Frame(frame, decodeState, publishGyro)) publishMove(move);
      };
      badFrameCount = () => decodeState.badFrames;
      recordDecodeFailure = () => { decodeState.badFrames++; };
      readProtocolBattery = () => decodeState.battery;
      calibration = createDeviceStateReset({
        sendReset: begin => sendCommand(createGanV2ResetCommand(), begin),
        prepareSnapshot: () => { decodeState.prevMoveCnt = -1; decodeState.prevMoves = []; },
        requestSnapshot: () => sendCommand(createGanV2FaceletsCommand()),
      });
      batteryCommand = createGanV2BatteryCommand;
      initialCommands = [
        createGanV2BatteryCommand(),
        createGanV2FaceletsCommand(),
        createGanV2HardwareInfoCommand(),
      ];
    }

    notificationListener = (result): void => {
      if (!active
        || result.deviceId !== connectedDeviceId
        || normalizeBleUuid(result.serviceId) !== normalizeBleUuid(serviceId as string)
        || normalizeBleUuid(result.characteristicId) !== normalizeBleUuid(notifyCharacteristicId as string)) {
        return;
      }
      try {
        const decoded = cipher.decrypt(new Uint8Array(result.value));
        decodeNotification(decoded);
        const protocolBattery = readProtocolBattery();
        if (protocolBattery !== null && protocolBattery !== lastBattery) {
          lastBattery = protocolBattery;
          safeBleCallback(options.onBattery ? () => options.onBattery?.(lastBattery as number) : undefined);
          for (const resolve of batteryWaiters) resolve(lastBattery);
          batteryWaiters.clear();
        }
      } catch {
        recordDecodeFailure();
      }
      if (badFrameCount() >= 5) {
        reportUnexpectedDisconnect(tr({
          en: 'Repeated invalid GAN data. Reconnect the cube.',
          zh: 'GAN 通信数据连续异常，请重新连接',
        }));
      }
    };
    api.onBLECharacteristicValueChange(notificationListener);
    await raceBleAbort(invokeBleForLease(lease, (callbacks) => api.notifyBLECharacteristicValueChange({
      ...callbacks,
      characteristicId: notifyCharacteristic.uuid,
      deviceId: discovery.device.deviceId,
      serviceId: service.uuid,
      state: true,
      type: subscriptionType,
    })), options.signal);
    notificationsEnabled = true;
    diagnostic.info('notifications-enabled', { type: subscriptionType });
    for (const command of initialCommands) await sendCommand(command);
    if (!closing && lastBattery === null) {
      cancelBatteryRetry = scheduleGanBatteryRetry({ get battery() { return lastBattery; } },
        pending => sendCommand(batteryCommand(), pending).catch(() => {}));
    }
    diagnostic.info('initial-commands-sent', { count: initialCommands.length });

    return {
      deviceId: discovery.device.deviceId,
      deviceName,
      disconnect,
      resetDeviceState: () => calibration!.run(),
      async requestBattery(): Promise<number | null> {
        let finish: (level: number | null) => void = () => {};
        const response = new Promise<number | null>((resolve) => {
          let finished = false;
          finish = (level): void => {
            if (finished) return;
            finished = true;
            batteryWaiters.delete(finish);
            resolve(level);
          };
          batteryWaiters.add(finish);
          setTimeout(() => finish(lastBattery), 1_500);
        });
        try {
          await sendCommand(batteryCommand());
        } catch (error) {
          finish(lastBattery);
          throw error;
        }
        return response;
      },
    };
  } catch (error) {
    diagnostic.error('setup-failed', {
      message: error instanceof Error ? error.message : String(error),
      ...(error instanceof BleApiError ? {
        errCode: error.errCode, errNo: error.errNo, errorCode: error.errorCode,
      } : {}),
    });
    await disconnect();
    throw error;
  }
}
