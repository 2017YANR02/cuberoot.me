import type { MaglevSettings } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import type Cube from './engine/nxn/cube';
import type CubeGroup from './engine/nxn/group';
import type { TwistAction } from './engine/nxn/twister';

const quarter = Math.PI / 2;
const sampleRate = 32000;
const random = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

// Short, damped resonances of the plastic shell. Approximate bands and decay
// from GAN16 MAX turns (Weysanity, EAQOSw3D0-E, 69–79 s and 293–308 s).
// Each excitation is generated here. No recording or network access is needed.
const bands = [
  // frequency, bandwidth, relative level at contact, relative level in motion
  [1430, 225, .172, .147], [1860, 288, .198, .223], [2280, 265, .154, .181],
  [2780, 305, .14, .147], [3240, 365, .267, .344], [3970, 450, .148, .14], [4720, 510, .192, .162],
  [5280, 455, .54, .45], [5660, 440, .86, .72], [6320, 675, .47, .42],
  [7920, 1510, .235, .193], [9430, 1570, .165, .143],
];

// AoLong V6 rapid turns (AthFMd02_Gw, 273–278 s). The scrape extends
// higher than the main click. These are synthesis weights, not samples.
const aolongBands = [
  [1470, 360, .29, .23], [1850, 330, .33, .27], [2520, 425, .46, .37],
  [3410, 525, .39, .42], [3890, 505, .32, .36], [4610, 607, .50, .49],
  [4990, 485, .58, .53], [5630, 590, .36, .39], [6400, 780, .39, .37],
  [7670, 980, .26, .28], [8970, 1140, .36, .33], [10500, 1400, .2, .22],
];

