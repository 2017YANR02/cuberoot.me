import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, mkdtemp, rm, statfs } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { trackingPacket } from '@/lib/video-recon/multi/native/tracking-preview';
import { reviewTimeLimitMs } from '@/lib/video-recon/multi/time-budget';
import type { MultiPacket } from '@/lib/video-recon/multi/client';
import { MAX_LOCAL_EXCLUSIONS, type MultiProgress } from '@/lib/video-recon/multi/types';
import { analyzeLocalFour } from '@/scripts/video-recon-data/four/local-analysis.mjs';
import { analyzeLocalNxN } from '@/scripts/video-recon-data/nxn/local-analysis.mjs';
import { fourFirst } from '@/scripts/video-recon-data/local-reader-order.mjs';
import { webReviewEnvironment } from '@/scripts/video-recon-data/training-monitor.mts';

export const runtime = 'nodejs';
const headers = { 'Cache-Control': 'private, no-store', 'Cross-Origin-Resource-Policy': 'same-origin' };
const gib = 1024 ** 3;
// Bound native processes, including uploads. Additional tabs can use their
// own browser worker without waiting for another solve's deadline.
const nativeReviewLimit = 2;
let activeReviews = 0;

// The native tracker already selected the moving puzzle. Reuse the worker's
// pose and sticker readers on that crop only, without feeding it back to search.
function trackingReader(file: string, order: number) {
  const puzzle = cubeGeometry(order);
  let last: number | undefined;
  return () => {
    try {
      const stamp = statSync(file, { throwIfNoEntry: false })?.mtimeMs;
      if (stamp == null || stamp === last) return;
      last = stamp;
      return trackingPacket(readFileSync(file), puzzle);
    } catch {
      // A missing preview must not interrupt the analysis stream.
      return;
    }
  };
}

// A localhost tab can submit only the bytes of its own recording. No file
// paths, saved solutions, executable names or other CLI arguments are accepted.
function localPage(request: Request) {
  const h = request.headers;
  const host = h.get('host');
  const peer = h.get('x-forwarded-for');
  return process.env.NODE_ENV === 'development' && process.platform === 'darwin' &&
    !!host && /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/.test(host) &&
    (h.get('x-forwarded-host') ?? host) === host &&
    (!peer || ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(peer)) &&
    h.get('sec-fetch-site') === 'same-origin' &&
    ['http://' + host, 'https://' + host].includes(h.get('origin') ?? '') &&
    h.get('content-type') === 'application/octet-stream' && !h.has('content-encoding');
}

async function receive(body: ReadableStream<Uint8Array>, movie: string, size: number, signal: AbortSignal) {
  const digest = createHash('sha256');
  const prefix = Buffer.alloc(12);
  let count = 0;
  async function* bytes() {
    const reader = body.getReader();
    const cancelRead = () => { void reader.cancel().catch(() => {}); };
    signal.addEventListener('abort', cancelRead, { once: true });
    try {
      for (;;) {
        signal.throwIfAborted();
        const { value, done } = await reader.read();
        if (done) break;
        if (count + value.length > size) throw Error('Unexpected video size');
        if (count < prefix.length) prefix.set(value.subarray(0, prefix.length - count), count);
        count += value.length;
        digest.update(value);
        yield value;
      }
    } finally {
      signal.removeEventListener('abort', cancelRead);
      reader.releaseLock();
    }
  }
  await pipeline(bytes(), createWriteStream(movie, { flags: 'wx', mode: 0o600 }), { signal });
  if (count !== size || (!['ftyp', 'moov', 'mdat', 'wide'].includes(prefix.toString('ascii', 4, 8)) &&
    prefix.readUInt32BE() !== 0x1a45dfa3)) throw Error('Invalid or truncated video');
  return digest.digest('hex');
}

function pixelRect(rect: unknown): rect is number[] {
  return Array.isArray(rect) && rect.length === 4 &&
    rect.every(v => Number.isSafeInteger(v) && v >= 0) && rect[2] > 0 && rect[3] > 0;
}

