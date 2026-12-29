// @vitest-environment jsdom
import { createGanV4Cipher, GAN_V4_SERVICE_UUID } from '@cuberoot/shared/smart-cube/gan-v4';
import { MOYU32_SERVICE_UUID, MOYU32_NOTIFY_CHARACTERISTIC_UUID, MOYU32_WRITE_CHARACTERISTIC_UUID } from '@cuberoot/shared/smart-cube/moyu32';
import { GAN_V4_FIXTURE } from './gan-v4.fixture';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import type { InstalledAppSmartCube } from '../platform';
import type { BleTransport } from './transport';
import { useInstalledSmartCube } from './use-smart-cube';

it.each(['handshake failure', 'manual disconnect', 'unnamed device', 'pending subscription'] as const)(
  'waits for real GAN notification and GATT cleanup before retrying after %s', async (scenario) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  let cube!: InstalledAppSmartCube;
  let otherCube!: InstalledAppSmartCube;
  let releaseStop!: () => void;
  const stopGate = new Promise<void>((resolve) => { releaseStop = resolve; });
  let releaseSubscribe!: () => void;
  const subscribeGate = new Promise<void>((resolve) => { releaseSubscribe = resolve; });
  const order: string[] = [];
  let notify: ((value: DataView) => void) | undefined;
  const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 1, 0x23, 0x45));
  let attempt = 0;
  let failHandshake = scenario === 'handshake failure';
  let disconnected: () => void = () => undefined;
  const transport: BleTransport = {
    initialize: async () => undefined,
    requestDevice: vi.fn(async () => ({ id: 'AB:CD:EF:01:23:45', name: scenario === 'unnamed device' ? 'AB:CD:EF:01:23:45' : 'GAN16ui' })),
    getServices: scenario === 'unnamed device' ? async () => [{ uuid: GAN_V4_SERVICE_UUID, characteristics: [] }] : undefined,
    connect: async (_id, onDisconnect) => {
      order.push(`connect:${++attempt}`);
      disconnected = onDisconnect;
    },
    disconnect: async () => {
      order.push('disconnect');
      // Native disconnect addresses the device, not a particular JS session.
      disconnected();
    },
    getMtu: async () => 517,
    read: async () => new DataView(new ArrayBuffer(0)),
    subscribe: async (_id, _service, _characteristic, onValue) => {
      notify = onValue;
      const owner = attempt;
      if (owner === 1 && scenario === 'pending subscription') await subscribeGate;
      return async () => {
        order.push(`stop:${owner}`);
        if (owner === 1) await stopGate;
      };
    },
    write: async () => {
      if (failHandshake) { failHandshake = false; throw new Error('handshake write failed'); }
      const bytes = cipher.encrypt(Uint8Array.from(GAN_V4_FIXTURE.seed));
      notify?.(new DataView(bytes.buffer as ArrayBuffer));
    },
  };
  function Harness() {
    cube = useInstalledSmartCube(() => transport, { language: 'en', onMove: () => undefined });
    otherCube = useInstalledSmartCube(() => transport, { language: 'en', onMove: () => undefined });
    return <output>{cube.phase}</output>;
  }
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  let failed!: Promise<unknown>;
  let retry!: Promise<unknown>;
  let closing: Promise<void> | undefined;
  try {
    await act(async () => root.render(<Harness />));
    if (scenario === 'pending subscription') {
      await act(async () => { failed = cube.connect().catch((error: unknown) => error); });
      expect(cube.phase).toBe('connecting');
      await act(async () => { closing = cube.disconnect(); });
    } else if (scenario === 'handshake failure') {
      await act(async () => { failed = cube.connect().catch((error: unknown) => error); });
    } else {
      await act(async () => { await cube.connect(); });
      await act(async () => { await expect(otherCube.connect()).rejects.toThrow('Smart cube already in use'); });
      expect(transport.requestDevice).toHaveBeenLastCalledWith(expect.objectContaining({
        excludedDeviceIds: ['ab:cd:ef:01:23:45'],
      }));
      expect(cube.phase).toBe('connected');
      expect(order).toEqual(['connect:1']);
      await act(async () => { failed = cube.disconnect(); });
    }
    expect(cube.phase).toBe('idle');
    const pendingOrder = scenario === 'pending subscription' ? ['connect:1'] : ['connect:1', 'stop:1'];
    expect(order).toEqual(pendingOrder);
    if (scenario === 'manual disconnect') {
      await act(async () => { await expect(otherCube.connect()).rejects.toThrow('Smart cube already in use'); });
      expect(order).toEqual(pendingOrder);
    }
    await act(async () => { retry = cube.connect().catch((error: unknown) => error); });
    expect(order).toEqual(pendingOrder);
    await act(async () => releaseSubscribe());
    expect(order).toEqual(['connect:1', 'stop:1']);
    await act(async () => { releaseStop(); await Promise.all([failed, retry, closing]); });
    expect(order).toEqual(['connect:1', 'stop:1', 'disconnect', 'connect:2']);
    expect(cube.phase).toBe('connected');
    expect(transport.requestDevice).toHaveBeenLastCalledWith(expect.objectContaining({ excludedDeviceIds: [] }));
    expect(cube.deviceName).toBe(scenario === 'unnamed device' ? 'AB:CD:EF:01:23:45' : 'GAN16ui');
  } finally {
    await act(async () => { releaseSubscribe(); releaseStop(); await Promise.all([failed, retry, closing]); root.unmount(); });
    container.remove();
    vi.unstubAllGlobals();
  }
});

it.each(['WCU_MY32_5C3A', 'GAN16ui_C2AF'])('cancels Apple MAC entry and closes any discovered GATT for %s', async (name) => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.useFakeTimers();
  const connect = vi.fn(), disconnect = vi.fn(async () => {});
  const stopNotifications = vi.fn(async () => {});
  const transport = {
    initialize: async () => undefined,
    requestDevice: async () => ({ id: 'Apple-UUID', name }),
    getServices: async () => name.startsWith('WCU') ? [{
      uuid: MOYU32_SERVICE_UUID,
      characteristics: [MOYU32_NOTIFY_CHARACTERISTIC_UUID, MOYU32_WRITE_CHARACTERISTIC_UUID]
        .map(uuid => ({ uuid, properties: {} })),
    }] : [],
    subscribe: async () => stopNotifications,
    write: async () => {},
    connect, disconnect,
  } as unknown as BleTransport;
  let cube!: InstalledAppSmartCube;
  function Harness() {
    cube = useInstalledSmartCube(() => transport, { language: 'en', onMove: () => undefined });
    return null;
  }
  const container = document.createElement('div');
  document.body.append(container);
  const root = createRoot(container);
  try {
    await act(async () => root.render(<Harness />));
    let pending!: Promise<unknown>;
    await act(async () => { pending = cube.connect().catch((error: unknown) => error); });

    if (name.startsWith('WCU')) await act(async () => { await vi.advanceTimersByTimeAsync(6000); });
    expect(cube.macPrompt?.deviceName).toBe(name);
    await act(async () => { cube.macPrompt!.onCancel(); await pending; });
    expect(cube.phase).toBe('idle');
    expect(cube.macPrompt).toBe(null);
    expect(connect).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
    expect(stopNotifications).toHaveBeenCalledTimes(name.startsWith('WCU') ? 1 : 0);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    await act(async () => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
