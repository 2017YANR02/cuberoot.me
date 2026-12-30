import { expect, it } from 'vitest';
import { preferGridSegment } from '@/lib/video-recon/multi/analysis';
import { camera } from '@/lib/video-recon/multi/camera-fit';
import { cubeGeometry, rigidOrientations } from '@/lib/video-recon/multi/cube-geometry';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';
import { archiveGrid, createGridHistory, gridSearchIndices, restoreGridFrames } from '@/lib/video-recon/multi/grid-film';
import { reorientTurns } from '@/lib/video-recon/multi/grid-grip';
import { joinGrid } from '@/lib/video-recon/multi/grid-join';
import { outerActionsFor } from '@/lib/video-recon/multi/grid-readout';
import { disambiguateGridAliases } from '@/lib/video-recon/multi/grid-verify';
import type { GridEvidence } from '@/lib/video-recon/multi/grid-readout';
import { supportedGridPath } from '@/lib/video-recon/multi/grid-lock';
import type { GridFrame } from '@/lib/video-recon/multi/grid-observation';
import { rigidGridFlicks } from '@/lib/video-recon/multi/grid-rigid';
import type { MultiResult } from '@/lib/video-recon/multi/types';

const puzzle = cubeGeometry(4);
const sequence = "Rw F U B2 L D2' Rw' Fw U2 R' U R".split(' ');
const moves = sequence.map((token, i) => ({ token, start: 11 + i / 5, end: 11.13 + i / 5, uncertain: false }));
const scramble = sequence.slice().reverse().map(token => puzzle.turns.find(t => t.token === token)!.inverse).join(' ');
const prefix = {
  event: '444', puzzle: '444', status: 'partial', segment: { kind: 'prefix', start: 11, end: moves[8].end, setup: scramble },
  moves: moves.slice(0, 9), scramble, elapsedMs: 20, coverage: 1, frames: 90,
} satisfies MultiResult;

it('counts only non-uncertain draft moves when comparing an anchored grid segment', () => {
  const draft = { ...prefix, segment: undefined, moves: moves.map(m => ({ ...m, uncertain: true })) };
  const anchored = { ...prefix, coverage: .08 };
  expect(preferGridSegment(draft, anchored)).toBe(true);
  const mixed = (n: number) => ({ ...draft, moves: moves.map((m, i) => ({ ...m, uncertain: i >= n })) });
  expect(preferGridSegment(mixed(2), anchored)).toBe(true);
  expect(preferGridSegment(mixed(anchored.moves.length), anchored)).toBe(false);
  expect(preferGridSegment(draft, { ...anchored, segment: undefined })).toBe(false);
  expect(preferGridSegment(draft, { ...anchored, moves: [] })).toBe(false);
  expect(preferGridSegment(draft, { ...anchored, moves: draft.moves })).toBe(false);
  expect(preferGridSegment({ ...draft, status: 'matched' }, anchored)).toBe(false);
  expect(preferGridSegment({ ...draft, moves }, anchored)).toBe(false);
  expect(preferGridSegment({ ...draft, puzzle: 'sq1' }, { ...anchored, puzzle: 'sq1' })).toBe(false);
});

it('joins overlapping evidence only when all sticker identities agree under a consistent change of grip', () => {
  const state = playTurns(puzzle, [...puzzle.parse(scramble), ...sequence.slice(0, 4)]);
  for (const grip of rigidOrientations(puzzle)) {
    const rewrite = reorientTurns(puzzle, grip);
    const transformed = moves.slice(4).map(m => ({ ...m, token: rewrite(m.token)!.token }));
    // A new orientation on both paths must agree at the handoff while the
    // terminal frame stays in the colour coordinates of the solved cube.
    const given = playTurns(puzzle, puzzle.parse(scramble));
    const rotated = applyTurn(given, grip);
    const start = {
      ...prefix, initialGrip: grip.token, moves: prefix.moves.map(m => ({ ...m, token: rewrite(m.token)!.token })),
    };
    const match = joinGrid(puzzle, start, state, moves.slice(4));
    expect(match?.overlap).toBe(5);
    expect(match?.moves).toEqual(moves);
    expect(playTurns(puzzle, transformed.map(m => m.token), playTurns(puzzle, start.moves.slice(0, 4).map(m => m.token), rotated)))
      .toEqual(applyTurn(puzzle.solved, grip));
  }
});

