import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock('@tauri-apps/api/core', () => ({
  invoke,
  Channel: class { onmessage = (_value: unknown) => {}; },
}));

import { namedDevices, nearestNamedDevice, TauriBleTransport } from './tauri-ble-transport';

const options = {
  namePrefix: 'GAN',
  namePrefixes: ['GAN', 'WCU_MY3'],
  pickerLabels: { availableDevices: 'Available devices', cancel: 'Cancel', noDeviceFound: 'not found', scanning: 'Scanning' },
};

const ad = (address: string, name: string, rssi: number) => ({ address, name, rssi, manufacturerData: {} });

function command(name: string, index = 0) {
  return invoke.mock.calls.filter(([method]) => method === name)[index]?.[1];
}

beforeEach(() => {
  invoke.mockReset().mockResolvedValue(undefined);
});

afterEach(() => { vi.useRealTimers(); });

it('routes notifications, GATT operations and disconnects to the selected device', async () => {
  const one = new TauriBleTransport();
  const two = new TauriBleTransport();
  const lostOne = vi.fn();
  const lostTwo = vi.fn();
  await one.connect('cube-a', lostOne);
  await two.connect('cube-b', lostTwo);
  const receiveOne = vi.fn();
  const receiveTwo = vi.fn();
  await one.subscribe('cube-a', 'service', 'notify', receiveOne);
  const stopTwo = await two.subscribe('cube-b', 'service', 'notify', receiveTwo);
  expect(command('ble_subscribe')).toMatchObject({ deviceId: 'cube-a', service: 'service', characteristic: 'notify' });
  expect(command('ble_subscribe', 1)).toMatchObject({ deviceId: 'cube-b', service: 'service', characteristic: 'notify' });
  const first = command('ble_subscribe');
  const second = command('ble_subscribe', 1);
  first.onData.onmessage([1]);
  second.onData.onmessage([2]);
  expect(receiveOne.mock.calls.map(([value]) => value.getUint8(0))).toEqual([1]);
  expect(receiveTwo.mock.calls.map(([value]) => value.getUint8(0))).toEqual([2]);

  command('ble_connect').onDisconnect.onmessage();
  first.onError.onmessage();
  first.onData.onmessage([3]);
  second.onData.onmessage([4]);
  expect(lostOne).toHaveBeenCalledOnce();
  expect(lostTwo).not.toHaveBeenCalled();
  expect(receiveOne).toHaveBeenCalledOnce();
  expect(receiveTwo.mock.calls.map(([value]) => value.getUint8(0))).toEqual([2, 4]);
  expect(command('ble_disconnect')).toEqual({ deviceId: 'cube-a', sessionId: command('ble_connect').sessionId });
  expect(command('ble_disconnect', 1)).toBeUndefined();

  await two.write('cube-b', 'service', 'write', Uint8Array.of(5));
  expect(command('ble_write')).toEqual({ deviceId: 'cube-b', service: 'service', characteristic: 'write', value: [5] });
  await stopTwo();
  expect(command('ble_unsubscribe')).toEqual({ deviceId: 'cube-b', service: 'service', characteristic: 'notify' });
});

it('waits for same-device cleanup before reconnecting and ignores old IPC errors', async () => {
  let finish!: () => void;
  invoke.mockImplementation(async (method: string) => {
    if (method === 'ble_disconnect') await new Promise<void>(resolve => { finish = resolve; });
  });
  const transport = new TauriBleTransport();
  const lost = vi.fn();
  const newLost = vi.fn();
  await transport.connect('cube', lost);
  await transport.subscribe('cube', 'service', 'notify', vi.fn());
  const error = command('ble_subscribe').onError;
  error.onmessage();
  error.onmessage();
  expect(lost).toHaveBeenCalledOnce();
  const reconnect = transport.connect('cube', newLost);
  await Promise.resolve();
  expect(command('ble_connect', 1)).toBeUndefined();
  finish();
  await reconnect;
  expect(command('ble_connect', 1)).toMatchObject({ deviceId: 'cube' });
  error.onmessage();
  expect(newLost).not.toHaveBeenCalled();
  expect(command('ble_disconnect', 1)).toBeUndefined();
});

