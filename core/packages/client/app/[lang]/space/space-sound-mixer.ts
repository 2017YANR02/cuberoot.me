import { driveBuffer, type DriveLoop } from './cybercab/sound';
import { mixFleetBeds, RoadVoice, type FleetMotor } from './road-fleet/sound';
import { isMotorcycleSample, motorcycleLoop } from './space-motorcycle-audio';

// Each clip is decoded once, on demand. Inactive modes have no source nodes.
// The street, river and weather share a window filter. Shoes and the vehicle
// travel with the listener and never go through that filter.
// shanghai-stream-manifest.mjs enumerates the literal clip names here.
type Sample = 'steps' | 'wind' | 'street' | 'leaves' | 'bank' | 'rain' | 'ship' | 'thunder'
  | 'moto-idle' | 'moto-road' | 'moto-high'
  | 'tractor-idle' | 'tractor-load' | 'u9x-drive'
  | 'drive' | 'cycle' | 'rubber' | 'cabin' | 'x5-room' | 'x5-cooler' | 'x5-shoes';
export type MotorcycleSample = Extract<Sample, `moto-${string}`>;
// A stable generator doubles as its clip and loop key. Vehicle modules can
// supply their own local sounds without creating a separate audio graph.
type Generator = (ctx: BaseAudioContext) => AudioBuffer;
type Generated = 'motor' | 'rotor' | DriveLoop | Generator;
type Loop = Exclude<Sample, 'steps' | 'ship' | 'thunder' | 'x5-shoes'> | Generated | keyof typeof reuse;
type Voice = { source: AudioBufferSourceNode; level: GainNode; pan: StereoPannerNode; filter: BiquadFilterNode; exterior: boolean; startedAt: number; stopped: boolean };
const local = new Set<Loop>(['drive','cycle','rubber','cabin','motor','rotor','air','traction','regen','x5-room','x5-vent','x5-cooler']);
const engineLag = .018;
// These layers keep one decoded source while giving each environment its own
// gain, filter and spatial position. `bridge` is a low, reflected copy of the
// river bed rather than a second large download.
const reuse = { passing: 'rubber', ferry:'motor', air: 'wind', wake: 'bank', bridge: 'bank', 'x5-vent': 'x5-room' } as const;
const reused = (key:Loop):key is keyof typeof reuse => typeof key==='string' && Object.hasOwn(reuse,key);

// A compact distance law shared by the zone sampler and the mixer. The near
// field stays stable while a source moves through a camera cut, then falls off
// smoothly instead of dropping at an arbitrary radius.
export function distanceAttenuation(distance: number, radius: number) {
  const d = Number.isFinite(distance) ? Math.max(0, distance) : Infinity;
  return 1 / Math.hypot(1, d / Math.max(.1, radius));
}

// A boat's low combustion pulse and two almost coincident pairs of drone blades.
// Integer Hz partials join at the loop boundary. Pitch follows the drivetrain.
function mechanical(ctx: BaseAudioContext, rotor: boolean) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = 2 * Math.PI * i / samples.length;
    samples[i] = rotor
      ? .074 * (Math.sin(t*117) + Math.sin(t*121) + .62*Math.sin(t*237) + .34*Math.sin(t*479))
      : .105 * Math.sin(t*51) + .079*Math.sin(t*102 + .27*Math.sin(t*3)) + .044*Math.sin(t*153) + .023*Math.sin(t*255);
  }
  return buffer;
}

export class SpaceSoundMixer {
  readonly ctx: AudioContext | OfflineAudioContext;
  private readonly live?: AudioContext;
  private readonly master: GainNode;
  private readonly limiter: DynamicsCompressorNode;
  private readonly outside: BiquadFilterNode;
  private readonly exteriorLevel: GainNode;
  private readonly reflectionSend: GainNode;
  private reflectionDelay: DelayNode;
  private readonly reflectionFilter: BiquadFilterNode;
  private readonly reflectionReturn: GainNode;
  private readonly reflectionFeedback: GainNode;
  private readonly buffers = new Map<Sample | Generated, AudioBuffer>();
  private readonly pending = new Set<Sample>();
  private readonly retries = new Set<number>();
  private readonly loops = new Map<Loop,Voice>();
  private readonly shots = new Set<Voice>();
  private readonly abort = new AbortController();
  private road?: RoadVoice;
  private sleeping = true;
  private timer = 0;

