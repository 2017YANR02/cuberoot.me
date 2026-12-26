import { crc16Modbus } from '@cuberoot/shared/timer/external/crc';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  MOYU32_NOTIFY_CHARACTERISTIC_UUID,
  MOYU32_SERVICE_UUID,
  MOYU32_WRITE_CHARACTERISTIC_UUID,
  createMoyu32Cipher,
} from '@cuberoot/shared/smart-cube/moyu32';
import {
  QIYI_CHARACTERISTIC_UUID,
  QIYI_SERVICE_UUID,
  QIYI_WRITE_CHARACTERISTIC_UUID,
  buildQiyiPacket,
  createQiyiCipher,
} from '@cuberoot/shared/smart-cube/qiyi';
import type {
  CharacteristicValueChange,
  MiniProgramBleApi,
} from '../src/lib/smart-cube/ble-api';
import { BleOperationAbortedError, claimBleResourceLease } from '../src/lib/smart-cube/ble-api';
import { connectMoyu32 } from '../src/lib/smart-cube/moyu32-ble';
import { connectQiyi } from '../src/lib/smart-cube/qiyi-ble';

type ValueListener = Parameters<MiniProgramBleApi['onBLECharacteristicValueChange']>[0];

afterEach(() => {
  vi.useRealTimers();
});

function toArrayBuffer(value: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(value.byteLength);
  copy.set(value);
  return copy.buffer;
}

function writeBits(frame: Uint8Array, offset: number, length: number, value: number): void {
  for (let index = 0; index < length; index++) {
    const bit = (value >>> (length - 1 - index)) & 1;
    const absolute = offset + index;
    frame[absolute >> 3] |= bit << (7 - (absolute & 7));
  }
}

function solvedMoyu32StateFrame(moveCount: number): Uint8Array {
  const frame = new Uint8Array(20);
  const alphabet = 'FBUDLR';
  const readOrder = [2, 5, 0, 3, 4, 1];
  frame[0] = 0xa3;
  frame[19] = moveCount & 0xff;
  for (let outputFace = 0; outputFace < 6; outputFace++) {
    const wireFace = readOrder[outputFace];
    const colour = alphabet.indexOf('URFDLB'[outputFace]);
    for (let sticker = 0; sticker < 8; sticker++) {
      writeBits(frame, 8 + wireFace * 24 + sticker * 3, 3, colour);
    }
  }
  return frame;
}

function qiyiStateFrame(
  timestamp: number,
  moveCode: number,
  futureMove?: { code: number; timestamp: number },
): Uint8Array {
  const content = new Array<number>(futureMove ? 39 : 34).fill(0);
  content[0] = 0x03;
  content[1] = (timestamp >>> 24) & 0xff;
  content[2] = (timestamp >>> 16) & 0xff;
  content[3] = (timestamp >>> 8) & 0xff;
  content[4] = timestamp & 0xff;
  const facelets = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB';
  for (let index = 0; index < facelets.length; index++) {
    content[5 + (index >> 1)] |= 'LRDUFB'.indexOf(facelets[index]) << ((index & 1) * 4);
  }
  content[32] = moveCode;
  content[33] = 80;
  if (futureMove) {
    content[34] = (futureMove.timestamp >>> 24) & 0xff;
    content[35] = (futureMove.timestamp >>> 16) & 0xff;
    content[36] = (futureMove.timestamp >>> 8) & 0xff;
    content[37] = futureMove.timestamp & 0xff;
    content[38] = futureMove.code;
  }
  return buildQiyiPacket(content);
}

