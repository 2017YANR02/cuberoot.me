/**
 * Shared input normalization for the Space travel camera.
 *
 * Keyboard and pointer input already arrive as named directions in
 * `SpaceScene`. This adapter gives the same consumer a stable shape for a
 * browser Gamepad, including a calibrated dead zone and D-pad look buttons.
 * It deliberately has no DOM or scene dependency so a disconnected gamepad
 * is a harmless zero input and the mapping can be reused by another host.
 */

export type GamepadLikeButton = { pressed?: boolean; value?: number };

export type GamepadLike = {
  index?: number;
  connected?: boolean;
  axes?: readonly number[];
  buttons?: readonly GamepadLikeButton[];
};

export type NormalizedGamepadInput = {
  /** Left stick, where positive Y means forward. */
  moveX: number;
  moveY: number;
  /** Right stick or D-pad, where positive Y means look down. */
  lookX: number;
  lookY: number;
  run: boolean;
  /** One bit per face/shoulder/system button, left and right triggers stay analog. */
  buttons: number;
  /** RT and LT must each return to neutral after a stop or a mode change. */
  accelerator: number;
  brake: number;
  /** A single pedal requests a direction. Overlapping pedals request a stop. */
  pedal: number;
  connected: boolean;
  index?: number;
};

const DEAD_ZONE = 0.16;
const DIGITAL = 0.55;

/** Filter drift and apply the response curve for a single axis or trigger. */
export function normalizeGamepadAxis(value: number, deadZone = DEAD_ZONE) {
  if (!Number.isFinite(value)) return 0;
  const magnitude = Math.abs(value);
  if (magnitude <= deadZone) return 0;
  const scaled = Math.min(1, (magnitude - deadZone) / (1 - deadZone));
  // A small response curve makes precise walking possible without making the
  // stick feel unresponsive at the edge of its travel.
  return Math.sign(value) * scaled ** 1.35;
}

function normalizeStick(rawX = 0, rawY = 0): [number, number] {
  const x = normalizeGamepadAxis(rawX);
  const y = normalizeGamepadAxis(rawY);
  if ((!x && !y) || !Number.isFinite(rawX) || !Number.isFinite(rawY)) return [x, y];

  // At the diagonal rim each axis only reaches sqrt(1/2). Measure the
  // curved response against that direction's rim to retain full travel.
  const radius = Math.hypot(rawX, rawY);
  const limit = radius >= 1
    ? Math.hypot(x, y)
    : Math.hypot(normalizeGamepadAxis(rawX / radius), normalizeGamepadAxis(rawY / radius));
  return [x / limit, y / limit];
}

function pressed(button: GamepadLikeButton | undefined) {
  return !!button?.pressed || (Number.isFinite(button?.value) && (button?.value ?? 0) >= DIGITAL);
}

function connectedGamepad(gamepads: readonly (GamepadLike | null | undefined)[]) {
  return gamepads.find(gamepad => gamepad?.connected !== false && gamepad?.axes && gamepad?.buttons) ?? null;
}

/**
 * Read the first connected pad using the standard browser layout.
 *
 * Left stick controls WASD movement. Right stick controls camera look. The
 * D-pad supplements the right stick with digital look steps, while the left
 * shoulder button is the common run/boost binding. Returning zeroes when the
 * API is unavailable keeps this safe in SSR and browsers without gamepad
 * support.
 */
export function readGamepadInput(gamepads: readonly (GamepadLike | null | undefined)[]): NormalizedGamepadInput {
  const gamepad = connectedGamepad(gamepads);
  if (!gamepad) return {
    moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, buttons: 0,
    accelerator: 0, brake: 0, pedal: 0, connected: false,
  };
  const axes = gamepad.axes ?? [];
  const buttons = gamepad.buttons ?? [];
  const [moveX, moveY] = normalizeStick(axes[0], axes[1]);
  const [stickLookX, stickLookY] = normalizeStick(axes[2], axes[3]);
  const dpadX = Number(pressed(buttons[15])) - Number(pressed(buttons[14]));
  const dpadY = Number(pressed(buttons[13])) - Number(pressed(buttons[12]));
  const trigger = (index: number) => Math.max(0, normalizeGamepadAxis(buttons[index]?.value ?? Number(pressed(buttons[index])), .04));
  const accelerator = trigger(7), brake = trigger(6);
  let mask = 0;
  for (let i = 0; i < 10; i++) {
    if (i !== 6 && i !== 7 && pressed(buttons[i])) mask |= 1 << i;
  }
  return {
    moveX,
    // Browser Gamepad Y points down. Positive moveY is the forward direction
    // used by SpaceScene, so invert the left stick here once for every device.
    moveY: -moveY,
    lookX: dpadX || stickLookX,
    lookY: dpadY || stickLookY,
    run: pressed(buttons[4]),
    buttons: mask,
    accelerator,
    brake,
    pedal: accelerator && brake ? 0 : accelerator - brake,
    connected: true,
    index: gamepad.index,
  };
}

