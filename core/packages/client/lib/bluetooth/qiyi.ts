import {
  createQiyiAckCommand,
  createQiyiCipher,
  createQiyiHelloCommand,
  createQiyiResetCommand,
  decodeQiyiNotification,
  matchesQiyiName,
  QIYI_CHARACTERISTIC_UUID,
  QIYI_OP_HELLO,
  QIYI_OP_STATE,
  QIYI_OP_SYNC,
  QIYI_SERVICE_UUID,
  QIYI_SOLVED_STATE,
  qiyiDefaultMac,
  type QiyiNotification,
} from '@cuberoot/shared/smart-cube/qiyi';
import { cubieStateFromFacelets } from '@cuberoot/shared/smart-cube/cubie';
import {
  writeGattValue,
  type CubeDriver,
  type CubeDriverContext,
  type CubeDriverStartResult,
} from './driver';
import type { CubeBrand } from './types';
import { createDeviceStateReset } from '@cuberoot/shared/smart-cube/device-reset';
import { QIYI_MAC_ADV, macStringToBytes, normalizeMac } from './mac';

export { qiyiDefaultMac };

const HELLO_TIMEOUT_MS = 2_000;
type CubeHello = QiyiNotification & { timestamp: number };

function qiyiMacCandidates(name: string | undefined): string[] {
  const usual = qiyiDefaultMac(name);
  if (!usual) return [];
  // Both address prefixes occur in the QYSC family. The name exposes only
  // the final two bytes, so every candidate still needs a cube hello reply.
  return /^QY-QYSC-S-/i.test(name?.trim() ?? '')
    ? [usual, usual.replace(/^CC:A3:00:00:/, 'CC:A3:00:01:')]
    : [usual];
}