function createApi(options: {
  characteristics?: Array<{
    properties?: { notify?: boolean; write?: boolean; writeNoResponse?: boolean };
    uuid: string;
  }>;
  notifyCharacteristicUuid: string;
  deviceId?: string;
  failWrites?: number;
  onWrite?(write: {
    characteristicId: string;
    value: Uint8Array;
    writeType?: 'write' | 'writeNoResponse';
  }, emit: (value: Uint8Array) => void): void;
  serviceUuid: string;
  writeCharacteristicUuid: string;
}) {
  let valueListener: ValueListener | undefined;
  const mtuRequests: number[] = [];
  let remainingWriteFailures = options.failWrites ?? 0;
  const emit = (value: Uint8Array): void => {
    const event: CharacteristicValueChange = {
      characteristicId: options.notifyCharacteristicUuid,
      deviceId: options.deviceId ?? 'ios-device-uuid',
      serviceId: options.serviceUuid,
      value: toArrayBuffer(value),
    };
    valueListener?.(event);
  };
  const api: MiniProgramBleApi = {
    openBluetoothAdapter(callbacks) { callbacks.success?.({}); },
    closeBluetoothAdapter(callbacks) { callbacks.success?.({}); },
    startBluetoothDevicesDiscovery(callbacks) { callbacks.success?.({}); },
    stopBluetoothDevicesDiscovery(callbacks) { callbacks.success?.({}); },
    onBluetoothDeviceFound() {},
    offBluetoothDeviceFound() {},
    createBLEConnection(callbacks) { callbacks.success?.({}); },
    closeBLEConnection(callbacks) { callbacks.success?.({}); },
    getBLEDeviceServices(callbacks) {
      callbacks.success?.({ services: [{ uuid: options.serviceUuid }] });
    },
    getBLEDeviceCharacteristics(callbacks) {
      callbacks.success?.({
        characteristics: options.characteristics ?? [
          { uuid: options.writeCharacteristicUuid, properties: { write: true } },
          { uuid: options.notifyCharacteristicUuid, properties: { notify: true } },
        ],
      });
    },
    notifyBLECharacteristicValueChange(callbacks) { callbacks.success?.({}); },
    onBLECharacteristicValueChange(listener) { valueListener = listener; },
    offBLECharacteristicValueChange(listener) {
      if (valueListener === listener) valueListener = undefined;
    },
    writeBLECharacteristicValue(callbacks) {
      if (remainingWriteFailures > 0) {
        remainingWriteFailures--;
        callbacks.fail?.({ errCode: 10008, errMsg: 'system error' });
        return;
      }
      options.onWrite?.({
        characteristicId: callbacks.characteristicId,
        value: new Uint8Array(callbacks.value),
        writeType: (callbacks as typeof callbacks & {
          writeType?: 'write' | 'writeNoResponse';
        }).writeType,
      }, emit);
      callbacks.success?.({});
    },
    setBLEMTU(callbacks) {
      mtuRequests.push(callbacks.mtu);
      callbacks.success?.({});
    },
  };
  return { api, emit, mtuRequests };
}

