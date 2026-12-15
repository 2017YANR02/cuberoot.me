import type { MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import tweener, { type Tween } from './engine/tweener';

export type Dial = 'travel' | 'tension';
type Pose = Pick<MaglevSettings, Dial>;

// Keep angles unwrapped. The inner scale repeats three times per revolution,
// so a click from 6 to 1 is still a single 20° turn.
function target(from: number, value: number, period: number) {
  const delta = (value - from) % period;
  return from + (Math.abs(delta) > period / 2 ? delta - Math.sign(delta) * period : delta);
}

/** One motion drives the SVG and all six centres. Only integer detents
 * go to the URL, turn physics and audio settings. */
export class MaglevDials {
  readonly aolong: boolean;
  readonly detents: Readonly<Pose>;
  /** Signed degrees per click as seen from outside the centre. */
  readonly degrees: Readonly<Pose>;
  private readonly goal: Pose;
  private readonly pose: Pose;
  private readonly tweens: Partial<Record<Dial, Tween>> = {};
  private held?: Dial;
  private view?: (pose: Pose) => void;
  private model?: (pose: Pose) => void;

  constructor({ travel, tension, model }: Pick<MaglevSettings, Dial | 'model'>) {
    this.aolong = model === 'aolong-v6';
    this.detents = this.aolong ? { travel: 8, tension: 8 } : { travel: 6, tension: 12 };
    this.degrees = this.aolong ? { travel: 22.5, tension: -22.5 } : { travel: 20, tension: 30 };
    this.pose = { travel, tension };
    this.goal = { ...this.pose };
  }

  bind(layer: 'view' | 'model', draw: (pose: Pose) => void) {
    this[layer] = draw;
    // configure() has already placed a stationary model at its detent.
    if (layer === 'view' || this.held || this.tweens.travel || this.tweens.tension) draw(this.pose);
    return () => { this[layer] = undefined; };
  }

  private paint() {
    this.view?.(this.pose);
    this.model?.(this.pose);
  }

  private stop(key: Dial) {
    const tween = this.tweens[key];
    if (tween) tweener.cancel(tween);
    delete this.tweens[key];
  }

  private settle(key: Dial) {
    this.stop(key);
    const start = this.pose[key], end = this.goal[key], delta = end - start;
    if (Math.abs(delta) < .001 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.pose[key] = end;
      this.paint();
      return;
    }
    const ticks = 12 + Math.min(12, 3 * Math.abs(delta));
    this.tweens[key] = tweener.tween(0, 1, ticks, t => {
      // A short overrun of at most one degree before the catch seats.
      const u = 1 - t;
      const eased = t * t * (1 + 2 * u + .73 * u / Math.max(1, Math.abs(delta)));
      this.pose[key] = t === 1 ? end : start + delta * eased;
      this.paint();
      if (t === 1) delete this.tweens[key];
      return t === 1;
    }, 'linear');
  }

  sync(settings: Partial<Pose>, fromControls = false) {
    for (const key of ['travel', 'tension'] as const) {
      const value = settings[key];
      // During a URL flush the router can briefly render the previous
      // detent. Only a fresh gesture may interrupt an in-flight turn.
      if (value == null || key === this.held || (!fromControls && this.tweens[key])) continue;
      if (this.value(key) === value) continue;
      const count = this.detents[key];
      // Each AoLong ratchet advances in only one direction. When a slider
      // interrupts a turn, advance from the visible position, not a queued lap.
      this.goal[key] = this.aolong
        ? value + count * Math.ceil((this.pose[key] - value - .05) / count)
        : target(this.goal[key], value, count);
      this.settle(key);
    }
  }

  position(key: Dial) { return this.pose[key]; }

  value(key: Dial) {
    const count = this.detents[key];
    return 1 + ((this.goal[key] - 1) % count + count) % count;
  }

  next(key: Dial) {
    this.goal[key]++;
    this.settle(key);
    return this.value(key);
  }

  follow(key: Dial, position: number) {
    this.stop(key);
    this.held = key;
    this.pose[key] = position;
    this.paint();
    // Keep the absolute turn number even if a pointer event skips a
    // complete set of marks or arrives before the last React update.
    const detent = Math.round(position);
    if (detent === this.goal[key]) return;
    this.goal[key] = detent;
    return this.value(key);
  }

  release() {
    const key = this.held;
    this.held = undefined;
    if (key) this.settle(key);
  }

  dispose() {
    this.stop('travel');
    this.stop('tension');
    // Switching models can interrupt a turn. Reopening this controller
    // must start at its last committed click, not a fractional pose.
    Object.assign(this.pose, this.goal);
    this.held = undefined;
  }
}
