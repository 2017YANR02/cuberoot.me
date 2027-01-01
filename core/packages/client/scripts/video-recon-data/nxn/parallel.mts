import { strict as assert } from 'node:assert';
import { spawn, type ChildProcess } from 'node:child_process';
import { ParallelSearch } from '../../../lib/video-recon/pose-fitter/runtime/parallel-search.mjs';
import { orientedBoardKey } from '../../../lib/video-recon/multi/cube-frontier.ts';
import type { Turn } from '../../../lib/video-recon/multi/geometry.ts';

type Row = { frame: number; state: Uint8Array };
type Contact = { f: number; r: number; rot: number };
type Timing = { start: number; end: number };
type Request = { type: 'init' | 'end' } | { type: 'advance_side'; budget: number }
  | { type: 'path'; node: number }
  | { type: 'complete_join'; forward_node: number; backward_steps: number; backward_state: Uint8Array };

/** Use the same two independent search queues and same-frame rendezvous as
 * 3x3. Native workers read the immutable observations directly, then offer
 * validated states in batches. The 54-sticker WASM wire format is not used. */
export async function searchPair<T extends Row>(
  commands: [string[], string[]], read: (reverse: boolean) => T[],
  frames: number, order: number, rotations: readonly Turn[],
) {
  const key = orientedBoardKey(rotations, order);
  const paths: T[][] = [], times: Timing[] = [];
  const started = performance.now();
  const seconds = () => (performance.now() - started) / 1000;
  let failure: unknown;
  function side(direction: number) {
    let child: ChildProcess | undefined, cursor = 0;
    const stats = () => ({ evaluated_states: cursor });
    async function run() {
      const [exe, ...args] = commands[direction];
      const start = seconds();
      await new Promise<void>((resolve, reject) => {
        child = spawn(exe, args, { stdio: ['ignore', 'inherit', 'inherit'] });
        child.once('error', reject);
        child.once('close', (code, signal) => {
          child = undefined;
          times[direction] = { start, end: seconds() };
          if (code === 0) resolve();
          else reject(new Error((direction ? 'reverse' : 'forward') + ' reader stopped (' + (signal ?? code) + ')'));
        });
      });
      paths[direction] = read(direction === 1);
    }
    return {
      dispose() { child?.kill(); },
      async request(req: Request) {
        switch (req.type) {
          case 'init': case 'end': return { status: 'running', stats: stats() };
          case 'advance_side': {
            if (!paths[direction]) {
              try { await run(); } catch (error) { failure = error; throw error; }
            }
            const path = paths[direction], begin = cursor;
            cursor = Math.min(path.length, begin + req.budget);
            const records = path.slice(begin, cursor).map((row, i) =>
              [begin + i, row.frame, null, Buffer.from(key(row), 'latin1')]);
            return { status: cursor === path.length ? 'exhausted' : 'running', stats: stats(), meeting_states: records };
          }
          case 'path':
            // The reverse fragment already lives in this process. Pass its
            // endpoint index instead of serializing the whole move prefix.
            return { steps: req.node, state: paths[1][req.node].state };
          case 'complete_join': {
            const f = req.forward_node, r = req.backward_steps, a = paths[0][f];
            assert.equal(a.frame, paths[1][r].frame);
            const rot = rotations.findIndex(g => req.backward_state.every((v, j) => a.state[g.to[j]] === v));
            assert(rot >= 0, 'Incompatible meeting basis');
            return { status: 'contact', contact: { f, r, rot } };
          }
        }
      },
    };
  }
  const abort = new AbortController();
  const contact = await new Promise<Contact | undefined>((resolve, reject) => {
    const search = new ParallelSearch({
      spawn: side, error: reject,
      report({ result }) {
        if (result.bidirectional_fallback) {
          search.dispose();
          reject(failure ?? new Error(result.bidirectional_fallback));
        } else if (result.status === 'contact' || result.status === 'exhausted') resolve(result.contact);
        else if (result.status === 'state_limit') reject(new Error('Incomplete paired search'));
      },
    });
    const cancel = () => { search.dispose(); reject(new Error('Paired search cancelled')); };
    for (const signal of ['SIGINT', 'SIGTERM'] as const) {
      process.once(signal, cancel);
      abort.signal.addEventListener('abort', () => process.off(signal, cancel));
    }
    search.request({ type: 'init', config: { state_limit: frames + 1, diagnostics: false } });
    search.request({ type: 'end' });
  }).finally(() => abort.abort());
  const [f, r] = times;
  return { front: paths[0], back: paths[1], contact, timing: {
    forward: f.end - f.start, reverse: r.end - r.start,
    overlap: Math.max(0, Math.min(f.end, r.end) - Math.max(f.start, r.start)),
    wall: seconds(), contact: contact ? paths[0][contact.f].frame : null,
  } };
}
