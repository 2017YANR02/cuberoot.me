import { createVideoWorker } from '../engine/worker-assets';
import { videoPuzzle, type MultiIssue, type MultiProgress, type MultiResult, type MultiReviewRequest } from './types';

export type MultiPacket =
  | { type: 'progress'; progress: MultiProgress }
  | { type: 'result'; result: MultiResult }
  | { type: 'failure'; issue: MultiIssue; frameTimes: number[] };

/** One worker owns a single review. Termination interrupts even a synchronous
 * search, and the detached callbacks cannot publish into a subsequent take. */
export function reviewMultiVideo(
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
