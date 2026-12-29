import {
  GAN_V4_NOTIFY_CHARACTERISTIC_UUID,
  GAN_V4_SERVICE_UUID,
  GAN_V4_WRITE_CHARACTERISTIC_UUID,
  createGanV4BatteryCommand,
  createGanV4Cipher,
  createGanV4FaceletsCommand,
  createGanV4HardwareInfoCommand,
} from '@cuberoot/shared/smart-cube/gan-v4';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { BleTransport } from './transport';
import { GanV4CubeConnection } from './gan-v4-cube';
import { GAN_V4_FIXTURE } from './gan-v4.fixture';

function fakeTransport() {
  const writes: Uint8Array[] = [];
  let notification: ((value: DataView) => void) | null = null;
  const transport: BleTransport = {
    connect: vi.fn(async () => undefined),
    disconnect: vi.fn(async () => undefined),
    getMtu: vi.fn(async () => 517),
    initialize: vi.fn(async () => undefined),
    read: vi.fn(async () => new DataView(new ArrayBuffer(0))),
    requestDevice: vi.fn(async () => ({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' })),
    subscribe: vi.fn(async (_deviceId, service, characteristic, onValue) => {
      expect(service).toBe(GAN_V4_SERVICE_UUID);
      expect(characteristic).toBe(GAN_V4_NOTIFY_CHARACTERISTIC_UUID);
      notification = onValue;
      return vi.fn(async () => undefined);
    }),
    write: vi.fn(async (_deviceId, service, characteristic, value) => {
      expect(service).toBe(GAN_V4_SERVICE_UUID);
      expect(characteristic).toBe(GAN_V4_WRITE_CHARACTERISTIC_UUID);
      writes.push(value);
    }),
  };
  return { notification: () => notification, transport, writes };
}

describe('GanV4CubeConnection', () => {
  afterEach(() => vi.useRealTimers());
  it.each(['missing', 'received', 'disconnected'])('rechecks a missing first battery reply once (%s)', async status => {
    vi.useFakeTimers();
    const fake = fakeTransport();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(), onMove: vi.fn(), onProtocolError: vi.fn(),
    });
    await connection.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });
    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 1, 0x23, 0x45));
    if (status === 'received') {
      const frame = new Uint8Array(20);
      frame.set([0xef, 1, 91]);
      fake.notification()!(new DataView(cipher.encrypt(frame).buffer as ArrayBuffer));
    }
    if (status === 'disconnected') await connection.disconnect();
    await vi.advanceTimersByTimeAsync(999);
    expect(fake.writes).toHaveLength(3);
    await vi.advanceTimersByTimeAsync(1);
    if (status === 'missing') expect(cipher.decrypt(fake.writes[3])).toEqual(createGanV4BatteryCommand());
    await vi.advanceTimersByTimeAsync(2000);
    expect(fake.writes).toHaveLength(status === 'missing' ? 4 : 3);
    await connection.disconnect();
  });

  it('cancels the old history deadline after an explicit hardware reset succeeds', async () => {
    vi.useFakeTimers();
    const fake = fakeTransport(), onProtocolError = vi.fn();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(), onMove: vi.fn(), onProtocolError,
    });
    await connection.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });
    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 1, 0x23, 0x45));
    const feed = (plain: readonly number[]) => {
      const encrypted = cipher.encrypt(Uint8Array.from(plain));
      fake.notification()!(new DataView(encrypted.buffer as ArrayBuffer));
    };
    feed(GAN_V4_FIXTURE.seed);
    feed(GAN_V4_FIXTURE.moves[2]); // missing 41..42 starts recovery
    const reset = connection.resetDeviceState();
    for (let i = 0; i < 20; i++) await Promise.resolve();
    feed(GAN_V4_FIXTURE.solved);
    await reset;
    await vi.advanceTimersByTimeAsync(16000);
    expect(onProtocolError).not.toHaveBeenCalled();
    await connection.disconnect();
  });

  it('fails once when a missing history window cannot be recovered', async () => {
    vi.useFakeTimers();
    const fake = fakeTransport();
    const onProtocolError = vi.fn(), onMove = vi.fn(), onState = vi.fn();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(), onMove, onState, onProtocolError,
    });
    await connection.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });
    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 1, 0x23, 0x45));
    const feed = (plain: readonly number[]) => {
      const encrypted = cipher.encrypt(Uint8Array.from(plain));
      fake.notification()!(new DataView(encrypted.buffer as ArrayBuffer));
    };
    feed(GAN_V4_FIXTURE.seed);
    feed(GAN_V4_FIXTURE.moves[0]);
    for (let counter = 43; counter <= 60; counter++) {
      const move = [...GAN_V4_FIXTURE.moves[0]] as number[]; move[6] = counter; feed(move);
    }
    await vi.advanceTimersByTimeAsync(14999);
    expect(onProtocolError).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(onProtocolError).toHaveBeenCalledOnce();
    feed(GAN_V4_FIXTURE.solved);
    feed(GAN_V4_FIXTURE.history);
    expect(onState).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
    await connection.disconnect();
    await vi.advanceTimersByTimeAsync(30000);
    expect(onProtocolError).toHaveBeenCalledOnce();
  });

  it('requests quiet-stream state and recovers a dropped final turn without needing another move', async () => {
    vi.useFakeTimers();
    const fake = fakeTransport();
    const onMove = vi.fn();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(), onMove, onProtocolError: vi.fn(),
    });
    await connection.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });
    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 0x01, 0x23, 0x45));
    const feed = (plain: readonly number[]) => {
      const encrypted = cipher.encrypt(Uint8Array.from(plain));
      fake.notification()!(new DataView(encrypted.buffer as ArrayBuffer));
    };
    feed(GAN_V4_FIXTURE.seed);
    for (const move of GAN_V4_FIXTURE.moves.slice(0, 3)) feed(move);
    expect(onMove.mock.calls).toEqual([['R', 1000], ['R', 1250], ['R', 1500]]);
    await vi.advanceTimersByTimeAsync(650);
    expect([...cipher.decrypt(fake.writes[3])]).toEqual([...createGanV4FaceletsCommand()]);
    feed(GAN_V4_FIXTURE.solved);
    await Promise.resolve();
    expect(cipher.decrypt(fake.writes[4])[0]).toBe(0xd1);
    feed(GAN_V4_FIXTURE.history);
    // No later live timestamp exists: the tail is estimated at the state/history
    // request time (1500 + 650), rather than stamped when its reply arrives.
    expect(onMove.mock.calls).toEqual([['R', 1000], ['R', 1250], ['R', 1500], ['R', 2150, { delayed: true, estimatedTime: true }]]);
    // A late live frame or repeated history must never apply the physical last turn twice.
    feed(GAN_V4_FIXTURE.moves[3]);
    feed(GAN_V4_FIXTURE.history);
    expect(onMove).toHaveBeenCalledTimes(4);
    await connection.disconnect();
    const writesAtDisconnect = fake.writes.length;
    await vi.advanceTimersByTimeAsync(4000);
    expect(fake.writes).toHaveLength(writesAtDisconnect);
  });
  it('fails closed after consecutive invalid state frames and ignores late notifications', async () => {
    const fake = fakeTransport();
    const onProtocolError = vi.fn();
    const onMove = vi.fn();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(), onMove, onProtocolError,
    });
    await connection.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });
    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 0x01, 0x23, 0x45));
    const invalid = new Uint8Array(20); invalid[0] = 0xed;
    for (let index = 0; index < 6; index++) {
      const encrypted = cipher.encrypt(invalid);
      fake.notification()!(new DataView(encrypted.buffer as ArrayBuffer));
    }
    expect(onProtocolError).toHaveBeenCalledOnce();
    for (const plain of [GAN_V4_FIXTURE.seed, GAN_V4_FIXTURE.moves[0]]) {
      const encrypted = cipher.encrypt(Uint8Array.from(plain));
      fake.notification()!(new DataView(encrypted.buffer as ArrayBuffer));
    }
    expect(onMove).not.toHaveBeenCalled();
    await connection.disconnect();
  });
  it('reuses the shared GAN v4 cipher and sends the canonical handshake over the transport', async () => {
    const fake = fakeTransport();
    const callbacks = {
      onDisconnect: vi.fn(),
      onMove: vi.fn(),
      onProtocolError: vi.fn(),
    };
    const connection = new GanV4CubeConnection(fake.transport, callbacks);
    await connection.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });

    expect(fake.notification()).not.toBeNull();
    expect(fake.writes).toHaveLength(3);
    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 0x01, 0x23, 0x45));
    expect([...cipher.decrypt(fake.writes[0])]).toEqual([...createGanV4HardwareInfoCommand()]);
    expect([...cipher.decrypt(fake.writes[1])]).toEqual([...createGanV4FaceletsCommand()]);
    expect([...cipher.decrypt(fake.writes[2])]).toEqual([...createGanV4BatteryCommand()]);

    await connection.disconnect();
    expect(fake.transport.disconnect).toHaveBeenCalledWith('AB:CD:EF:01:23:45');
  });

  it('rejects a different GAN generation before opening GATT', async () => {
    const fake = fakeTransport();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(),
      onMove: vi.fn(),
      onProtocolError: vi.fn(),
    });
    await expect(connection.connect({
      id: 'AB:CD:EF:01:23:45',
      name: 'GAN356i',
    })).rejects.toThrow('unsupported GAN protocol');
    expect(fake.transport.connect).not.toHaveBeenCalled();
  });

  it.each([9, 20])('derives the cipher from a %i-byte iOS manufacturer payload', async length => {
    const fake = fakeTransport();
    const connection = new GanV4CubeConnection(fake.transport, {
      onDisconnect: vi.fn(),
      onMove: vi.fn(),
      onProtocolError: vi.fn(),
    });
    const payload = new Uint8Array(length);
    payload.set([0xa3, 0xb4, 0xc5, 0x45, 0x23, 0x01, 0xef, 0xcd, 0xab]);
    payload.fill(0x71, 9);

    await connection.connect({
      id: '93F18F53-A6E8-4A6A-91B4-836AB85BC247',
      manufacturerData: new Map([[0xa501, payload]]),
      name: 'GAN16ui',
    });

    const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 0x01, 0x23, 0x45));
    expect([...cipher.decrypt(fake.writes[0]!)]).toEqual([...createGanV4HardwareInfoCommand()]);
  });
});

it('writes GAN hardware reset, waits for state confirmation, and rejects disconnect while pending', async () => {
  const fake = fakeTransport();
  const onState = vi.fn();
  const cube = new GanV4CubeConnection(fake.transport, { onState, onMove: vi.fn(), onDisconnect: vi.fn(), onProtocolError: vi.fn() });
  await cube.connect({ id: 'AB:CD:EF:01:23:45', name: 'GAN16ui' });
  const cipher = createGanV4Cipher(Uint8Array.of(0xab, 0xcd, 0xef, 0x01, 0x23, 0x45));
  let confirmed = false;
  const reset = cube.resetDeviceState().then(() => { confirmed = true; });
  await vi.waitFor(() => expect(fake.writes.length).toBe(5));
  expect(cipher.decrypt(fake.writes[3])[0]).toBe(0xd2);
  expect(confirmed).toBe(false);
  const encrypted = cipher.encrypt(Uint8Array.from(GAN_V4_FIXTURE.solved));
  fake.notification()!(new DataView(encrypted.buffer as ArrayBuffer));
  await reset;
  expect(confirmed).toBe(true);
  const interrupted = expect(cube.resetDeviceState()).rejects.toThrow('disconnected');
  await cube.disconnect();
  await interrupted;
});