describe('encrypted smart-cube mini program transport', () => {
  it('calibrates MoYu32 only after its ACK, then preserves post-reset turns', async () => {
    const cipher = createMoyu32Cipher(Uint8Array.from([1, 2, 3, 4, 5, 6]));
    const states: string[] = []; const moves: string[] = []; let resets = 0;
    const rig = createApi({ serviceUuid: MOYU32_SERVICE_UUID,
      notifyCharacteristicUuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID,
      writeCharacteristicUuid: MOYU32_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const request = cipher.decrypt(write.value);
        if (request[0] === 0xa3) emit(cipher.encrypt(solvedMoyu32StateFrame(5)));
        if (request[0] === 0xa2) resets++;
      },
    });
    const cube = await connectMoyu32({ api: rig.api,
      device: { deviceId: 'ios-device-uuid', name: 'WCU_MY32_1234', advertisData: Uint8Array.from([0, 1, 6, 5, 4, 3, 2, 1]).buffer },
      onState: s => states.push(s), onMove: m => moves.push(m),
    });
    states.length = 0;
    let done = false; const reset = cube.resetDeviceState().then(() => { done = true; });
    await vi.waitFor(() => expect(resets).toBe(1)); expect(done).toBe(false);
    rig.emit(cipher.encrypt(solvedMoyu32StateFrame(10)));
    const move = new Uint8Array(20); move[0] = 0xa5;
    writeBits(move, 88, 8, 11); writeBits(move, 96, 5, 0);
    rig.emit(cipher.encrypt(move)); await reset;
    expect(states).toEqual(['UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB']);
    expect(moves).toEqual(['F']);
    const lost = expect(cube.resetDeviceState()).rejects.toThrow('disconnected');
    await cube.disconnect(); await lost;
  });

  it('enables MoYu32 gyroscope during initial handshake and disables it on disconnect', async () => {
    const cipher = createMoyu32Cipher(Uint8Array.from([1, 2, 3, 4, 5, 6]));
    const commands: number[][] = [];
    const rig = createApi({
      serviceUuid: MOYU32_SERVICE_UUID,
      notifyCharacteristicUuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID,
      writeCharacteristicUuid: MOYU32_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const request = cipher.decrypt(write.value);
        commands.push(Array.from(request.subarray(0, 3)));
        if (request[0] === 0xa3) emit(cipher.encrypt(solvedMoyu32StateFrame(0)));
      },
    });
    const cube = await connectMoyu32({
      api: rig.api,
      device: {
        deviceId: 'ios-device-uuid',
        name: 'WCU_MY32_1234',
        advertisData: Uint8Array.from([0, 1, 6, 5, 4, 3, 2, 1]).buffer,
      },
      onGyro: vi.fn(),
    });
    expect(commands).toContainEqual([0xac, 0x00, 0x01]);
    commands.length = 0;
    await cube.disconnect();
    expect(commands).toContainEqual([0xac, 0x00, 0x00]);
  });

  it('calibrates QiYi on a retained adapter and retains newer moves after SYNC', async () => {
    const cipher = createQiyiCipher(); let resets = 0; const moves: string[] = []; const states: string[] = [];
    const rig = createApi({ serviceUuid: QIYI_SERVICE_UUID,
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      writeCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      characteristics: [{ uuid: QIYI_CHARACTERISTIC_UUID, properties: { notify: true, write: true } }],
      onWrite(write, emit) {
        const request = cipher.decrypt(write.value);
        if (request[2] === 0) emit(cipher.encrypt(qiyiStateFrame(0, 0)));
        if (request[2] === 4) resets++;
      },
    });
    const open = vi.spyOn(rig.api, 'openBluetoothAdapter');
    const close = vi.spyOn(rig.api, 'closeBluetoothAdapter');
    const adapter = { api: rig.api, lease: claimBleResourceLease(rig.api), close: vi.fn(async () => {}) };
    const cube = await connectQiyi({ adapter, device: { deviceId: 'ios-device-uuid', name: 'QY-QYSC-2-A1B2' },
      onState: s => states.push(s), onMove: m => moves.push(m),
    });
    expect(open).not.toHaveBeenCalled();
    expect(close).not.toHaveBeenCalled();
    expect(adapter.lease.isCurrent()).toBe(true);
    states.length = 0;
    let done = false; const reset = cube.resetDeviceState().then(() => { done = true; });
    await vi.waitFor(() => expect(resets).toBe(1)); expect(done).toBe(false);
    const gyro = new Uint8Array(16); gyro.set([0xcc, 0x10]);
    new DataView(gyro.buffer).setInt16(12, 1000);
    const crc = crc16Modbus(gyro.subarray(0, 14)); gyro[14] = crc & 255; gyro[15] = crc >>> 8;
    for (let i = 0; i < 140; i++) rig.emit(cipher.encrypt(gyro));
    const raw = qiyiStateFrame(160, 0); const content = Array.from(raw.subarray(2, raw[1] - 2)); content[0] = 4;
    rig.emit(cipher.encrypt(buildQiyiPacket(content)));
    rig.emit(cipher.encrypt(qiyiStateFrame(320, 4)));
    await reset;
    expect(states[0]).toBe('UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB');
    expect(moves).toEqual(["R"]);
    const lost = expect(cube.resetDeviceState()).rejects.toThrow('disconnected');
    await cube.disconnect(); await lost;
    expect(close).toHaveBeenCalledOnce();
  });

  it.each(['failure', 'cancelled'] as const)('closes a retained QiYi adapter after %s', async (outcome) => {
    const { api } = createApi({
      serviceUuid: QIYI_SERVICE_UUID,
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      writeCharacteristicUuid: QIYI_WRITE_CHARACTERISTIC_UUID,
    });
    const open = vi.spyOn(api, 'openBluetoothAdapter');
    const close = vi.spyOn(api, 'closeBluetoothAdapter');
    const connect = vi.spyOn(api, 'createBLEConnection').mockImplementation(callbacks => {
      callbacks.fail?.({ errMsg: 'createBLEConnection:fail no device' });
    });
    const adapter = { api, lease: claimBleResourceLease(api), close: vi.fn(async () => {}) };
    const operation = connectQiyi({
      adapter, signal: { aborted: outcome === 'cancelled', onAbort: () => () => {} },
      device: { deviceId: 'ios-device-uuid', name: 'QY-QYSC-S-0BE5' },
    });
    if (outcome === 'failure') await expect(operation).rejects.toThrow('no device');
    else await expect(operation).rejects.toBeInstanceOf(BleOperationAbortedError);
    expect(open).not.toHaveBeenCalled();
    expect(connect).toHaveBeenCalledTimes(outcome === 'failure' ? 1 : 0);
    expect(close).toHaveBeenCalledOnce();
  });

  it('uses the advertised MoYu32 MAC so state seeds the move counter', async () => {
    const mac = Uint8Array.from([0xcf, 0x30, 0x16, 0x00, 0x12, 0x34]);
    const cipher = createMoyu32Cipher(mac);
    const rig = createApi({
      characteristics: [
        { uuid: MOYU32_WRITE_CHARACTERISTIC_UUID, properties: { writeNoResponse: true } },
        { uuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID, properties: { notify: true } },
      ],
      notifyCharacteristicUuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        if (write.writeType !== 'writeNoResponse') return;
        const request = cipher.decrypt(write.value);
        if (request[0] !== 0xa3) return;
        emit(cipher.encrypt(solvedMoyu32StateFrame(5)));
      },
      serviceUuid: MOYU32_SERVICE_UUID,
      writeCharacteristicUuid: MOYU32_WRITE_CHARACTERISTIC_UUID,
    });
    const moves: string[] = [];
    const connection = await connectMoyu32({
      api: rig.api,
      device: {
        advertisData: Uint8Array.from([0x00, 0x01, 0x34, 0x12, 0x00, 0x16, 0x30, 0xcf]).buffer,
        deviceId: 'ios-device-uuid',
        name: 'WCU_MY32_A1B2',
      },
      onMove: (move) => moves.push(move),
    });

    const move = new Uint8Array(20);
    move[0] = 0xa5;
    move[11] = 6;
    writeBits(move, 8, 16, 16);
    writeBits(move, 96, 5, 0);
    rig.emit(cipher.encrypt(move));

    expect(moves).toEqual(['F']);
    await connection.disconnect();
  });

  it('uses the Android deviceId as the MoYu32 protocol MAC', async () => {
    const mac = Uint8Array.from([0xcf, 0x30, 0x16, 0x01, 0x5c, 0x3a]);
    const cipher = createMoyu32Cipher(mac);
    const rig = createApi({
      characteristics: [
        { uuid: MOYU32_WRITE_CHARACTERISTIC_UUID, properties: { writeNoResponse: true } },
        { uuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID, properties: { notify: true } },
      ],
      deviceId: 'CF:30:16:01:5C:3A',
      notifyCharacteristicUuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const request = cipher.decrypt(write.value);
        if (request[0] === 0xa3) emit(cipher.encrypt(solvedMoyu32StateFrame(5)));
      },
      serviceUuid: MOYU32_SERVICE_UUID,
      writeCharacteristicUuid: MOYU32_WRITE_CHARACTERISTIC_UUID,
    });

    const connection = await connectMoyu32({
      api: rig.api,
      device: {
        deviceId: 'CF:30:16:01:5C:3A',
        name: 'WCU_MY32_5C3A',
      },
    });

    await connection.disconnect();
  });

  it('uses the advertised QiYi MAC in hello and requests an MTU for state frames', async () => {
    const cipher = createQiyiCipher();
    const advertisedMac = [0x34, 0x12, 0x00, 0x00, 0xa3, 0xcc];
    const rig = createApi({
      characteristics: [
        {
          uuid: QIYI_CHARACTERISTIC_UUID,
          properties: { notify: true, writeNoResponse: true },
        },
        { uuid: QIYI_WRITE_CHARACTERISTIC_UUID, properties: { write: true } },
      ],
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      serviceUuid: QIYI_SERVICE_UUID,
      writeCharacteristicUuid: QIYI_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        if (write.characteristicId !== QIYI_CHARACTERISTIC_UUID
          || write.writeType !== 'writeNoResponse') return;
        const hello = cipher.decrypt(write.value);
        if (!advertisedMac.every((part, index) => hello[13 + index] === part)) return;
        const content = new Array<number>(34).fill(0);
        content[0] = 0x03;
        content[4] = 160;
        content[32] = 10;
        content[33] = 80;
        emit(cipher.encrypt(buildQiyiPacket(content)));
      },
    });
    const moves: string[] = [];
    const connection = await connectQiyi({
      api: rig.api,
      device: {
        advertisData: Uint8Array.from([0x04, 0x05, ...advertisedMac]).buffer,
        deviceId: 'ios-device-uuid',
        name: 'QY-QYSC-2-A1B2',
      },
      onMove: (move) => moves.push(move),
    });

    expect(rig.mtuRequests).toEqual([64]);
    expect(moves).toEqual(['F']);
    await connection.disconnect();
  });

  it('uses the Android deviceId as the QiYi hello MAC', async () => {
    const cipher = createQiyiCipher();
    const expectedHelloMac = [0x3a, 0x5c, 0x01, 0x16, 0x30, 0xcf];
    const rig = createApi({
      characteristics: [{
        uuid: QIYI_CHARACTERISTIC_UUID,
        properties: { notify: true, writeNoResponse: true },
      }],
      deviceId: 'CF:30:16:01:5C:3A',
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      serviceUuid: QIYI_SERVICE_UUID,
      writeCharacteristicUuid: QIYI_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const hello = cipher.decrypt(write.value);
        if (!expectedHelloMac.every((part, index) => hello[13 + index] === part)) return;
        const content = new Array<number>(34).fill(0);
        content[0] = 0x02;
        content[33] = 80;
        emit(cipher.encrypt(buildQiyiPacket(content)));
      },
    });

    const connection = await connectQiyi({
      api: rig.api,
      device: {
        deviceId: 'CF:30:16:01:5C:3A',
        name: 'QY-QYSC-2-5C3A',
      },
    });

    await connection.disconnect();
  });

  it('applies current QiYi moves, then state, then future history without replaying it', async () => {
    const cipher = createQiyiCipher();
    const rig = createApi({
      characteristics: [{
        uuid: QIYI_CHARACTERISTIC_UUID,
        properties: { notify: true, writeNoResponse: true },
      }],
      deviceId: 'CF:30:16:01:5C:3A',
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      serviceUuid: QIYI_SERVICE_UUID,
      writeCharacteristicUuid: QIYI_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const hello = cipher.decrypt(write.value);
        if (hello[2] === 0x00) emit(cipher.encrypt(qiyiStateFrame(0, 0)));
      },
    });
    const events: string[] = [];
    const connection = await connectQiyi({
      api: rig.api,
      device: {
        deviceId: 'CF:30:16:01:5C:3A',
        name: 'QY-QYSC-2-5C3A',
      },
      onMove: (move, _timestamp, metadata) => {
        events.push(metadata?.futureHistory ? `future:${move}` : `move:${move}`);
      },
      onState: () => events.push('state'),
    });
    events.length = 0;

    rig.emit(cipher.encrypt(qiyiStateFrame(160, 10, { code: 4, timestamp: 320 })));
    expect(events).toEqual(['move:F', 'state', 'future:R']);

    rig.emit(cipher.encrypt(qiyiStateFrame(320, 4)));
    expect(events).toEqual(['move:F', 'state', 'future:R', 'state']);
    await connection.disconnect();
  });

  it('does not report a QiYi connection before the protocol answers', async () => {
    vi.useFakeTimers();
    let writes = 0;
    const rig = createApi({
      characteristics: [
        {
          uuid: QIYI_CHARACTERISTIC_UUID,
          properties: { notify: true, writeNoResponse: true },
        },
      ],
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      serviceUuid: QIYI_SERVICE_UUID,
      writeCharacteristicUuid: QIYI_WRITE_CHARACTERISTIC_UUID,
      onWrite() { writes++; },
    });
    const connection = connectQiyi({
      api: rig.api,
      device: {
        advertisData: Uint8Array.from([0x04, 0x05, 0x34, 0x12, 0x00, 0x00, 0xa3, 0xcc]).buffer,
        deviceId: 'ios-device-uuid',
        name: 'QY-QYSC-2-A1B2',
      },
    });
    const rejection = expect(connection).rejects.toThrow('智能魔方协议未响应');

    await vi.advanceTimersByTimeAsync(5_000);

    await rejection;
    expect(writes).toBe(2);
  });

  it('does not accept an invalid MoYu32 state frame as a completed handshake', async () => {
    vi.useFakeTimers();
    const mac = Uint8Array.from([0xcf, 0x30, 0x16, 0x00, 0x12, 0x34]);
    const cipher = createMoyu32Cipher(mac);
    const rig = createApi({
      characteristics: [
        { uuid: MOYU32_WRITE_CHARACTERISTIC_UUID, properties: { writeNoResponse: true } },
        { uuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID, properties: { notify: true } },
      ],
      notifyCharacteristicUuid: MOYU32_NOTIFY_CHARACTERISTIC_UUID,
      serviceUuid: MOYU32_SERVICE_UUID,
      writeCharacteristicUuid: MOYU32_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const request = cipher.decrypt(write.value);
        if (request[0] !== 0xa3) return;
        const invalidState = new Uint8Array(20);
        invalidState[0] = 0xa3;
        invalidState[1] = 0xff;
        emit(cipher.encrypt(invalidState));
      },
    });
    const connection = connectMoyu32({
      api: rig.api,
      requestMac: async () => null,
      device: {
        advertisData: Uint8Array.from([0x00, 0x01, 0x34, 0x12, 0x00, 0x16, 0x30, 0xcf]).buffer,
        deviceId: 'ios-device-uuid',
        name: 'WCU_MY32_A1B2',
      },
    });
    const rejection = expect(connection).rejects.toThrow('MAC unavailable or invalid');

    await vi.advanceTimersByTimeAsync(10_000);

    await rejection;
  });

  it('retries QiYi initialization after the Android post-notify write race', async () => {
    vi.useFakeTimers();
    const cipher = createQiyiCipher();
    const advertisedMac = [0x34, 0x12, 0x00, 0x00, 0xa3, 0xcc];
    const rig = createApi({
      characteristics: [{
        uuid: QIYI_CHARACTERISTIC_UUID,
        properties: { notify: true, writeNoResponse: true },
      }],
      failWrites: 1,
      notifyCharacteristicUuid: QIYI_CHARACTERISTIC_UUID,
      serviceUuid: QIYI_SERVICE_UUID,
      writeCharacteristicUuid: QIYI_WRITE_CHARACTERISTIC_UUID,
      onWrite(write, emit) {
        const hello = cipher.decrypt(write.value);
        if (!advertisedMac.every((part, index) => hello[13 + index] === part)) return;
        const content = new Array<number>(34).fill(0);
        content[0] = 0x02;
        content[33] = 80;
        emit(cipher.encrypt(buildQiyiPacket(content)));
      },
    });
    const connection = connectQiyi({
      api: rig.api,
      device: {
        advertisData: Uint8Array.from([0x04, 0x05, ...advertisedMac]).buffer,
        deviceId: 'ios-device-uuid',
        name: 'QY-QYSC-2-A1B2',
      },
    });

    await vi.advanceTimersByTimeAsync(1_500);
    const connected = await connection;

    await connected.disconnect();
  });
});
