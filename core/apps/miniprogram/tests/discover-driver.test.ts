import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import {
  classifySmartCubeDriver,
  discoverSmartCubeDriver,
} from '../src/lib/smart-cube/discover-driver';
import type {
  DiscoveredDevice,
  MiniProgramBleApi,
} from '../src/lib/smart-cube/ble-api';

describe('classifySmartCubeDriver', () => {
  it('routes all shared GAN generations through the relay and tracks new shared protocols', () => {
    const shared = JSON.parse(readFileSync(new URL('../../../packages/shared/package.json', import.meta.url), 'utf8'));
    const generations = Object.keys(shared.exports).filter(key => /^\.\/smart-cube\/gan-v\d+$/.test(key)).sort();
    const devices = new Map([
      ['./smart-cube/gan-v1', 'GAN356i_1234'],
      ['./smart-cube/gan-v2', 'GAN356 i Carry'],
      ['./smart-cube/gan-v3', 'GAN356 i3'],
      ['./smart-cube/gan-v4', 'GAN16ui_C2AF'],
    ]);
    expect(generations).toEqual([...devices.keys()]);
    const driver = readFileSync(new URL('../src/lib/smart-cube/gan-v4-ble.ts', import.meta.url), 'utf8');
    for (const [path, name] of devices) {
      expect(classifySmartCubeDriver(name)).toBe('gan-v4'); // Historical relay driver ID for all four versions.
      expect(driver).toContain('@cuberoot/shared' + path.slice(1));
    }
  });

  it.each([
    ['GAN16ui_C2AF', 'gan-v4'],
    ['GAN356 i Carry 2', 'gan-v4'],
    ['GoCube Edge', 'gocube'],
    ["Rubik's Connected", 'gocube'],
    ['MHC Cube', 'moyu'],
    ['WCU_MY32_12AF', 'moyu32'],
    ['QY-QYSC-X-12AF', 'qiyi'],
    ['XMD-TornadoV4-i-X-12AF', 'qiyi'],
    ['Mi Smart Magic Cube', 'giiker'],
    ['Unknown Cube', null],
  ] as const)('maps %s to %s', (name, expected) => {
    expect(classifySmartCubeDriver(name)).toBe(expected);
  });

  it('falls back to the advertised local name when the display name is generic', () => {
    expect(classifySmartCubeDriver({
      deviceId: 'cube-1',
      localName: 'GAN16ui_C2AF',
      name: 'Bluetooth Device',
    })).toBe('gan-v4');
  });
});