  constructor(private invalidate: () => void,
    offline?: { context: OfflineAudioContext; samples: ReadonlyMap<Sample, AudioBuffer> }) {
    // Offline film passes own their context. A failed live graph must
    // release its device before the next user gesture opens another one.
    if (offline) this.ctx = offline.context;
    else {
      this.live = new AudioContext({latencyHint:'interactive'});
      this.ctx = this.live;
    }
    try {
      this.master = this.ctx.createGain();
      this.limiter = this.ctx.createDynamicsCompressor();
      this.outside = this.ctx.createBiquadFilter();
      this.exteriorLevel = this.ctx.createGain();
      this.reflectionSend = this.ctx.createGain();
      this.reflectionDelay = this.ctx.createDelay(1);
      this.reflectionFilter = this.ctx.createBiquadFilter();
      this.reflectionReturn = this.ctx.createGain();
      this.reflectionFeedback = this.ctx.createGain();
      if (offline) for (const [name, clip] of offline.samples) this.cacheSample(name, clip);
      this.connectGraph();
    } catch (error) {
      this.closeLive();
      throw error;
    }
  }

  private connectGraph() {
    this.master.gain.value = 0;
    this.limiter.threshold.value = -10;
    this.limiter.knee.value = 9;
    this.limiter.ratio.value = 6;
    this.limiter.attack.value = .003;
    this.limiter.release.value = .18;
    this.limiter.connect(this.master).connect(this.ctx.destination);
    this.outside.Q.value = -.8;
    this.outside.connect(this.exteriorLevel).connect(this.limiter);
    // Exterior reflections pass through the same low-pass and shelter gain as
    // their direct signal. Local footsteps and cabin machinery are connected
    // to reflectionSend per voice below.
    this.exteriorLevel.connect(this.reflectionSend);
    // One short feedback path is enough to put footsteps and water under a
    // deck without making every sample sound like a separate echo. The zone
    // sampler controls send, delay and decay together through reverb().
    this.reflectionSend.gain.value = 0;
    this.reflectionFilter.frequency.value = 2600;
    this.reflectionFilter.Q.value = -.8;
    this.reflectionReturn.gain.value = .32;
    this.reflectionFeedback.gain.value = .24;
    this.reflectionSend.connect(this.reflectionFilter);
    this.reflectionReturn.connect(this.limiter);
    this.reflectionFeedback.connect(this.reflectionFilter);
    this.connectDelay();
    if (this.live) this.live.onstatechange = () => {
      if (!this.sleeping && this.ctx.state === 'running') this.invalidate();
    };
  }

  private connectDelay() {
    this.reflectionDelay.delayTime.value = .16;
    this.reflectionFilter.connect(this.reflectionDelay);
    this.reflectionDelay.connect(this.reflectionReturn);
    this.reflectionDelay.connect(this.reflectionFeedback);
  }

