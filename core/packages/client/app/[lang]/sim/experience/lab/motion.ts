import { applyAnimFrame, type PieceAnim } from '@cuberoot/puzzle-render-core/engine/pieceAnim';
import type Cube from '@cuberoot/puzzle-render-core/engine/nxn/cube';
import { previewCornerCut, type SpeedPuzzle } from '@cuberoot/puzzle-render-core/engine/nxn/speedCube';
import { parseMegaMoves } from '@cuberoot/puzzle-render-core/engine/mega/megaState';
import { parsePyraMoves } from '@cuberoot/puzzle-render-core/engine/pyra/pyraState';
import { parseSkewbMoves } from '@cuberoot/puzzle-render-core/engine/skewb/skewbState';
import { parseSq1Scramble } from '@cuberoot/puzzle-render-core/engine/sq1/sq1State';
import type { Trial } from './protocol';
import { gearTrain, type Layer } from './tracks';

function layer(cube: Cube, name: Layer) {
  const { x, y, z } = cube.table.groups;
  const middle = Math.floor(cube.order / 2);
  if (name === 'M') return x[middle];
  if (name === 'S') return z[middle];
  if (name === 'U') return y[cube.order - 1];
  const axis = name.endsWith('F') ? z : x;
  return axis[cube.order - (Number.parseInt(name, 10) || 1)];
}

function slice(cube: Cube, t: Trial) {
  const group = layer(cube, t.layer);
  const direction = t.layer === 'M' ? -1 : 1;
  if (t.contact) {
    const { previous, offset, allowed } = t.contact;
    const cut = previewCornerCut(layer(cube, previous), group, previous === 'M' ? -offset : offset, direction);
    if (!cut) throw new Error('Could not acquire the contact preview');
    return {
      seek: (ms: number) => cut.seek(allowed ? t.at(ms) : .3 * Math.sin(Math.PI * Math.min(1, ms / t.time))),
      dispose: cut.dispose,
    };
  }
  if (!group.holdPreview(direction * t.response.step)) throw new Error('Could not acquire the turn preview');
  return {
    seek(ms: number) { group.angle = direction * t.at(ms); },
    dispose() {
      group.angle = 0;
      group.drop();
    },
  };
}

/** A turn is a reversible pose, never committed to the sample's history.
 * The renderer reads the very same pivots as an interactive hand turn. */
export function turn(cube: SpeedPuzzle, t: Trial) {
  if (!('puzzleType' in cube)) return slice(cube, t);
  const { layer, response: { step } } = t;
  let pieces: PieceAnim[];
  switch (cube.puzzleType) {
    case 'clock': {
      const oldPins = cube.pinMask;
      const { mask, corner } = gearTrain(layer);
      cube.setPins(mask);
      return {
        seek(ms: number) { cube.previewWheel(corner, t.at(ms) / step); },
        dispose() { cube.previewWheel(corner, 0); cube.setPins(oldPins); },
      };
    }
    case 'pyraminx': pieces = cube.beginMove(parsePyraMoves(layer)[0]); break;
    case 'skewb': pieces = cube.beginMove(parseSkewbMoves(layer)[0]); break;
    case 'megaminx': pieces = cube.beginMove(parseMegaMoves(layer)[0]); break;
    case 'sq1': pieces = cube.beginMove(parseSq1Scramble(layer)[0]); break;
    default: throw new Error('Unsupported lab puzzle');
  }
  // The normal timeline clamps to the interval [0,1]. Scale the original
  // signed arc instead, to retain negative turns, overshoot and full spins.
  const arcs = pieces.map(piece => piece.angle);
  return {
    seek(ms: number) {
      const fraction = t.at(ms) / step;
      for (let i = 0; i < pieces.length; i++) pieces[i].angle = arcs[i] * fraction;
      applyAnimFrame(pieces, 1);
      cube.dirty = true;
    },
    dispose() { applyAnimFrame(pieces, 0); cube.dirty = true; },
  };
}
