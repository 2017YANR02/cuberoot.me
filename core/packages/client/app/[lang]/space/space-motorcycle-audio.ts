import type { MotorcycleDrive } from './space-motorcycle-drive';
import type { MotorcycleSample, SpaceSoundMixer } from './space-sound-mixer';

// Matching stretches of the 48 kHz recordings, in source frames. The
// four-stroke cycle repeats at about 11.1, 21.3 and 22.6 Hz respectively.
// The last take is a different timbre at nearly the same speed as 'road'.
const takes = {
  'moto-idle': { start: 10080, end: 213471, rpm: 1331 },
  'moto-road': { start: 8160, end: 190854, rpm: 2560 },
  'moto-high': { start: 18480, end: 186912, rpm: 2707 },
} satisfies Record<MotorcycleSample, {start: number; end: number; rpm: number}>;
export function isMotorcycleSample(key: unknown): key is MotorcycleSample {
  return typeof key === 'string' && Object.hasOwn(takes, key);
}

// Both running takes have a strong third crankshaft harmonic. Leave it in
// 'high' only so two free-running loops cannot cancel it every few beats.
// Run the notch once at decode time, primed with the end of this very loop.
function reduceResonance(samples: Float32Array, sampleRate: number) {
  const hz = 3 * takes['moto-road'].rpm / 60, q = 5;
  const w = Math.PI * 2 * hz / sampleRate;
  const b = 2 * Math.cos(w), alpha = Math.sin(w) / (2 * q);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = -Math.round(sampleRate * .15); i < samples.length; i++) {
    const x = samples[i < 0 ? samples.length + i : i];
    const y = (x + x2 - b * (x1 - y1) - (1 - alpha) * y2) / (1 + alpha);
    if (i >= 0) samples[i] = y * 1.67; // Restore the measured 4.5 dB loss.
    x2 = x1; x1 = x; y2 = y1; y1 = y;
  }
}

export function motorcycleLoop(ctx: BaseAudioContext, key: MotorcycleSample, clip: AudioBuffer) {
  const rate = clip.sampleRate, take = takes[key];
  const start = Math.round(take.start * rate / 48000), end = Math.round(take.end * rate / 48000);
  const fade = Math.round(.115 * rate);
  if (end + fade > clip.length) return clip;
  const loop = ctx.createBuffer(clip.numberOfChannels, end - start, rate);
  for (let c = 0; c < clip.numberOfChannels; c++) {
    const input = clip.getChannelData(c), output = loop.getChannelData(c);
    output.set(input.subarray(start, end));
    // The first frame continues the last frame exactly. Blend into the
    // correlated head with a raised cosine so the two gains sum to unity.
    for (let i = 0; i < fade; i++) {
      const t = .5 - .5 * Math.cos(Math.PI * i / (fade - 1));
      output[i] = input[end + i] * (1 - t) + output[i] * t;
    }
    if (key === 'moto-road') reduceResonance(output, rate);
  }
  return loop;
}

const unit = (x: number) => Math.max(0, Math.min(1, x));
export function mixMotorcycle(mix: SpaceSoundMixer, {rpm, load}: MotorcycleDrive, braking: boolean,
  exterior?: {gain: number; pan: number}) {
  // The gearbox already cuts load for 105 ms and smooths rpm on each shift.
  // Close the exhaust tone on overrun, returning to idle as the clutch opens.
  const overrun = unit((rpm - 1400) / 1200) * (1 - load) * (braking ? 1 : .7);
  const amplitude = (.52 + .29 * load - .13 * overrun) * (exterior?.gain ?? 1);
  const cutoff = (1800 + 3650 * load - 1150 * overrun) * (exterior ? 1.45 : 1);
  const pan = exterior?.pan ?? 0;
  const low = unit((rpm - 1500) / 700) * Math.PI / 2;
  const high = unit((rpm - 3000) / 1200) * Math.PI / 2;
  mix.loop('moto-idle', amplitude * Math.cos(low), rpm / takes['moto-idle'].rpm, pan, cutoff);
  mix.loop('moto-road', amplitude * Math.sin(low) * Math.cos(high), rpm / takes['moto-road'].rpm, pan, cutoff);
  mix.loop('moto-high', amplitude * Math.sin(high), rpm / takes['moto-high'].rpm, pan, cutoff);
}
