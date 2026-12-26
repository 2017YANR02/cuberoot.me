import { timerEventNxnSize } from '@cuberoot/shared/timer/event-catalog';
import { isTimerEventId } from '@cuberoot/shared/timer/types';
import { unfoldedGrid, WCA_COLORS, CUBE_FACE_LETTERS, STROKE_W } from '@cuberoot/shared/cube-unfolded-svg';
import { simulateNxN, FACE_L, FACE_B, FACE_D } from '@cuberoot/shared/nnn-sim';
import { PyraminxState, pyraNetGeometry, PYRA_DEFAULT_COLORS, PYRA_FACE_LABELS, PYRA_STICKERS_PER_FACE } from '@cuberoot/puzzle-render-core/pyraminx-svg';
import { SkewbState, skewbNetGeometry, SKEWB_DEFAULT_COLORS, SKEWB_FACE_LABELS, SKEWB_STICKERS_PER_FACE } from '@cuberoot/puzzle-render-core/skewb-svg';

function rgb(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16 & 255) / 255, (value >> 8 & 255) / 255, (value & 255) / 255];
}

/** Native Canvas consumes the same sticker order, colors and nets as the SVG renderers. */
export function nativeScramblePreview(event: string, scramble: string, facelets: string) {
  if (event === 'pyra' || event === 'skewb') {
    const pyra = event === 'pyra';
    const state = pyra ? new PyraminxState() : new SkewbState();
    state.applyAlgorithm(scramble);
    const net = pyra ? pyraNetGeometry() : skewbNetGeometry();
    const palette = pyra ? PYRA_FACE_LABELS.map(f => PYRA_DEFAULT_COLORS[f])
      : SKEWB_FACE_LABELS.map(f => SKEWB_DEFAULT_COLORS[f]);
    const count = pyra ? PYRA_STICKERS_PER_FACE : SKEWB_STICKERS_PER_FACE;
    const cells = net.cells.map(({ points, face, slot }) => ({
      points, color: rgb(palette[Math.floor(state.image[face][slot] / count)]),
    }));
    return { width: net.width, height: net.height, stroke: 1, cells };
  }

  const n = isTimerEventId(event) ? timerEventNxnSize(event) : null;
  if (!n || n > 7) return null;
  if (n === 3 && !/^[URFDLB]{54}$/.test(facelets)) return null;
  const posit = n === 3 ? null : simulateNxN(n, scramble);
  const grid = unfoldedGrid(n);
  const cells = CUBE_FACE_LETTERS.flatMap((face, f) => Array.from({ length: n * n }, (_, i) => {
    const x = i % n, y = Math.floor(i / n);
    // The simulator stores left/back horizontally and down vertically mirrored.
    const index = posit
      ? posit[f * n * n + (f === FACE_D ? n - 1 - y : y) * n + (f === FACE_L || f === FACE_B ? n - 1 - x : x)]
      : CUBE_FACE_LETTERS.indexOf(facelets['URFDLB'.indexOf(face) * 9 + i] as typeof face);
    return { x: grid.faces[f][0] + x, y: grid.faces[f][1] + y, color: rgb(WCA_COLORS[index]) };
  }));
  return { width: grid.width, height: grid.height, stroke: STROKE_W, cells };
}
