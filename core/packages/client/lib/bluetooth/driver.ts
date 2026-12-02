/**
 * CubeDriver — protocol abstraction for one brand of smart cube.
 *
 * A driver knows:
 *   - which BLE GATT service identifies its cubes,
 *   - how to recognize a device that belongs to it (by name / advertised
 *     services),
 *   - how to open notifications and decode each notification into one or more
 *     moves in WCA face notation (`R`, `R'`, `R2`, `U`, `U'`, ...).
 *
 * The hook in `index.ts` walks the registry to find a driver for the picked
 * device, then calls `start()` once GATT is connected.
 *
 * Web Bluetooth ambient typings:
 *   The TypeScript DOM lib does not include Web Bluetooth. We declare a
 *   minimal subset of the API we use here so consumers don't need extra
 *   `@types` packages. These declarations are intentionally narrow.
 */

import type { GyroSink, GyroQuaternion, GyroVelocity } from '@cuberoot/shared/smart-cube/gan-crypto';
import type { MacAdvSpec } from './mac';
import type { CubeBrand } from './types';

export type { GyroSink, GyroQuaternion, GyroVelocity };

/* ------------------------------------------------------------------ */
/*  Minimal Web Bluetooth ambient types                               */
/* ------------------------------------------------------------------ */

declare global {
  interface BluetoothRemoteGATTCharacteristic extends EventTarget {
    readonly uuid: string;
    readonly value?: DataView;
    readonly service: BluetoothRemoteGATTService;
    readonly properties?: {
      readonly notify?: boolean;
      readonly write?: boolean;
      readonly writeWithoutResponse?: boolean;
    };
    readValue(): Promise<DataView>;
    writeValue(value: BufferSource): Promise<void>;
    writeValueWithResponse?(value: BufferSource): Promise<void>;
    writeValueWithoutResponse?(value: BufferSource): Promise<void>;
    startNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
    stopNotifications(): Promise<BluetoothRemoteGATTCharacteristic>;
    addEventListener(
      type: 'characteristicvaluechanged',
      listener: (this: BluetoothRemoteGATTCharacteristic, ev: Event) => void,
    ): void;
    removeEventListener(
      type: 'characteristicvaluechanged',
      listener: (this: BluetoothRemoteGATTCharacteristic, ev: Event) => void,
    ): void;
  }

  interface BluetoothRemoteGATTService {
    readonly uuid: string;
    readonly device: BluetoothDevice;
    getCharacteristic(uuid: string | number): Promise<BluetoothRemoteGATTCharacteristic>;
    getCharacteristics(uuid?: string | number): Promise<BluetoothRemoteGATTCharacteristic[]>;
  }

  interface BluetoothRemoteGATTServer {
    readonly device: BluetoothDevice;
    readonly connected: boolean;
    connect(): Promise<BluetoothRemoteGATTServer>;
    disconnect(): void;
    getPrimaryService(uuid: string | number): Promise<BluetoothRemoteGATTService>;
    getPrimaryServices(uuid?: string | number): Promise<BluetoothRemoteGATTService[]>;
  }

  interface BluetoothManufacturerData {
    values?(): IterableIterator<DataView>;
    has(companyIdentifier: number): boolean;
    get(companyIdentifier: number): DataView | undefined;
  }

  interface BluetoothAdvertisingEvent extends Event {
    /** Map of company-identifier -> manufacturer-specific data. On the Bluefy
     * iOS browser this can instead arrive as a bare DataView. */
    readonly manufacturerData: BluetoothManufacturerData | DataView;
  }

  interface BluetoothDevice extends EventTarget {
    readonly id: string;
    readonly name?: string;
    readonly gatt?: BluetoothRemoteGATTServer;
    /** Experimental: stream BLE advertisement packets. Used to recover the
     * cube MAC from manufacturer data (GAN/MoYu/QiYi need it for key
     * derivation). Requires the device to have been requested with
     * `optionalManufacturerData`. */
    watchAdvertisements(options?: { signal?: AbortSignal }): Promise<void>;
    addEventListener(
      type: 'gattserverdisconnected',
      listener: (this: BluetoothDevice, ev: Event) => void,
    ): void;
    addEventListener(
      type: 'advertisementreceived',
      listener: (this: BluetoothDevice, ev: BluetoothAdvertisingEvent) => void,
    ): void;
    removeEventListener(
      type: 'gattserverdisconnected',
      listener: (this: BluetoothDevice, ev: Event) => void,
    ): void;
    removeEventListener(
      type: 'advertisementreceived',
      listener: (this: BluetoothDevice, ev: BluetoothAdvertisingEvent) => void,
    ): void;
  }

  interface BluetoothLEScanFilter {
    name?: string;
    namePrefix?: string;
    services?: (string | number)[];
  }

  interface RequestDeviceOptions {
    filters?: BluetoothLEScanFilter[];
    optionalServices?: (string | number)[];
    /** Company-identifier codes whose manufacturer data we want exposed in
     * advertisement events (Chrome strips it otherwise). */
    optionalManufacturerData?: number[];
    acceptAllDevices?: boolean;
  }

  interface Bluetooth extends EventTarget {
    requestDevice(options?: RequestDeviceOptions): Promise<BluetoothDevice>;
    getDevices?(): Promise<BluetoothDevice[]>;
    getAvailability?(): Promise<boolean>;
  }

  interface Navigator {
    readonly bluetooth?: Bluetooth;
  }
}

