import { ALL_FORMATS, AudioBufferSink, BlobSource, Input } from 'mediabunny';
import { alignTurns } from './turn-alignment';
import type { ManualPlan } from './manual-timing';
import { scanFrames } from './scan-frames';
import { audioBlockWindows } from './timing';
import { sampleHeight as height, sampleWidth as width, ticks, turnAudio, turnMotion } from './turn-signals';
import type { Source } from './project';

async function picture(input: Input, source: Source, start: number, stop: number, signal: AbortSignal) {
  const fps = Math.min(60, source.timeline?.fps || 30);
  const motion = turnMotion();
  const values: number[] = [];
  for await (const frame of scanFrames(input, source, { width, height, fps, start, stop }, signal)) {
    values.push(frame ? motion(frame.pixels) : 0);
  }
  return { values, fps };
}

async function sound(input: Input, { timeline }: Source, start: number, stop: number, signal: AbortSignal) {
  const track = await input.getPrimaryAudioTrack();
  if (!track) return;
  const sink = new AudioBufferSink(track);
  const audio = turnAudio(Math.ceil((stop - start) * ticks));
  for (const window of audioBlockWindows(timeline, track.number, start, stop)) {
    for await (const { buffer, timestamp } of sink.buffers(window.start, window.end)) {
      signal.throwIfAborted();
      const rate = buffer.sampleRate;
      const a = Math.max(0, Math.ceil((window.start - timestamp) * rate));
      const b = Math.ceil((window.end - timestamp) * rate);
      if (b <= a) continue;
      audio.add(buffer.getChannelData(0).subarray(a, b), rate, window.blockOffset + timestamp + a / rate - window.start);
    }
  }
  return audio.levels();
}

export async function scanTurns(source: Source, start: number, stop: number, signal: AbortSignal) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(source.file) });
  const dispose = () => input.dispose();
  signal.addEventListener('abort', dispose, { once: true });
  try {
    // Unsupported codecs and missing tracks degrade independently.
    const video = await picture(input, source, start, stop, signal).catch(() => undefined);
    signal.throwIfAborted();
    const audio = await sound(input, source, start, stop, signal).catch(() => undefined);
    signal.throwIfAborted();
    return { video, audio };
  } finally {
    signal.removeEventListener('abort', dispose);
    input.dispose();
  }
}

export async function syncTurns(plan: ManualPlan, source: Source, start: number, stop: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const signals = await scanTurns(source, start, stop, signal);
  return alignTurns(plan, start, stop, signals);
}
