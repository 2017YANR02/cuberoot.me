import { createVideoWorker } from '../engine/worker-assets';
import { reviewCubeEvent, videoPuzzle, type MultiIssue, type MultiProgress, type MultiResult, type MultiReviewRequest } from './types';
import { reviewTimeLimitMs } from './time-budget';

export type MultiPacket =
  | { type: 'progress'; progress: MultiProgress }
  | { type: 'result'; result: MultiResult }
  | { type: 'failure'; issue: MultiIssue; frameTimes: number[] };

/** One worker owns a single review. Termination interrupts even a synchronous
 * search, and the detached callbacks cannot publish into a subsequent take. */
export async function reviewMultiVideo(
  request: MultiReviewRequest,
  onProgress: (progress: MultiProgress) => void,
  signal: AbortSignal,
): Promise<MultiResult> {
  if (!reviewCubeEvent(request.event)) return reviewInWorker(request, onProgress, signal);
  // Include decoding, model loading and every search pass in one review deadline.
  const started = performance.now();
  const limit = reviewTimeLimitMs(Number(request.event[0]));
  const clock = new AbortController();
  const combined = AbortSignal.any([signal, clock.signal]);
  let last: MultiProgress = { phase: 'decoding', fraction: 0, frames: 0 };
  const elapsed = () => Math.round(performance.now() - started);
  const timedOut = (): MultiResult => ({
    event: request.event, puzzle: videoPuzzle(request.event), scramble: request.scramble,
    status: 'failed', issue: 'timeout', failure: { stage: last.phase, search: last.search },
    frames: last.frames, frameTimes: [], moves: [], coverage: 0, elapsedMs: elapsed(),
  });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<MultiResult>(resolve => {
    timer = setTimeout(() => {
      resolve(timedOut());
      clock.abort();
    }, limit);
  });
  try {
    const review = reviewInWorker(request, progress => {
      if (combined.aborted) return;
      last = progress;
      onProgress(progress);
    }, combined);
    const result = await Promise.race([review, timeout]);
    signal.throwIfAborted();
    if (result.issue === 'timeout' || performance.now() - started >= limit) return timedOut();
    return { ...result, elapsedMs: elapsed() };
  } finally {
    clearTimeout(timer);
  }
}

function reviewInWorker(
  request: MultiReviewRequest,
  onProgress: (progress: MultiProgress) => void,
  signal: AbortSignal,
): Promise<MultiResult> {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    let worker: Worker | undefined;
    let closed = false;
    function close() {
      closed = true;
      signal.removeEventListener('abort', abort);
      if (worker) {
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        worker.terminate();
      }
    }
    function abort() {
      close();
      reject(new DOMException('Review cancelled', 'AbortError'));
    }
    function done(result: MultiResult) {
      close();
      resolve({ ...result, elapsedMs: Math.round(performance.now() - started) });
    }
    function fail(issue: MultiIssue, frameTimes: number[] = []) {
      const { event, scramble } = request;
      done({
        event, puzzle: videoPuzzle(event), status: 'failed', issue, scramble, moves: [],
        frames: frameTimes.length, frameTimes, elapsedMs: 0, coverage: 0,
      });
    }
    if (signal.aborted) return abort();
    signal.addEventListener('abort', abort, { once: true });
    try {
      worker = createVideoWorker('multi');
      worker.onerror = worker.onmessageerror = () => { if (!closed) fail('engine'); };
      worker.onmessage = ({ data }: MessageEvent<MultiPacket>) => {
        if (closed) return;
        if (data?.type === 'progress') {
          try { onProgress(data.progress); }
          catch (error) { close(); reject(error); }
        } else if (data?.type === 'result') done(data.result);
        else if (data?.type === 'failure') fail(data.issue, data.frameTimes);
        else fail('engine');
      };
      worker.postMessage(request);
    } catch {
      fail('engine');
    }
  });
}
