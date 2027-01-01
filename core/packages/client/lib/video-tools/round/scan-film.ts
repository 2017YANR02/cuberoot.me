import type { Framing } from './framing';
import type { StopSignals } from './locate';
import type { ManualPlan, TurnAlignment } from './manual-timing';

type Stops = { kind: 'stops'; file: File; duration: number; withTurns?: boolean };
type Turns = { kind: 'turns'; file: File; duration: number; view: Framing; plan: ManualPlan; start: number; stop: number };
export type ScanJob = Stops | Turns;
type Result = StopSignals | TurnAlignment | undefined;
export type ScanReply = { time: number } | { result: Result } | { failed: true };

// Never clone a VideoTimeline (it contains methods) or pass pixel buffers
// through the UI. Terminating the worker cancels pending decoder reads too.
export function scanFilm(job: Turns, signal: AbortSignal): Promise<TurnAlignment | undefined>;
export function scanFilm(job: Stops, signal: AbortSignal, progress?: (time: number) => void): Promise<StopSignals>;
export async function scanFilm(job: ScanJob, signal: AbortSignal, progress?: (time: number) => void): Promise<Result> {
  signal.throwIfAborted();
  const worker = new Worker(new URL('./scan-film.worker.ts', import.meta.url), { type: 'module' });
  let cancel: (() => void) | undefined;
  try {
    return await new Promise<Result>((resolve, reject) => {
      const failed = () => reject(signal.reason ?? new Error('Film scan failed'));
      cancel = failed;
      signal.addEventListener('abort', cancel, { once: true });
      worker.onerror = worker.onmessageerror = failed;
      worker.onmessage = ({ data }: MessageEvent<ScanReply>) => {
        if ('time' in data) progress?.(data.time);
        else if ('result' in data) resolve(data.result);
        else failed();
      };
      worker.postMessage(job);
    });
  } finally {
    if (cancel) signal.removeEventListener('abort', cancel);
    worker.terminate();
  }
}