function grain(ctx: BaseAudioContext, contact: boolean, fast: boolean, aolong: boolean) {
  const length = Math.round(sampleRate * (contact ? .098 : .079));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const out = buffer.getChannelData(0);
  const excitation = new Float32Array(length);
  // A loose cluster of small contacts, with a much sharper strike on seating.
  // Ring-down is independent of how long the player takes to finish the turn.
  const tap = (ms: number, level: number, decayMs: number) => {
    const start = Math.round(ms * sampleRate / 1000);
    const decay = Math.exp(-1000 / (sampleRate * decayMs));
    for (let i = start; i < length; i++) {
      excitation[i] += random(-1, 1) * level;
      level *= decay;
    }
  };
  // The pads touch before the detent seats. Give the short, harder strike
  // its own attack instead of stretching it together with the sliding noise.
  const strike = contact ? random(14, 20) : random(5, 10);
  if (contact) {
    tap(0, fast ? .083 : .055, 5.8);
    tap(strike - random(6, 10), fast ? .195 : .06, 3.5);
    // Adjacent rails load a little apart. A broad attack and a second
    // impulse can merge under pressure, or be heard as a short doublet.
    tap(strike - random(1, 3.7), random(.4, .83), random(1.1, 2.5));
    tap(strike, 1, random(1.45, 2.5));
    tap(strike, .147, aolong ? 7.5 : fast ? 11 : 10);
    if (aolong) tap(strike + random(3, 7), .64, 1.38);
    tap(strike + random(6, 15), random(.11, fast ? .58 : .38), 2.1);
    if (Math.random() < .45) tap(strike + random(3, 9), random(.45, .84), random(1.6, 3.1));
    if (fast && Math.random() < .54) tap(strike + random(21, 38), random(.04, .14), 3);
    for (let i = 0; i < 7; i++) {
      const ms = random(2, fast ? 37 : 28);
      tap(strike + ms, random(.08, .47) * Math.exp(-ms / 16), random(.55, 2.8));
    }
  } else {
    // A short scrape spreads the energy over several staggered contacts.
    // Keep the sharp snap exclusive to an actual alignment.
    tap(0, aolong ? .19 : .125, aolong ? 21 : 17);
    tap(strike + random(5, 11), random(.09, .16), 9);
    tap(strike, random(.39, .81), random(1.5, 2.7));
    for (let i = 0; i < 7; i++) {
      const ms = random(3, 26);
      tap(ms, random(.1, .48) * Math.exp(-ms / 19), random(.9, 2.8));
    }
  }

  // Suppress the low rumble below the shell resonances. Do this once
  // per buffer so the audio graph can stay idle between turns.
  const pole = Math.exp(-2 * Math.PI * 1370 / sampleRate);
  for (let pass = 0; pass < 2; pass++) {
    let low = 0;
    for (let i = 0; i < length; i++) {
      low += (1 - pole) * (excitation[i] - low);
      excitation[i] -= low;
    }
  }

  // Contact point and finger pressure shift the colour of a whole
  // strike together. The scrape rolls off sooner than the final click.
  const brightness = contact ? random(.76, 1.13) : random(.47, .94);
  // Parallel two-pole bandpasses driven by the same irregular impacts.
  for (const [hz, width, hit, slide] of aolong ? aolongBands : bands) {
    const w = 2 * Math.PI * hz * random(.977, 1.023) / sampleRate;
    const a = Math.sin(w) * width / (2 * hz);
    const p = 2 * Math.cos(w) / (1 + a), q = (1 - a) / (1 + a);
    // In isolated turns the lower shell modes are easier to distinguish.
    // Fast strings bring the higher, shorter rail resonance to the fore.
    const body = hz >= 2750 && hz < 4400;
    const shell = body ? (fast ? 1.01 : 1.81) : 1;
    const pressure = aolong
      ? (hz < 4300 ? 1.24 : contact ? .94 : .85)
      : contact ? shell : (hz < 3600 ? 1.26 : .86);
    const colour = hz < 4400 ? 1 : brightness;
    const gain = (contact ? hit : slide) * pressure * colour * random(.8, 1.2) * Math.sqrt(a) / (1 + a);
    let y1 = 0, y2 = 0;
    for (let i = 0; i < length; i++) {
      const y = p * y1 - q * y2 + gain * (excitation[i] - (i >= 2 ? excitation[i - 2] : 0));
      out[i] += y;
      y2 = y1;
      y1 = y;
    }
  }
  // A few short, filtered returns from the neighbouring shells. Mix
  // backwards so the reflections never feed back into the dry strike.
  for (const [ms, gain] of [[random(5, 8), .12], [random(10, 15), .07], [random(19, 24), .04]]) {
    const lag = Math.round(ms * sampleRate / 1000);
    for (let i = length - 1; i > lag; i--) out[i] += .5 * gain * (out[i - lag] + out[i - lag - 1]);
  }
  let peak = 0;
  for (let i = 0; i < length; i++) {
    out[i] *= Math.min(1, i / 10, (length - 1 - i) / 140);
    peak = Math.max(peak, Math.abs(out[i]));
  }
  for (let i = 0; i < length; i++) out[i] /= peak;
  // The short knock is transmitted through the shell and the player's
  // grip. Its low, heavily damped modes start with the main contact.
  const onset = Math.round(strike * sampleRate / 1000);
  const knock = contact ? random(.013, .039) : random(.005, .014);
  const fundamental = random(132, 195);
  for (let i = onset; i < length; i++) {
    const t = (i - onset) / sampleRate;
    const a = 2 * Math.PI * fundamental * t;
    out[i] += knock * (Math.sin(a) * Math.exp(-t * 128)
      + .72 * Math.sin(a * .48) * Math.exp(-t * 103)
      + .39 * Math.sin(a * 2.7) * Math.exp(-t * 205)
      + .26 * Math.sin(a * 4.3) * Math.exp(-t * 278));
  }
  return buffer;
}

export class TurnSound {
  private aolong = false;
  private readonly impacts: AudioBuffer[] = [];
  private readonly fastImpacts: AudioBuffer[] = [];
  private readonly slides: AudioBuffer[] = [];
  private readonly output: GainNode;
  private axis = '';
  private layer = -1;
  private angle = 0;
  private target?: number;
  private landed?: number;
  private speed = 0;
  private travel = 0;
  private nextSlide = 0;
  private lastHit = -Infinity;
  private force = 1;

