// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { GAN_V1_CHARACTERISTICS } from '@cuberoot/shared/smart-cube/gan-v1';
import { lookupLocalCubeMac, localBlePickerOpen } from '@/lib/local-ble-bridge';
import {
  classifyUnifiedBluetoothDevice,
  GAN_V1_DEVICE_INFORMATION_SERVICE,
  requestUnifiedBluetoothDevice,
  unifiedBluetoothPickerOptions,
} from '@/app/[lang]/timer/_lib/bluetooth/unified_picker';
import {
  BLUETOOTH_TIMER_DRIVERS,
  GAN_TIMER_SERVICE,
  GAN_TIMER_STATE_CHAR,
} from '@/app/[lang]/timer/_lib/bluetooth/timer';

type FakeCharacteristic = { uuid: string; properties?: { notify: boolean } };

const GAN_SHARED_SERVICES = [GAN_TIMER_SERVICE, GAN_V1_DEVICE_INFORMATION_SERVICE];

function fakeDevice(
  name: string,
  serviceUuids: string[] = [],
  options: {
    rejectEnumeration?: boolean;
    rejectDirectServiceLookup?: boolean;
    ganCharacteristics?: FakeCharacteristic[];
    rejectCharacteristicEnumeration?: boolean;
    disconnectPoisonsNextConnect?: boolean;
  } = {},
) {
  let connected = false;
  let poisoned = false;
  const disconnect = vi.fn(() => {
    connected = false;
    if (options.disconnectPoisonsNextConnect) poisoned = true;
  });
  const services = serviceUuids.map((uuid) => {
    const characteristics = options.ganCharacteristics;
    if (uuid !== GAN_TIMER_SERVICE || !characteristics) return { uuid };
    return {
      uuid,
      getCharacteristics: async () => {
        if (options.rejectCharacteristicEnumeration) throw new DOMException('Enumeration unavailable.', 'NotSupportedError');
        return characteristics;
      },
      getCharacteristic: async (characteristicUuid: string) => {
        const characteristic = characteristics.find(({ uuid }) => uuid === characteristicUuid);
        if (characteristic) return characteristic;
        throw new DOMException('Characteristic not found.', 'NotFoundError');
      },
    };
  });
  const server = {
    get connected() { return connected; },
    connect: vi.fn(async () => {
      if (poisoned) {
        poisoned = false;
        return server;
      }
      connected = true;
      return server;
    }),
    disconnect,
    getPrimaryService: vi.fn(async (uuid: string | number) => {
      if (!connected) {
        throw new DOMException(
          'GATT Server is disconnected. Cannot retrieve services. (Re)connect first with device.gatt.connect. (code 19)',
          'NetworkError',
        );
      }
      if (options.rejectDirectServiceLookup) throw new DOMException('Lookup unavailable.', 'NotSupportedError');
      const matched = services.find((service) => service.uuid === uuid);
      if (matched) return matched;
      throw new DOMException(`Service ${String(uuid)} was not found.`, 'NotFoundError');
    }),
    getPrimaryServices: vi.fn(async () => {
      if (!connected) {
        throw new DOMException('GATT Server is disconnected.', 'NetworkError');
      }
      if (options.rejectEnumeration) {
        throw new DOMException('Service enumeration is unavailable.', 'NotSupportedError');
      }
      return services;
    }),
  } as unknown as BluetoothRemoteGATTServer;
  const device = { name, gatt: server } as unknown as BluetoothDevice;
  return { device, server, disconnect };
}

