/** Render a physical execution, including intermediate quarter-turn views.
 * Only RGBA frames and presentation time leave the renderer. */
import type { PuzzleGeometry } from '../../lib/video-recon/multi/geometry.ts';
import type { PixelFrame } from '../../lib/video-recon/multi/types.ts';
import { buildRenderer, makeCamera } from './fast-raster.mts';
import { compile } from './motion.mts';

function invert(t: string) {
  if (t.endsWith('2')) return t;
  return t.endsWith("'") ? t.slice(0, -1) : t + "'";
}

export function* renderLayer(
  puzzle: PuzzleGeometry, tokens: string[], seed: number, size = 224, perTurn = 3,
): Generator<PixelFrame> {
  const scramble = tokens.slice().reverse().map(invert).join(' ');
  const motion = compile(puzzle.id, seed, scramble, tokens.join(' '));
  const camera = makeCamera(seed, size, 'clear');
  const render = buildRenderer(motion, size, camera(0));
  let tick = 0;
  function sample(k: number, phase: number) {
    const time = tick++ / 30;
    const rgb = render(k, phase, camera(time), time).frame;
    const data = new Uint8ClampedArray(size * size * 4);
    for (let i = 0, j = 0; i < data.length; i += 4, j += 3) {
      data[i] = rgb[j]; data[i + 1] = rgb[j + 1]; data[i + 2] = rgb[j + 2]; data[i + 3] = 255;
    }
    return { data, time, width: size, height: size };
  }
  for (let i = 0; i < 5; i++) yield sample(0, 0);
  for (const [i, token] of tokens.entries()) {
    const count = perTurn + Number(token.endsWith('2'));
    for (let j = 1; j < count; j++) yield sample(i, j / count);
    yield sample(i + 1, 0);
  }
  for (let i = 0; i < 8; i++) yield sample(tokens.length, 0);
}

/** Each control still ends solved. The undo also has the same initial
 * state as the base clip. A recognizer relying on endpoints will miss it. */
export function layerControls(base: string[]) {
  const at = Math.floor(base.length / 2);
  const changes = (start: number, count: number, ...insert: string[]) => {
    const sequence = base.slice();
    sequence.splice(start, count, ...insert);
    return sequence;
  };
  const face = [...'URLBFD'].find(f => ![base[at - 1][0], base[at][0]].includes(f))!;
  const turn = base[at].endsWith('2') ? at - 1 : at;
  const order = base.findIndex((t, i) => i >= at - 1 && i + 1 < base.length &&
    !['UD', 'LR', 'FB'].some(pair => pair.includes(t[0]) && pair.includes(base[i + 1][0])));
  if (order < 0) throw new Error('Missing noncommuting pair');
  const t = base[turn];
  return {
    clean: base, adjustment: ['U', ...base, "U'"],
    undo: changes(at, 0, face, invert(face)),
    swap: changes(order, 2, base[order + 1], base[order]),
    inverse: changes(turn, 1, t.endsWith('2') ? t[0] : invert(t)),
    omission: changes(at, 1), wide: changes(at, 1, base[at][0] + 'w' + base[at].slice(1)),
  };
}
