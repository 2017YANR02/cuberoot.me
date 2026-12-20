import assert from 'node:assert/strict';
import { invertFtoEifAlgorithm } from '@cuberoot/shared/fto-notation';
import { TCP_YELLOW, validateOneLookPairs, yellowStickers } from '../../lib/fto-pair-goal';
import { rotatedSetup, toEif, type SourceCase } from './common';

// Independently transcribed yellow stickers: the large triangle (F), then the
// three small pairs at the back left, back right and front (Bl, Br and D).
// Numbers follow the shared FTO_DRAW_ELEMENTS keys.
const pairs: [string, string, ...string[]][] = [
  ['1', '123456789', 'H'],
  ['2', '2346789 e1 i5', "H U' H U [Uo]", "(U) S' U' S' U", "(U') S U S U'"],
  ['3', '12345689 d7', "(U') H' U'", '[Uo] (U) S U', "[Uo'] (U) S' U [Uo]"],
  ['4a', '123468 d7 d9 i5', '(U) S U [Uo]', "[Uo] (U) S' U [Uo']", "[Uo'] (U) H' U [Uo']"],
  ['4b', '234568 d7 d9 e1', "(U') S' U' [Uo']", "[Uo] (U') H' U' [Uo']", "[Uo'] (U') S U' [Uo]"],
  ['4c', '234689 d7 e1 i5', "(U') S U' S' U [Uo']", "(U) S' U S U' [Uo]", "[Uo] (U') S' U' S U [Uo]", "[Uo'] (U) S U S' U' [Uo']"],
  ['5', '1356789 e2 i4', "S U S' U' [Uo]", "S' U' S U [Uo']", "[Uo] (U) S' U' S' U [Uo']", "[Uo'] (U') S U S U' [Uo]"],
  ['6a', '13678 d9 e2 i4 i5', "(U') S U [Uo']", "[Uo] (U') S' U", "[Uo'] (U') H' U"],
  ['6b', '35678 d9 e1 e2 i4', "(U) S' U' [Uo]", "[Uo] (U) H' U' [Uo]", "[Uo'] (U) S U'"],
  ['6c', '36789 e1 e2 i4 i5'],
  ['7', '135689 d7 e2 i4', "S U S U S' U' [Uo']", "S' U' S' U' S U [Uo]"],
  ['8', '3689 d7 e1 e2 i4 i5', 'H U H U', "(U) S' U S' U [Uo']", "(U') S U' S U' [Uo]"],
];

export const pairShapes = pairs.map(([id, diagram]) => {
  const [face, ...rim] = diagram.split(' ');
  return { id, mask: [...face].map(n => 'f' + n).concat(rim).sort() };
});

export function pairCases(): SourceCase[] {
  const source = '一图流速通FTO-1LP-4.0.jpg';
  const goal = rotatedSetup(toEif('H S'));
  const result: SourceCase[] = [];
  for (const [index, [id, , ...rawAlgs]] of pairs.entries()) {
    const { mask } = pairShapes[index];
    if (id === '6c') {
      assert.deepEqual(mask, [...TCP_YELLOW].sort());
      continue; // Already at the goal. Shown in the guide, never an empty exercise.
    }
    const algs = rawAlgs.map(raw => ({ raw, eif: toEif(raw), source }));
    const setup = goal + ' ' + invertFtoEifAlgorithm(algs[0].eif);
    assert.deepEqual(yellowStickers(setup).sort(), mask, source + ' ' + id);
    for (const { raw, eif } of algs) {
      assert(validateOneLookPairs(setup, eif), source + ' ' + id + ' ' + raw);
    }
    result.push({ set: '1lp', id, group: String(3 - mask.filter(key => ['f2', 'f4', 'f7'].includes(key)).length), setup, algs, mask });
  }
  return result;
}
