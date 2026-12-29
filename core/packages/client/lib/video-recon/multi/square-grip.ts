import { applyTurn } from './geometry';
import { project } from './projection';
import { squareCamera } from './square-camera';
import { classifySquare, type SquareSample } from './square-observation';
import { puzzle, tuple } from './square-state';
import type { PixelFrame } from './types';

const opposite = [0, 4, 5, 3, 1, 2];
const hues = [
  [0, 0, 0], [.16, .76, .35], [.86, .1, .11], [1, 1, 1], [.14, .34, .86], [.95, .49, .08],
];
const half = puzzle.turns.find(turn => turn.token === 'y2')!;
const { min, max, round } = Math;

/** The fixed slab has an orange wall in the training view. A red
 * fixed wall (or a continuous red band across the whole waist)
 * identifies the opposite y2 viewing direction. */
export function seesRedWaist({ frame, pose }: SquareSample) {
  const { width, height, ink } = frame;
  const warm = (x: number, y: number) => {
    let red = 0, orange = 0, seen = 0;
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) {
      const u = round(x + i * pose.s * .08), v = round(y + j * pose.s * .08);
      if (u < 0 || v < 0 || u >= width || v >= height) continue;
      const bits = ink[v * width + u], value = (bits & 240) / 240;
      if ((bits & 15) === 2) red += value;
      if ((bits & 15) === 5) orange += value;
      seen++;
    }
    return (red - orange) / max(1, seen);
  };
  const [x, y] = project(squareCamera(pose), puzzle.slots[127].center);
  const fixed = warm(x, y), middle = warm(pose.x, pose.y);
  const right = warm(pose.x + .5 * pose.s, pose.y);
  // With an oblique view, an adjacent blue or green wall can replace
  // the fixed slab at the projected point. Require the entire visible
  // central strip to be red and reject it if the fixed side is orange.
  return fixed > .42 || (middle > .6 && right > .24) ||
    (fixed > -.2 && middle > .48 && right > 0 && warm(pose.x - .5 * pose.s, pose.y) > .55);
}

/** Transform only the cropped recognition stream. The decoder's original
 * surface can be consumed or recycled by the other tracking methods. */
export function swapSquareHues(frame: PixelFrame): PixelFrame {
  const data = frame.data.slice();
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const label = classifySquare(r, g, b) & 15;
    if (label === 0 || label === 3 || label >= 6) continue;
    const light = min(255, max(r, g, b) * 1.06), grey = max(0, min(r, g, b) - 30);
    const target = hues[opposite[label]];
    for (let j = 0; j < 3; j++) data[i + j] = grey + (light - grey) * target[j];
  }
  return { ...frame, data };
}

export const localSquareColors = (state: Uint8Array) => state.map(color => opposite[color] ?? color);
export const localSquareOpening = (state: Uint8Array) => localSquareColors(applyTurn(state, half));

/** Derive a setup solely from a recovered path. Conjugating a right
 * slice by y2 makes it a left slice, equivalent to a right slice and
 * a simultaneous flip of both slabs. Move the flip through the next
 * layer turns by exchanging U/D. An even number of flips cancels. */
export function squareSetup(steps: readonly { a: number; b: number }[], turned: boolean) {
  const result: string[] = [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const { a, b } = steps[i];
    const swap = turned && (steps.length - 1 - i) % 2;
    const token = swap ? tuple((12 - b) % 12, (12 - a) % 12) : tuple((12 - a) % 12, (12 - b) % 12);
    if (token) result.push(token);
    if (i) result.push('/');
  }
  return result.join(' ');
}