it('delivers a notification burst in order and ignores a stopped callback', async () => {
  const transport = new TauriBleTransport();
  const frames: number[] = [];
  await transport.connect('cube', vi.fn());
  const stop = await transport.subscribe('cube', 'service', 'notify', value => frames.push(value.getUint16(0)));
  const channel = command('ble_subscribe').onData;
  for (let index = 0; index < 4096; index++) channel.onmessage([index >> 8, index & 255]);
  expect(frames).toEqual(Array.from({ length: 4096 }, (_, index) => index));
  await stop();
  channel.onmessage([255, 255]);
  await stop();
  expect(frames).toHaveLength(4096);
  expect(command('ble_unsubscribe', 1)).toBeUndefined();
});

it('filters multiple brands, deduplicates addresses, and sorts by signal', () => {
  const devices = [
    ad('other', 'Other', -1), ad('gan', 'gan16ui', -55),
    ad('moyu', 'WCU_MY32_A1B2', -72), ad('moyu', 'WCU_MY32_A1B2', -38),
    ad('qiyi', 'XMD-TornadoV4-i-1-A1B2', -50),
  ];
  expect(nearestNamedDevice(devices, 'GAN')?.address).toBe('gan');
  expect(namedDevices(devices, ['GAN', 'WCU_MY3', 'XMD-TornadoV4-i']).map(device => device.address))
    .toEqual(['moyu', 'qiyi', 'gan']);
});

it('keeps interactive discovery alive until the picker closes and ignores late callbacks', async () => {
  const native = readFileSync(new URL('../src-tauri/src/ble_transport.rs', import.meta.url), 'utf8');
  expect(native).toMatch(/select\(stopped, Box::pin\(scanning\)\)/);
  vi.useFakeTimers();
  const page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page));
  try {
    const results = vi.fn();
    const stop = await new TauriBleTransport().scanDevices(options, results);
    const scan = command('ble_start_scan');
    await vi.advanceTimersByTimeAsync(54_000);
    expect(command('ble_stop_scan')).toBeUndefined();
    scan.onDevices.onmessage([ad('cube', 'GAN16ui', -30)]);
    expect(results).toHaveBeenCalledWith([expect.objectContaining({ id: 'cube' })]);
    page.dispatchEvent(new Event('pagehide'));
    expect(command('ble_stop_scan')).toEqual({ scanId: scan.scanId });
    scan.onDevices.onmessage([ad('late', 'GAN16ui', -35)]);
    await stop();
    expect(results).toHaveBeenCalledTimes(1);
    expect(command('ble_stop_scan', 1)).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});

it('excludes occupied Apple UUIDs and Windows addresses before ranking nearby devices', async () => {
  vi.useFakeTimers();
  const transport = new TauriBleTransport();
  const occupied = ['CF:30:16:00:A1:B2', '93F18F53-A6E8-4A6A-91B4-836AB85BC247'];
  const pending = transport.requestDevice({ ...options, excludedDeviceIds: occupied });
  const scan = command('ble_start_scan');
  scan.onDevices.onmessage(occupied.map(id => ad(id.toLowerCase(), 'GAN16ui', -10)));
  scan.onDevices.onmessage([ad('available', 'GAN16ui', -75)]);
  await vi.advanceTimersByTimeAsync(8_000);
  await expect(pending).resolves.toMatchObject({ id: 'available' });
});

it('collects delayed scan updates and closes only the scan it opened', async () => {
  vi.useFakeTimers();
  invoke.mockImplementation(async (method, args) => {
    if (method === 'ble_start_scan') setTimeout(() => args.onDevices.onmessage([ad('gan-16', 'GAN16ui', -35)]), 100);
  });
  const pending = new TauriBleTransport().requestDevice(options);
  await vi.advanceTimersByTimeAsync(8_000);
  await expect(pending).resolves.toMatchObject({ id: 'gan-16', name: 'GAN16ui' });
  expect(command('ble_stop_scan')).toEqual({ scanId: command('ble_start_scan').scanId });
  expect(command('ble_stop_scan', 1)).toBeUndefined();
});

