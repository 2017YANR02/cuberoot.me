import type { SpaceSoundMixer } from '../space-sound-mixer';
import type { FleetDrive } from './drive';
import { specs, type FleetModel } from './kit';

type TireLoad = Partial<Pick<FleetDrive, 'gripUse' | 'sideUse'>>;
export type FleetMotor = Pick<FleetDrive, 'model' | 'rpm' | 'power'> & TireLoad;
type Drive = (now: number, rpm: number, load: number, regen: number) => void;
const unit = (x: number) => Math.max(0, Math.min(1, x));
// Two staggered rows of 23 chevrons on the rear tire in wheels-tires.ts.
const lugPasses = 46 / (2 * Math.PI * specs.tractor.axles[1].radius);

// The three takes are already looped. Align the diesel's measured 118 Hz
// idle peak to the third firing harmonic and the loaded 53.5 Hz peak to
// the firing rate. Keep the close mechanical transients in RoadVoice.
export function mixFleetBeds(mix: SpaceSoundMixer, frame: FleetMotor, speed: number, brake: boolean,
  exterior?: { gain: number; pan: number }) {
  const rpm = Math.abs(frame.rpm), load = brake ? 0 : unit(frame.power);
  const gain = exterior?.gain ?? .72, pan = exterior?.pan ?? 0;
  if (frame.model === 'tractor') {
    const cross = unit((rpm - 850) / 540 + .34 * load) * Math.PI / 2;
    const level = gain * unit(rpm / 550) * (.4 + .15 * load);
    const cutoff = exterior ? 2650 + 1250 * load : 940 + 470 * load;
    mix.loop('tractor-idle', level * Math.cos(cross), rpm / 787, pan, cutoff);
    mix.loop('tractor-load', level * Math.sin(cross), rpm / 1070, pan, cutoff);
  } else {
    // The take has a pronounced 722 Hz line and a sharp 2.17 kHz overtone.
    // Track the fourth shaft order and let the high-speed tone fade under
    // the air and tires instead of pushing it above the cabin passband.
    const motion = unit(Math.abs(speed) / 5) * unit(rpm / 1400);
    const level = gain * motion * (.04 + .088 * Math.sqrt(load) + .018 * unit(-frame.power));
    mix.loop('u9x-drive', level, Math.max(.19, rpm / 10830), pan, exterior ? 1170 : 690);
  }
}

// Allocate the controls once. A parked vehicle or a steady cruise needn't
// keep adding identical events to the audio timeline on every video frame.
function control(param: AudioParam, initial = 0) {
  param.value = initial;
  let last = initial;
  return (value: number, now: number, lag = .028) => {
    if (last === value) return;
    last = value;
    param.setTargetAtTime(value, now, lag);
  };
}

function level(source: AudioNode, output: AudioNode) {
  const gain = source.context.createGain();
  source.connect(gain).connect(output);
  return control(gain.gain);
}

function band(source: AudioNode, q: number) {
  const filter = source.context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = q;
  source.connect(filter);
  return filter;
}

// Correlate a short burst of filtered noise with each pressure peak or
// magnetic force peak. The modulator itself stays out of this signal path.
function modulate(source: AudioNode, modulator: AudioNode) {
  const gain = source.context.createGain();
  gain.gain.value = 0;
  modulator.connect(gain.gain);
  source.connect(gain);
  return gain;
}

// One complete four-stroke cycle, with six unequal pressure pulses spaced
// 120 crank degrees apart. The dominant order is 6 * rpm / 120 = rpm / 20.
function combustion(ctx: BaseAudioContext) {
  const real = new Float32Array(121), imag = new Float32Array(121);
  const firing = [1, .91, 1.04, .95, .89, .98];
  for (let n = 1; n < real.length; n++) {
    const order = n / 6;
    const pressure = 1 / (1 + .26 * order * order);
    for (let j = 0; j < firing.length; j++) {
      const phase = j * order * 2 * Math.PI + Math.atan(order);
      real[n] += firing[j] * pressure * Math.cos(phase);
      imag[n] += firing[j] * pressure * Math.sin(phase);
    }
  }
  return ctx.createPeriodicWave(real, imag);
}