afterEach(() => {
  Object.defineProperty(navigator, 'bluetooth', {
    configurable: true,
    value: undefined,
  });
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('unified Bluetooth picker', () => {
  it('uses the native chooser without advertisement support and respects immediate cancellation', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Macintosh Chrome/143');
    const probe = vi.fn();
    vi.stubGlobal('fetch', probe);
    const selected = fakeDevice('GAN16ui_1234').device;
    const requestDevice = vi.fn().mockResolvedValueOnce(selected)
      .mockRejectedValueOnce(new DOMException('Cancelled', 'NotFoundError'));
    Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice } });
    await expect(requestUnifiedBluetoothDevice()).resolves.toBe(selected);
    await expect(requestUnifiedBluetoothDevice()).resolves.toBeNull();
    expect(requestDevice).toHaveBeenCalledTimes(2);
    expect(probe).not.toHaveBeenCalled();
  });

  it('looks up only the chosen cube without a second chooser or a bridge connection', async () => {
    vi.stubEnv('NODE_ENV', 'development');
    vi.useFakeTimers();
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Macintosh Chrome/143');
    vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ ok: true }) }));
    const name = 'GAN16ui_1234';
    const selected = fakeDevice(name).device;
    const requestDevice = vi.fn(async () => selected);
    Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice } });
    const commands: unknown[] = [];
    const close = vi.fn();
    vi.stubGlobal('WebSocket', class {
      static OPEN = 1;
      readyState = 1;
      close = close;
      onopen?: () => void;
      onmessage?: (event: { data: string }) => void;
      constructor() { queueMicrotask(() => this.onopen?.()); }
      send(raw: string) {
        const command = JSON.parse(raw);
        commands.push(command);
        const emit = (data: object) => this.onmessage?.({ data: JSON.stringify(data) });
        if (command.op === 'connectedCubeMac') {
          emit({ id: command.id, ok: true, value: 'AA:BB:CC:DD:12:34' });
          return;
        }
        emit({ id: command.id, ok: true });
        emit({ event: 'device', id: 'other', name: name + 'X', macAddress: 'FF:EE:DD:CC:12:34' });
        emit({ event: 'device', id: 'cube', name, macAddress: 'AA:BB:CC:DD:12:34' });
      }
    });
    const device = await requestUnifiedBluetoothDevice();
    const mac = lookupLocalCubeMac(device!);
    await vi.advanceTimersByTimeAsync(2000);
    expect(await mac).toBe('AA:BB:CC:DD:12:34');
    expect(commands).toEqual([expect.objectContaining({ op: 'scanStart', namePrefixes: [name] })]);
    expect(close).toHaveBeenCalledOnce();
    await selected.gatt!.connect();
    expect(await lookupLocalCubeMac(selected)).toBe('AA:BB:CC:DD:12:34');
    expect(commands[1]).toMatchObject({ op: 'connectedCubeMac', name });
    const other = fakeDevice('GAN16ui_5678');
    await other.server.connect();
    expect(await lookupLocalCubeMac(other.device)).toBeNull();
    expect(selected.gatt!.connected).toBe(true);
    expect(close).toHaveBeenCalledTimes(3);
    expect(localBlePickerOpen()).toBe(false);
    expect(requestDevice).toHaveBeenCalledOnce();
  });

  it('offers every smart-timer prefix and authorises every timer service', () => {
    const options = unifiedBluetoothPickerOptions();
    const prefixes = new Set(options.filters?.map((filter) => filter.namePrefix));
    const services = new Set(options.optionalServices);

    for (const driver of BLUETOOTH_TIMER_DRIVERS) {
      for (const prefix of driver.namePrefixes) expect(prefixes).toContain(prefix);
      expect(services).toContain(driver.service);
    }
    expect(services).toContain(GAN_V1_DEVICE_INFORMATION_SERVICE);
  });

  it('keeps the Bluefy picker name-only while retaining timer permissions', () => {
    const options = unifiedBluetoothPickerOptions(true);
    expect(options.filters?.every((filter) => typeof filter.namePrefix === 'string')).toBe(true);
    expect(options.optionalServices).toContain(GAN_TIMER_SERVICE);
  });

  it('opens one chooser for both device categories', async () => {
    const selected = fakeDevice('QY-Timer-V003').device;
    const requestDevice = vi.fn(async (_options: RequestDeviceOptions) => selected);
    Object.defineProperty(navigator, 'bluetooth', {
      configurable: true,
      value: { requestDevice },
    });

    await expect(requestUnifiedBluetoothDevice()).resolves.toBe(selected);
    expect(requestDevice).toHaveBeenCalledOnce();
    const options = requestDevice.mock.calls[0]?.[0] as RequestDeviceOptions;
    const prefixes = options.filters?.map((filter) => filter.namePrefix);
    expect(prefixes).toContain('GAN');
    expect(prefixes).toContain('QY-Timer');
  });

  it('routes an unambiguous QiYi timer without opening GATT during classification', async () => {
    const { device, server } = fakeDevice('QY-Timer-V003');
    await expect(classifyUnifiedBluetoothDevice(device)).resolves.toBe('smart-timer');
    expect(server.connect).not.toHaveBeenCalled();
  });

  it.each(['GAN-STv4953', 'GAN-Timer', 'GAN Timer', 'GanTimer', 'gan_st049'])('routes %s as a GAN timer without opening GATT', async (name) => {
    const timer = fakeDevice(name, GAN_SHARED_SERVICES, {
      ganCharacteristics: [{ uuid: GAN_TIMER_STATE_CHAR, properties: { notify: true } }],
    });
    await expect(classifyUnifiedBluetoothDevice(timer.device)).resolves.toBe('smart-timer');
    expect(timer.server.connect).not.toHaveBeenCalled();
    expect(timer.disconnect).not.toHaveBeenCalled();
  });

  it('routes a model-specific GAN cube before GATT', async () => {
    const cube = fakeDevice('GAN16ui_C296', ['6e400001-b5a3-f393-e0a9-e50e24dc4179']);
    await expect(classifyUnifiedBluetoothDevice(cube.device)).resolves.toBe('smart-cube');
    expect(cube.server.connect).not.toHaveBeenCalled();
    expect(cube.disconnect).not.toHaveBeenCalled();
  });

  it('routes a GAN-XXXX timer with FFF5 notifications and Device Information', async () => {
    const timer = fakeDevice('GAN-XXXX', GAN_SHARED_SERVICES, {
      ganCharacteristics: [{ uuid: GAN_TIMER_STATE_CHAR, properties: { notify: true } }],
    });

    await expect(classifyUnifiedBluetoothDevice(timer.device)).resolves.toBe('smart-timer');
    expect(timer.server.getPrimaryService).toHaveBeenCalledWith(GAN_TIMER_SERVICE);
    expect(timer.server.getPrimaryService).not.toHaveBeenCalledWith(GAN_V1_DEVICE_INFORMATION_SERVICE);
    expect(timer.disconnect).not.toHaveBeenCalled();
  });

  it.each([GAN_TIMER_STATE_CHAR, GAN_V1_CHARACTERISTICS.times, GAN_V1_CHARACTERISTICS.battery])(
    'routes a legacy GAN cube with polling characteristic %s', async (uuid) => {
      const cube = fakeDevice('GAN-12345', GAN_SHARED_SERVICES, {
        ganCharacteristics: uuid === GAN_TIMER_STATE_CHAR
          ? [{ uuid, properties: { notify: false } }]
          : [{ uuid: GAN_TIMER_STATE_CHAR, properties: { notify: true } }, { uuid }],
      });

      await expect(classifyUnifiedBluetoothDevice(cube.device)).resolves.toBe('smart-cube');
      expect(cube.server.getPrimaryService).toHaveBeenNthCalledWith(1, GAN_TIMER_SERVICE);
      expect(cube.server.getPrimaryService).toHaveBeenNthCalledWith(2, GAN_V1_DEVICE_INFORMATION_SERVICE);
      expect(cube.disconnect).not.toHaveBeenCalled();
    },
  );

  it('hands an ambiguous GAN v2 cube to its connector without a disconnect/reconnect race', async () => {
    const cubeService = '6e400001-b5a3-f393-e0a9-e50e24dc4179';
    const cube = fakeDevice('GAN-X', [cubeService], {
      disconnectPoisonsNextConnect: true,
    });

    await expect(classifyUnifiedBluetoothDevice(cube.device)).resolves.toBe('smart-cube');

    // The real connector calls connect() again. When GATT is already open this
    // is harmless and returns the same stable server. A classifier disconnect
    // would poison this immediate reconnect and reproduce Chrome's code 19.
    const handedOffServer = await cube.device.gatt!.connect();
    await expect(handedOffServer.getPrimaryService(cubeService)).resolves.toMatchObject({
      uuid: cubeService,
    });
    expect(cube.disconnect).not.toHaveBeenCalled();
  });

  it('routes a GAN timer when the Bluetooth bridge cannot enumerate services', async () => {
    const timer = fakeDevice('GAN-XXXX', GAN_SHARED_SERVICES, { rejectEnumeration: true });

    await expect(classifyUnifiedBluetoothDevice(timer.device)).resolves.toBe('smart-timer');
    expect(timer.server.getPrimaryService).toHaveBeenCalledWith(GAN_TIMER_SERVICE);
    expect(timer.server.getPrimaryServices).not.toHaveBeenCalled();
    expect(timer.disconnect).not.toHaveBeenCalled();
  });

  it('routes a timer whose bridge omits characteristic properties', async () => {
    const timer = fakeDevice('GAN-XXXX', GAN_SHARED_SERVICES, {
      ganCharacteristics: [{ uuid: GAN_TIMER_STATE_CHAR }],
      rejectCharacteristicEnumeration: true,
    });

    await expect(classifyUnifiedBluetoothDevice(timer.device)).resolves.toBe('smart-timer');
    expect(timer.disconnect).not.toHaveBeenCalled();
  });

  it('finds legacy polling characteristics when service and characteristic discovery use fallbacks', async () => {
    const cube = fakeDevice('GAN-12345', GAN_SHARED_SERVICES, {
      rejectDirectServiceLookup: true,
      rejectCharacteristicEnumeration: true,
      ganCharacteristics: [{ uuid: GAN_V1_CHARACTERISTICS.times }],
    });

    await expect(classifyUnifiedBluetoothDevice(cube.device)).resolves.toBe('smart-cube');
    expect(cube.server.getPrimaryServices).toHaveBeenCalledOnce();
    expect(cube.disconnect).not.toHaveBeenCalled();
  });

  it('disconnects if neither service lookup nor enumeration succeeds', async () => {
    const cube = fakeDevice('GAN-X', [], { rejectEnumeration: true });

    await expect(classifyUnifiedBluetoothDevice(cube.device)).rejects.toMatchObject({ name: 'NotFoundError' });
    expect(cube.disconnect).toHaveBeenCalledOnce();
  });

  it('routes a specifically named legacy GAN v1 cube without opening GATT', async () => {
    const cube = fakeDevice(
      'GAN-i',
      [GAN_TIMER_SERVICE, GAN_V1_DEVICE_INFORMATION_SERVICE],
      { rejectEnumeration: true },
    );

    await expect(classifyUnifiedBluetoothDevice(cube.device)).resolves.toBe('smart-cube');
    expect(cube.server.connect).not.toHaveBeenCalled();
    expect(cube.server.getPrimaryService).not.toHaveBeenCalled();
    expect(cube.server.getPrimaryServices).not.toHaveBeenCalled();
    expect(cube.disconnect).not.toHaveBeenCalled();
  });
});
