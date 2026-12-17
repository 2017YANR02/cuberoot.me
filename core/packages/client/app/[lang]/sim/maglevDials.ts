import { factoryDegrees, moyuCrest, tuningProfile, type MaglevSettings, type FactoryHardware } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import tweener, { type Tween } from './engine/tweener';

export type Dial = 'travel' | 'tension';
export type Detent = Dial | 'magnet' | 'edgeMagnet';
type Shaft = Detent | 'cap' | 'screwTurns';
type Pose = Required<Pick<MaglevSettings, Shaft>>;
type Click = (key: Detent, steps: number) => void;

/** One motion drives the SVG, all six centres and one audible ratchet.
 * Only integer detents go to the URL and the turn physics. */
export class MaglevDials {
  readonly profile: ReturnType<typeof tuningProfile>;
  readonly detents: Readonly<Pick<Pose, Dial>>;
  readonly degrees: Readonly<Pick<Pose, Dial>>;
  private readonly goal: Pose;
  private readonly pose: Pose;
  private readonly seated: Pose;
  private readonly tweens: Partial<Record<Shaft, Tween>> = {};
  private held?: Dial;
  private view?: (pose: Pose) => void;
  private model?: (pose: Pose) => void;
  private click?: Click;

  constructor({ travel, tension, model, version, magnet, edgeMagnet = 1, cap = 1, screwTurns = 0 }: Pick<MaglevSettings, Shaft | 'model' | 'version'>,
    readonly factory?: FactoryHardware) {
    const base = tuningProfile(model, version);
    this.profile = factory ? {
      ...base,
      drive: factory.brand === 'MoYu' ? 'moyu' : 'gan',
      travel: factory.controls.travel ?? 0, tension: factory.controls.tension ?? 0,
      magnets: factory.controls.magnet ?? 0, edgeMagnets: factory.controls.edge ?? 0,
      degrees: factoryDegrees(factory), removable: false,
      defaults: { travel, tension, magnet, repulsion: false },
    } : base;
    this.detents = { travel: this.profile.travel, tension: this.profile.tension };
    this.degrees = this.profile.degrees;
    this.pose = { travel, tension, magnet, edgeMagnet, cap, screwTurns };
    this.goal = { ...this.pose };
    this.seated = { ...this.pose };
  }

  bind(layer: 'view' | 'model', draw: (pose: Pose) => void) {
    this[layer] = draw;
    if (layer === 'view' || this.held || Object.keys(this.tweens).length) draw(this.pose);
    return () => { this[layer] = undefined; };
  }

  listen(click: Click) {
    this.click = click;
    return () => { if (this.click === click) this.click = undefined; };
  }

  private paint() {
    this.view?.(this.pose);
    this.model?.(this.pose);
  }

  private move(key: Shaft, position: number) {
    if (key === 'magnet' && this.profile.magnets) position = Math.max(1, Math.min(this.profile.magnets, position));
    this.pose[key] = position;
    this.paint();
    // Each follower has to pass the crest before the pawl seats again.
    // The dead band prevents pointer jitter and the settling bounce from
    // firing twice. Unwrapped coordinates retain skipped teeth on slow frames.
    // A conventional screw has no detents. Its thread follows the tool continuously.
    if (key === 'screwTurns') return;
    const distance = position - this.seated[key];
    const crest = (key === 'travel' || key === 'tension') && this.profile.drive === 'moyu'
      ? moyuCrest(key, this.profile.defaults.model === 'weilong-v11')
      : .59;
    const steps = Math.sign(distance) * Math.floor(Math.abs(distance) + 1 - crest + 1e-8);
    if (steps) {
      this.seated[key] += steps;
      this.click?.(key === 'cap' ? 'edgeMagnet' : key, steps);
    }
  }

  private stop(key: Shaft) {
    const tween = this.tweens[key];
    if (tween) tweener.cancel(tween);
    delete this.tweens[key];
  }

  private settle(key: Shaft) {
    this.stop(key);
    const start = this.pose[key], end = this.goal[key], delta = end - start;
    if (Math.abs(delta) < .001 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.move(key, end);
      return;
    }
    const ticks = 12 + Math.min(24, 4 * Math.abs(delta));
    this.tweens[key] = tweener.tween(0, 1, ticks, t => {
      // A short overrun of at most one degree before the catch seats.
      const u = 1 - t;
      const eased = t * t * (1 + 2 * u + .73 * u / Math.max(1, Math.abs(delta)));
      this.move(key, t === 1 ? end : start + delta * eased);
      if (t === 1) delete this.tweens[key];
      return t === 1;
    }, 'linear');
  }

  sync(settings: Partial<MaglevSettings>, fromControls = false) {
    for (const key of ['edgeMagnet', 'cap', 'screwTurns'] as const) {
      const value = settings[key];
      if (value == null || this.goal[key] === value || (!fromControls && this.tweens[key])) continue;
      this.goal[key] = value;
      if (fromControls && this.factory) this.settle(key);
      else this.seated[key] = this.pose[key] = value;
    }
    if (settings.magnet != null && settings.magnet !== this.goal.magnet && (fromControls || !this.tweens.magnet)) {
      this.goal.magnet = settings.magnet;
      if (fromControls && (this.profile.magnets > 3 || !!this.factory)) this.settle('magnet');
      else {
        const before = this.seated.magnet;
        this.seated.magnet = this.pose.magnet = settings.magnet;
        if (fromControls) this.click?.('magnet', Math.sign(settings.magnet - before));
      }
    }
    for (const key of ['travel', 'tension'] as const) {
      const value = settings[key];
      // A URL flush may briefly render the previous stop. Only a fresh
      // gesture may interrupt an in-flight turn.
      if (value == null || key === this.held || (!fromControls && this.tweens[key])) continue;
      if (this.value(key) === value) continue;
      if (!fromControls) {
        this.seated[key] = this.pose[key] = this.goal[key] = value;
        this.paint();
        continue;
      }
      const count = this.detents[key];
      if (!count) continue;
      // Bidirectional rings use the nearest matching numeral. A one-way
      // ratchet has to wrap forward to reach a preceding stop.
      const wraps = (this.pose[key] - value) / count;
      this.goal[key] = value + count * (this.twoWay ? Math.round(wraps) : Math.ceil(wraps - .05 / count));
      this.settle(key);
    }
  }

  edgeRodChanged(before: number, after: number) {
    if (before !== after) this.click?.('edgeMagnet', Math.sign(after - before));
  }

  get twoWay() {
    return !!this.factory && (this.factory.brand === 'DaYan' || !!this.factory.design);
  }

  // Continue the next drag from the selected screw depth, including
  // when the previous change is still being animated.
  get screwTurns() { return this.goal.screwTurns; }

  position(key: Dial) { return this.pose[key]; }

  value(key: Dial) {
    const count = this.detents[key];
    if (!count) return 1;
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
    // Allow a partial stroke to relax, but never back-drive a seated pawl.
    if (!this.twoWay) position = Math.max(this.seated[key], position);
    this.move(key, position);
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
    this.stop('magnet');
    this.stop('edgeMagnet');
    this.stop('cap');
    this.stop('screwTurns');
    Object.assign(this.pose, this.goal);
    Object.assign(this.seated, this.goal);
    this.held = undefined;
  }
}
