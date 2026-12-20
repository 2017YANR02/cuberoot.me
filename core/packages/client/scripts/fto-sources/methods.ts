import assert from 'node:assert/strict';
import {
  ftoEifStickerPermutation, ftoEifStickerState, parseFtoEifToken,
  type FtoEifFaceKey as Face, type FtoEifStickerKey as Key,
} from '@cuberoot/shared/fto-notation';
import { strict } from './common';

// These macros are *site EIF*, distinct from the original Chinese S and H.
// A signature describes the path through the puzzle. Merely checking the
// final permutation would collapse genuinely different ways to solve a case.
const macros: Record<string, string> = {
  S: "Ro R' U R U' Ro'", "S'": "Ro U R' U' R Ro'",
  H: "R U' R' U", "H'": "U' R U R'",
};
const axes: [Face, Face][] = [['u', 'd'], ['f', 'b'], ['r', 'e'], ['l', 'i']];
const labels: Record<Face, string> = { u: 'U', f: 'F', r: 'R', l: 'L', d: 'D', e: 'Bl', i: 'Br', b: 'B' };
const faceOf = Object.fromEntries(Object.entries(labels).map(([key, root]) => [root, key as Face]));
const mod = (n: number) => (n % 3 + 3) % 3;

export function technique(alg: string) {
  const stack: { axis: number; turns: number[] }[] = [];
  let rotation = '';
  let cost = 0;
  for (const token of strict(alg).split(' ').flatMap(t => (macros[t] ?? t).split(' '))) {
    const { root, turns } = parseFtoEifToken(token)!;
    if (/[to]$/.test(root)) {
      rotation += ' ' + token;
      continue;
    }
    cost++;
    // A wide turn equals a regrip plus the opposite outer turn. A slice also
    // needs the near outer turn undone. Conjugate later moves by that regrip.
    const face = faceOf[root.replace(/[ws]$/, '')];
    const physical = ftoEifStickerState(rotation)[(face + '1') as Key] as Face;
    const axis = axes.findIndex(pair => pair.includes(physical));
    const side = axes[axis].indexOf(physical);
    if (stack.at(-1)?.axis !== axis) stack.push({ axis, turns: [0, 0] });
    const row = stack.at(-1)!.turns;
    if (/[ws]$/.test(root)) {
      row[1 - side] = mod(row[1 - side] + turns);
      if (root.endsWith('s')) row[side] = mod(row[side] - turns);
      const [near] = axes.find(pair => pair.includes(face))!;
      rotation += ' ' + labels[near] + 'o' + ((near === face) === (turns === 1) ? '' : "'");
    } else {
      row[side] = mod(row[side] + turns);
    }
    if (!row[0] && !row[1]) stack.pop();
  }
  const key = stack.flatMap(({ axis, turns }) =>
    turns.map((n, i) => n ? labels[axes[axis][i]] + (n === 1 ? '' : "'") : '').filter(Boolean)).join(' ');
  // Check the rewrite on all 72 *identities*, even for an apparently solved diagram.
  assert.deepEqual(ftoEifStickerPermutation(key + ' ' + rotation), ftoEifStickerPermutation(alg), 'method signature ' + alg);
  return { key, cost };
}