  constructor(private readonly ctx: BaseAudioContext, private readonly order: number, public tuning?: MaglevSettings) {
    this.output = ctx.createGain();
    this.output.connect(ctx.destination);
  }

  private play(hit: boolean, level: number, delay = 0) {
    const { ctx, tuning, order } = this;
    const fast = this.speed > .25;
    const aolong = tuning?.model === 'aolong-v6';
    if (aolong !== this.aolong) {
      this.aolong = aolong;
      this.slides.length = this.fastImpacts.length = this.impacts.length = 0;
    }
    const bank = !hit ? this.slides : fast ? this.fastImpacts : this.impacts;
    // Grow the banks over successive moves instead of blocking the first turn.
    if (bank.length < 9) bank.push(grain(ctx, hit, fast, aolong));
    const index = bank.length < 9 ? bank.length - 1 : Math.floor(random(1, bank.length));
    const src = ctx.createBufferSource();
    src.buffer = bank[index];
    [bank[0], bank[index]] = [bank[index], bank[0]];
    const gain = ctx.createGain();
    const loose = aolong ? (8 - tuning.travel - tuning.tension) / 7
      : tuning ? (tuning.travel - 3) / 5 - (tuning.tension - 6) / 11 : 0;
    const pull = tuning ? (tuning.magnet - 2) * .14 + (tuning.repulsion ? 0 : -.08) : -.12;
    // Tuning is an acoustic approximation. Change impact and chatter much more
    // than pitch, since the same pieces remain installed at every setting.
    const pitch = tuning ? 1 - loose * .035 : .92 * Math.pow(3 / order, .14);
    src.playbackRate.value = pitch * (hit ? random(.976, 1.024) : random(.89, 1.02));
    const balance = aolong ? (hit ? .89 : 1.52) : 1;
    gain.gain.value = level * this.force * balance * (hit ? random(.64, 1.15) * (1 + pull + loose * .07)
      : random(.55, 1.19) * (1 + loose * .24));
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
    this.lastHit = now;
    this.force = random(.54, 1.14);
    this.play(false, .175);
    if (Math.abs(slices[0].twist) > 1) this.play(true, .23, .012);
    this.play(true, .44, .028);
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
    const rate = Math.min(1, 100 * delta / Math.max(4, dt));
    // A light flick stays light through the scrape and the magnetic catch.
    if (this.speed === 0) this.force = .28 + .96 * Math.random() ** 1.28;
    this.speed = Math.max(rate, this.speed * Math.exp(-dt / 85));
    this.travel += delta;
    // Follow angular distance, not the playback timer. Pausing, holding a
    // partial turn and dragging the camera all become silent automatically.
    if (this.travel > .018 && now >= this.nextSlide && Math.abs(to - Math.round(to)) > .012) {
      // Faces pass over the outer rails, then load again near alignment.
      const load = .48 + .52 * Math.cos(Math.PI * to) ** 2;
      const breakaway = from === 0 ? .035 * rate : 0;
      this.play(false, (.012 + .062 * rate ** 2.26 + breakaway) * load);
      this.travel = 0;
      this.nextSlide = now + random(.019, .043) * (1.87 - 1.17 * rate);
    }
    // Snap near each 90° alignment, including the intermediate stop on R2.
    const dir = Math.sign(to - from);
    // An easing tween can spend hundreds of milliseconds on the last 2°.
    // Only a free drag should lead the detent by that much.
    const threshold = this.target == null ? .022 : .00002;
    const detent = Math.floor(dir * to + threshold);
    if (dir * from < detent - threshold && now - this.lastHit > .029) {
      const through = this.target != null && Math.abs(this.target - dir * detent) > .5;
      // At speed the edge runs over the last rail immediately before
      // seating. Start both buffers together. The impact peaks later.
      if (this.speed > .25) this.play(false, .084 * this.speed);
      this.play(true, (.15 + .36 * Math.sqrt(this.speed)) * (through ? .59 : 1));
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
    this.target = this.landed = undefined;
    this.nextSlide = 0;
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