/**
 * Write one GATT command across both the legacy API used by csTimer/Bluefy and
 * the split modern APIs used by Chromium.
 *
 * Merely testing whether `writeValueWithResponse` exists is not enough: the
 * method lives on the prototype even when the characteristic only supports a
 * write without response. Bluefy also remains most compatible with the legacy
 * `writeValue`, which chooses the mode from the characteristic properties.
 */
export async function writeGattValue(
  characteristic: BluetoothRemoteGATTCharacteristic,
  value: BufferSource,
): Promise<void> {
  const attempts: Array<() => Promise<void>> = [];

  if (typeof characteristic.writeValue === 'function') {
    attempts.push(() => characteristic.writeValue(value));
  }

  const props = characteristic.properties;
  if (props?.write && typeof characteristic.writeValueWithResponse === 'function') {
    attempts.push(() => characteristic.writeValueWithResponse!(value));
  }
  if (props?.writeWithoutResponse
    && typeof characteristic.writeValueWithoutResponse === 'function') {
    attempts.push(() => characteristic.writeValueWithoutResponse!(value));
  }

  // Some Web Bluetooth bridges omit `properties`. Keep both explicit APIs as
  // fallbacks, after the csTimer-compatible legacy path.
  if (!props) {
    if (typeof characteristic.writeValueWithResponse === 'function') {
      attempts.push(() => characteristic.writeValueWithResponse!(value));
    }
    if (typeof characteristic.writeValueWithoutResponse === 'function') {
      attempts.push(() => characteristic.writeValueWithoutResponse!(value));
    }
  }

  let lastError: unknown = new Error('Characteristic is not writable');
  for (const attempt of attempts) {
    try {
      await attempt();
      return;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/* ------------------------------------------------------------------ */
/*  Driver contract                                                   */
/* ------------------------------------------------------------------ */

/**
 * One move on its way to the host, with the cube's own clock reading if the
 * frame carried one.
 *
 * `ts` is milliseconds on the CUBE's clock, not ours — whatever epoch the
 * firmware counts from. `move_clock.ts` anchors it to local time; the only
 * property that has to hold is that differences between two `ts` values are the
 * real interval between those two turns. Leave it undefined rather than
 * substituting an arrival time: the host can tell "we don't know when" apart
 * from "we know, and it was then", and every per-move metric depends on that
 * distinction.
 */
export interface TimedMove {
  mv: string;
  ts?: number;
}

export interface CubeMoveMetadata {
  /** Ahead of the accompanying QiYi snapshot; do not count toward scramble arming. */
  futureHistory?: boolean;
  /** Timestamp reconstructed from history rather than supplied by the device. */
  estimatedTime?: boolean;
}

export interface CubeDriverStartResult {
  /** Calibrate the physical device state and await its solved-state reply. */
  resetDeviceState?: () => Promise<void>;
  /** Read the most recent battery level (0..100) or null if unavailable. */
  battery: () => Promise<number | null>;
  /** Tear down notification subscriptions; safe to call multiple times. */
  cleanup: () => void;
  /**
   * Turn the cube's orientation stream on/off at runtime, for the brands
   * whose firmware gates it behind a command (MoYu32's 0xAC). Absent when
   * the brand has no such switch — GAN and GoCube push orientation frames
   * unconditionally, so there is nothing to toggle.
   */
  setGyro?: (enabled: boolean) => Promise<void>;
}

export interface CubeDriverContext {
  /** Candidate-aware drivers verify addresses before exposing a connected session. */
  macHints?: (string | null | undefined)[];
  requestMac?: (wrongKey?: boolean) => Promise<string | null>;
  onVerifiedMac?: (mac: string) => void;
  onRejectedMac?: (mac: string) => void;
  isCurrent?: () => boolean;
  /** A validated battery notification; may arrive during or after start(). */
  onBattery?: (level: number) => void;
  /**
   * Resolved cube MAC as "XX:XX:XX:XX:XX:XX" (upper-case, colon-separated), or
   * null if it could not be determined. GAN / MoYu / QiYi drivers derive their
   * per-cube AES key from this; the hook resolves it (BLE advertisement →
   * saved → device-name → manual prompt) before calling start().
   */
  mac?: string | null;
  /**
   * Called by a MAC-keyed driver when it has decoded sustained garbage,
   * meaning the supplied MAC is wrong. The hook forgets the bad MAC and
   * re-prompts the user (cstimer's keyCheck → reqMacAddr behaviour).
   */
  onKeyError?: () => void;
  /**
   * Called when the cube reports its OWN state as a 54-character facelet
   * string (`URFDLB` face order). Only the brands whose protocol carries a
   * state snapshot fire this — GAN v3/v4 at connect and on request.
   *
   * This is the only authoritative reading of a smart cube there is; the
   * move-stream model is dead reckoning on top of it. A host that ignores it
   * has to assume the cube starts solved, which is wrong whenever it doesn't
   * (mid-scramble reconnect, pairing a cube that is already turned).
   *
   * Drivers must only call this with a state that passed a solvability check
   * — a wrong AES key decodes to garbage that would otherwise be adopted.
   */
  onState?: (facelets: string) => void;
  /**
   * Called for every orientation sample a gyro-capable driver decodes.
   * Optional on purpose: passing it is what asks a brand with a firmware
   * gyro switch (MoYu32) to turn its stream on, and drivers that can't
   * decode orientation simply never call it.
   *
   * The quaternion is scalar-first `{w,x,y,z}` in the cube's own sensor
   * frame — raw, uncalibrated, un-remapped. `./orientation.ts` owns
   * calibration, the per-brand axis basis and smoothing; a driver must not
   * pre-massage the sample.
   */
  onGyro?: GyroSink;
  /** Override the handshake's gyro switch when the connection manages it after start. */
  enableGyroOnStart?: boolean;
}

/**
 * Standard Battery Service, written out in full.
 *
 * The spec lets you pass the 16-bit alias as a number (`0x180f`) and Chrome
 * expands it for you, but that shorthand is what broke iOS Bluefy: it bridges
 * Web Bluetooth to native code, and a number where it wants a UUID string made
 * `requestDevice()` reject the whole call with an opaque `2` — no chooser, no
 * device list, nothing to act on. cstimer, which works there, passes full
 * 128-bit strings and nothing else.
 *
 * So: never a bare number, and never `String(0x180f)` either — that yields the
 * decimal "6159", which every implementation rejects. Full form or nothing.
 */
export const BATTERY_SERVICE = '0000180f-0000-1000-8000-00805f9b34fb';

export interface CubeDriver {
  brand: CubeBrand;
  /** Primary GATT service UUID this driver advertises with. */
  service: string;
  /**
   * Device-name prefixes this brand's cubes advertise, and the ONLY thing that
   * decides who reaches the chooser — see `pickerOptions` in ./index for why we
   * don't filter cubes by service UUID.
   *
   * Every prefix here must be accepted by this driver's own {@link matches}: a
   * device we let into the chooser and then refuse to drive is worse than one we
   * never showed. `tests/bluetooth_picker_options.test.ts` checks both halves —
   * that the picker offers every prefix, and that every prefix has a driver.
   *
   * Case-sensitive, and matched against the whole advertised name from the
   * start. `matches` may be broader (it runs after the user has picked, on a
   * name we can read in full); this list may not.
   */
  namePrefixes: readonly string[];
  /**
   * Extra services the picker needs access to (battery, device-info, etc.).
   * Full 128-bit lowercase UUID strings only — see {@link BATTERY_SERVICE} for
   * why the numeric 16-bit alias is banned here. `tests/bluetooth_uuid_shape.test.ts`
   * enforces it.
   */
  optionalServices?: string[];
  /**
   * True when this driver derives its AES key from the cube MAC (GAN family).
   * The hook will resolve a MAC (and prompt the user if needed) before start().
   */
  needsMac?: boolean;
  /**
   * How this brand's cubes advertise their MAC: which Company Identifier
   * Codes to ask Chrome for, and how the manufacturer payload is laid out.
   * The hook unions every driver's `cics` into `optionalManufacturerData`
   * (Chrome strips manufacturer data for any CIC you didn't ask for) and
   * tries every layout against the first advertisement it sees.
   */
  macAdv?: MacAdvSpec;
  /**
   * Name-derived address hint. MoYu32 uses this only to identify reconnectable
   * devices; its actual connection verifies the shared finite candidate list.
   * Other brands may use the hint before their manual prompt.
   */
  defaultMac?(device: BluetoothDevice): string | null;
  /**
   * True when this driver can decode an orientation quaternion off the wire.
   * Surfaced as `status.hasGyro` so the UI can offer a live-cube view only
   * for cubes that will actually feed it. Declaring it does NOT mean the
   * physical cube has a working gyro — GAN's gen2 hardware-info event has a
   * "gyro enabled" bit we don't act on, and a cube can simply be an older
   * non-gyro batch.
   */
  hasGyro?: boolean;
  /** Returns true if `device` looks like one of this driver's cubes. */
  matches(device: BluetoothDevice): boolean;
  /**
   * Connect to characteristics on an already-opened GATT server, subscribe to
   * notifications, and call `onMove` for every detected move (face notation).
   * `ctx` carries the resolved MAC for MAC-keyed drivers.
   *
   * `deviceTs` is the cube's OWN clock reading for that move, in milliseconds,
   * for the protocols that carry one: GAN v3/v4 (a 32-bit ms counter in the
   * move frame), QiYi (a 1.6-ticks-per-ms counter, one per move INCLUDING
   * history replays) and MoYu32 (accumulated inter-move deltas). Pass it
   * whenever the frame has it and omit it otherwise — GAN's history replies
   * report the turn but not when it happened, and a made-up number there is
   * worse than none. The host reconciles it against the local clock; see
   * `move_clock.ts` for why notification arrival time is not a substitute.
   */
  start(
    server: BluetoothRemoteGATTServer,
    onMove: (move: string, deviceTs?: number, metadata?: CubeMoveMetadata) => void,
    ctx?: CubeDriverContext,
  ): Promise<CubeDriverStartResult>;
}
