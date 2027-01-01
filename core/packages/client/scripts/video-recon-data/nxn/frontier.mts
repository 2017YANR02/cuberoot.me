/** Temporary parent tables produced by runSearch during this read only.
 * Walking the parents replays every candidate from its own anchor. */
import { assert, bytes, write, type Job } from './job.mts';
import { meetFrontiers, orientedBoardKey } from '../../../lib/video-recon/multi/cube-frontier.ts';
import { applyTurn, type PuzzleGeometry, type Turn } from '../../../lib/video-recon/multi/geometry.ts';

type Node = {
  index: number; frame: number; fit: number; angle: number;
  state: Uint8Array; area: number;
};

const rowSize = 20;

function frontier(data: Uint8Array, puzzle: PuzzleGeometry, origin: Uint8Array, first: number, last: number, step: number) {
  assert(data.length % 4 === 0);
  const aligned = data.byteOffset % 4 ? new Uint8Array(data) : data;
  const a = new Float32Array(aligned.buffer, aligned.byteOffset, aligned.length / 4);
  const [version, n, start, delta, count] = a;
  assert(version === 17001 && n === Number(puzzle.id[0]) && start === first && delta === step);
  assert(count === (last - first) * step + 1);
  const moves = puzzle.turns.filter(t => !t.rotation && !t.setupOnly);
  const offsets = new Uint32Array(count);

  // The packed reader output already contains the parent graph. Keep only
  // the current layer alive when moving forward, and one offset per frame.
  function* layers() {
    let previous: Node[] = [], cursor = 5;
    for (let i = 0; i < count; i++) {
      const width = a[cursor++], nodes: Node[] = [];
      assert(Number.isInteger(width) && width > 0 && width <= 1024 && (i || width === 1));
      offsets[i] = cursor;
      for (let index = 0; index < width; index++, cursor += rowSize) {
        for (let k = cursor; k < cursor + rowSize; k++) assert(Number.isFinite(a[k]));
        const parent = a[cursor], op = a[cursor + 1], prior = previous[parent];
        const fit = a[cursor + 2], mass = a[cursor + 3], angle = a[cursor + 6];
        assert(i ? !!prior : parent === -1 && op === -1);
        assert(op === -1 || moves[op]);
        const state = op < 0 ? prior?.state ?? origin : applyTurn(prior.state, moves[op]);
        const area = (prior?.area ?? 0) + Math.min(1, Math.max(0, fit)) * Math.min(1, mass / (.5 * n * n));
        nodes.push({ index, frame: first + i * step, fit, angle, state, area });
      }
      previous = nodes;
      if (i === count - 1) assert(cursor === a.length);
      yield nodes;
    }
  }

  function chain(node: Node) {
    const positions = new Uint32Array((node.frame - first) * step + 1);
    let index = node.index;
    for (let i = positions.length - 1; i >= 0; i--) {
      const at = offsets[i] + index * rowSize;
      positions[i] = at;
      index = a[at];
    }
    assert(index === -1);
    let state = origin;
    const rows: string[] = [];
    for (const [i, at] of positions.entries()) {
      const move = moves[a[at + 1]];
      if (move) state = applyTurn(state, move);
      rows.push([first + i * step, move?.token ?? '-', ...a.subarray(at + 2, at + rowSize), state.join('')].join(' '));
    }
    assert(state.every((value, i) => node.state[i] === value), 'Invalid parent chain');
    return rows;
  }
  return { layers, chain };
}

// Only the two measured halves up to the meeting are used by the replay.
// Leave the original paths intact for diagnostics and for older readers.
export function recoverFrontier(
  job: Job, folder: string, puzzle: PuzzleGeometry, rotations: readonly Turn[], initial: Uint8Array,
  start: number, finish: number, lo: number, hi: number,
) {
  const forward = folder + '/forward.frontier', backward = folder + '/reverse.frontier';
  if (!job.has(forward) || !job.has(backward) || finish <= start) return;
  const key = orientedBoardKey(rotations, Number(puzzle.id[0]));
  const cuts: Node[][] = [];
  let candidates = 0, count = 0, low = Infinity, high = -Infinity;
  let best: { f: Node; b: Node; score: number; rotation: number } | undefined;
  const reverse = frontier(bytes(job, backward), puzzle, puzzle.solved, finish, lo, -1);
  for (const layer of reverse.layers()) {
    candidates += layer.length;
    if (layer[0].frame >= start) cuts[layer[0].frame] = layer;
  }
  const direct = frontier(bytes(job, forward), puzzle, initial, start, hi, 1);
  for (const layer of direct.layers()) {
    const frame = layer[0].frame;
    if (frame > finish) continue;
    candidates += layer.length;
    const hit = meetFrontiers(layer, cuts[frame], key, (f, b) =>
      f.area + b.area + 4 * (f.fit + b.fit) - 2 * (Math.abs(f.angle) + Math.abs(b.angle)), rotations);
    cuts[frame].length = 0;
    if (!hit.best) continue;
    count++;
    low = Math.min(low, frame);
    high = frame;
    if (!best || hit.best.score > best.score) best = hit.best;
  }
  if (!best) return { candidates };
  write(job, folder + '/forward.matched', direct.chain(best.f).join('\n') + '\n');
  write(job, folder + '/reverse.matched', reverse.chain(best.b).join('\n') + '\n');
  return { candidates, meeting: { count, low, high, frame: best.f.frame, rotation: best.rotation,
    ranks: [best.f.index, best.b.index], quality: best.score } };
}