describe('discoverSmartCubeDriver', () => {
  it('collects matching devices, keeps the latest advertisement, and cleans up after scanning', async () => {
    let deviceListener: ((result: { devices: DiscoveredDevice[] }) => void) | null = null;
    const stopBluetoothDevicesDiscovery = vi.fn((options: {
      success?(): void;
    }) => options.success?.());
    const closeBluetoothAdapter = vi.fn((options: {
      success?(): void;
    }) => options.success?.());
    const offBluetoothDeviceFound = vi.fn((listener: typeof deviceListener) => {
      if (deviceListener === listener) deviceListener = null;
    });
    const api = {
      closeBluetoothAdapter,
      offBluetoothDeviceFound,
      onBluetoothDeviceFound: vi.fn((listener: typeof deviceListener) => {
        deviceListener = listener;
      }),
      openBluetoothAdapter: vi.fn((options: { success?(result: object): void }) => {
        options.success?.({});
      }),
      startBluetoothDevicesDiscovery: vi.fn((options: {
        success?(result: object): void;
      }) => {
        options.success?.({});
        void Promise.resolve().then(() => deviceListener?.({
          devices: [{
            deviceId: 'cube-1',
            localName: 'GAN16ui_C2AF',
            name: 'Bluetooth Device',
          }],
        }));
      }),
      stopBluetoothDevicesDiscovery,
    } as unknown as MiniProgramBleApi;

    await expect(discoverSmartCubeDriver({ api, scanTimeoutMs: 1_000 }))
      .resolves.toEqual([{
        device: {
          deviceId: 'cube-1',
          localName: 'GAN16ui_C2AF',
          name: 'Bluetooth Device',
        },
        driver: 'gan-v4',
      }]);

    expect(offBluetoothDeviceFound).toHaveBeenCalledOnce();
    expect(stopBluetoothDevicesDiscovery).toHaveBeenCalledOnce();
    expect(closeBluetoothAdapter).toHaveBeenCalledOnce();
  });

  it('publishes the first result immediately and throttles repeated advertisement updates', async () => {
    vi.useFakeTimers();
    try {
      let deviceListener = (_result: { devices: DiscoveredDevice[] }): void => {
        throw new Error('Bluetooth device listener was not registered');
      };
      const startBluetoothDevicesDiscovery = vi.fn((options: {
        success?(result: object): void;
      }) => options.success?.({}));
      const api = {
        closeBluetoothAdapter(options: { success?(): void }) {
          options.success?.();
        },
        offBluetoothDeviceFound() {},
        onBluetoothDeviceFound(listener: typeof deviceListener) {
          deviceListener = listener;
        },
        openBluetoothAdapter(options: { success?(result: object): void }) {
          options.success?.({});
        },
        startBluetoothDevicesDiscovery,
        stopBluetoothDevicesDiscovery(options: { success?(): void }) {
          options.success?.();
        },
      } as unknown as MiniProgramBleApi;
      const onUpdate = vi.fn();

      const scan = discoverSmartCubeDriver({
        api,
        onUpdate,
        scanTimeoutMs: 1_000,
      });
      await vi.waitFor(() => expect(startBluetoothDevicesDiscovery).toHaveBeenCalledOnce());

      deviceListener?.({
        devices: [{ deviceId: 'cube-1', name: 'GAN16ui Test', RSSI: -70 }],
      });
      expect(onUpdate).toHaveBeenCalledOnce();
      expect(onUpdate).toHaveBeenLastCalledWith([{
        device: { deviceId: 'cube-1', name: 'GAN16ui Test', RSSI: -70 },
        driver: 'gan-v4',
      }]);

      deviceListener?.({
        devices: [{ deviceId: 'cube-1', name: 'GAN16ui Test', RSSI: -35 }],
      });
      deviceListener?.({
        devices: [{ deviceId: 'cube-2', name: 'GoCube Edge', RSSI: -50 }],
      });
      expect(onUpdate).toHaveBeenCalledOnce();

      await vi.advanceTimersByTimeAsync(149);
      expect(onUpdate).toHaveBeenCalledOnce();
      await vi.advanceTimersByTimeAsync(1);
      expect(onUpdate).toHaveBeenCalledTimes(2);
      expect(onUpdate).toHaveBeenLastCalledWith([
        {
          device: { deviceId: 'cube-1', name: 'GAN16ui Test', RSSI: -35 },
          driver: 'gan-v4',
        },
        {
          device: { deviceId: 'cube-2', name: 'GoCube Edge', RSSI: -50 },
          driver: 'gocube',
        },
      ]);

      await vi.runAllTimersAsync();
      await expect(scan).resolves.toHaveLength(2);
      expect(onUpdate).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects invalid scan timeouts before opening Bluetooth', async () => {
    const openBluetoothAdapter = vi.fn();
    const api = { openBluetoothAdapter } as unknown as MiniProgramBleApi;

    await expect(discoverSmartCubeDriver({ api, scanTimeoutMs: 999 }))
      .rejects.toThrow('scanTimeoutMs must be between 1000 and 30000');
    expect(openBluetoothAdapter).not.toHaveBeenCalled();
  });

  it('explains a missing Douyin Bluetooth privacy authorization', async () => {
    const api = {
      openBluetoothAdapter(options: { fail?(error: object): void }) {
        options.fail?.({
          errMsg: 'openBluetoothAdapter:fail privacy permission is not authorized',
          errorCode: '186680',
        });
      },
    } as unknown as MiniProgramBleApi;

    await expect(discoverSmartCubeDriver({ api, scanTimeoutMs: 1_000 }))
      .rejects.toThrow('蓝牙隐私权限尚未授权，请授权后重试');
  });
});
