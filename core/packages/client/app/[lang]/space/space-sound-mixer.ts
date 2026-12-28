import { driveBuffer, type DriveLoop } from './cybercab/sound';

// Each clip is decoded once, on demand. Inactive modes have no source nodes.
// The street, river and weather share a window filter. Shoes and the vehicle
// travel with the listener and never go through that filter.
type Sample = 'steps' | 'wind' | 'street' | 'leaves' | 'bank' | 'rain' | 'ship' | 'thunder'
  | 'drive' | 'cycle' | 'rubber' | 'cabin';
type Generated = 'motor' | 'rotor' | DriveLoop;
type Loop = Exclude<Sample, 'steps' | 'ship' | 'thunder'> | Generated | 'passing' | 'air' | 'wake';
type Voice = { source: AudioBufferSourceNode; level: GainNode; pan: StereoPannerNode; filter: BiquadFilterNode };
const local = new Set<Loop>(['drive','cycle','rubber','cabin','motor','rotor','air','wake','traction','regen']);
const reuse = { passing: 'rubber', air: 'wind', wake: 'bank' } as const;

// A boat's low combustion pulse and two almost coincident pairs of drone blades.
// Integer Hz partials join at the loop boundary. Pitch follows the drivetrain.
function mechanical(ctx: AudioContext, rotor: boolean) {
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
  readonly ctx = new AudioContext({latencyHint:'interactive'});
  private readonly master = this.ctx.createGain();
  private readonly limiter = this.ctx.createDynamicsCompressor();
  private readonly outside = this.ctx.createBiquadFilter();
  private readonly exteriorLevel = this.ctx.createGain();
  private readonly buffers = new Map<Sample | Generated, AudioBuffer>();
  private readonly pending = new Set<Sample>();
  private readonly loops = new Map<Loop,Voice>();
  private readonly shots = new Set<Voice>();
  private readonly abort = new AbortController();
  private sleeping = true;
  private timer = 0;

  constructor(private invalidate: () => void) {
    this.master.gain.value = 0;
    this.limiter.threshold.value = -10;
    this.limiter.knee.value = 9;
    this.limiter.ratio.value = 6;
    this.limiter.attack.value = .003;
    this.limiter.release.value = .18;
    this.limiter.connect(this.master).connect(this.ctx.destination);
    this.outside.Q.value = -.8;
    this.outside.connect(this.exteriorLevel).connect(this.limiter);
    this.ctx.onstatechange = () => {
      if (!this.sleeping && this.ctx.state === 'running') this.invalidate();
    };
  }

  level(volume: number) {
    this.sleeping = !volume;
    clearTimeout(this.timer);
    this.master.gain.setTargetAtTime(volume, this.ctx.currentTime, volume ? .045 : .018);
    if (volume) this.resume();
    else {
      this.silence();
      this.timer = window.setTimeout(() => { void this.ctx.suspend().catch(() => {}); }, 160);
    }
  }

  // Calling resume directly from a later touch/key also recovers from
  // browser autoplay restrictions and interrupted mobile audio sessions.
  resume() {
    if (!this.sleeping && this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
  }

  private buffer(key: Sample | Generated) {
    const cached = this.buffers.get(key);
    if (cached) return cached;
    if (key === 'motor' || key === 'rotor' || key === 'traction' || key === 'regen') {
      const clip = key === 'traction' || key === 'regen' ? driveBuffer(this.ctx,key) : mechanical(this.ctx,key==='rotor');
      this.buffers.set(key, clip);
      return clip;
    }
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
        this.buffers.set(key, buffer);
        this.pending.delete(key);
        if (!this.sleeping) this.invalidate();
      })
      .catch(error => {
        if (signal.aborted) return;
        // Avoid retrying every animation frame on a missing/corrupt file.
        console.warn('Space sound unavailable', key, error);
        window.setTimeout(() => this.pending.delete(key), 30000);
      });
  }

  prepare(key: Sample) { this.buffer(key); }

  shelter(cutoff: number, volume: number) {
    const now = this.ctx.currentTime;
    this.outside.frequency.setTargetAtTime(cutoff,now,.14);
    this.exteriorLevel.gain.setTargetAtTime(volume,now,.14);
  }

  private voice(buffer: AudioBuffer, exterior: boolean): Voice {
    const source = this.ctx.createBufferSource(), level = this.ctx.createGain();
    const pan = this.ctx.createStereoPanner(), filter = this.ctx.createBiquadFilter();
    source.buffer = buffer;
    level.gain.value = 0;
    filter.Q.value = -.8;
    source.connect(filter).connect(pan).connect(level).connect(exterior ? this.outside : this.limiter);
    const voice = { source, level, pan, filter };
    source.onended = () => {
      this.shots.delete(voice);
      source.disconnect(); filter.disconnect(); pan.disconnect(); level.disconnect();
    };
    return voice;
  }

  private release(voice: Voice, fade = .04) {
    const now = this.ctx.currentTime, gain = voice.level.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, fade);
    voice.source.stop(now + 6*fade);
  }

  loop(key: Loop, amplitude: number, rate = 1, balance = 0, cutoff = 16000) {
    let voice = this.loops.get(key);
    if (amplitude < .002) {
      if (voice) { this.release(voice); this.loops.delete(key); }
      return;
    }
    const now = this.ctx.currentTime;
    if (!voice) {
      const clip = this.buffer(key === 'passing' || key === 'air' || key === 'wake' ? reuse[key] : key);
      if (!clip) return;
      voice = this.voice(clip, !local.has(key));
      voice.source.loop = true;
      voice.source.playbackRate.value = rate;
      voice.filter.frequency.value = cutoff;
      voice.pan.pan.value = balance;
      voice.source.start(now, Math.random()*clip.duration);
      this.loops.set(key, voice);
    }
    const lag = key === 'passing' || local.has(key) ? .053 : .29;
    voice.source.playbackRate.setTargetAtTime(rate, now, lag);
    voice.pan.pan.setTargetAtTime(balance, now, lag);
    voice.filter.frequency.setTargetAtTime(cutoff, now, lag);
    voice.level.gain.setTargetAtTime(amplitude, now, lag);
  }

  play(key: Sample, gain: number, rate: number, pan: number, cutoff: number,
    offset = 0, duration?: number, delay = 0, exterior = false) {
    const clip = this.buffer(key);
    if (!clip || this.shots.size >= 16) return;
    const voice = this.voice(clip, exterior);
    this.shots.add(voice);
    const when = this.ctx.currentTime + delay;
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
    for (const voice of this.loops.values()) this.release(voice,.023);
    for (const voice of this.shots) this.release(voice,.018);
    this.loops.clear();
    this.shots.clear();
  }

  dispose() {
    clearTimeout(this.timer);
    this.abort.abort();
    this.ctx.onstatechange = null;
    void this.ctx.close().catch(() => {});
  }
}
