import { describe, expect, it } from 'vitest';
import { cubeGeometry, rigidOrientations } from '@/lib/video-recon/multi/cube-geometry';
import { playTurns } from '@/lib/video-recon/multi/geometry';
import { turnPrior } from '@/lib/video-recon/multi/turn-prior';
import { outerTurns } from '@/lib/video-recon/multi/turn-prior-vocabulary';
import { partition } from '../scripts/video-recon-data/turn-prior-corpus.mts';
import { evaluate, fit, parseHistory } from '../scripts/video-recon-data/turn-prior-fit.mts';

describe('reduced cube turn prior', () => {
  it('keeps reverse search in the forward frame across rotations and stops at middle and wide turns', () => {
    const cube = cubeGeometry(4);
    const labels = Uint8Array.from(cube.solved, (_, i) => i);
    const play = (alg: string) => playTurns(cube, cube.parse(alg), labels);
    for (const [rotation, next, mapped] of [['x', 'U', 'F'], ['y', 'F', 'R'], ['z', 'R', 'U'], ["x'", 'D', 'F']]) {
      expect(play(rotation + ' ' + next)).toEqual(play(mapped + ' ' + rotation));
      expect(turnPrior('R', rotation, next, true)).toBe(turnPrior('R', mapped, undefined, true));
    }
    // On a 4x4 each of M/E/S spans both inner layers. Expanding these
    // identities would incorrectly label one physical action as two.
    expect(play('M')).toEqual(play("R L' x'"));
    expect(play('E')).toEqual(play("U D' y'"));
    expect(play('S')).toEqual(play("F' B z"));
    for (const move of ['M', "E'", 'S2', '2R', 'Rw', "3Uw'", 'r', 'invalid']) {
      expect(turnPrior(move, 'R', 'U')).toBe(0);
      expect(turnPrior('F', move, 'U')).toBe(turnPrior('F'));
      expect(turnPrior('F', 'R', move)).toBe(turnPrior('F', 'R'));
    }
    expect(turnPrior('x')).toBe(0);
  });

  it('is exactly invariant under every physical grip relabeling and cannot override strong image margins', () => {
    const puzzle = cubeGeometry(4);
    const faces = 'URFDLB';
    const orientations = rigidOrientations(puzzle).map(grip => outerTurns.map(token => {
      const tile = faces.indexOf(token[0]) * 16;
      return faces[Math.floor(grip.to[tile] / 16)] + token.slice(1);
    }));
    let largest = 0, maxDrift = 0;
    for (let a = 0; a < 18; a++) for (let b = -1; b < 18; b++) for (let c = -1; c < 18; c++) {
      if (b === -1 && c >= 0) continue;
      const score = turnPrior(outerTurns[a], outerTurns[b], outerTurns[c]);
      const oriented = turnPrior(outerTurns[a], outerTurns[b], outerTurns[c], true);
      largest = Math.max(largest, Math.abs(score), Math.abs(oriented));
      for (const grip of orientations) maxDrift = Math.max(maxDrift, Math.abs(score - turnPrior(grip[a], grip[b], grip[c])));
    }
    expect(maxDrift).toBe(0);
    expect(largest).toBeLessThanOrEqual(2);
    expect(turnPrior('U', 'R', 'U', true)).not.toBe(turnPrior('D', 'L', 'D', true));
  });

  it('keeps half-turn spellings equivalent and allows splits and same-face reversals', () => {
    expect(parseHistory("X (R U'2)2 [regrip] R R' // F B")).toEqual(['x', 'R', 'U2', 'R', 'U2', 'R', "R'"]);
    expect(parseHistory('((R U)8)8')).toBeNull();
    expect(parseHistory('R bad-note U')).toBeNull();
    for (const f of 'URFDLB') {
      expect(turnPrior(f + "2'", "F2'", "U2'", true)).toBe(turnPrior(f + '2', 'F2', 'U2', true));
      expect(turnPrior(f, f)).toBeGreaterThan(turnPrior(f + "'", f));
      expect(turnPrior(f + "'", f)).toBeGreaterThanOrEqual(-2);
    }
  });

  it('learns playback-order suffixes and splits held-out competitions and solvers transitively', () => {
    const examples = Array.from({ length: 80 }, () => ['F', 'R', 'U']);
    const grid = fit(examples);
    const right = evaluate([['F', 'R', 'U']], grid).oriented[2];
    const reversed = evaluate([['U', 'R', 'F']], grid).oriented[2];
    expect(right.nll).toBeLessThan(reversed.nll);
    const records = Array.from({ length: 20 }, (_, id) => ({
      id, personId: 'p' + (id === 1 ? 0 : id), compWcaId: 'c' + (id === 2 ? 1 : id), date: '2023-01-01',
    }));
    const split = partition(records);
    expect(split).toEqual(partition([...records].reverse()));
    expect(split.valid).toHaveLength(4);
    const linked = split.train.filter(r => r.id < 3).length;
    expect([0, 3]).toContain(linked);
  });
});
