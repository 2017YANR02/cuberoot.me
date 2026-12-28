import { CanvasSink, type CanvasSinkOptions, type Input } from 'mediabunny';
import { frameSampleTime } from './timing';
import type { Source } from './project';

interface ScanRange extends Pick<CanvasSinkOptions, 'rotation' | 'crop'> { width: number; height: number; fps: number; start: number; stop: number }

// Keep the stop detector and turn alignment on the same edited movie clock.
export async function* scanFrames(input: Input, { timeline }: Source,
  { width, height, start, stop, fps, rotation, crop }: ScanRange, signal: AbortSignal) {
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new Error('Missing video');
  const first = timeline ? 0 : await track.getFirstTimestamp();
  function* times() {
    for (let i = 0; start + i / fps < stop; i++) yield frameSampleTime(timeline, start + i / fps, first);
  }
  const sink = new CanvasSink(track, { width, height, rotation, crop, fit: crop ? 'contain' : 'fill', poolSize: 2 });
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  for await (const frame of sink.canvasesAtTimestamps(times())) {
    signal.throwIfAborted();
    if (!frame) { yield null; continue; }
    ctx.drawImage(frame.canvas, 0, 0);
    yield { pixels: ctx.getImageData(0, 0, width, height).data, timestamp: frame.timestamp };
  }
}