export const qiyiDriver: CubeDriver = {
  brand: 'qiyi' satisfies CubeBrand,
  service: QIYI_SERVICE_UUID,
  namePrefixes: ['QY-QYSC', 'XMD-TornadoV4-i'],
  optionalServices: [],
  needsMac: true,
  macAdv: QIYI_MAC_ADV,
  // Gyro capability is detected from valid samples, not the shared QiYi name.

  matches(device: BluetoothDevice): boolean {
    const n = (device.name ?? '').trim();
    return matchesQiyiName(n);
  },

  defaultMac(device: BluetoothDevice): string | null {
    return qiyiDefaultMac(device.name);
  },

  async start(server, onMove, ctx?: CubeDriverContext): Promise<CubeDriverStartResult> {
    const service = await server.getPrimaryService(QIYI_SERVICE_UUID);
    const cubeChar = await service.getCharacteristic(QIYI_CHARACTERISTIC_UUID);

    const cipher = createQiyiCipher();
    const decState: { lastTs: number; battery: number | null } = { lastTs: 0, battery: null };
    let resetting = false;
    let confirmedState: { facelets: string; timestamp: number } | null = null;
    let pendingStates: Uint8Array[] = [];
    let calibration: ReturnType<typeof createDeviceStateReset> | null = null;
    let writeTail: Promise<void> = Promise.resolve();
    let receiveHello: ((frame: CubeHello) => void) | undefined;
    let ready = false;
    let cleaned = false;
    const isCurrent = () => !cleaned && server.connected && (ctx?.isCurrent?.() ?? true);
    const checkCurrent = () => {
      if (!isCurrent()) throw new Error('Smart cube connection closed');
    };

    /** Send a host->cube ECB packet on the cube characteristic. */
    const send = (packet: Uint8Array, beginConfirmation?: () => boolean): Promise<void> => {
      const enc = cipher.encrypt(packet);
      // Allocate a fresh ArrayBuffer to satisfy strict TS BufferSource typing.
      const ab = new ArrayBuffer(enc.length);
      new Uint8Array(ab).set(enc);
      const task = writeTail.then(() => {
        checkCurrent();
        if (beginConfirmation && !beginConfirmation()) return;
        return writeGattValue(cubeChar, ab);
      });
      writeTail = task.catch(() => {});
      return task;
    };

    const tryHello = async (mac: string): Promise<CubeHello | null> => {
      let receive!: (frame: CubeHello) => void;
      const reply = new Promise<CubeHello>(resolve => { receive = resolve; });
      let timer!: ReturnType<typeof setTimeout>;
      const deadline = new Promise<null>(resolve => {
        timer = setTimeout(() => resolve(null), HELLO_TIMEOUT_MS);
      });
      let written = false;
      const write = send(createQiyiHelloCommand(macStringToBytes(mac)), () => {
        receiveHello = receive;
        return true;
      });
      try {
        const exchange = write.then(() => {
          written = true;
          return reply;
        });
        const frame = await Promise.race([exchange, deadline]);
        checkCurrent();
        if (!written) throw new Error('QiYi handshake write timed out');
        return frame;
      } finally {
        clearTimeout(timer);
        receiveHello = undefined;
      }
    };

    const applyState = (parsed: QiyiNotification) => {
      decState.lastTs = parsed.latestTimestamp ?? decState.lastTs;
      if (parsed.battery !== null) decState.battery = parsed.battery;
      // Moves first, state second. The host fires "the cube is solved" off the
      // move that solved it; handing it the finished state first would make
      // that edge look like it had already happened and swallow the auto-stop.
      for (const mv of parsed.moves) onMove(mv.mv, mv.ts);
      if (parsed.state) ctx?.onState?.(parsed.state);
      for (const mv of parsed.futureMoves) onMove(mv.mv, mv.ts, { futureHistory: true });
    };

    const onChar = (ev: Event): void => {
      if (!isCurrent()) return;
      const target = ev.target as BluetoothRemoteGATTCharacteristic;
      const dv = target.value;
      if (!dv || dv.byteLength === 0 || (dv.byteLength % 16) !== 0) return;
      const ct = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
      const pt = cipher.decrypt(ct);
      const notification = decodeQiyiNotification(pt, decState.lastTs);
      if (notification.gyro) {
        ctx?.onGyro?.(notification.gyro);
        return;
      }
      if (!ready) {
        if (receiveHello && notification.opcode === QIYI_OP_HELLO
          && notification.timestamp !== null && notification.state && cubieStateFromFacelets(notification.state)) {
          receiveHello({ ...notification, timestamp: notification.timestamp });
        }
        return;
      }
      if (notification.opcode === QIYI_OP_SYNC) {
        if (calibration?.waiting && notification.state === QIYI_SOLVED_STATE) {
          confirmedState = {
            facelets: notification.state,
            timestamp: notification.timestamp ?? decState.lastTs,
          };
          calibration.observe(notification.state);
        }
        return;
      }
      if (notification.opcode === null) return;

      if ((notification.opcode === QIYI_OP_HELLO || notification.opcode === QIYI_OP_STATE)
        && notification.timestamp !== null) {
        void send(createQiyiAckCommand(notification.opcode, notification.timestamp)).catch(() => {});
      }

      if (resetting) {
        if (pendingStates.length >= 128) calibration?.cancel(new Error('Too many states during calibration'));
        else pendingStates.push(pt.slice());
        return;
      }
      applyState(notification);
    };

    const findHello = async (): Promise<{ mac: string; frame: CubeHello }> => {
      const candidates = new Set([ctx?.mac, ...(ctx?.macHints ?? []), ...qiyiMacCandidates(server.device.name)]
        .map(normalizeMac).filter((mac): mac is string => mac !== null));
      for (const mac of candidates) {
        const frame = await tryHello(mac);
        if (frame) return { mac, frame };
      }
      checkCurrent();
      const manual = normalizeMac(await ctx?.requestMac?.(candidates.size > 0));
      checkCurrent();
      if (manual) {
        const frame = await tryHello(manual);
        if (frame) return { mac: manual, frame };
      }
      throw new Error('QiYi cube did not confirm the Bluetooth handshake');
    };

    cubeChar.addEventListener('characteristicvaluechanged', onChar);
    try {
      await cubeChar.startNotifications();
      const { mac, frame } = await findHello();
      ready = true;
      const acknowledgement = send(createQiyiAckCommand(QIYI_OP_HELLO, frame.timestamp));
      applyState(frame);
      await acknowledgement;
      checkCurrent();
      ctx?.onVerifiedMac?.(mac);
    } catch (error) {
      cleaned = true;
      cubeChar.removeEventListener('characteristicvaluechanged', onChar);
      try { await cubeChar.stopNotifications(); } catch { /* Best-effort rollback. */ }
      throw error;
    }

    const resetPacket = createQiyiResetCommand();
    calibration = createDeviceStateReset({
      automaticReply: true,
      sendReset: begin => send(resetPacket, begin),
      prepareSnapshot() {},
      requestSnapshot: async () => {},
    });
    const resetDeviceState = async () => {
      if (resetting) throw new Error('Device calibration already in progress');
      resetting = true;
      confirmedState = null;
      pendingStates = [];
      try {
        await calibration!.run();
        const snapshot = confirmedState as { facelets: string; timestamp: number } | null;
        if (!snapshot) throw new Error('Missing confirmed cube state');
        decState.lastTs = snapshot.timestamp;
        ctx?.onState?.(snapshot.facelets);
      } finally {
        resetting = false;
        if (!cleaned) {
          for (const msg of pendingStates) {
            applyState(decodeQiyiNotification(msg, decState.lastTs));
          }
        }
        pendingStates = [];
      }
    };

    const cleanup = (): void => {
      if (cleaned) return;
      cleaned = true;
      calibration?.dispose();
      cubeChar.removeEventListener('characteristicvaluechanged', onChar);
      void cubeChar.stopNotifications().catch(() => {});
    };

    const battery = async (): Promise<number | null> => decState.battery;

    return { battery, cleanup, resetDeviceState };
  },
};
