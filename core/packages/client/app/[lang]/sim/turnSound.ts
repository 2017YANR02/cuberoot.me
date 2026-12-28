import { fillTurnGrain, turnSampleRate as sampleRate } from '@cuberoot/puzzle-render-core/engine/nxn/turn-grain';
import { factoryForces, tuningForces, type FactoryHardware, type MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { factoryTimbre, turnTimbre, type Timbre } from './turnTimbre';
import { DetentSound } from './detentSound';
import type Cube from './engine/nxn/cube';
import type CubeGroup from './engine/nxn/group';
import type { TwistAction } from './engine/nxn/twister';

const quarter = Math.PI / 2;
const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

function grain(ctx: BaseAudioContext, contact: boolean, fast: boolean, tone: Timbre) {
  const length = Math.round(sampleRate * (contact ? .146 : .094));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const out = buffer.getChannelData(0);
  fillTurnGrain(out, contact, fast, tone);
  return buffer;
}

export class TurnSound {
  private timbre?: Timbre;
  private readonly impacts: AudioBuffer[] = [];
  private readonly fastImpacts: AudioBuffer[] = [];
  private readonly slides: AudioBuffer[] = [];
  private readonly rubs: AudioBuffer[] = [];
  private readonly output: GainNode;
  readonly dial: DetentSound;
  private axis = '';
  private layer = -1;
  private angle = 0;
  private target?: number;
  private landed?: number;
  private speed = 0;
  private travel = 0;
  private nextSlide = 0;
  private lastHit = -Infinity;
  private lastTooth?: number;
  private force = 1;
  private factoryTone?: Timbre;
  private lastMotionTime = 0;

  constructor(private readonly ctx: BaseAudioContext, private readonly order: number, public tuning?: MaglevSettings,
              public factory?: FactoryHardware) {
    this.output = ctx.createGain();
    this.output.connect(ctx.destination);
    if (factory && !tuning) this.factoryTone = factoryTimbre(factory, order);
    const mechanism = factory?.brand === 'MoYu' ? 'weilong-v11'
      : factory?.brand === 'QiYi' || factory?.brand === 'X-Man Design' ? 'mfg-large' : undefined;
    this.dial = new DetentSound(this.output, tuning ? tuning.model : mechanism, tuning ? undefined : factory);
  }

  // A design can change hardware without switching models. Continuous
  // parameters already affect gain and pitch in play(), so only invalidate
  // the synthesized grains when the physical parts have changed.
  retune(factory?: FactoryHardware) {
    const oldLoad = this.factory?.alignment;
    const before = this.factory?.design;
    this.factory = factory;
    const d = factory?.design;
    if (!d) return;
    if (!before || oldLoad !== factory.alignment || d.suspension !== before.suspension || d.hub !== before.hub ||
        d.foot !== before.foot || d.skin !== before.skin) {
      this.factoryTone = factoryTimbre(factory, this.order);
    }
    this.dial.retuneDesign(factory);
  }

  /** The travelling pin loads the same plate as the wheels. It has only
   * one end stop and a shorter, brighter attack than the pinion train. */
  pin() {
    if (this.factoryTone?.wheel) this.play(true, .32, 0, true);
  }

  private play(hit: boolean, level: number, delay = 0, pin = false) {
    const { ctx, tuning, order } = this;
    const fast = hit ? this.speed > .58 && ctx.currentTime - this.lastHit < .27 : this.speed > .4;
    const tone = this.factoryTone ?? turnTimbre(tuning);
    if (this.timbre !== tone) {
      this.timbre = tone;
      this.rubs.length = this.slides.length = this.fastImpacts.length = this.impacts.length = 0;
    }
    const bank = hit ? (fast ? this.fastImpacts : this.impacts) : (fast ? this.slides : this.rubs);
    // Grow the banks over successive moves instead of blocking the first turn.
    if (bank.length < 9) bank.push(grain(ctx, hit, fast, tone));
    const index = bank.length < 9 ? bank.length - 1 : Math.floor(random(1, bank.length));
    const src = ctx.createBufferSource();
    src.buffer = bank[index];
    [bank[0], bank[index]] = [bank[index], bank[0]];
    const gain = ctx.createGain();
    const hw = this.factory;
    const forces = tuning ? tuningForces(tuning) : hw ? factoryForces(hw) : undefined;
    const loose = forces ? forces.loose - forces.preload : 0;
    const pull = forces ? forces.strength * .14 + (forces.push - .027) * 2.7 : -.12;
    // Tuning is an acoustic approximation. Change impact and chatter much more
    // than pitch, since the same pieces remain installed at every setting.
    const size = !tuning && hw
      ? Math.pow(56 / (hw.mm ?? 56), .32) * Math.pow(74 / (hw.grams ?? 74), .08) : 1;
    const pitch = forces ? Math.max(.76, Math.min(1.22, size)) * (1 - loose * .035 - forces.friction * .35)
      : .92 * Math.pow(3 / order, .14);
    const strikeRate = hit ? (tone.wheel ? random(.83, 1.095) : random(.966, 1.031)) : random(.89, 1.02);
    src.playbackRate.value = pitch * (pin ? random(1.34, 1.44) : strikeRate);
    const contactMs = fast ? tone.contact : tone.stop ?? tone.contact;
    // Isolated turns on smooth rails have a quieter lead-in than a run
    // of flicks. Leave the magnetic landing at full level in both cases.
    const rest = Math.min(1, Math.max(0, (ctx.currentTime - this.lastHit - .14) / .19));
    const slideGain = 1 - (tone.glide ?? 0) * (.06 + .46 * rest) + (tone.roll ?? 0) * (.18 + rest * .34);
    // The lower-friction black runner has less rail noise than the
    // regular white resin. No independent recording of this edition yet.
    const quietRails = hw?.id === '333-gan17' && hw.edition === 'new-black';
    const balance = hit ? tone.impact * (1.04 - contactMs * .008)
      : tone.slide * slideGain * (fast ? 1 : .51) * (1 + (forces?.friction ?? 0) * 1.28);
    const landing = hw?.design && hit ? .68 + Math.min(.43, (hw.alignment ?? 0) / 88) : 1;
    const load = pin ? 1 : (.29 + .98 * this.speed * this.speed) * landing;
    gain.gain.value = level * (pin ? 1 : this.force) * balance * load * (quietRails ? hit ? .82 : .62 : 1) * (hit ? random(.78, 1.08) * (1 + pull + loose * .07)
      : random(.47, .89) * (1 + loose * .24));
    src.connect(gain).connect(this.output);
    src.start(ctx.currentTime + delay);
  }

  // Explicit instantaneous actions only. Timeline seeks can replay hundreds
  // of moves synchronously and must never feed this path.
  instant(cube: Cube, action: TwistAction) {
    const slices = cube.table.convert(action);
    if (!slices.length || slices.length === cube.order || !slices[0].twist) return;
    const now = this.ctx.currentTime;
    if (now - this.lastHit < .025) return;
    this.speed = .8;
    this.force = random(.54, 1.14);
    this.play(false, .175);
    if (Math.abs(slices[0].twist) > 1) this.play(true, .23, .012);
    this.play(true, .44, .028);
    this.speed = 0;
    this.lastHit = now;
  }

  private move(to: number, dt: number) {
    const from = this.angle;
    this.angle = to;
    // The magnetic spring can cross the same detent several times.
    if (this.target != null && this.landed === this.target && Math.abs(to - this.target) < .2) return;
    this.landed = undefined;
    const delta = Math.abs(to - from);
    if (!delta) return;
    const now = this.ctx.currentTime;
    // Preserve the difference between a flick and a fast sequence even
    // when both cross more than ten quarter turns per second.
    const rate = 1 - Math.exp(-85 * delta / Math.max(4, dt));
    // A light flick stays light through the scrape and the magnetic catch.
    // A smooth start can have almost zero initial speed. Let later
    // samples build up pressure rather than locking in the first frame.
    const profile = this.factoryTone ?? turnTimbre(this.tuning);
    if (this.speed === 0) {
      const spread = profile.variation ?? .26;
      this.force = .84 * (1 + random(-spread, spread));
    }
    this.speed = Math.max(rate, this.speed * Math.exp(-dt / 155));
    this.travel += delta;
    // Follow angular distance, not the playback timer. Pausing, holding a
    // partial turn and dragging the camera all become silent automatically.
    if (this.travel > .018 && now >= this.nextSlide && Math.abs(to - Math.round(to)) > .012) {
      // Faces pass over the outer rails, then load again near alignment.
      const centerLoad = .55 + .45 * (profile.flex ?? 0);
      const load = centerLoad + (1 - centerLoad) * Math.cos(Math.PI * to) ** 2;
      const breakaway = from === 0 ? .039 * rate : 0;
      this.play(false, (.011 + .127 * rate ** 1.28 + breakaway) * load * Math.min(1, rate / .15));
      this.travel = 0;
      this.nextSlide = now + random(.016, .034) * (1.53 - .81 * rate);
    }
    // Resolve the physical pitch of the installed mechanism, including
    // the intermediate stop on R2 and all twelve positions of a wheel.
    const dir = Math.sign(to - from);
    // An easing tween can spend hundreds of milliseconds on the last 2°.
    // Only a free drag should lead the detent by that much.
    const threshold = this.target == null ? .022 : .00002;
    const detent = Math.floor(dir * to + threshold);
    if (this.lastTooth != null && Math.abs(to - this.lastTooth) > .23) this.lastTooth = undefined;
    if (dir * from < detent - threshold && this.factoryTone?.wheel) {
      if (this.lastTooth === dir * detent) return;
      this.lastTooth = dir * detent;
      // A quick flick can advance several gears within one animation
      // frame. Emit a short train without replaying the seating bounce.
      const ticks = Math.min(12, detent - Math.floor(dir * from + threshold));
      const spacing = Math.min(.026, .072 / ticks, Math.max(.006, dt / ticks / 1000));
      for (let i = 0; i < ticks; i++) {
        this.play(true, (.13 + .21 * this.speed) * (i + 1 < ticks ? .72 : 1), i * spacing);
      }
      if (this.target === dir * detent) this.landed = this.target;
      this.lastHit = now;
    } else if (dir * from < detent - threshold && now - this.lastHit > .029) {
      const through = this.target != null && Math.abs(this.target - dir * detent) > .5;
      // At speed the edge runs over the last rail immediately before
      // seating. Start both buffers together. The impact peaks later.
      if (this.speed > .4) this.play(false, .058 * this.speed);
      this.play(true, (.122 + .33 * Math.sqrt(this.speed)) * (through ? .56 : 1));
      if (!through) this.landed = this.target;
      this.lastHit = now;
    }
  }

  // Two adjacent formula moves may share a layer and the same display frame.
  // Finish the first arc before the next one starts at zero.
  finish() {
    if (this.target != null) this.move(this.target, 16);
    this.axis = '';
    this.layer = -1;
    this.angle = this.speed = this.travel = 0;
    this.target = this.landed = this.lastTooth = undefined;
    this.nextSlide = this.lastMotionTime = 0;
  }

  motion(angle: number, target: number | undefined, step: number, done = false) {
    const now = this.ctx.currentTime;
    if (done && target == null) return this.finish();
    if (!(step > 0)) return;
    this.target = target == null ? undefined : target / step;
    const dt = this.lastMotionTime ? (now - this.lastMotionTime) * 1000 : 16;
    this.lastMotionTime = now;
    this.move(angle / step, Math.max(4, Math.min(80, dt)));
    if (done) this.finish();
  }

  frame(cube: Cube, dt: number) {
    // A wide move has several identical layer angles. Track it once, and
    // ignore whole-cube rotations, uncommitted previews and the rear view.
    if (!this.axis && !cube.busy) return;
    let moving: CubeGroup | undefined;
    for (const [axis, locked] of cube.locks) {
      if (!locked.size || locked.size === cube.order || axis === 'a') continue;
      for (const layer of locked) {
        const group = cube.table.groups[axis][layer];
        if (!group.isPreviewing && (!moving || Math.abs(group.angle) > Math.abs(moving.angle))) moving = group;
      }
    }
    if (!moving && !this.axis) return;
    if (moving?.axis !== this.axis || moving?.layer !== this.layer) {
      this.finish();
      this.axis = moving?.axis ?? '';
      this.layer = moving?.layer ?? -1;
    }
    if (!moving) return;
    this.target = moving.targetAngle != null ? moving.targetAngle / quarter : undefined;
    this.move(moving.angle / quarter, dt);
  }

  disconnect() { this.output.disconnect(); }
}
