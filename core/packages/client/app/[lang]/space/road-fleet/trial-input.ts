import {
  readGamepadInput, suppressHeldGamepad, TravelKeys, travelForward, travelLateral, type NormalizedGamepadInput,
} from '../space-input-controller';
import { travelKeys } from '../space-travel-settings';

export type TrialCommand = 'pause' | 'view' | 'reset' | 'limiter';

/** Keep the same analog axes, pedal interlock and button layout as city driving. */
export class TrialInput {
  readonly physical = new Set<string>();
  readonly virtual = new Set<string>();
  private pad = readGamepadInput([]);
  private buttons: number | null = 0;
  private interrupted = 0;

  clear(pad: NormalizedGamepadInput) {
    this.physical.clear();
    this.virtual.clear();
    // Take a new baseline, including controls pressed while away from the window.
    this.sample(pad, true);
  }

  sample(pad: NormalizedGamepadInput, paused: boolean): TrialCommand | undefined {
    if (this.pad.connected && (!pad.connected || this.pad.index !== pad.index)) this.buttons = null;
    this.pad = pad;
    if (!pad.connected) return;
    const reconnect = this.buttons === null;
    const pressed = pad.buttons & ~(this.buttons ?? pad.buttons);
    this.buttons = pad.buttons;
    this.interrupted = suppressHeldGamepad(pad, paused || reconnect ? 'all' : this.interrupted);
    if (pressed & (1 << 9)) return 'pause';
    if (paused) return;
    if (pressed & (1 << 3)) return 'view';
    if (pressed & (1 << 8)) return 'reset';
    if (pressed & 1) return 'limiter';
  }

  private get padBrake() {
    return !!(this.pad.buttons & (1 << 1));
  }

  get changing() {
    const { moveX, moveY, lookX, lookY, accelerator, brake } = this.pad;
    return !!(this.physical.size || this.virtual.size || moveX || moveY || lookX || lookY || accelerator || brake || this.padBrake);
  }

  read() {
    const keys = new TravelKeys();
    for (const [code, direction] of travelKeys) {
      if (this.physical.has(code) || this.virtual.has(code)) keys.add(direction);
    }
    keys.withPad(this.pad, true, false);
    const left = keys.has('look-left'), right = keys.has('look-right');
    const up = keys.has('look-up'), down = keys.has('look-down');
    return {
      dx: left || right ? Number(left) - Number(right) : -this.pad.lookX,
      dy: up || down ? Number(up) - Number(down) : -this.pad.lookY,
      throttle: travelForward(keys),
      steering: -travelLateral(keys),
      brake: Number(this.padBrake || this.physical.has('Space') || this.virtual.has('Space') ||
        keys.has('brake') || (keys.has('forward') && keys.has('back'))),
    };
  }
}