// The low ten bits match Gamepad buttons. Track each stick and the pedals
// separately so that a held steering input never locks a fresh camera move.
const MOVE = 1 << 10, LOOK = 1 << 11, ACCELERATOR = 1 << 7, BRAKE = 1 << 6;
const LIFT_AND_RUN = (1 << 0) | (1 << 1) | (1 << 4);

/** Suppress interrupted controls on this frame until each returns to neutral. */
export function suppressHeldGamepad(input: NormalizedGamepadInput, held: number | 'all') {
  const active = (input.moveX || input.moveY ? MOVE : 0) |
    (input.lookX || input.lookY ? LOOK : 0) | (input.accelerator ? ACCELERATOR : 0) |
    (input.brake ? BRAKE : 0) | (input.buttons & LIFT_AND_RUN);
  const pending = held === 'all' ? active : held & active;
  if (pending & MOVE) input.moveX = input.moveY = 0;
  if (pending & LOOK) input.lookX = input.lookY = 0;
  if (pending & ACCELERATOR) input.accelerator = 0;
  if (pending & BRAKE) input.brake = 0;
  // A fresh opposite pedal can stop the vehicle while the interrupted
  // pedal is held. It can drive only after the other pedal is released.
  if (pending & (ACCELERATOR | BRAKE)) input.pedal = 0;
  if (pending & (1 << 4)) input.run = false;
  input.buttons &= ~pending;
  return pending;
}

// Keep the shared key set API used by tours and keyboard-only clients. An
// analog stick takes over only an axis whose digital bindings are idle.
export class TravelKeys extends Set<string> {
  declare x?: number;
  declare y?: number;

  withPad(input:NormalizedGamepadInput, vehicle:boolean, flying:boolean) {
    if (!input.connected) return this;
    if (!this.has('left') && !this.has('right')) this.x = input.moveX;
    const overlap = input.pedal === 0 && (input.accelerator > 0 || input.brake > 0);
    if (vehicle && (overlap || input.brake > 0 && this.has('forward'))) {
      // Cars use the W+S interlock and vessels consume an explicit brake.
      // Neither can fall back to stick Y while the pedals overlap.
      this.y = 0;
      this.add('forward').add('back').add('brake');
    } else if (!this.has('forward') && !this.has('back')) {
      this.y = vehicle && input.pedal ? input.pedal : input.moveY;
    }
    if (this.x) this.add(this.x>0?'right':'left');
    if (this.y) this.add(this.y>0?'forward':'back');
    if (input.run) this.add('run');
    if (flying && !this.has('up') && !this.has('down')) {
      if (input.buttons & 1) this.add('up');
      if (input.buttons & 2) this.add('down');
    }
    return this;
  }
}

export function travelLateral(keys:ReadonlySet<string>) {
  return keys instanceof TravelKeys && keys.x!==undefined ? keys.x : Number(keys.has('right'))-Number(keys.has('left'));
}

export function travelForward(keys:ReadonlySet<string>) {
  return keys instanceof TravelKeys && keys.y!==undefined ? keys.y : Number(keys.has('forward'))-Number(keys.has('back'));
}

/** Read browser gamepads without making callers guard navigator in SSR. */
export function readConnectedGamepadInput(): NormalizedGamepadInput {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return readGamepadInput([]);
  }
  try {
    return readGamepadInput(navigator.getGamepads());
  } catch {
    // Some browsers throw while the device list is being refreshed.
    return readGamepadInput([]);
  }
}