it('rejects an unseen gap, a wrong centre state, a shifted time base and an uncertain overlap', () => {
  const state = playTurns(puzzle, [...puzzle.parse(scramble), ...sequence.slice(0, 4)]);
  const tail = moves.slice(4);
  expect(joinGrid(puzzle, prefix, state, tail.map(m => ({ ...m, start: m.start + .7, end: m.end + .7 })))).toBeUndefined();
  expect(joinGrid(puzzle, prefix, playTurns(puzzle, ['2R'], state), tail)).toBeUndefined();
  expect(joinGrid(puzzle, prefix, state, tail.map((m, i) => ({ ...m, uncertain: i === 2 })))).toBeUndefined();
  const next = playTurns(puzzle, sequence.slice(4, 9), state);
  expect(joinGrid(puzzle, prefix, next, moves.slice(9))).toBeUndefined();
  expect(supportedGridPath(puzzle, [], [])).toBeUndefined();
});

function frame(time: number, ink: Uint8Array): GridFrame {
  return { time, width: ink.length, height: 1, ink, light: new Uint8Array(ink.length), candidates: [] };
}

it('reuses observed 25 fps frames without accepting a dropped picture or a duplicated turn', () => {
  const sample = (fps: number) => Array.from({ length: fps + 1 }, (_, k) => frame(7.01 + k / fps, new Uint8Array(4)));
  const film = sample(25);
  const indices = gridSearchIndices(film)!;
  expect(indices).toHaveLength(31);
  expect([...new Set(indices)]).toEqual(film.map((_, k) => k));
  expect(gridSearchIndices(sample(30))).toBeUndefined();
  expect(gridSearchIndices(film.filter((_, k) => k !== 9))).toBeUndefined();
  const track: NonNullable<MultiResult['diagnostics']>['track'] = indices.map(i => ({
    time: film[i].time, pose: [0, 0, 1, 0, 0, 0, 0], fit: 1, motion: 0,
  }));
  const result: MultiResult = {
    ...prefix, status: 'matched', segment: undefined, frames: indices.length,
    moves: moves.map((m, i) => ({ ...m, start: track[i * 2].time, end: track[i * 2 + 2].time })),
    diagnostics: { version: 'grid-sweep-1', anchor: 30, width: 4, height: 1, overlap: 5, track,
      finishScore: 1, candidates: 4, intervals: moves.map((_, i) => ({ from: i * 2, to: i * 2 + 2, peak: i * 2 + 1 })) },
  };
  const normalized = restoreGridFrames(result, film, indices)!;
  expect(normalized.frames).toBe(film.length);
  expect(normalized.diagnostics?.anchor).toBe(film.length - 1);
  expect(normalized.diagnostics?.track.map(t => t.time)).toEqual(film.map(f => f.time));
  expect(normalized.coverage).toBe(1);
  expect(restoreGridFrames({ ...result, status: 'partial' }, film, indices)).toBeUndefined();
  result.diagnostics!.overlap = 0;
  expect(restoreGridFrames(result, film, indices)).toBeUndefined();
  result.diagnostics!.overlap = 5;
  const i = indices.findIndex((v, k) => k > 0 && indices[k - 1] === v);
  result.diagnostics!.intervals[0] = { from: i - 1, to: i, peak: i };
  result.moves[0].start = result.moves[0].end = track[i].time;
  expect(restoreGridFrames(result, film, indices)).toBeUndefined();
});

it('retains the exact sticker confidence through long runs and high-entropy colour maps', () => {
  for (const size of [1, 254, 255, 256, 4000]) {
    for (const ink of [new Uint8Array(size).fill(0xfc), Uint8Array.from({ length: size }, (_, i) => i % 256),
      Uint8Array.from({ length: size }, (_, i) => i % 271 >= 266 ? i % 2 : 15)]) {
      const { stored, bytes } = archiveGrid(frame(11.35, ink));
      expect(stored.ink).toEqual(ink);
      expect(stored.time).toBe(11.35);
      expect(bytes).toBeLessThanOrEqual(ink.length);
    }
  }
});

