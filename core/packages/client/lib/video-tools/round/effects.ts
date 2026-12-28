import { createLiveTurnVoice } from '@cuberoot/puzzle-render-core/engine/nxn/turn-voice';
import type { PerformanceTrack } from './simulation';

// The short high-frequency contact and the slower, damped mat vibration
// share an onset. No sampled voices or ambient recordings are bundled.
function contact(ctx: BaseAudioContext, output: AudioNode, at: number, pitch: number, level: number) {
  if (at < -.18) return;
  const buffer = ctx.createBuffer(1, Math.ceil(.18 * ctx.sampleRate), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let noise = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate;
    const phase = Math.PI * 2 * pitch * t;
    noise = .56 * noise + .44 * (Math.random() * 2 - 1);
    data[i] = level * (noise * Math.exp(-t * 121) +
      (.61 * Math.sin(phase) + .25 * Math.sin(phase * 1.74) + .17 * noise) * Math.exp(-t * 34));
  }
  const node = ctx.createBufferSource();
  node.buffer = buffer;
  node.connect(output);
  node.start(Math.max(0, at), Math.max(0, -at));
}

// Reuse the same scheduling for preview and each bounded offline audio block.
// Include the tail of a turn that started in the preceding block.
export function scheduleEffects(ctx: BaseAudioContext, track: PerformanceTrack, from: number, to: number) {
  let clock = 0;
  const mechanical = ctx.createGain();
  mechanical.gain.value = .7;
  mechanical.connect(ctx.destination);
  const voice = createLiveTurnVoice(ctx, { now: () => clock, destination: mechanical });
  for (const { start, end, text } of track.turns) {
    if (end < from - .18 || start >= to || /^[xyz]/i.test(text)) continue;
    // In 2R the leading digit selects a layer. Only a suffix like R2
    // or 3Rw2' calls for the second quarter-turn click.
    const target = (/2'?$/.test(text) ? 2 : 1) * (text.includes("'") ? -1 : 1);
    const steps = Math.max(4, Math.min(48, Math.ceil((end - start) * 180)));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      clock = start + (end - start) * t - from;
      voice.motion(target * t * t * (3 - 2 * t), target, 1, i === steps);
    }
  }
  // Diffuse, short reflections rather than repeating speech from the footage.
  const table = ctx.createGain();
  table.connect(ctx.destination);
  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(1, Math.round(ctx.sampleRate * .68), ctx.sampleRate);
  const samples = impulse.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const t = i / ctx.sampleRate;
    if (t > .019) samples[i] = (Math.random() * 2 - 1) * Math.exp(-7 * t);
  }
  room.buffer = impulse;
  const reflections = ctx.createGain();
  reflections.gain.value = .34;
  table.connect(room).connect(reflections).connect(ctx.destination);
  const { pickup, impact, stop } = track;
  for (const [time, pitch, level] of [[pickup, 314, .075], [impact, 157, .32], [impact + .064, 236, .12],
    [stop - .008, 102, .16], [stop + .006, 127, .19]]) {
    if (time < to) contact(ctx, table, time - from, pitch, level);
  }
}
