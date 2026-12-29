import { ALL_FORMATS, BlobSource, CanvasSink, Input } from 'mediabunny';
import { detectVideoBars } from '@/lib/video-recon/engine/source-crop';
import { frameSampleTime } from './timing';
import type { Clip } from './project';

// Sample the same frame in the preview, still cover and offline render.
const framing = new WeakMap<File, number>();
export async function contentZoom({ file, timeline }: Clip['source'], time: number) {
  const cached = framing.get(file);
  if (cached) return cached;
  const input = new Input({ formats: ALL_FORMATS, source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return 1;
    const frame = await new CanvasSink(track, { width: 480 }).getCanvas(frameSampleTime(timeline, time, await track.getFirstTimestamp()));
    if (!frame) return 1;
    const bitmap = await createImageBitmap(frame.canvas);
    try {
      const bars = detectVideoBars(bitmap);
      const zoom = bars ? Math.min(1.32, 1 / Math.min(bars.width, bars.height)) : 1;
      framing.set(file, zoom);
      return zoom;
    } finally { bitmap.close(); }
  } catch { return 1; } finally { input.dispose(); }
}