it('maps service and characteristic properties from the selected device', async () => {
  invoke.mockResolvedValueOnce([{ uuid: 'service', characteristics: [{ uuid: 'write', properties: 0x14 }] }]);
  await expect(new TauriBleTransport().getServices('moyu')).resolves.toEqual([{
    uuid: 'service',
    characteristics: [{
      uuid: 'write', properties: { indicate: false, notify: true, read: false, write: false, writeWithoutResponse: true },
    }],
  }]);
  expect(command('ble_services')).toEqual({ deviceId: 'moyu' });
});

it('preserves the Apple UUID for GATT and uses the native address solely for protocol lookup', async () => {
  const id = '11111111-2222-3333-4444-555555555555';
  invoke.mockResolvedValueOnce('AB:CD:EF:01:23:45');
  const transport = new TauriBleTransport();
  expect(await transport.getDeviceMac(id)).toBe('AB:CD:EF:01:23:45');
  expect(command('ble_device_mac')).toEqual({ deviceId: id });
  expect(await transport.getDeviceMac('AB:CD:EF:01:23:45')).toBeNull();
  expect(command('ble_device_mac', 1)).toBeUndefined();
  await transport.connect(id, vi.fn());
  expect(command('ble_connect')).toMatchObject({ deviceId: id });
});

it('falls back if the optional Apple address lookup fails or times out', async () => {
  const id = '11111111-2222-3333-4444-555555555555';
  const transport = new TauriBleTransport();
  invoke.mockRejectedValueOnce(new Error('unavailable'));
  expect(await transport.getDeviceMac(id)).toBeNull();
  vi.useFakeTimers();
  invoke.mockReturnValueOnce(new Promise(() => undefined));
  const result = transport.getDeviceMac(id);
  await vi.advanceTimersByTimeAsync(4_000);
  expect(await result).toBeNull();
});

it('discovers unnamed peripherals by advertised service independently from optional GATT permissions', async () => {
  const services = ['0000fff0-0000-1000-8000-00805f9b34fb'];
  const results = vi.fn();
  const stop = await new TauriBleTransport().scanDevices({ ...options, services, optionalServices: ['other'] }, results);
  const scan = command('ble_start_scan');
  expect(scan.services).toEqual(services);
  scan.onDevices.onmessage([
    { ...ad('cube', '', -49), serviceMatch: true },
    { ...ad('second', 'Unknown', -39), serviceMatch: true },
    ad('noise', '', -10),
  ]);
  expect(results.mock.lastCall?.[0]).toMatchObject([
    { id: 'second', name: 'Unknown' },
    { id: 'cube', name: 'cube' },
  ]);
  await stop();
});

it('releases all live and connecting sessions once on pagehide and ignores stale callbacks', async () => {
  const page = new EventTarget();
  vi.stubGlobal('addEventListener', page.addEventListener.bind(page));
  vi.stubGlobal('removeEventListener', page.removeEventListener.bind(page));
  try {
    const transport = new TauriBleTransport();
    const lost = vi.fn();
    await transport.connect('cube', lost);
    let finish!: () => void;
    invoke.mockImplementationOnce(() => new Promise<void>(resolve => { finish = resolve; }));
    const pending = transport.connect('timer', lost);
    await Promise.resolve();
    page.dispatchEvent(new Event('pagehide'));
    page.dispatchEvent(new Event('pagehide'));
    expect(command('ble_disconnect')).toEqual({ deviceId: 'cube', sessionId: command('ble_connect').sessionId });
    expect(command('ble_disconnect', 1)).toEqual({ deviceId: 'timer', sessionId: command('ble_connect', 1).sessionId });
    expect(command('ble_disconnect', 2)).toBeUndefined();
    finish();
    await pending;
    await transport.connect('cube', lost);
    expect(command('ble_connect', 2).sessionId).not.toEqual(command('ble_connect').sessionId);
    command('ble_connect').onDisconnect.onmessage();
    expect(lost).not.toHaveBeenCalled();
    await transport.disconnect('cube');
    page.dispatchEvent(new Event('pagehide'));
    expect(command('ble_disconnect', 3)).toBeUndefined();
  } finally {
    vi.unstubAllGlobals();
  }
});
