import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

import { GAN_TIMER_PICKER_PREFIXES, GAN_TIMER_SERVICE } from '@cuberoot/shared/timer/external/gan';
import { formatBluetoothError } from '@cuberoot/shared/user-error';
import { QIYI_TIMER_NAME_PREFIXES, QIYI_TIMER_SERVICE } from '@cuberoot/shared/timer/external/qiyi';
import { NativeBleTransport, type NativeBleClientPort, type NativeSmartCubePickerPort } from './native-ble-transport';

function fakeClient(): NativeBleClientPort {
  return {
    connect: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => undefined),
    getDevices: vi.fn(async (deviceIds: string[]) => deviceIds.map(deviceId => ({ deviceId }))),
    getMtu: vi.fn(async () => 517),
    getServices: vi.fn(async () => [{
      uuid: 'service',
      characteristics: [{
        uuid: 'notify',
        descriptors: [],
        properties: {
          authenticatedSignedWrites: false,
          broadcast: false,
          indicate: false,
          notify: true,
          read: true,
          write: false,
          writeWithoutResponse: true,
        },
      }],
    }]),
    initialize: vi.fn(async () => undefined),
    read: vi.fn(async () => new DataView(Uint8Array.of(1).buffer)),
    requestDevice: vi.fn(async () => ({ deviceId: 'AA:BB:CC:DD:EE:FF', name: 'GAN16ui' })),
    requestLEScan: vi.fn(async () => undefined),
    setDisplayStrings: vi.fn(async () => undefined),
    startNotifications: vi.fn(async () => undefined),
    stopNotifications: vi.fn(async () => undefined),
    stopLEScan: vi.fn(async () => undefined),
    write: vi.fn(async () => undefined),
    writeWithoutResponse: vi.fn(async () => undefined),
  };
}

