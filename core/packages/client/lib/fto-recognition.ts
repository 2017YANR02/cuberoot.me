import type { FtoEifStickerKey as Key, FtoEifStickerState } from '@cuberoot/shared/fto-notation';
import { DEFAULT_FTO_EIF_PALETTE, renderFtoEifSvg } from '@cuberoot/puzzle-render-core/fto-eif-image';
import type { AlgCase } from '@cuberoot/shared/alg-types';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { yellowStickers } from './fto-pair-goal';

// Display order follows FTO-1L3T-命名系统介绍. The corresponding numbers are
// the labels on 一图流速通FTO-1LP-4.0. The source audit checks each shape.
export const ftoShapes = [
  ['O', '1'], ['V', '2'], ['Q', '3'], ['W', '4c'],
  ['J', '4a'], ['L', '4b'], ['B', '5'], ['T', '6c'],
  ['Z', '6a'], ['S', '6b'], ['X', '7'], ['Y', '8'],
] as const;

export function recognitionCode(code: string) {
  if (!/^[OVQWJLBTZSXY][scabrl][0+-]$/.test(code)) return '';
  const centers: Record<string, string> = { s: '偶无', c: '偶右', a: '偶左', b: '奇无', r: '奇右', l: '奇左' };
  const corners: Record<string, string> = { '0': '无', '+': '右', '-': '左' };
  return centers[code[1]] + corners[code[2]];
}

/** Use the exact same setup as the player, showing just the yellow shape.
 * 6c has no moves in 1LP. Its reference position is the start of TCP Ts0. */
export function shapeIndex(set: string, cases: AlgCase[]) {
  const byName = new Map(cases.map(c => [primaryCaseName('fto', set, c), c]));
  return ftoShapes.map(([letter, number]) => {
    const reference = set === '1lp' ? byName.get(number) : byName.get(letter + 's0');
    const setup = reference?.setup ?? (set === '1lp' && number === '6c' ? "L R' L' R U' R U R'" : undefined);
    if (setup === undefined) return undefined;
    const sticker = { kind: 'raw' as const, tag: 'fto-stage', attrs: { code: letter, mask: yellowStickers(setup).join(' ') } };
    const items = [...byName].filter(([id]) => set === '1lp' ? id === number : id.startsWith(letter));
    return { letter, number, setup, sticker, items };
  }).filter(item => item !== undefined);
}

// FTO-1L3T-2026-beta6.2 pp. 1–11. The first two pink centers are read
// in this order. The third color follows by elimination.
export function recognitionMarks(letter: string) {
  const centers: Key[] = 'OV'.includes(letter) ? ['e2', 'd7']
    : 'QLW'.includes(letter) ? ['e2', 'f7']
    : letter === 'J' ? ['f7', 'i4']
    : ['f4', 'f2', 'XY'.includes(letter) ? 'f7' : 'd7'];
  const split = 'OQBX'.includes(letter);
  const right: Key[] = split ? ['r5', 'l3', 'l4', 'l8'] : 'LS'.includes(letter) ? ['l8', 'l9'] : ['r1', 'r3'];
  const left: Key[] = split ? ['l9', 'r2', 'r3', 'r6'] : 'JZ'.includes(letter) ? ['r5', 'r6'] : ['l1', 'l3'];
  const highlights: Partial<FtoEifStickerState> = {};
  for (const k of ['d1', 'd2', 'd4', 'd5', 'd6', 'd8'] as const) highlights[k] = '#0000cd';
  for (const k of centers) highlights[k] = '#ff1493';
  for (const k of right) highlights[k] = '#00ffff';
  for (const k of left) highlights[k] = split ? '#7cfc00' : '#00ffff';
  return { centers, right, left, highlights };
}

export function recognitionKey(letter: string, setup: string) {
  const { highlights } = recognitionMarks(letter);
  return renderFtoEifSvg(setup, DEFAULT_FTO_EIF_PALETTE, { visibleSlots: yellowStickers(setup), highlights });
}
