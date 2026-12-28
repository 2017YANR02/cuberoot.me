import { afterEach, expect, it, vi } from 'vitest';
import type { MiniProgramBleApi } from '../src/lib/smart-cube/ble-api';
import { SmartCubeSession } from '../src/lib/smart-cube/session';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it.each([
  'GAN16ui_C2AF', 'QY-QYSC-X-12AF', 'WCU_MY32_12AF',
  'Mi Smart Magic Cube', 'GoCube Edge', 'MHC Cube',
])('keeps the iOS scan adapter until GATT connection and cleans up on failure for %s', async (name) => {
  vi.useFakeTimers();
  const deviceId = '550e8400-e29b-41d4-a716-446655440000';
  const events: string[] = [];
  let found: Parameters<MiniProgramBleApi['onBluetoothDeviceFound']>[0] | undefined;
  const api: Partial<MiniProgramBleApi> = {
    openBluetoothAdapter({ success }) { events.push('open'); success?.({}); },
    onBluetoothDeviceFound(listener) { found = listener; },
    offBluetoothDeviceFound() { found = undefined; },
    startBluetoothDevicesDiscovery({ success }) {
      events.push('scan');
      success?.({});
      found?.({ devices: [{ deviceId, name }] });
    },
    stopBluetoothDevicesDiscovery({ success }) { events.push('stop'); success?.({}); },
    createBLEConnection(options) {
      events.push('connect:' + options.deviceId);
      options.fail?.({ errCode: 10003, errMsg: 'connection failed' });
    },
    closeBLEConnection({ success }) { success?.({}); },
    closeBluetoothAdapter({ success }) { events.push('close'); success?.({}); },
  };
  vi.stubGlobal('wx', api);
  const session = new SmartCubeSession();
  await session.startLocal(vi.fn());
  const scanning = session.scan({ scanTimeoutMs: 1000 });
  await vi.advanceTimersByTimeAsync(1000);
  await scanning;
  await expect(session.connectDevice(deviceId)).rejects.toThrow();
  expect(events).toEqual(['open', 'scan', 'stop', 'connect:' + deviceId, 'close']);
});
