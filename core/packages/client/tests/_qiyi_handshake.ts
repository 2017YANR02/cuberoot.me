import { vi } from 'vitest';
import {
  buildQiyiPacket, createQiyiCipher, createQiyiHelloCommand, QIYI_SOLVED_STATE,
} from '@cuberoot/shared/smart-cube/qiyi';
import { macStringToBytes } from '@cuberoot/shared/timer/external/mac';
import { qiyiFrameBody, QIYI_CHAR, QIYI_SERVICE } from './_bt_frame_fixtures';
import type { FakeCharacteristic } from './_fake_gatt';

export function qiyiReply(opcode: number, ts = 0, facelet = QIYI_SOLVED_STATE, curMove = 0): Uint8Array {
  const body = qiyiFrameBody({ opcode, ts, facelet, curMove, len: 38 });
  return createQiyiCipher().encrypt(buildQiyiPacket(body.slice(2)));
}

export function replyQiyiHello(
  writer: FakeCharacteristic,
  mac: string,
  reply: ArrayLike<number> = qiyiReply(2),
) {
  const cipher = createQiyiCipher();
  const expected = cipher.encrypt(createQiyiHelloCommand(macStringToBytes(mac)));
  const original = writer.writeValue.bind(writer);
  return vi.spyOn(writer, 'writeValue').mockImplementation(async value => {
    await original(value);
    const bytes = value instanceof ArrayBuffer
      ? new Uint8Array(value)
      : new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    if (bytes.length === expected.length && bytes.every((byte, index) => byte === expected[index])) {
      writer.emit(reply);
    }
  });
}

export { QIYI_CHAR, QIYI_SERVICE };
