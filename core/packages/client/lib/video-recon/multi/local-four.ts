import { apiUrl } from '@/lib/api-base';
import { cropPixels, exclusionPixels } from '../engine/source-crop';
import type { MultiPacket } from './client';
import { MAX_LOCAL_EXCLUSIONS, videoPuzzle, type MultiIssue, type MultiProgress, type MultiResult, type MultiReviewRequest } from './types';

/** Only the loopback development page can run the full reader. Never
 * follow a redirect or submit video bytes to a configured remote API. */
export async function reviewLocalFour(
  request: MultiReviewRequest,
  onProgress: (progress: MultiProgress) => void,
  signal: AbortSignal,
): Promise<MultiResult | undefined> {
  const { start, end, scramble, file, sourceSize } = request;
  const crop = sourceSize && cropPixels(request.crop, sourceSize.width, sourceSize.height);
  if (request.exclusions?.length && (!sourceSize || request.exclusions.length > MAX_LOCAL_EXCLUSIONS)) return undefined;
  const exclusions = sourceSize && exclusionPixels(request.exclusions, sourceSize.width, sourceSize.height)
    .map(({ x, y, width, height }) => [x, y, width, height]);
  // Very narrow selections may not support the native detector's input stride.
  if (crop && Math.min(crop.width, crop.height) < 64) return undefined;
  const began = performance.now();
  const elapsed = () => Math.round(performance.now() - began);
  const fail = (issue: MultiIssue): MultiResult => ({
    event: request.event, puzzle: videoPuzzle(request.event), scramble, issue, status: 'failed', elapsedMs: elapsed(),
    frames: 0, frameTimes: [], coverage: 0, moves: [],
  });
  const url = new URL(apiUrl('/api/local/video-recon/four'), location.href);
  if (url.origin !== location.origin || !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    return fail('local-engine');
  // The loopback upload limit is independent of browser file decoding.
  if (file.size > 1024 ** 3) return undefined;
  if (scramble.length > 4096) return fail('invalid-scramble');
  const report = (progress: MultiProgress) => onProgress(progress.localNxN ? progress : { ...progress, localFour: true });
  report({ phase: 'decoding', fraction: 0, frames: 0 });
  try {
    const response = await fetch(url, {
      method: 'POST', credentials: 'omit', redirect: 'error', mode: 'same-origin', cache: 'no-store', signal,
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Cube-Event': request.event,
        ...(crop ? { 'X-Cube-Crop': JSON.stringify([crop.x, crop.y, crop.width, crop.height]) } : {}),
        ...(exclusions?.length ? { 'X-Cube-Exclusions': JSON.stringify(exclusions) } : {}),
        ...(request.officialSeconds ? { 'X-Cube-Seconds': String(request.officialSeconds) } : {}),
        'X-Four-Start': String(start), 'X-Four-End': String(end), 'X-Four-Scramble': encodeURIComponent(scramble),
      },
      body: file,
    });
    // The browser worker also handles overflow and older single-reader servers.
    if (response.status === 404 || response.status === 429 || response.status === 409) return undefined;
    if (response.status === 408) return fail('timeout');
    if (response.status === 503) return fail('local-stop');
    if (response.status === 413 || response.status === 507) return fail('local-limit');
    if (response.status === 415) return fail('decode');
    if (response.status === 422) return fail('invalid-scramble');
    if (!response.ok || !response.body) return fail('local-engine');
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      signal.throwIfAborted();
      buffer += value;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const row: MultiPacket = JSON.parse(buffer.slice(0, nl));
        buffer = buffer.slice(nl + 1);
        if (row.type === 'progress') report(row.progress);
        if (row.type === 'failure') return fail(row.issue);
        if (row.type === 'result') return row.result.localNxN
          ? { ...row.result, elapsedMs: elapsed() }
          : { ...row.result, localFour: true, elapsedMs: elapsed() };
      }
    }
  } catch {
    signal.throwIfAborted();
  }
  return fail('local-engine');
}
