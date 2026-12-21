import assert from 'node:assert/strict';
import FtoCube from '@cuberoot/puzzle-render-core/engine/fto/FtoCube';
import { faceAxisVec } from '@cuberoot/puzzle-render-core/engine/fto/ftoGeometry';
import { EIF_TO_ENGINE_FACE, parseFtoEifMoveGroups } from '@cuberoot/puzzle-render-core/engine/fto/ftoEifMoves';
import {
  FTO_EIF_FACE_KEYS, ftoEifPieceMask, ftoEifStickerPermutation, type FtoEifStickerKey,
} from '@cuberoot/shared/fto-notation';

const engineFaces = (['U', 'F', 'R', 'L', 'D', 'Bl', 'Br', 'B'] as const).map(face => EIF_TO_ENGINE_FACE[face]);
const axes = engineFaces.map(faceAxisVec);
const at = new Map<string, FtoEifStickerKey>();
for (const key of Object.values(ftoEifStickerPermutation(''))) {
  const mask = ftoEifPieceMask(key);
  const engineMask = engineFaces.reduce<number>((m, f, i) => mask & (1 << i) ? m | (1 << f) : m, 0);
  at.set(key[0] + engineMask, key);
}
assert.equal(at.size, 72);

/** Read the animated model's physical pieces back by position and normal,
 * without using the sticker engine's turn cycles to simulate any movement. */
export function geometryCheck() {
  const cube = new FtoCube();
  return {
    verify(sequence: string, label: string) {
      const { groups, invalid } = parseFtoEifMoveGroups(sequence);
      assert.deepEqual(invalid, [], label);
      cube.reset();
      for (const move of groups.flat()) cube.applyMoveInstant(move);
      const actual: Partial<Record<FtoEifStickerKey, FtoEifStickerKey>> = {};
      for (const piece of cube.pieces) {
        if (!piece.stickerFaces.length) continue;
        const mask = cube.capFacesOf(piece.pivot).reduce((m, f) => m | (1 << f), 0);
        for (const face of piece.stickerFaces) {
          const normal = faceAxisVec(face).applyQuaternion(piece.pivot.quaternion);
          const index = axes.findIndex(axis => axis.dot(normal) > 1 - 1e-7);
          const dest = at.get(FTO_EIF_FACE_KEYS[index] + mask);
          const start = at.get(FTO_EIF_FACE_KEYS[engineFaces.indexOf(face as typeof engineFaces[number])] + piece.homeCapMask);
          assert(start && dest, label + ' invalid face');
          actual[dest] = start;
        }
      }
      assert.deepEqual(actual, ftoEifStickerPermutation(sequence), label + ' diagram / 3D mismatch: ' + sequence);
    },
    dispose: () => cube.dispose(),
  };
}
