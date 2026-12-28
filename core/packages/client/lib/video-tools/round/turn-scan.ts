import { contentZoom } from './content-zoom';
import { scanView, type Framing } from './framing';
import { ALL_FORMATS, AudioSampleSink, BlobSource, Input } from 'mediabunny';
import { alignTurns } from './turn-alignment';
import type { ManualPlan } from './manual-timing';
import { scanFrames } from './scan-frames';
import { audioBlockWindows } from './timing';
import { ticks, turnAudio, turnMotion } from './turn-signals';
import type { Source } from './project';

async function picture(input: Input, source: Source, view: Framing, start: number, stop: number, signal: AbortSignal) {
  const fps = Math.min(60, source.timeline?.fps || 30);
  const track = await input.getPrimaryVideoTrack();
  if (!track) return;
  const zoom = view.table ? await contentZoom(source, start) : 1;
  const sample = scanView(view, await track.getDisplayWidth(), await track.getDisplayHeight(), await track.getRotation(), zoom);
  const motion = turnMotion(sample.width, sample.height);
  const values: number[] = [];
  for await (const frame of scanFrames(input, source, { ...sample, fps, start, stop }, signal)) {
    values.push(frame ? motion(frame.pixels) : 0);
  }
  return { values, fps };
}

async function sound(input: Input, { timeline }: Source, start: number, stop: number, signal: AbortSignal) {
  const track = await input.getPrimaryAudioTrack();
  if (!track) return;
  const sink = new AudioSampleSink(track);
  let buffer = new Float32Array(0);
  const audio = turnAudio(Math.ceil((stop - start) * ticks));
  for (const window of audioBlockWindows(timeline, track.number, start, stop)) {
    // AudioBuffer is not available in dedicated workers. Read one planar
    // channel from each decoded sample and release it before the next packet.
    for await (const sample of sink.samples(window.start, window.end)) {
      try {
        signal.throwIfAborted();
        const { timestamp, sampleRate: rate, numberOfFrames } = sample;
        const a = Math.max(0, Math.ceil((window.start - timestamp) * rate));
        const b = Math.min(numberOfFrames, Math.ceil((window.end - timestamp) * rate));
        if (b <= a) continue;
        if (buffer.length < numberOfFrames) buffer = new Float32Array(numberOfFrames);
        sample.copyTo(buffer, { format: 'f32-planar', planeIndex: 0 });
        audio.add(buffer.subarray(a, b), rate, window.blockOffset + timestamp + a / rate - window.start);
      } finally { sample.close(); }
    }
  }
  return audio.levels();
}

export async function scanTurns(source: Source, view: Framing, start: number, stop: number, signal: AbortSignal) {
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(source.file) });
  const dispose = () => input.dispose();
  signal.addEventListener('abort', dispose, { once: true });
  try {
    // Unsupported codecs and missing tracks degrade independently.
    const video = await picture(input, source, view, start, stop, signal).catch(() => undefined);
    signal.throwIfAborted();
    const audio = await sound(input, source, start, stop, signal).catch(() => undefined);
    signal.throwIfAborted();
    return { video, audio };
  } finally {
    signal.removeEventListener('abort', dispose);
    input.dispose();
  }
}

export async function syncTurns(plan: ManualPlan, source: Source, view: Framing, start: number, stop: number, signal: AbortSignal) {
  signal.throwIfAborted();
  const signals = await scanTurns(source, view, start, stop, signal);
  return alignTurns(plan, start, stop, signals);
}
