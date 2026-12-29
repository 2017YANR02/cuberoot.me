import { expect, it } from 'vitest';
import { Matrix4, Vector3, type Mesh, type Object3D } from 'three';
import { parsePyraAlgorithm } from '@cuberoot/shared/pyra-notation';
import { parseSkewbAlgorithm } from '@cuberoot/shared/skewb-notation';
import PyraCube from '@cuberoot/puzzle-render-core/engine/pyra/PyraCube';
import SkewbCube from '@cuberoot/puzzle-render-core/engine/skewb/SkewbCube';
import FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';
import { parseFtoEifMoveGroups } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import { CORNER_FACES, EDGE_FACES } from '@cuberoot/puzzle-render-core/engine/mega/megaState';
import { applyMegaScramble, MEGA_FACE_NAMES, megaSolvedState, megaTurnFace } from '@cuberoot/puzzle-render-core/mega-svg';
import sid from '@/lib/puzzle-image/data/engine-sid-map.json';
import { playTurns, type PuzzleGeometry } from '@/lib/video-recon/multi/geometry';
import { polyGeometry } from '@/lib/video-recon/multi/poly-geometry';
import { rotate } from '@/lib/video-recon/multi/projection';

const ids = (model: PuzzleGeometry) => Uint8Array.from(model.slots, (_, i) => i);

for (const [id, count] of [['skewb', 30], ['pyram', 36], ['fto', 72], ['minx', 132]] as const) {
  it(`keeps ${id} signed sweeps, physical sticker permutations and inverses consistent`, () => {
    const model = polyGeometry(id);
    const home = ids(model);
    expect(model.slots).toHaveLength(count);
    expect(new Set(model.turns.map(t => t.token)).size).toBe(model.turns.length);
    expect(model.parse('')).toEqual([]);
    for (const turn of model.turns) {
      const sequence = [turn.token, turn.inverse];
      expect(model.parse(sequence.join(' '))).toEqual(sequence);
      expect(playTurns(model, sequence, home)).toEqual(home);
      let worstError = 0;
      for (const { axis, radians, slots } of turn.spins) {
        for (const i of slots) {
          for (const key of ['center', 'normal'] as const) {
            const target = model.slots[turn.to[i]][key];
            const after = rotate(model.slots[i][key], axis, radians);
            worstError = Math.max(worstError, Math.hypot(...after.map((v, j) => v - target[j])));
          }
        }
      }
      expect(worstError, turn.token).toBeLessThan(1e-5);
    }
  });
}

// Compare the tracked identities (not just the six colours) with the actual
// scene graph after moves which change the world-to-local grip mapping.
function checkPoses(id: 'pyram' | 'skewb' | 'fto', cube: Object3D, text: string, apply: () => void) {
  const model = polyGeometry(id);
  const sources = playTurns(model, model.parse(text), ids(model));
  const meshes: Mesh[] = [];
  cube.updateMatrixWorld(true);
  cube.traverseVisible(obj => { if (obj.userData.simRole === 'sticker') meshes.push(obj as Mesh); });
  const inverse = meshes.map(mesh => mesh.matrixWorld.clone().invert());
  apply();
  cube.updateMatrixWorld(true);
  expect(meshes).toHaveLength(model.slots.length);
  sources.forEach((source, destination) => {
    const transform = new Matrix4().multiplyMatrices(meshes[source].matrixWorld, inverse[source]);
    const position = new Vector3(...model.slots[source].center).applyMatrix4(transform);
    expect(position.distanceTo(new Vector3(...model.slots[destination].center))).toBeLessThan(1e-5);
  });
}

it('matches the simulator after tip, grip, slice and whole-puzzle turns', () => {
  const pyram = new PyraCube(), skewb = new SkewbCube(), fto = new FtoCube();
  const p = "L' r y b' U Rv Lw R u", s = "x R' U UL y2 D B' z F UR'", f = "U BR' R B' L Bl D' Rw Us' Fo Rt2 Ft Blw2 Us2";
  checkPoses('pyram', pyram, p, () => pyram.applyMovesInstant(parsePyraAlgorithm(p).moves));
  checkPoses('skewb', skewb, s, () => parseSkewbAlgorithm(s).moves.forEach(m => skewb.applyMoveInstant(m)));
  checkPoses('fto', fto, f, () => fto.applyMovesInstant(parseFtoEifMoveGroups(f, 'simulator').groups.flat()));
});

it('agrees with the independent Megaminx scramble renderer on all 132 stickers', () => {
  const model = polyGeometry('minx');
  const keys = [
    ...Array.from({ length: 12 }, (_, i) => `center${i}:${i}`),
    ...EDGE_FACES.flatMap((faces, i) => faces.map(f => `edge${i}:${f}`)),
    ...CORNER_FACES.flatMap((faces, i) => faces.map(f => `corner${i}:${f}`)),
  ];
  const mapping = sid.megaminx as Record<string, string>;
  const order = MEGA_FACE_NAMES.flatMap(f => Array.from({ length: 11 }, (_, i) => keys.indexOf(mapping[f + i])));
  expect(new Set(order).size).toBe(132);
  const compare = (text: string, state: number[][]) => {
    const predicted = playTurns(model, model.parse(text), ids(model));
    expect(order.map(i => predicted[i]), text).toEqual(state.flat().map(i => order[i]));
  };
  MEGA_FACE_NAMES.forEach((face, i) => {
    for (const dir of [1, 2, -1, -2]) {
      const state = megaSolvedState();
      megaTurnFace(state, i, dir);
      compare(face + (Math.abs(dir) === 2 ? '2' : '') + (dir < 0 ? "'" : ''), state);
    }
  });
  const scramble = "R++ D-- R-- D++ U' R-- D-- R++ D++ U";
  compare(scramble, applyMegaScramble(scramble));
  expect(model.parse("C2' A I BF E Uv")).toEqual(["DR2'", 'DL', 'DBL', 'B', 'DBR', 'y']);
});

it('rejects malformed scrambles instead of accepting a valid subsequence', () => {
  for (const [id, text] of [['pyram', 'L 2Rw u'], ['skewb', 'UR x5 F'], ['fto', 'BL BB D'], ['minx', 'R++ D+ U']] as const)
    expect(() => polyGeometry(id).parse(text)).toThrow();
});
