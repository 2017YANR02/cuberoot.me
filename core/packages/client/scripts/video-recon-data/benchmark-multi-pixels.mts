/** Decode in presentation order. Geometry is in the movie's display space,
 * then the same crop, flips, rotations and sample clock as multi/decode.ts. */
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cropPixels } from '../../lib/video-recon/engine/source-crop';
import { createReviewSampler, supportsExtraFrames, type ReviewSampling } from '../../lib/video-recon/multi/review-sampling';
import type { ReviewFrame } from '../../lib/video-recon/multi/decode';
import type { MultiReviewRequest, VideoEvent } from '../../lib/video-recon/multi/types';

export type Selection = Partial<Pick<MultiReviewRequest, 'start' | 'end' | 'crop' | 'transform'>>;
interface Probe {
  frames: { best_effort_timestamp: number; duration?: number }[];
  streams: {
    width: number; height: number; time_base: string; sample_aspect_ratio?: string;
    start_time?: string; duration?: string; side_data_list?: { rotation?: number }[];
  }[];
}

/** Standalone decoder checks can sample a stream without an analyzer.
 * Benchmark requests supply the event to enforce its interval limit. */
export function probeClip(file: string, selection: Selection, request?: ReviewSampling & { event?: VideoEvent }) {
  const probe: Probe = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-threads', '2', '-select_streams', 'v:0', '-show_entries',
    'stream=width,height,time_base,start_time,duration,sample_aspect_ratio:stream_side_data=rotation:frame=best_effort_timestamp,duration',
    '-of', 'json', file,
  ], { encoding: 'utf8', maxBuffer: 16 * 1024 ** 2 }));
  const track = probe.streams[0];
  if (!track || !probe.frames.length) throw new Error('Missing video track or frames');
  const [num, den] = track.time_base.split('/').map(Number);
  const tick = num / den;
  const times = probe.frames.map(frame => frame.best_effort_timestamp * tick);
  if (!Number.isFinite(tick) || tick <= 0 || times.some((t, i) => !Number.isFinite(t) || i && t < times[i - 1])) {
    throw new Error('Missing or unordered presentation timestamps');
  }
  const start = selection.start ?? 0;
  const movieEnd = Number(track.duration) > 0 ? Number(track.start_time ?? 0) + Number(track.duration)
    : times.at(-1)! + (probe.frames.at(-1)!.duration ?? 1) * tick;
  const end = Math.min(selection.end ?? movieEnd, movieEnd);
  if (!(Number.isFinite(start) && start >= 0 && Number.isFinite(end) && end > start)) throw new Error('Invalid selection');
  const sampling = request && (request.event === undefined || supportsExtraFrames(request.event, end - start, request.denseFps))
    ? { denseFps: request.denseFps } : undefined;
  const select = createReviewSampler(start, tick, sampling);
  const selected = times.map(t => t >= start - 1e-9 && t < end - 1e-9 ? select(t) : undefined);
  if (!selected.includes('main')) throw new Error('Selection has no samples');

  const rotation = track.side_data_list?.find(d => d.rotation !== undefined)?.rotation ?? 0;
  const [a, b] = (track.sample_aspect_ratio ?? '').split(':').map(Number);
  const displayWidth = a > 0 && b > 0 ? Math.round(track.width * a / b) : track.width;
  const [dw, dh] = rotation % 180 ? [track.height, displayWidth] : [displayWidth, track.height];
  const { crop, transform } = selection;
  if (rotation % 90 || ![0, 90, 180, 270].includes(transform?.rotation ?? 0)) throw new Error('Unsupported rotation');
  if (crop && !(Object.values(crop).every(Number.isFinite) && crop.x >= 0 && crop.y >= 0 && crop.width > 0 && crop.height > 0 &&
    crop.x + crop.width <= 1.000001 && crop.y + crop.height <= 1.000001)) throw new Error('Invalid display crop');
  const area = cropPixels(crop, dw, dh) ?? { x: 0, y: 0, width: dw, height: dh };
  const scale = Math.min(1, 384 / Math.max(area.width, area.height));
  const w = Math.max(1, Math.round(area.width * scale)), h = Math.max(1, Math.round(area.height * scale));
  const [width, height] = (transform?.rotation ?? 0) % 180 ? [h, w] : [w, h];
  // ffmpeg applies the track display matrix automatically before the filters.
  const filters = [
    ...(displayWidth !== track.width ? [`scale=${dw}:${dh}`, 'setsar=1'] : []),
    `crop=${area.width}:${area.height}:${area.x}:${area.y}:exact=1`,
    `scale=${w}:${h}:flags=bilinear`, 'format=rgba',
  ];
  if (transform?.flipH) filters.push('hflip');
  if (transform?.flipV) filters.push('vflip');
  if (transform?.rotation === 90) filters.push('transpose=clock');
  if (transform?.rotation === 180) filters.push('hflip', 'vflip');
  if (transform?.rotation === 270) filters.push('transpose=cclock');
  return {
    times, selected, filters, sampling,
    info: { start, end, tick, rotation, display: [dw, dh], cropPixels: area, transform, width, height, sourceFrames: times.length,
      ...(request && { requestedDenseFps: request.denseFps }) },
  };
}