it('rolls a full rewind archive forward without losing the newest consecutive samples', () => {
  const history = createGridHistory(16);
  const samples = [0, 1, 2, 3].map(i => frame(70 + i / 30, Uint8Array.from({ length: 8 }, (_, j) => i + j)));
  for (const sample of samples) history.add(sample);
  const tail = history.drain();
  expect(tail.map(f => f.time)).toEqual(samples.slice(-2).map(f => f.time));
  expect(tail.map(f => f.ink)).toEqual(samples.slice(-2).map(f => f.ink));
  expect(history.drain()).toEqual([]);
});

it('keeps a real undo with a visible intermediate view even during one very fast motion', () => {
  const pose = camera({ x: 32, y: 32, scale: 9, yaw: .4, roll: 0, pitch: .4, perspective: .03 });
  const frames = [0, .033, .066].map(t => frame(t, new Uint8Array(64)));
  const actions = ["Rw", "Rw'"];
  const points = frames.map((_, i) => ({
    pose, index: i, to: i + 1, agreement: .95, coverage: .82, mass: 8, shift: .1, gain: 3,
    action: puzzle.turns.find(t => t.token === actions[i]), state: playTurns(puzzle, actions.slice(0, i)),
  }));
  expect(rigidGridFlicks(puzzle, frames, points)).toHaveLength(3);
  const ambiguous = points.map((p, i) => i === 1 ? { ...p, agreement: .2 } : p);
  expect(rigidGridFlicks(puzzle, frames, ambiguous).some(t => t.action)).toBe(false);
  frames[2].time = .21;
  expect(rigidGridFlicks(puzzle, frames, ambiguous)).toHaveLength(3);
});

it('maps wide and inner NxN turns onto a valid reduced boundary permutation', () => {
  for (const order of [4, 5, 6, 7]) {
    const full = cubeGeometry(order);
    const actions = outerActionsFor(order);
    expect(actions.length).toBeGreaterThan(24);
    for (const action of actions) {
      expect(full.parse(action.token)).toEqual([action.token]);
      expect(new Set(action.to).size).toBe(54);
      expect(action.spins[0].slots.length).toBeGreaterThan(0);
      if (action.token.endsWith('2')) {
        const reverse = actions.find(t => t.token === action.inverse);
        expect(reverse?.to).toEqual(action.to);
        expect(reverse?.spins[0].radians).toBe(-action.spins[0].radians);
        expect(reverse?.spins[0].slots).toEqual(action.spins[0].slots);
      }
    }
  }
});

it('uses full stickers to disambiguate a reduced outer move from a wide layer', () => {
  const full = cubeGeometry(7);
  const wide = full.turns.find(t => t.token === '3Rw')!;
  const state = playTurns(full, [wide.inverse]);
  const fullValues = new Float32Array(state.length * 6);
  const fullCounts = new Float32Array(state.length);
  for (let i = 0; i < state.length; i++) {
    fullValues[6 * i + state[i]] = 1;
    fullCounts[i] = 1;
  }
  const row = { fullValues, fullCounts } as unknown as GridEvidence;
  const result = disambiguateGridAliases(full, [row], [{ token: 'R', from: 0, to: 1 }]);
  expect(result.steps[0].token).toBe('3Rw');
  expect(result.changed).toBe(1);
});

it('preserves the observed outer corners when one blurry frame favours a single inner slice', () => {
  const puzzle = cubeGeometry(4);
  // The two temporal searches agree on U. The instantaneous width vote
  // comes from a misaligned frame that looks exactly like 2U.
  const state = playTurns(puzzle, ["2U'"]);
  const fullCounts = new Float32Array(state.length).fill(1);
  const fullValues = new Float32Array(6 * state.length);
  for (let i = 0; i < state.length; i++) fullValues[6 * i + state[i]] = 1;
  const row = { fullValues, fullCounts } as unknown as GridEvidence;
  const steps = [{ token: 'U', from: 0, to: 1 }];
  const result = disambiguateGridAliases(puzzle, [row], steps);
  expect(result.steps).toEqual(steps);
  expect(result.changed).toBe(0);
});