/** Local mechanical detail, mixed in parallel with the recorded beds. */
export class RoadVoice {
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly output: GainNode;
  private readonly stereo: StereoPannerNode;
  private readonly noise: AudioBufferSourceNode;
  private readonly cabin: BiquadFilterNode;
  private readonly drive: Drive;
  private readonly cutoff: ReturnType<typeof control>;
  private readonly volume: ReturnType<typeof control>;
  private readonly pan: ReturnType<typeof control>;
  private readonly rumble: ReturnType<typeof control>;
  private readonly tread: ReturnType<typeof control>;
  private readonly lugs?: ReturnType<typeof control>;
  private readonly spray: ReturnType<typeof control>;
  private readonly hiss: ReturnType<typeof control>;
  private readonly scrub: ReturnType<typeof control>;
  private readonly resonance: ReturnType<typeof control>;
  private disposed = false;

  constructor(private readonly context: AudioContext | OfflineAudioContext, master: AudioNode,
    readonly model: FleetModel, reflection?: AudioNode) {
    this.output = context.createGain();
    this.volume = control(this.output.gain);
    this.stereo = context.createStereoPanner();
    this.pan = control(this.stereo.pan);
    this.cabin = context.createBiquadFilter();
    this.cabin.Q.value = -2;
    this.cutoff = control(this.cabin.frequency, 1350);
    this.cabin.connect(this.output).connect(this.stereo).connect(master);
    if (reflection) this.stereo.connect(reflection);

    // A shared, repeatable excitation for the contact patches and air.
    this.noise = context.createBufferSource();
    const buffer = context.createBuffer(1, 72000, 24000), samples = buffer.getChannelData(0);
    let seed = 185;
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
      samples[i] = seed / 2147483648;
    }
    this.noise.buffer = buffer;
    this.noise.loop = true;
    this.sources.push(this.noise);
    const body = band(this.noise, .95), water = band(this.noise, .76);
    this.tread = control(body.frequency, 70);
    if (model === 'tractor') {
      const contact = context.createOscillator();
      this.sources.push(contact);
      this.lugs = control(contact.frequency);
      const thump = modulate(body, contact);
      thump.gain.value = 2.5;
      this.rumble = level(thump, this.cabin);
    } else this.rumble = level(body, this.cabin);
    this.hiss = control(water.frequency, 920);
    this.spray = level(water, this.cabin);
    // A broad rasp from the tractor lugs, a narrower chirp from the U9.
    const rubber = band(this.noise, model === 'tractor' ? 2.3 : 9);
    this.resonance = control(rubber.frequency, model === 'tractor' ? 360 : 810);
    this.scrub = level(rubber, this.cabin);
    this.drive = model === 'tractor' ? this.diesel() : this.electric();
    const now = context.currentTime;
    for (const source of this.sources) source.start(now);
  }

  private oscillator(wave: PeriodicWave) {
    const osc = this.context.createOscillator();
    osc.setPeriodicWave(wave);
    this.sources.push(osc);
    return osc;
  }

  private diesel(): Drive {
    const firing = this.oscillator(combustion(this.context));
    const cycle = control(firing.frequency, 7), exhaust = level(firing, this.cabin);
    // Small, irregular speed variations between firings are more apparent
    // at idle. The flywheel smooths them out as crank speed rises.
    const drift = band(this.noise, .76), depth = this.context.createGain();
    drift.frequency.value = 7;
    drift.connect(depth).connect(firing.detune);
    const roughness = control(depth.gain, 680);
    const injector = band(this.noise, 1.4);
    injector.frequency.value = 1850;
    const knock = level(modulate(injector, firing), this.cabin);
    const turbine = band(this.noise, 28), intake = band(this.noise, .95);
    const pitch = control(turbine.frequency, 550), whine = level(turbine, this.cabin);
    intake.frequency.value = 1220;
    const rush = level(intake, this.cabin);
    let boost = 0, previous = this.context.currentTime;
    return (now, rpm, load) => {
      const running = unit(rpm / 550), revs = unit((rpm - 680) / 1420);
      cycle(rpm / 120, now, .017);
      roughness(680 - 480 * revs, now);
      exhaust(running * (.042 + .018 * revs + .046 * load), now);
      knock(running * (.054 + .064 * load), now);

      // The variable geometry turbo keeps spinning on lift. The pressure
      // difference briefly raises airflow noise as the rotor winds down.
      const demand = running * (.23 + .77 * revs) * (.13 + .87 * load);
      const lag = demand > boost ? .26 : .18;
      boost += (demand - boost) * (1 - Math.exp((previous - now) / lag));
      previous = now;
      pitch(550 + 2180 * boost, now, .055);
      whine(running * .145 * boost, now);
      rush(running * (.022 * boost + .091 * Math.max(0, boost - demand)), now);
    };
  }

  private electric(): Drive {
    // Illustrative motor and gear orders. Both torque directions track the
    // same shaft, including the transition from traction to regeneration.
    const motor = (orders: number[]) => this.oscillator(this.context.createPeriodicWave(
      new Float32Array(orders.length), new Float32Array(orders)));
    // The modeled first pinion has 15 teeth. Retain quiet mesh sidebands.
    const pull = motor([0, .22, .68, 0, 1, 0, 0, .09, .29, .09, 0, 0, .07, 0, .035, .11, .035]);
    const coast = motor([0, .09, .23, 0, .48, 0, .12, 0, 1, 0, 0, 0, .32]);
    const shaft = control(pull.frequency), recovery = control(coast.frequency);
    const torque = level(pull, this.cabin), braking = level(coast, this.cabin);
    // Spread the PWM carrier over a narrow noise band. Modulating it with
    // motor orders gives moving sidebands without a piercing fixed whistle.
    const carrier = band(this.noise, 42);
    carrier.frequency.value = 5800;
    const switching = level(modulate(carrier, pull), this.cabin);
    return (now, rpm, load, regen) => {
      const hz = rpm / 60, moving = unit(rpm / 420);
      const field = moving / (1 + hz / 270);
      shaft(hz, now, .014);
      recovery(hz, now, .014);
      torque(field * (.004 + .028 * load), now);
      braking(field * .023 * regen * unit(rpm / 2400), now);
      switching(field * (.094 * load + .058 * regen), now);
    };
  }

  /** Speed in m/s, signed normalized power (negative for recovery), wetness 0..1.
   * Zero speed and zero rpm silence all layers. A running diesel can idle. */
  update(speed: number, rpm: number, power: number, brake: boolean, exterior: boolean, wet: number,
    distanceGain = 1, balance = 0, tire?: TireLoad): void {
    if (this.disposed) return;
    const now = this.context.currentTime, diesel = this.model === 'tractor';
    const v = Math.min(Math.abs(speed) || 0, diesel ? 16 : 145), water = unit(wet || 0);
    const rolling = Math.sqrt(unit(v / (diesel ? 13 : 46)));
    const revs = Math.min(Math.abs(rpm) || 0, diesel ? 2600 : 30000);
    // Lift-off can generate power, and friction braking can continue after recovery fades.
    const load = brake ? 0 : unit(power || 0), regen = unit(-power || 0);
    this.drive(now, revs, load, regen);
    this.lugs?.(v * lugPasses, now, .018);
    this.tread(diesel ? Math.hypot(46, v * lugPasses) : 80 + 101 * rolling, now);
    this.rumble(rolling * (diesel ? .118 : .22) * (brake ? 1.18 : 1), now);
    // Use actual tire forces relative to available grip. The steering
    // governor caps the tractor near 48% on dry pavement, well before
    // saturation. Let the tread flex audibly ahead of the combined limit.
    const side = unit(tire?.sideUse || 0), grip = unit(tire?.gripUse || 0);
    const corner = diesel ? unit((side - .18) / .32) : unit((side - .28) / .57);
    const edge = unit((grip - .56) / .44);
    const stress = unit(.38 * corner + edge * edge * (brake ? 1 : .16 + .72 * corner));
    // Fade before parking. Water softens the rubber resonance and shifts
    // some of the transient into spray, even with little wind.
    const scrub = stress * unit((v - 1.2) / (diesel ? 3.5 : 8));
    if (scrub) this.resonance(diesel ? 330 + 105 * rolling + 95 * stress
      : 730 + 205 * rolling + 265 * stress, now, .033);
    this.scrub(scrub * (diesel ? .13 : .16) * (1 - .74 * water), now, .024);
    this.hiss(860 + 1290 * rolling + 530 * water, now);
    this.spray(rolling * (.011 + .035 * water + (brake ? .009 : 0) + .013 * water * scrub), now, .06);
    this.cutoff(exterior ? 9900 : diesel ? 1180 : 1570, now, .065);
    const active = v > 0 || (diesel && revs > 0);
    this.pan(balance, now);
    this.volume(active ? (exterior ? distanceGain : .68) : 0, now, .018);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const now = this.context.currentTime;
    this.output.gain.setTargetAtTime(0, now, .005);
    this.noise.onended = () => {
      for (const source of this.sources) source.disconnect();
      this.cabin.disconnect();
      this.output.disconnect();
      this.stereo.disconnect();
    };
    for (const source of this.sources) source.stop(now + .04);
  }
}