describe('NativeBleTransport', () => {
  it('distinguishes Android scan permissions from the location switch and permits retry', async () => {
    const client = fakeClient();
    vi.mocked(client.initialize).mockRejectedValueOnce(new Error('Permission denied.'));
    const transport = new NativeBleTransport(client, undefined, 'android');
    const failure = await transport.initialize().catch(error => error);
    expect(formatBluetoothError(failure, 'zh')).toContain('位置权限');
    expect(formatBluetoothError(failure, 'en', 'smart-timer')).toContain('Nearby devices');
    expect(formatBluetoothError({ code: 'LOCATION_DISABLED' }, 'zh')).toContain('开启定位');
    await transport.initialize();
    expect(client.initialize).toHaveBeenCalledTimes(2);
  });

  it('keeps permission, picker, GATT and notification details behind one adapter', async () => {
    const client = fakeClient();
    const transport = new NativeBleTransport(client);
    await transport.initialize();
    expect(client.initialize).toHaveBeenCalledWith({ androidNeverForLocation: true });

    const pickerLabels = {
      availableDevices: 'Available',
      cancel: 'Cancel',
      noDeviceFound: 'None',
      scanning: 'Scanning',
    };
    await expect(transport.requestDevice({
      namePrefix: 'GAN',
      optionalServices: ['service'],
      pickerLabels,
    })).resolves.toEqual({ id: 'AA:BB:CC:DD:EE:FF', name: 'GAN16ui' });
    expect(client.setDisplayStrings).toHaveBeenCalledWith(pickerLabels);
    expect(client.requestDevice).toHaveBeenCalledWith({
      namePrefix: 'GAN',
      optionalServices: ['service'],
    });

    const disconnected = vi.fn();
    await transport.connect('AA:BB:CC:DD:EE:FF', disconnected);
    await expect(transport.getServices?.('AA:BB:CC:DD:EE:FF')).resolves.toEqual([{
      uuid: 'service',
      characteristics: [{
        uuid: 'notify',
        properties: { notify: true, indicate: false, read: true, write: false, writeWithoutResponse: true },
      }],
    }]);
    await transport.write('AA:BB:CC:DD:EE:FF', 'service', 'notify', Uint8Array.of(1, 2));
    expect(client.writeWithoutResponse).toHaveBeenCalledOnce();
    expect(client.write).not.toHaveBeenCalled();

    const onValue = vi.fn();
    const unsubscribe = await transport.subscribe('AA:BB:CC:DD:EE:FF', 'service', 'notify', onValue);
    await unsubscribe();
    await unsubscribe();
    expect(client.startNotifications).toHaveBeenCalledOnce();
    expect(client.stopNotifications).toHaveBeenCalledOnce();
  });

  it.each(['android', 'ios'])('uses the %s smart-cube picker to filter multiple name prefixes', async (platform) => {
    const client = fakeClient();
    const picker = {
      requestDevice: vi.fn(async () => ({
        deviceId: 'CF:30:16:00:A1:B2',
        name: 'WCU_MY32_A1B2',
      })),
    };
    const transport = new NativeBleTransport(client, picker, platform);
    const excludedDeviceIds = [platform === 'ios' ? '93f18f53-a6e8-4a6a-91b4-836ab85bc247' : 'ab:cd:ef:01:23:45'];
    const pickerLabels = {
      availableDevices: 'Available',
      cancel: 'Cancel',
      noDeviceFound: 'None',
      scanning: 'Scanning',
    };

    await expect(transport.requestDevice({
      namePrefix: 'GAN',
      excludedDeviceIds,
      namePrefixes: ['GAN', 'WCU_MY3', 'QY-QYSC', 'XMD-TornadoV4-i'],
      services: ['gan-service', 'moyu32-service', 'qiyi-service'],
      optionalServices: ['gan-service', 'moyu32-service', 'qiyi-service'],
      pickerLabels,
    })).resolves.toEqual({ id: 'CF:30:16:00:A1:B2', name: 'WCU_MY32_A1B2' });

    expect(picker.requestDevice).toHaveBeenCalledWith({
      excludedDeviceIds,
      namePrefixes: ['GAN', 'WCU_MY3', 'QY-QYSC', 'XMD-TornadoV4-i'],
      services: ['gan-service', 'moyu32-service', 'qiyi-service'],
      ...pickerLabels,
    });
    expect(client.requestDevice).not.toHaveBeenCalled();
    if (platform === 'ios') {
      expect(client.getDevices).toHaveBeenCalledWith(['CF:30:16:00:A1:B2']);
    } else {
      expect(client.getDevices).not.toHaveBeenCalled();
    }
  });

  it.each(['ios', 'android'])('keeps cube names and optional GATT access out of the %s timer list', async platform => {
    const client = fakeClient();
    const picker: NativeSmartCubePickerPort = {
      async requestDevice({ namePrefixes, services }) {
        expect(services).toEqual([]);
        const names = ['GAN16ui', 'GAN Timer', 'GAN356i', 'gan-STv4953', 'QY-Adapter', 'QY-Timer'];
        const shown = names.filter(name => namePrefixes.some(prefix => name.toUpperCase().startsWith(prefix.toUpperCase())));
        expect(shown).toEqual(['GAN Timer', 'gan-STv4953', 'QY-Adapter', 'QY-Timer']);
        return { deviceId: 'CF:30:16:00:A1:B2', name: shown[0]! };
      },
    };
    const transport = new NativeBleTransport(client, picker, platform);
    await expect(transport.requestDevice({
      namePrefix: 'GAN',
      namePrefixes: [...GAN_TIMER_PICKER_PREFIXES, ...QIYI_TIMER_NAME_PREFIXES],
      optionalServices: [GAN_TIMER_SERVICE, QIYI_TIMER_SERVICE],
      pickerLabels: { availableDevices: 'Timers', cancel: 'Cancel', noDeviceFound: 'None', scanning: 'Scanning' },
    })).resolves.toMatchObject({ name: 'GAN Timer' });
    expect(client.requestDevice).not.toHaveBeenCalled();
  });

  it('both native pickers filter occupied IDs before presenting a row', () => {
    const swift = readFileSync(new URL('../../ios/App/App/SmartCubePickerPlugin.swift', import.meta.url), 'utf8');
    const java = readFileSync(new URL('../../android/app/src/main/java/me/cuberoot/app/SmartCubePickerPlugin.java', import.meta.url), 'utf8');
    expect(swift).toMatch(/getArray\("services"[\s\S]*CBAdvertisementDataServiceUUIDsKey[\s\S]*\|\| !serviceIds.isDisjoint/);
    expect(java).toMatch(/readNormalizedStrings\(call, "services"\)[\s\S]*!matchesKnownPrefix\(name\) && !matchesService\(record\)[\s\S]*record.getServiceUuids/);
    expect(swift).toMatch(/getArray\("excludedDeviceIds"[\s\S]*guard !excludedDeviceIds\.contains\(peripheral.identifier\) else \{ return \}[\s\S]*picker\?\.upsert/);
    expect(java).toMatch(/readNormalizedStrings\(call, "excludedDeviceIds"\)[\s\S]*if \(excludedDeviceIds.contains\(addressKey\).*return;[\s\S]*deviceRows\.add/);
  });

  it('keeps known iOS picker names when later packets carry no name or just the peripheral ID', () => {
    const swift = readFileSync(new URL('../../ios/App/App/SmartCubePickerPlugin.swift', import.meta.url), 'utf8');
    expect(swift).toMatch(/func upsert[\s\S]*guard !name\.isEmpty, name\.caseInsensitiveCompare\(id\) != \.orderedSame,[^\n]*else \{ return \}\s+devices\[index\] = Device/);
  });

  it.each(['GAN16ui', ''])('captures iOS manufacturer data without inventing an advertised name (%s)', async (name) => {
    const client = fakeClient();
    const picker = { requestDevice: vi.fn(async () => ({
      deviceId: '93F18F53-A6E8-4A6A-91B4-836AB85BC247',
      name,
    })) };
    vi.mocked(client.requestLEScan).mockImplementation(async (_options, callback) => {
      const payload = Uint8Array.of(0xa3, 0xb4, 0xc5, 6, 5, 4, 3, 2, 1);
      callback({
        device: {
          deviceId: '93F18F53-A6E8-4A6A-91B4-836AB85BC247',
          name,
        },
        manufacturerData: { 42241: new DataView(payload.buffer) },
      });
    });

    const transport = new NativeBleTransport(client, picker, 'ios');
    const device = await transport.requestDevice({
      captureManufacturerData: true,
      namePrefix: 'GAN',
      namePrefixes: ['GAN', 'WCU_MY3'],
      pickerLabels: {
        availableDevices: 'Available',
        cancel: 'Cancel',
        noDeviceFound: 'None',
        scanning: 'Scanning',
      },
    });

    expect(device.name).toBe(name || device.id);
    if (!name) expect(vi.mocked(client.requestLEScan).mock.calls[0][0]).not.toHaveProperty('name');
    expect([...device.manufacturerData!.get(0xa501)!]).toEqual([
      0xa3, 0xb4, 0xc5, 6, 5, 4, 3, 2, 1,
    ]);
    expect(client.stopLEScan).toHaveBeenCalledOnce();
  });

  it('keeps write capability discovery isolated between connected devices', async () => {
    const client = fakeClient();
    vi.mocked(client.getServices)
      .mockResolvedValueOnce([{
        uuid: 'service-a',
        characteristics: [{ uuid: 'write', descriptors: [], properties: {
          authenticatedSignedWrites: false, broadcast: false, indicate: false, notify: false,
          read: false, write: false, writeWithoutResponse: true,
        } }],
      }])
      .mockResolvedValueOnce([{
        uuid: 'service-b',
        characteristics: [{ uuid: 'write', descriptors: [], properties: {
          authenticatedSignedWrites: false, broadcast: false, indicate: false, notify: false,
          read: false, write: true, writeWithoutResponse: false,
        } }],
      }]);
    const playerOne = new NativeBleTransport(client);
    const playerTwo = new NativeBleTransport(client);
    vi.mocked(client.initialize).mockRejectedValueOnce(new Error('Bluetooth is off'));
    await expect(playerOne.initialize()).rejects.toThrow('Bluetooth is off');
    await playerOne.initialize();
    await playerOne.connect('device-a', vi.fn());
    await playerTwo.initialize();
    await playerTwo.connect('device-b', vi.fn());
    expect(client.initialize).toHaveBeenCalledTimes(2);

    await playerOne.write('device-a', 'service-a', 'write', Uint8Array.of(1));
    await playerTwo.write('device-b', 'service-b', 'write', Uint8Array.of(2));
    expect(client.writeWithoutResponse).toHaveBeenCalledOnce();
    expect(client.write).toHaveBeenCalledOnce();
  });

  it('allows one native picker at a time and releases it after cancellation', async () => {
    const client = fakeClient();
    const playerOne = new NativeBleTransport(client);
    const playerTwo = new NativeBleTransport(client);
    const options = {
      namePrefix: 'GAN',
      pickerLabels: { availableDevices: 'Available', cancel: 'Cancel', noDeviceFound: 'None', scanning: 'Scanning' },
    };
    let cancel!: (error: Error) => void;
    vi.mocked(client.requestDevice).mockImplementationOnce(() => new Promise((_resolve, reject) => { cancel = reject; }));
    const first = playerOne.requestDevice(options);
    await expect(playerTwo.requestDevice(options)).rejects.toThrow('Bluetooth device selection already in progress');
    cancel(new Error('Cancelled'));
    await expect(first).rejects.toThrow('Cancelled');
    await expect(playerTwo.requestDevice(options)).resolves.toMatchObject({ name: 'GAN16ui' });
  });
});