export async function decodeClip(file: string, plan: ReturnType<typeof probeClip>, add: (frame: ReviewFrame) => Promise<void>) {
  const { width, height } = plan.info;
  const decoder = spawn('ffmpeg', [
    '-nostdin', '-v', 'error', '-xerror', '-threads', '2', '-filter_threads', '1', '-copyts', '-i', file,
    '-map', '0:v:0', '-an', '-sn', '-dn', '-vf', plan.filters.join(','), '-fps_mode', 'passthrough',
    // Keep variable presentation times distinct at the rawvideo muxer too.
    '-c:v', 'rawvideo', '-threads', '1', '-enc_time_base:v', 'demux', '-pix_fmt', 'rgba', '-f', 'rawvideo', 'pipe:1',
  ], { stdio: ['ignore', 'pipe', 'inherit'] });
  let failure: Error | undefined;
  decoder.once('error', error => { failure = error; });
  const closed = new Promise<number | null>(done => decoder.once('close', done));
  const pixels = createHash('sha256');
  const dense = plan.sampling ? createHash('sha256') : undefined;
  const denseFrameTimes: number[] = [];
  const pts = Buffer.alloc(8);
  const bytes = width * height * 4;
  const frameTimes: number[] = [];
  const buffer = Buffer.alloc(bytes);
  let frame = 0, offset = 0;
  try {
    for await (const chunk of decoder.stdout) {
      for (let i = 0; i < chunk.length;) {
        const count = Math.min(bytes - offset, chunk.length - i);
        if (plan.selected[frame]) chunk.copy(buffer, offset, i, i + count);
        i += count;
        offset += count;
        if (offset < bytes) continue;
        if (plan.selected[frame]) {
          const time = plan.times[frame];
          pts.writeDoubleLE(time);
          if (dense) {
            dense.update(pts).update(buffer);
            denseFrameTimes.push(time);
          }
          const sample: ReviewFrame = { time, width, height, data: new Uint8ClampedArray(buffer.buffer, buffer.byteOffset, bytes) };
          if (plan.selected[frame] === 'extra') sample.extra = true;
          else {
            pixels.update(pts).update(buffer);
            frameTimes.push(time);
          }
          // The consumer must finish using the buffer before requesting the next frame.
          await add(sample);
        }
        offset = 0;
        frame++;
      }
    }
    if (await closed !== 0 || offset || frame !== plan.times.length) {
      throw failure ?? new Error(`Decoded ${frame}/${plan.times.length} frames, incomplete bytes ${offset}`);
    }
    return { frameTimes, pixelsSha256: pixels.digest('hex'),
      ...(dense && { ...plan.sampling, denseFrameTimes, densePixelsSha256: dense.digest('hex') }) };
  } finally {
    if (decoder.exitCode === null) decoder.kill();
  }
}
