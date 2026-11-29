import {
  GAN_V1_CHARACTERISTICS,
  GAN_V1_META_SERVICE_UUID,
} from '@cuberoot/shared/smart-cube/gan-v1';
import {
  CUBE_DRIVERS,
  pickerOptions,
  requestBluetoothDevice,
} from './index';
import { BLUETOOTH_TIMER_DRIVERS, GAN_TIMER_SERVICE, GAN_TIMER_STATE_CHAR } from './timer';

export type UnifiedBluetoothDeviceKind = 'smart-cube' | 'smart-timer';

/** Standard Device Information service, also exposed by some GAN timers. */
export const GAN_V1_DEVICE_INFORMATION_SERVICE = GAN_V1_META_SERVICE_UUID;

const GAN_TIMER_NAME = /^gan[-\s_]?(?:st|timer)/i;
const GAN_HEX_SUFFIX_NAME = /^gan-[0-9a-f]{4,}$/i;
const GAN_V1_POLLING_CHARACTERISTICS = [GAN_V1_CHARACTERISTICS.times, GAN_V1_CHARACTERISTICS.battery];

function unique<T>(values: readonly T[]): T[] {
  return Array.from(new Set(values));
}

/** One chooser containing every smart cube and BLE timer we can drive. */
export function unifiedBluetoothPickerOptions(nameOnly = false): RequestDeviceOptions {
  const cube = pickerOptions(false, nameOnly);
  const timerNameFilters = BLUETOOTH_TIMER_DRIVERS.flatMap((driver) =>
    driver.namePrefixes.map((namePrefix) => ({ namePrefix })));

  return {
    filters: [
      ...(cube.filters ?? []),
      ...timerNameFilters,
    ],
    optionalServices: unique([
      ...(cube.optionalServices ?? []),
      ...BLUETOOTH_TIMER_DRIVERS.map((driver) => driver.service),
      GAN_V1_DEVICE_INFORMATION_SERVICE,
    ]),
    optionalManufacturerData: unique([
      ...(cube.optionalManufacturerData ?? []),
      ...BLUETOOTH_TIMER_DRIVERS.flatMap((driver) =>
        Array.from(driver.manufacturerDataCics ?? [])),
    ]),
  };
}

/** Open the unified picker through the cube adapter's browser compatibility path. */
export function requestUnifiedBluetoothDevice(): Promise<BluetoothDevice | null> {
  return requestBluetoothDevice(unifiedBluetoothPickerOptions);
}

async function hasLegacyGanPolling(service: BluetoothRemoteGATTService): Promise<boolean> {
  const isLegacyCharacteristic = (characteristic: BluetoothRemoteGATTCharacteristic) => {
    const uuid = characteristic.uuid.toLowerCase();
    return GAN_V1_POLLING_CHARACTERISTICS.includes(uuid)
      || (uuid === GAN_TIMER_STATE_CHAR && characteristic.properties?.notify === false);
  };

  try {
    const characteristics = await service.getCharacteristics();
    return characteristics.some(isLegacyCharacteristic);
  } catch {
    // Some bridges only support looking up characteristics by UUID.
  }
  for (const uuid of [...GAN_V1_POLLING_CHARACTERISTICS, GAN_TIMER_STATE_CHAR]) {
    try {
      if (isLegacyCharacteristic(await service.getCharacteristic(uuid))) return true;
    } catch {
      // A missing or inaccessible characteristic does not identify a cube.
    }
  }
  return false;
}

/** Use names first and inspect GATT only when both device categories match. */
export async function classifyUnifiedBluetoothDevice(
  device: BluetoothDevice,
): Promise<UnifiedBluetoothDeviceKind> {
  const name = device.name ?? '';
  if (GAN_TIMER_NAME.test(name)) return 'smart-timer';

  const cubeMatches = CUBE_DRIVERS.filter((driver) => driver.matches(device));
  const cubeMatch = cubeMatches.length > 0;
  const timerMatches = BLUETOOTH_TIMER_DRIVERS.filter((driver) => driver.matches(device));

  if (timerMatches.length === 0) {
    // A cube may enter through a service filter even when a firmware revision
    // uses an unknown name. The cube connection path performs the final driver
    // check after service discovery and will report a useful error if needed.
    return 'smart-cube';
  }
  // GAN's timer filter intentionally accepts every `GAN*` name, while the v3
  // and v4 cube matchers recognise concrete model families such as GAN356,
  // GAN12 and GAN16. Those precise cube names need no GATT classification.
  // Route them before connecting so connectDevice() can recover the MAC from
  // advertisements; a GAN cube stops advertising once GATT is open.
  // A bare hex suffix such as GAN-12345 can also match a model prefix.
  if (!GAN_HEX_SUFFIX_NAME.test(name)
    && cubeMatches.some((driver) => driver.brand === 'gan-v3' || driver.brand === 'gan-v4')) {
    return 'smart-cube';
  }
  if (!cubeMatch) return 'smart-timer';
  if (!device.gatt) throw new Error('Selected device does not expose a GATT server.');

  const server = await device.gatt.connect();
  try {
    // Some bridges resolve specific services without supporting enumeration.
    let timerService: BluetoothRemoteGATTService | undefined;
    let directProbeError: unknown;
    for (const driver of timerMatches) {
      try {
        timerService = await server.getPrimaryService(driver.service);
        break;
      } catch (error) {
        directProbeError ??= error;
      }
    }

    let services: BluetoothRemoteGATTService[] | undefined;
    if (!timerService) {
      try {
        services = await server.getPrimaryServices();
      } catch {
        throw directProbeError;
      }
      const timerUuids = new Set(timerMatches.map((driver) => driver.service.toLowerCase()));
      timerService = services.find((service) => timerUuids.has(service.uuid.toLowerCase()));
    }

    // Keep the classifier's GATT connection alive for the selected connector.
    // Chrome may still be settling disconnect() when an immediate connect()
    // resolves, leaving a server that looks connected but rejects the first
    // getPrimaryService() with code 19. The cube and timer connectors already
    // reuse an open GATT server and own cleanup after this hand-off.
    if (!timerService) return 'smart-cube';
    if (timerService.uuid.toLowerCase() !== GAN_TIMER_SERVICE || !await hasLegacyGanPolling(timerService)) {
      return 'smart-timer';
    }

    // Both devices can expose 180A. It only identifies the legacy cube in
    // combination with polling characteristics on their shared FFF0 service.
    if (services) {
      return services.some((service) => service.uuid.toLowerCase() === GAN_V1_DEVICE_INFORMATION_SERVICE)
        ? 'smart-cube' : 'smart-timer';
    }
    try {
      await server.getPrimaryService(GAN_V1_DEVICE_INFORMATION_SERVICE);
    } catch {
      return 'smart-timer';
    }
    return 'smart-cube';
  } catch (error) {
    try { server.disconnect(); } catch { /* ignore cleanup errors */ }
    throw error;
  }
}
