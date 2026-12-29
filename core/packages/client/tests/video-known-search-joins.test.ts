import { expect, it } from 'vitest';
import { buildColorTimeline } from '@/lib/video-recon/engine/cube-colors';
import { packMeetings, ParallelSearch } from '@/lib/video-recon/pose-fitter/runtime/parallel-search.mjs';
import { SEARCH_MEMORY_ERROR } from '@/lib/video-recon/pose-fitter/runtime/search-memory.mjs';
import sample from './fixtures/video-search-joins.json';

// Replay anonymous worker observations in the browser's packed wire format.
// A matching key alone is insufficient: the reverse suffix must actually solve.
const { scramble, steps, observations } = sample;
const states = buildColorTimeline(scramble, steps).frames;
const solved = buildColorTimeline('', []).initial;
type Result = { status: string; search_direction: string; join_frame_index: number | null; steps: typeof steps };

async function replay(mode: 'join' | 'exhaust' | 'crash' | 'memory') {
  const terminal = Promise.withResolvers<Result>();
  const paths: number[] = [], batches = [0, 0];
  const driver = new ParallelSearch({
    report({result}) {
      if (!['running', 'waiting_for_frames'].includes(result.status)) terminal.resolve(result);
    },
    error: terminal.reject,
    spawn: side => ({
      dispose() {},
      async request(request) {
        if (request.type === 'advance_side') {
          const batch = ++batches[side];
          const running = !side && ['crash', 'memory'].includes(mode);
          if (running && batch === 3) return { status: 'solved', steps, stats: { evaluated_states: batch } };
          if (batch > (running ? 2 : 1)) throw Error('Terminal batch expanded twice');
          // On a path failure, a second forward batch already in flight must be preserved.
          const rows = batch > 1 ? [] : mode === 'exhaust' ? observations.slice(0, 1) : observations;
          return {
            status: running ? 'running' : 'exhausted', stats: { evaluated_states: batch },
            meeting_buffer: packMeetings(rows.map(row => [
              side ? row.reverse : row.forward, row.depth, null, states[row.depth - 1].stickers,
            ])),
          };
        }
        if (request.type === 'path') {
          paths.push(request.node);
          if (mode === 'crash') throw Error('Backward worker unavailable');
          if (mode === 'memory') throw Error(SEARCH_MEMORY_ERROR);
          const row = observations.find(o => o.reverse === request.node)!;
          return {
            state: states[row.depth - 1].stickers,
            steps: row.suffix.map((move, i) => ({ ...steps[row.depth + i], state_moves: [move] })),
          };
        }
        if (request.type === 'complete_join') {
          const row = observations.find(o => o.forward === request.forward_node)!;
          const joined = steps.slice(0, row.depth).concat(request.backward_steps);
          const final = buildColorTimeline(scramble, joined).frames.at(-1)!;
          if (final.colors.some((color, i) => color !== solved[i])) throw Error('Incompatible meeting basis');
          return { status: 'solved', steps: joined, join_frame_index: steps[row.depth - 1].frame_index };
        }
        return { stats: { evaluated_states: 0 } };
      },
    }),
  });
  driver.request({ type: 'init', config: { scramble, state_limit: 100 } });
  driver.request({ type: 'end' });
  return { result: await terminal.promise, paths, batches };
}

it('joins the second hit in a terminal packet after rejecting the first basis', async () => {
  const { result, paths, batches } = await replay('join');
  expect(paths).toEqual([13, 11]);
  expect(batches).toEqual([1, 1]);
  expect(result.join_frame_index).toBe(sample.joined.join_frame_index);
  expect(result.steps.flatMap(s => s.state_moves)).toEqual(sample.joined.moves);
});

it('does not reopen exhausted frontiers after all matches fail validation', async () => {
  const { result, batches } = await replay('exhaust');
  expect(result.status).toBe('exhausted');
  expect(batches).toEqual([1, 1]);
});

it('recovers through forward search after a backward path request fails', async () => {
  const { result, paths, batches } = await replay('crash');
  expect(paths).toEqual([13]);
  expect(batches).toEqual([3, 1]);
  expect(result).toMatchObject({ status: 'solved', search_direction: 'forward', join_frame_index: sample.fallback.join_frame_index });
  expect(result.steps.flatMap(s => s.state_moves)).toEqual(sample.fallback.moves);
});

it('retains hard memory limits during reverse path recovery', async () => {
  await expect(replay('memory')).rejects.toThrow(SEARCH_MEMORY_ERROR);
});
