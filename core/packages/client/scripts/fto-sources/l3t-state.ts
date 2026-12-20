import assert from 'node:assert/strict';
import {
  ftoEifStickerPermutation, ftoEifStickerState,
  type FtoEifStickerKey as Key, type FtoEifStickerState as State,
} from '@cuberoot/shared/fto-notation';
import { toEif, type SourceCase } from './common';
import { pairShapes } from './pairs';
import { centers, corners } from './tcp';

// Every picture in 2.8 supplies 18 variable stickers, three fixed side
// centres and three top edges. Nine more colour anchors are checked in
// l3t-pdf.ts. All unpictured stickers are solved at this stage.
const slots: Key[] = [
  'f1', 'f2', 'f4', 'f5', 'f7', 'f9', 'e1', 'e2', 'i4', 'i5', 'd7', 'd9',
  'u5', 'u9', 'l1', 'l9', 'r1', 'r5', 'u7', 'l4', 'r2', 'f3', 'f6', 'f8',
];
const topFrames = ['', 'Fo', "Fo'"].map(turn => ftoEifStickerState(turn));

export function readDiagram(id: string, samples: string): State {
  assert.equal(samples.length, slots.length, id);
  const state = ftoEifStickerState('');
  // 2.8 sometimes draws the top layer one turn away. Keep the three centre
  // pairs anchored to their faces and read corner colours relative to the
  // printed side colours. This choice uses no moves from the solution.
  const frame = topFrames.find(palette =>
    [...samples.slice(18)].every((color, i) => palette[(color + '1') as Key] === slots[18 + i][0]));
  assert(frame, id + ' invalid reference colours');
  for (const [i, key] of slots.slice(0, 18).entries()) {
    state[key] = '159'.includes(key[1]) ? frame[(samples[i] + '1') as Key] : samples[i];
  }

  // Decode all three parts of the name from the diagram. The three non-yellow
  // centres/corners each have one of two slots, at back left, back right, front.
  const shape = pairShapes['OVQJLWBZSTXY'.indexOf(id[0])];
  const yellow = Object.entries(state).filter(([, color]) => color === 'f').map(([key]) => key).sort();
  assert.deepEqual(yellow, shape?.mask, id + ' shape');
  const side = (top: Key, outside: Key) => state[top] === 'f' ? state[outside] : state[top];
  assert.equal(side('f2', 'e2') + side('f4', 'i4') + side('f7', 'd7'), centers[id[1]], id + ' centres');
  assert.equal(side('f1', 'e1') + side('f5', 'i5') + side('f9', 'd9'), corners[id[2]], id + ' corners');
  return state;
}

const faces: Record<string, string> = { u: 'U', f: 'F', r: 'R', l: 'L', d: 'D', b: 'B', e: 'Bl', i: 'Br' };
const keys = Object.keys(ftoEifStickerState('')) as Key[];

/** Apply the printed moves to the independently sampled state. Only the face
 * carrying the original U edge may need a final adjustment in the new grip. */
export function solution(state: State, raw: string, source: string): SourceCase['algs'][number] | undefined {
  const body = toEif(raw);
  const permutation = ftoEifStickerPermutation(body);
  const top = faces[keys.find(key => permutation[key] === 'f3')![0]];
  for (const suffix of ['', top, top + "'"]) {
    const last = ftoEifStickerPermutation(suffix);
    const read = (key: Key) => state[permutation[last[key]]];
    if (keys.every(key => read(key) === read((key[0] + '1') as Key))) {
      return { raw, eif: [body, suffix].filter(Boolean).join(' '), source, suffix };
    }
  }
  return undefined;
}

// Diagnostic only. Do not silently alter a printed start or publish a variant
// that needs extra face alignment to match the illustrated case.
export function extraAlignment(state: State, raw: string) {
  for (const turn of ['', 'F', "F'"]) {
    for (const rotation of ['', 'Fo', "Fo'"]) {
      const prefix = [turn, rotation].filter(Boolean).join(' ');
      if (!prefix) continue;
      const moves = ftoEifStickerPermutation(prefix);
      const aligned = { ...state };
      for (const key of keys) aligned[key] = state[moves[key]];
      if (solution(aligned, raw, '')) return prefix;
    }
  }
  return undefined;
}
