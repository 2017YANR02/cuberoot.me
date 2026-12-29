import { describe, expect, it } from 'vitest';
import { Color, Matrix4, Vector3 } from 'three';
import { SIZE } from '@cuberoot/puzzle-render-core/engine/define';
import Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { engineHomeSid } from '@cuberoot/puzzle-render-core/engine/nxn/netIndex';
import { createReplayDriver } from '@cuberoot/puzzle-render-core/replay/mountReplayCube';
import { cubeGeometry, rigidOrientations } from '@/lib/video-recon/multi/cube-geometry';
import { applyTurn, playTurns } from '@/lib/video-recon/multi/geometry';

describe.each([2, 3, 4, 5, 6, 7])('video geometry for order %i', order => {
  const puzzle = cubeGeometry(order);
  const n2 = order * order;
  const slotId = (face: string, index: number) => 'URFDLB'.indexOf(face) * n2 + index;

  it('projects the same sticker centers, colors and signed sweeps as Blender input', () => {
    const cube = new Cube(order, false, { useStackKernel: false });
    const driver = createReplayDriver(cube);
    const ir = cube.instancedRenderer;
    try {
      ir.staticSticker.geometry.computeBoundingBox();
      const capZ = ir.staticSticker.geometry.boundingBox!.max.z;
      const ids = ir.stickerSlots.map(({ cubeletInitial, face }) => {
        const sid = engineHomeSid(cubeletInitial, face, order);
        return slotId(sid[0], Number(sid.slice(1)));
      });
      const positions = () => ir.stickerSlots.map(({ cubeletInitial, localMat }) => {
        const matrix = ir.getCubeletRenderMatrix(cubeletInitial, new Matrix4())!.multiply(localMat);
        return new Vector3(0, 0, capZ).applyMatrix4(matrix).multiplyScalar(3 / (SIZE * order));
      });
      const colors = ids.map((_, i) => {
        const color = new Color();
        ir.staticSticker.getColorAt(i, color);
        return color.getHexString();
      });
      expect(colors).toEqual(ids.map(id => puzzle.palette[puzzle.solved[id]]));
      const moves = ['R', "L2'", "D'", 'F2', 'B', 'U', 'y', 'x2', "z'"];
      if (order >= 3) moves.push("Rw'", 'u', 'M', "E'", "S2'");
      if (order >= 4) moves.push('2L', '2R2', "2-3D'", '2-3B2', "3Fw2'", "2-3Lw'");
      if (order >= 6) moves.push('3L', '3R2', "3Uw'", "3-5F'");
      for (const move of moves) {
        const [token] = puzzle.parse(move);
        const turn = puzzle.turns.find(t => t.token === token)!;
        const spin = turn.spins[0];
        const moving = new Set(spin.slots);
        const axis = new Vector3(...spin.axis);
        // A half turn and its reverse share a permutation but have different paths.
        driver.animate(move, 0.45);
        const errors = positions().map((v, i) => {
          const expected = new Vector3(...puzzle.slots[ids[i]].center);
          if (moving.has(ids[i])) expected.applyAxisAngle(axis, spin.radians * 0.45);
          return v.distanceTo(expected);
        });
        expect(Math.max(...errors), move).toBeLessThan(1e-5);
        driver.commit(move);
        // Unique tile IDs also detect rotations within a uniform face and IDs > 255.
        const actual = cube.serializePictureFacelets().map(tile => slotId(tile.face, tile.index));
        expect(actual.every((id, i) => turn.to[id] === i), move).toBe(true);
        driver.commit(turn.inverse);
      }
    } finally {
      driver.dispose();
      cube.dispose();
    }
  });

  it('searches every inner layer once per physical move and inverts all accepted turns', () => {
    const candidates = puzzle.turns.filter(t => !t.setupOnly && !t.rotation);
    const permutations = new Set(candidates.map(t => t.to.join(',')));
    expect(permutations.size).toBe(candidates.length);
    if (order >= 5) {
      const [token] = puzzle.parse("2-3Lw'");
      expect(puzzle.parse("2-3L'")).toEqual([token]);
      expect(candidates.some(t => t.token === token)).toBe(true);
    }
    for (const face of 'URFDLB') {
      for (let depth = 2; depth < order; depth++) {
        expect(candidates.some(t => t.token === (depth === 2 ? '' : depth) + face + 'w')).toBe(true);
        if (depth <= order / 2) expect(candidates.some(t => t.token === depth + face)).toBe(true);
      }
    }
    const turns = new Map(puzzle.turns.map(t => [t.token, t]));
    for (const turn of puzzle.turns) {
      const inverse = turns.get(turn.inverse)!;
      expect(turn.to.every((j, i) => inverse.to[j] === i), turn.token).toBe(true);
    }
  });

  it('produces exactly 24 rigid, invertible and playable grip hypotheses', () => {
    const orientations = rigidOrientations(puzzle);
    expect(orientations).toHaveLength(24);
    expect(new Set(orientations.map(t => t.to.join(','))).size).toBe(24);
    const state = playTurns(puzzle, puzzle.parse("F U2 R B'"));
    for (const grip of orientations) {
      const rotated = applyTurn(state, grip);
      expect(rotated).toEqual(playTurns(puzzle, puzzle.parse(grip.token), state));
      expect(playTurns(puzzle, puzzle.parse(grip.inverse), rotated)).toEqual(state);
      for (const spin of grip.spins) {
        const axis = new Vector3(...spin.axis);
        const error = puzzle.slots.map(({ center }, i) => new Vector3(...center)
          .applyAxisAngle(axis, spin.radians).distanceTo(new Vector3(...puzzle.slots[grip.to[i]].center)));
        expect(Math.max(...error)).toBeLessThan(1e-8);
      }
    }
  });
});

it('refuses unknown or invalid layers without silently truncating the scramble', () => {
  for (const order of [0, 1, NaN, 2.5, 8]) expect(() => cubeGeometry(order)).toThrow();
  const puzzle = cubeGeometry(4);
  expect(puzzle.parse('')).toEqual([]);
  expect(puzzle.parse("r 2Uw 2R 2L'")).toEqual(['Rw', 'Uw', '2R', "2L'"]);
  for (const move of ['0U', '5U', '5Fw', '2-5L', '3-2R', 'R0', 'U3', 'Sx', 'Ru', 'xw', 'B?']) {
    expect(() => puzzle.parse(`R ${move} U`)).toThrow();
  }
  expect(() => cubeGeometry(2).parse('M')).toThrow();
});
