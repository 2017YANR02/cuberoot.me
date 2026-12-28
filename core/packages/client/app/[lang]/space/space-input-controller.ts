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
  connected: boolean;
};

const DEAD_ZONE = 0.16;
const DIGITAL = 0.55;

/** Apply a circular-stick dead zone while retaining the usable analog range. */
export function normalizeGamepadAxis(value: number, deadZone = DEAD_ZONE) {
  if (!Number.isFinite(value)) return 0;
  const magnitude = Math.abs(value);
  if (magnitude <= deadZone) return 0;
  const scaled = Math.min(1, (magnitude - deadZone) / (1 - deadZone));
  // A small response curve makes precise walking possible without making the
  // stick feel unresponsive at the edge of its travel.
  return Math.sign(value) * scaled ** 1.35;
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
  if (!gamepad) return { moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, connected: false };
  const axes = gamepad.axes ?? [];
  const buttons = gamepad.buttons ?? [];
  const axis = (index: number) => normalizeGamepadAxis(axes[index] ?? 0);
  const dpadX = Number(pressed(buttons[15])) - Number(pressed(buttons[14]));
  const dpadY = Number(pressed(buttons[13])) - Number(pressed(buttons[12]));
  const stickLookX = axis(2);
  const stickLookY = axis(3);
  return {
    moveX: axis(0),
    // Browser Gamepad Y points down. Positive moveY is the forward direction
    // used by SpaceScene, so invert the left stick here once for every device.
    moveY: -axis(1),
    lookX: stickLookX || dpadX,
    lookY: stickLookY || dpadY,
    run: pressed(buttons[4]),
    connected: true,
  };
}

/** Read browser gamepads without making callers guard navigator in SSR. */
export function readConnectedGamepadInput(): NormalizedGamepadInput {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return { moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, connected: false };
  }
  try {
    return readGamepadInput(navigator.getGamepads());
  } catch {
    // Some browsers throw while the device list is being refreshed.
    return { moveX: 0, moveY: 0, lookX: 0, lookY: 0, run: false, connected: false };
  }
}
