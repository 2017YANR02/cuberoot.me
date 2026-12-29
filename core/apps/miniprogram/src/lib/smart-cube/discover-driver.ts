import { miniProgramApi } from '../platform';
import { tr } from '../i18n';
import { GAN_V1_META_SERVICE_UUID, GAN_V1_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v1';
import { GAN_V2_SERVICE_UUID, matchesGanV2Name } from '@cuberoot/shared/smart-cube/gan-v2';
import { GAN_V3_SERVICE_UUID, matchesGanV3Name } from '@cuberoot/shared/smart-cube/gan-v3';
import { GAN_V4_SERVICE_UUID, matchesGanV4Name } from '@cuberoot/shared/smart-cube/gan-v4';
import { GIIKER_DATA_SERVICE_UUID, GIIKER_RW_SERVICE_UUID, matchesGiikerName } from '@cuberoot/shared/smart-cube/giiker';
import { GOCUBE_SERVICE_UUID, matchesGoCubeName } from '@cuberoot/shared/smart-cube/gocube';
import { MOYU_SERVICE_UUID, matchesMoyuName } from '@cuberoot/shared/smart-cube/moyu';
import { MOYU32_SERVICE_UUID, matchesMoyu32Name } from '@cuberoot/shared/smart-cube/moyu32';
import { QIYI_SERVICE_UUID, matchesQiyiName } from '@cuberoot/shared/smart-cube/qiyi';
import {
  beginBleResourceCleanup,
  bleRuntimeInfo,
  bluetoothAdapterErrorMessage,
  claimBleResourceLease,
  createBleDiagnostic,
  describeBleDevice,
  ignoreBleFailure,
  normalizeBleUuid,
  invokeBleCleanupForLease,
  invokeBleWithLateCleanupForLease,
  raceBleAbortWithLateCleanup,
  waitForBleCleanupDrain,
  waitForBleNativeOperations,
  BleApiError,
  BleOperationAbortedError,
  type BleAbortSignal,
  type DiscoveredDevice,
  type MiniProgramBleApi,
  type BleResourceLease,
} from './ble-api';

export type DetectableSmartCubeDriver = 'gan-v4' | 'giiker' | 'gocube' | 'moyu' | 'moyu32' | 'qiyi';

interface DiscoveredBleCandidate<Driver> {
  device: DiscoveredDevice;
  driver: Driver;
}

export type DiscoveredSmartCube = DiscoveredBleCandidate<DetectableSmartCubeDriver>;

export interface DiscoveredCubeAdapter {
  api: MiniProgramBleApi;
  lease: BleResourceLease;
  close(): Promise<void>;
}

const DEFAULT_SCAN_TIMEOUT_MS = 6_000;
const SCAN_UPDATE_THROTTLE_MS = 150;

// Keep protocol identifiers in the shared drivers. WeChat may expose the
// advertisement as short iOS UUIDs or only as keys in serviceData.
const advertisedDrivers = new Map<string, DetectableSmartCubeDriver>([
  [GAN_V4_SERVICE_UUID, 'gan-v4'], [GAN_V3_SERVICE_UUID, 'gan-v4'], [GAN_V2_SERVICE_UUID, 'gan-v4'],
  [GIIKER_DATA_SERVICE_UUID, 'giiker'], [GIIKER_RW_SERVICE_UUID, 'giiker'],
  [GOCUBE_SERVICE_UUID, 'gocube'], [MOYU_SERVICE_UUID, 'moyu'], [MOYU32_SERVICE_UUID, 'moyu32'],
]);

export function classifySmartCubeDriver(
  device: DiscoveredDevice | string,
): DetectableSmartCubeDriver | null {
  if (typeof device !== 'string' && device.connectable === false) return null;
  const names = (typeof device === 'string'
    ? [device]
    : [device.name, device.localName])
    .map((name) => name?.trim() ?? '')
    .filter(Boolean);
  const matches = (matcher: (name: string) => boolean): boolean => names.some(matcher);

  if (matches(matchesGoCubeName)) return 'gocube';
  if (matches(matchesQiyiName)) return 'qiyi';
  if (matches(matchesMoyu32Name)) return 'moyu32';
  if (matches(matchesMoyuName)) return 'moyu';
  if (matches(matchesGanV4Name) || matches(matchesGanV3Name)) return 'gan-v4';
  if (matches(matchesGiikerName)) return 'giiker';
  if (matches(matchesGanV2Name)) return 'gan-v4';
  if (typeof device === 'string') return null;
  const services = new Set([...(device.advertisServiceUUIDs ?? []), ...Object.keys(device.serviceData ?? {})]
    .map(normalizeBleUuid));
  for (const uuid of services) {
    const driver = advertisedDrivers.get(uuid);
    if (driver) return driver;
  }
  // FFF0 is shared. GAN Gen1 also uses Device Information (180A).
  // Never accept 180A on its own or assume a named generic FFF0 peripheral is a cube.
  if (names.length) return null;
  if (services.has(GAN_V1_SERVICE_UUID) && services.has(GAN_V1_META_SERVICE_UUID)) return 'gan-v4';
  return services.has(QIYI_SERVICE_UUID) ? 'qiyi' : null;
}

interface DiscoveryOptions<Driver> {
  api?: MiniProgramBleApi;
  onUpdate?: (devices: DiscoveredBleCandidate<Driver>[]) => void;
  /** Caller owns closing or handing this adapter to a driver after scanning. */
  onAdapterRetained?: (adapter: DiscoveredCubeAdapter) => void;
  scanTimeoutMs?: number;
  signal?: BleAbortSignal;
}

export function discoverSmartCubeDriver(options: DiscoveryOptions<DetectableSmartCubeDriver> = {}) {
  return discoverBleCandidates({
    ...options,
    classify: classifySmartCubeDriver,
    notFound: tr({
      en: 'No smart cube found. Turn the cube to wake it up and try again.',
      zh: '未发现智能魔方，请转动魔方将它唤醒后重试',
    }),
    scanFailed: tr({ en: 'Unable to search for nearby smart cubes', zh: '无法搜索附近的智能魔方' }),
  });
}

export async function discoverBleCandidates<Driver extends string>(options: DiscoveryOptions<Driver> & {
  classify(device: DiscoveredDevice): Driver | null;
  waitForSelection?: boolean;
  notFound: string;
  scanFailed: string;
}): Promise<DiscoveredBleCandidate<Driver>[]> {
  const api = options.api ?? (miniProgramApi() as unknown as MiniProgramBleApi);
  const scanTimeoutMs = options.scanTimeoutMs ?? DEFAULT_SCAN_TIMEOUT_MS;
  if (!Number.isFinite(scanTimeoutMs) || scanTimeoutMs < 1_000 || scanTimeoutMs > 30_000) {
    throw new RangeError('scanTimeoutMs must be between 1000 and 30000.');
  }

  const lease = claimBleResourceLease(api);
  const diagnostic = createBleDiagnostic('scan');
  diagnostic.info('start', { runtime: bleRuntimeInfo(), scanTimeoutMs });
  let adapterOpen = false;
  let discoveryStarted = false;
  let foundCompatible = false;
  let listener: ((result: { devices: DiscoveredDevice[] }) => void) | null = null;
  const stopDiscovery = (): Promise<unknown> => invokeBleCleanupForLease(
    lease,
    (callbacks) => api.stopBluetoothDevicesDiscovery(callbacks),
  );
  const closeAdapter = (): Promise<unknown> => invokeBleCleanupForLease(
    lease,
    (callbacks) => api.closeBluetoothAdapter(callbacks),
  );

  try {
    try {
      await raceBleAbortWithLateCleanup(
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
      diagnostic.error('adapter-open-failed', {
        message: error instanceof Error ? error.message : String(error),
        ...(error instanceof BleApiError ? {
          errCode: error.errCode,
          errNo: error.errNo,
          errorCode: error.errorCode,
        } : {}),
      });
      throw new Error(bluetoothAdapterErrorMessage(error), { cause: error });
    }

    return await new Promise<DiscoveredBleCandidate<Driver>[]>((resolve, reject) => {
      let settled = false;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let updateTimer: ReturnType<typeof setTimeout> | undefined;
      let hasPublishedUpdate = false;
      let offAbort = (): void => {};
      const devices = new Map<string, DiscoveredBleCandidate<Driver>>();
      const loggedDevices = new Map<string, string>();
      const sortedDevices = (): DiscoveredBleCandidate<Driver>[] => [...devices.values()].sort((left, right) => {
        const leftRssi = left.device.RSSI ?? Number.NEGATIVE_INFINITY;
        const rightRssi = right.device.RSSI ?? Number.NEGATIVE_INFINITY;
        return rightRssi - leftRssi;
      });
      const publishUpdate = (): void => {
        if (settled || devices.size === 0 || !options.onUpdate) return;
        if (updateTimer !== undefined) {
          clearTimeout(updateTimer);
          updateTimer = undefined;
        }
        hasPublishedUpdate = true;
        try {
          options.onUpdate(sortedDevices());
        } catch (error) {
          diagnostic.error('update-callback-failed', {
            error: error instanceof Error ? error.message : String(error),
          });
        }
      };
      const scheduleUpdate = (): void => {
        if (!options.onUpdate) return;
        if (!hasPublishedUpdate) {
          publishUpdate();
          return;
        }
        if (updateTimer !== undefined) return;
        updateTimer = setTimeout(publishUpdate, SCAN_UPDATE_THROTTLE_MS);
      };
      const finish = (result: DiscoveredBleCandidate<Driver>[] | Error): void => {
        if (settled) return;
        settled = true;
        if (timer !== undefined) clearTimeout(timer);
        if (updateTimer !== undefined) clearTimeout(updateTimer);
        offAbort();
        if (result instanceof Error) reject(result);
        else resolve(result);
      };

      listener = (result): void => {
        let foundCompatibleDevice = false;
        for (const device of result.devices) {
          const driver = options.classify(device);
          const description = { ...describeBleDevice(device), driver };
          const stableDescription: Record<string, unknown> = { ...description };
          delete stableDescription['RSSI'];
          const signature = JSON.stringify(stableDescription);
          if (loggedDevices.get(device.deviceId) !== signature) {
            loggedDevices.set(device.deviceId, signature);
            diagnostic.info('device-found', description);
          }
          if (!driver || !device.deviceId) continue;
          foundCompatible = true;
          const previous = devices.get(device.deviceId)?.device;
          const merged: DiscoveredDevice = {
            ...previous,
            ...device,
            name: device.name ?? previous?.name,
            localName: device.localName ?? previous?.localName,
            advertisData: device.advertisData ?? previous?.advertisData,
            RSSI: device.RSSI ?? previous?.RSSI,
          };
          devices.set(device.deviceId, { device: merged, driver });
          foundCompatibleDevice = true;
        }
        if (foundCompatibleDevice) scheduleUpdate();
      };
      api.onBluetoothDeviceFound(listener);
      offAbort = options.signal?.onAbort(() => finish(new BleOperationAbortedError())) ?? offAbort;
      if (settled) return;

      timer = setTimeout(() => {
        if (updateTimer !== undefined) publishUpdate();
        const found = sortedDevices();
        if (found.length && options.waitForSelection) return;
        diagnostic.info('finish', {
          count: found.length,
          devices: found.map(({ device, driver }) => ({ ...describeBleDevice(device), driver })),
        });
        finish(found.length > 0 ? found : new Error(options.notFound));
      }, scanTimeoutMs);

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
        options.signal,
        stopDiscovery,
      ).then(() => {
        discoveryStarted = true;
        diagnostic.info('discovery-started');
      }).catch((error: unknown) => {
        diagnostic.error('discovery-failed', { error: error instanceof Error ? error.message : String(error) });
        finish(error instanceof BleOperationAbortedError
          ? error
          : new Error(options.scanFailed, { cause: error }));
      });
    });
  } finally {
    if (listener) api.offBluetoothDeviceFound(listener);
    const releaseCleanupBarrier = beginBleResourceCleanup(lease);
    try {
      if (discoveryStarted || adapterOpen) await ignoreBleFailure(stopDiscovery);
      await waitForBleCleanupDrain(waitForBleNativeOperations(lease));
      if (adapterOpen && foundCompatible && options.onAdapterRetained) {
        let closed = false;
        options.onAdapterRetained({
          api,
          lease,
          async close() {
            if (closed) return;
            closed = true;
            const release = beginBleResourceCleanup(lease);
            try {
              await ignoreBleFailure(closeAdapter);
              await waitForBleCleanupDrain(waitForBleNativeOperations(lease));
            } finally {
              release();
            }
          },
        });
        diagnostic.info('adapter-retained');
      } else if (adapterOpen) await ignoreBleFailure(closeAdapter);
      await waitForBleCleanupDrain(waitForBleNativeOperations(lease));
    } finally {
      releaseCleanupBarrier();
    }
  }
}