export async function POST(request: Request) {
  const error = (status: number) => new Response(null, { status, headers });
  if (!localPage(request)) return error(404);
  const size = Number(request.headers.get('content-length'));
  if (!request.body || !Number.isSafeInteger(size) || size < 12 || size > gib) return error(413);
  const start = Number(request.headers.get('x-four-start') ?? NaN);
  const end = Number(request.headers.get('x-four-end') ?? NaN);
  const event = request.headers.get('x-cube-event') ?? '444';
  if (!['444', '555', '666', '777'].includes(event)) return error(400);
  const order = Number(event[0]);
  const seconds = Number(request.headers.get('x-cube-seconds') ?? 0);
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > end - start + .1) return error(400);
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end - start < 3 || end - start > (order === 4 ? 72 : 180))
    return error(400);
  let scramble: string;
  let crop: number[] | undefined;
  let exclusions: number[][] | undefined;
  try {
    scramble = decodeURIComponent(request.headers.get('x-four-scramble') ?? '').trim();
    if (scramble.length > 4096) return error(422);
    if (scramble) cubeGeometry(order).parse(scramble);
    else if (order !== 4) return error(422);
    const selection = request.headers.get('x-cube-crop');
    if (selection !== null) {
      const rect: unknown = JSON.parse(selection);
      if (!scramble || !pixelRect(rect) || Math.min(rect[2], rect[3]) < 64) return error(400);
      crop = rect;
    }
    const excluded = request.headers.get('x-cube-exclusions');
    if (excluded !== null) {
      const boxes: unknown = JSON.parse(excluded);
      if (!scramble || !Array.isArray(boxes) || !boxes.length ||
          boxes.length > MAX_LOCAL_EXCLUSIONS || !boxes.every(pixelRect)) return error(400);
      exclusions = boxes;
    }
  } catch { return error(422); }

  const core = resolve(/* turbopackIgnore: true */ process.cwd(), '../..');
  const job = resolve(core, '../.local-data/video-recon/four');
  const env = webReviewEnvironment(job);
  if (!env) return error(503);
  if (activeReviews >= nativeReviewLimit) return error(429);
  const deadline = AbortSignal.timeout(reviewTimeLimitMs(order));
  const control = new AbortController();
  const signal = AbortSignal.any([request.signal, control.signal, deadline]);
  activeReviews++;
  let dir: string | undefined;
  let streaming = false;
  try {
    const scratch = resolve(core, '../.tmp/scratch');
    await mkdir(scratch, { recursive: true });
    const disk = await statfs(scratch);
    if (disk.bavail * disk.bsize < size + 3 * gib) return error(507);
    dir = await mkdtemp(resolve(scratch, 'four-tab-'));
    const folder = dir;
    const movie = resolve(folder, 'source.mp4');
    const source = await receive(request.body, movie, size, signal);
    const python = resolve(core, '../.local-data/recon-synthetic/c8f7f96/.venv/bin/python');
    const trackingFile = resolve(folder, 'tracking.bin');
    const readTracking = scramble ? trackingReader(trackingFile, order) : undefined;
    const options = {
      env: readTracking ? { ...env, CUBEROOT_TRACKING_PREVIEW: trackingFile } : env,
      python: process.env.VIDEO_RECON_PYTHON || (existsSync(python) ? python : 'python3'),
    };
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (packet: MultiPacket) => {
          if (!control.signal.aborted) controller.enqueue(new TextEncoder().encode(JSON.stringify(packet) + '\n'));
        };
        const report = (progress: MultiProgress) => {
          const preview = progress.preview ?? (progress.phase === 'tracking' ? readTracking?.() : undefined);
          send({ type: 'progress', progress: preview ? { ...progress, preview } : progress });
        };
        try {
          report({ phase: 'decoding', frames: 0, fraction: 0, localNxN: scramble ? true : undefined });
          const dedicated = () => analyzeLocalFour({
            core, movie, source, out: resolve(folder, 'observations'), signal, options,
            report: (p: MultiProgress) => report({ ...p, fraction: Math.min(.99, p.fraction) }),
            request: { start, end, scramble },
          });
          // Each reader gets at most one attempt under the original deadline.
          // A failed first reader can still provide useful failure diagnostics.
          // The sparse reader cannot honour manual regions, even on a retry.
          const allowDedicated = order === 4 && !crop && !exclusions;
          const sparse = allowDedicated && !!scramble && await fourFirst(movie, signal);
          let previous;
          if (sparse) {
            try {
              previous = await dedicated();
            } catch (cause) {
              if (signal.aborted || existsSync(resolve(job, 'resource-stop.json'))) throw cause;
              console.warn('Local four-layer analysis unavailable', cause);
            }
          }
          let result = previous?.status === 'matched' ? previous : undefined;
          if (!result && scramble) {
            try {
              result = await analyzeLocalNxN({
                core, movie, out: resolve(folder, 'nxn'), signal, options, report,
                request: { order, start, end, scramble, seconds: seconds || undefined, crop, exclusions },
              });
            } catch (cause) {
              if (signal.aborted || existsSync(resolve(job, 'resource-stop.json'))) throw cause;
              console.warn('Local grid analysis unavailable', cause);
            }
          }
          signal.throwIfAborted();
          if (!result && !allowDedicated) {
            send({ type: 'failure', issue: 'inconsistent', frameTimes: [] });
            return;
          }
          result ??= sparse ? previous : await dedicated();
          if (!result) throw Error('Both local readers unavailable');
          signal.throwIfAborted();
          send({ type: 'result', result });
        } catch (cause) {
          if (!control.signal.aborted && !request.signal.aborted) {
            console.error('Local four-layer video analysis stopped', cause);
            const stopped = existsSync(resolve(job, 'resource-stop.json'));
            send({ type: 'failure', issue: stopped ? 'local-stop' : deadline.aborted ? 'timeout' : 'local-engine', frameTimes: [] });
          }
        } finally {
          activeReviews--;
          await rm(folder, { recursive: true, force: true });
          if (!control.signal.aborted) controller.close();
        }
      },
      cancel() { control.abort(); },
    });
    const response = new Response(stream, { headers: { ...headers, 'Content-Type': 'application/x-ndjson' } });
    streaming = true; // the stream owns cleanup from here
    return response;
  } catch {
    return error(deadline.aborted ? 408 : 415);
  } finally {
    if (!streaming) {
      activeReviews--;
      if (dir) await rm(dir, { recursive: true, force: true });
    }
  }
}