  level(volume: number) {
    this.sleeping = !volume;
    clearTimeout(this.timer);
    this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, volume ? .045 : .018);
    if (volume) this.resume();
    else {
      this.silence();
      const ctx = this.live;
      if (ctx) this.timer = window.setTimeout(() => {
        // A fast return can see 'running' while suspend is still in flight.
        // Recheck the latest volume request once the context actually stops.
        void ctx.suspend().then(() => this.resume()).catch(() => {});
      }, 160);
    }
  }

  // Calling resume directly from a later touch/key also recovers from
  // browser autoplay restrictions and interrupted mobile audio sessions.
  resume() {
    if (this.live && !this.sleeping && this.live.state !== 'running') void this.live.resume().catch(() => {});
  }

  private cacheSample(key: Sample, clip: AudioBuffer) {
    this.buffers.set(key, isMotorcycleSample(key) ? motorcycleLoop(this.ctx, key, clip) : clip);
  }

  private buffer(key: Sample | Generated) {
    const cached = this.buffers.get(key);
    if (cached) return cached;
    if (typeof key === 'function' || key === 'motor' || key === 'rotor' || key === 'traction' || key === 'regen') {
      const clip = typeof key === 'function' ? key(this.ctx) :
        key === 'traction' || key === 'regen' ? driveBuffer(this.ctx,key) : mechanical(this.ctx,key==='rotor');
      this.buffers.set(key, clip);
      return clip;
    }
    if (!this.live) throw new Error('Missing offline sound ' + key);
    if (this.pending.has(key)) return;
    this.pending.add(key);
    const {signal} = this.abort;
    void fetch('/assets/space/sounds/' + key + '.mp3', {signal,mode:'same-origin'})
      .then(response => {
        if (!response.ok) throw new Error('Sound HTTP ' + response.status);
        return response.arrayBuffer();
      })
      .then(data => this.ctx.decodeAudioData(data))
      .then(buffer => {
        if (signal.aborted) return;
        this.cacheSample(key, buffer);
        this.pending.delete(key);
        if (!this.sleeping) this.invalidate();
      })
      .catch(error => {
        if (signal.aborted) return;
        // Avoid retrying every animation frame on a missing/corrupt file.
        console.warn('Space sound unavailable', key, error);
        const retry = window.setTimeout(() => {
          this.retries.delete(retry);
          if (signal.aborted) return;
          this.pending.delete(key);
          // A stationary player may have no new frames. Let the current
          // scene request its active loops again without replaying old sounds.
          if (!this.sleeping) this.invalidate();
        }, 30000);
        this.retries.add(retry);
      });
  }

  prepare(key: Sample) { this.buffer(key); }

  // Keep oscillators, recorded loops and the room send under the same
  // lifetime. No vehicle graph or sample requests during scene startup.
  fleet(frame: FleetMotor | undefined, speed: number, brake: boolean, wet: number,
    exterior?: { gain: number; pan: number }) {
    if (this.road && this.road.model !== frame?.model) this.stopFleet();
    if (!frame || this.sleeping) return;
    if (!this.road) {
      this.loop('traction', 0);
      this.loop('regen', 0);
      if (frame.model === 'tractor') {
        this.prepare('tractor-idle');
        this.prepare('tractor-load');
      } else this.prepare('u9x-drive');
      this.road = new RoadVoice(this.ctx, this.limiter, frame.model, this.reflectionSend);
    }
    this.road.update(speed, frame.rpm, frame.power, brake, !!exterior, wet, exterior?.gain, exterior?.pan, frame);
    mixFleetBeds(this, frame, speed, brake, exterior);
  }

  private stopFleet() {
    if (!this.road) return;
    this.road.dispose();
    this.road = undefined;
    this.loop('tractor-idle', 0);
    this.loop('tractor-load', 0);
    this.loop('u9x-drive', 0);
  }

  shelter(cutoff: number, volume: number) {
    const now = this.ctx.currentTime;
    this.outside.frequency.setTargetAtTime(cutoff,now,.14);
    this.exteriorLevel.gain.setTargetAtTime(volume,now,.14);
  }

  reverb(amount: number, delay = .16, decay = .24, cutoff = 2600) {
    const now = this.ctx.currentTime;
    this.reflectionSend.gain.setTargetAtTime(Math.max(0, Math.min(.9, amount)), now, .11);
    this.reflectionDelay.delayTime.setTargetAtTime(Math.max(.025, Math.min(.42, delay)), now, .11);
    this.reflectionFeedback.gain.setTargetAtTime(Math.max(0, Math.min(.72, decay)), now, .11);
    this.reflectionFilter.frequency.setTargetAtTime(Math.max(500, Math.min(12000, cutoff)), now, .11);
  }

  private voice(buffer: AudioBuffer, exterior: boolean): Voice {
    const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner(), filter = this.ctx.createBiquadFilter();
    source.buffer = buffer;
    level.gain.value = 0;
    filter.Q.value = -.8;
    source.connect(filter).connect(pan).connect(level);
    level.connect(exterior ? this.outside : this.limiter);
    if (!exterior) level.connect(this.reflectionSend);
    const voice = { source, level, pan, filter, exterior, startedAt: this.ctx.currentTime, stopped: false };
    source.onended = () => {
      this.shots.delete(voice);
      source.disconnect(); filter.disconnect(); pan.disconnect(); level.disconnect();
    };
    return voice;
  }

  private release(voice: Voice, fade = .04) {
    if (voice.stopped) return;
    voice.stopped = true;
    const now = this.ctx.currentTime, gain = voice.level.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, fade);
    // A delayed one-shot may not have started yet. Stopping before its start
    // time throws in Chromium and leaves the rest of the mixer alive but
    // without the intended fade.
    voice.source.stop(Math.max(now + 6*fade, voice.startedAt + .001));
  }

  loop(key: Loop, amplitude: number, rate = 1, balance = 0, cutoff = 16000, exteriorOverride?: boolean) {
    let voice = this.loops.get(key);
    const engine = isMotorcycleSample(key) || key === 'tractor-idle' || key === 'tractor-load' || key === 'u9x-drive';
    if (amplitude < .002) {
      if (voice) { this.release(voice, engine ? engineLag : undefined); this.loops.delete(key); }
      return;
    }
    const now = this.ctx.currentTime;
    const onboard = engine || typeof key === 'function' || local.has(key);
    const exterior = exteriorOverride ?? !onboard;
    // The generated engine and shaft loops can move behind the cabin wall.
    // Rebuild the voice only when that boundary changes, avoiding a stale
    // direct route after switching between deck and cabin views.
    if (voice && voice.exterior !== exterior) {
      this.release(voice);
      this.loops.delete(key);
      voice = undefined;
    }
    if (!voice) {
      const clip = this.buffer(reused(key) ? reuse[key] : key);
      if (!clip) return;
      voice = this.voice(clip, exterior);
      voice.source.loop = true;
      voice.source.playbackRate.value = rate;
      voice.filter.frequency.value = cutoff;
      voice.pan.pan.value = balance;
      voice.startedAt = now;
      voice.source.start(now, this.live ? Math.random()*clip.duration : key === 'x5-vent' ? clip.duration * .39 : 0);
      this.loops.set(key, voice);
    }
    const lag = engine ? engineLag : key === 'passing' || onboard ? .053 : .29;
    voice.source.playbackRate.setTargetAtTime(rate, now, lag);
    voice.pan.pan.setTargetAtTime(balance, now, lag);
    voice.filter.frequency.setTargetAtTime(cutoff, now, lag);
    voice.level.gain.setTargetAtTime(amplitude, now, lag);
  }

  play(key: Sample | Generator, gain: number, rate: number, pan: number, cutoff: number,
    offset = 0, duration?: number, delay = 0, exterior = false) {
    const clip = this.buffer(key);
    if (!clip || this.shots.size >= 16) return;
    const voice = this.voice(clip, exterior);
    this.shots.add(voice);
    const when = this.ctx.currentTime + delay;
    voice.startedAt = when;
    voice.source.playbackRate.value = rate;
    voice.pan.pan.value = pan;
    voice.filter.frequency.value = cutoff;
    const level = voice.level.gain;
    level.setValueAtTime(0,when);
    level.linearRampToValueAtTime(gain,when+.005);
    if (duration) level.setTargetAtTime(0,when + duration*.74/rate, duration*.043/rate);
    voice.source.start(when,offset,duration);
  }

  silence() {
    this.stopFleet();
    for (const voice of this.loops.values()) this.release(voice,.023);
    for (const voice of this.shots) this.release(voice,.018);
    this.loops.clear();
    this.shots.clear();
    // Suspending a context freezes its delay line. A previous horn or
    // thunderclap must not reappear on resuming or entering the office.
    const now = this.ctx.currentTime;
    this.reflectionSend.gain.cancelScheduledValues(now);
    this.reflectionSend.gain.setValueAtTime(0,now);
    this.reflectionFilter.disconnect(this.reflectionDelay);
    this.reflectionDelay.disconnect();
    this.reflectionDelay = this.ctx.createDelay(1);
    this.connectDelay();
  }

  dispose() {
    this.sleeping = true;
    clearTimeout(this.timer);
    this.stopFleet();
    this.abort.abort();
    for (const retry of this.retries) clearTimeout(retry);
    this.retries.clear();
    this.closeLive();
  }

  private closeLive() {
    if (!this.live) return;
    // Keep the original graph error if the device is already unavailable.
    try { this.live.onstatechange = null; } catch { /* Still attempt close. */ }
    try { void this.live.close().catch(() => {}); } catch { /* Already torn down. */ }
  }
}
