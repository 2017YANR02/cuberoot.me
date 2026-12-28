import type { NxnPlayItem } from '../nxnPlayItems';
import type { handCurves, MarkedMotionProblem } from './hands/handsRig';
import { frameBatch } from './handClock';
import type { HandFrame } from './hands/handFrames';

export type StepCommand = { step: number; pair: boolean; push: boolean };
export type TurnCommand = number | StepCommand | {
  action: string; ticks: number; curve: keyof typeof handCurves | 'linear' | 'ease-out'; direction?: 1 | -1;
};
export interface StreamInput {
  items: readonly NxnPlayItem[];
  written: readonly NxnPlayItem[];
  relay: boolean;
  start: number;
  framesPerBeat: number;
  stickerSurfaceHeight: number;
}
// Acknowledge batches, keeping a bounded queue even when the tab is hidden.
export type Request = { id: number; input?: StreamInput } | { id: number; consumed: number };
export type SolvedFrame = { id: number; pose: HandFrame; commands: TurnCommand[]; done: boolean };
export type Response = SolvedFrame | { id: number; error: string } | { id: number; problem: MarkedMotionProblem };

export class HandStream {
  private worker = new Worker(new URL('./handPlayback.worker.ts', import.meta.url), { type: 'module' });
  private id = 0;
  private failed = false;
  private receive?: (data: Response) => void;

  constructor() {
    this.worker.onmessage = ({ data }: MessageEvent<Response>) => {
      if (data.id === this.id) this.receive?.(data);
    };
    this.worker.onerror = event => {
      this.failed = true;
      this.receive?.({ id: this.id, error: event.message });
    };
  }

  run(input: StreamInput, receive: (data: Response) => void) {
    if (this.failed) return false;
    const id = ++this.id;
    try {
      this.worker.postMessage({ id, input } satisfies Request);
      this.receive = receive;
      return true;
    } catch {
      // Custom lesson curves may contain functions. Keep them on the local solver.
      return false;
    }
  }

  consumed(count: number) {
    if (count % frameBatch === 0) this.worker.postMessage({ id: this.id, consumed: count } satisfies Request);
  }

  cancel() {
    this.receive = undefined;
    this.worker.postMessage({ id: ++this.id } satisfies Request);
  }

  dispose() {
    this.receive = undefined;
    this.worker.terminate();
  }
}
