import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AlgFile } from '../../packages/shared/src/alg_types.ts';
import { applyMoves, applyScramble, solved, toFaceletString } from '../../packages/shared/src/timer/reconstruct/state.ts';
import { invertMoveString, toMoveStringStrict } from '../../packages/shared/src/alg_notation.ts';
import { findPhotoAlg, photoAlgGoal, photoAlgSets, POCKET_EXTENDED_PHOTO_ALG_SETS, type PhotoAlgSet } from '../../packages/shared/src/cube-photo/lookup.ts';
import { standardColorFrames, type ColorFrame } from '../../packages/shared/src/cube-photo/recognize.ts';
import { parseFourMoves } from '../../packages/shared/src/cube-photo/four.ts';
import type { Color } from './types.mts';

export type Size = 2 | 3 | 4;
export type Options = { dir: string; action: 'render' | 'score'; name: string; groups: number; seed: number;
  size: Size; split: 'dev' | 'holdout' | 'all'; yolo: boolean; assist: boolean; lastSlot: boolean };
export type Scene = {
  id: string; group: string; light: string; mode: string; seed: number; split: 'dev' | 'holdout';
  size: Size; pocketStage?: 'last-slot'; caseName: string; target: PhotoAlgSet; facelet: string; frame: ColorFrame; colors: Color[]; setup: string;
};

const read = (file: string) => JSON.parse(readFileSync(join(import.meta.dirname, '../../packages', file), 'utf8'));
export function catalogs(n: Size, lastSlot = false): Record<string, AlgFile> {
  if (n === 2 && lastSlot) return read('client/tests/fixtures/cube-photo-2x2-extended-algs.json');
  if (n !== 3) return read('client/tests/fixtures/cube-photo-' + n + 'x' + n + '-algs.json');
  const files = read('shared/test-fixtures/cube-photo-algs.json').libraries;
  // Extend the small API snapshot with the repository's offline reference algorithms.
  for (const key of ['oll', 'pll', 'zbll']) {
    const source: Record<string, {alg?:string; noAuf?:string; algs?:string[]}> = read('shared/data/' + key + '.json');
    const cases = files[key].cases;
    for (const [name, entry] of Object.entries(source)) {
      const alg = entry.alg ?? entry.noAuf ?? entry.algs?.[0];
      if (!alg || cases.some((c: {name:string}) => c.name === name)) continue;
      cases.push({ name, setup: '', subgroup: '', sticker: {kind:'face'}, algs: [[{alg}]] });
    }
  }
  return files;
}

export const lights = { soft: '柔和日光', warm: '暖黄灯', cool: '冷白灯', split: '冷暖混光',
  side: '侧面暗影', gloss: '正面反光', back: '逆光', dim: '低照度' };

// Build states from algorithms, never from model output. Verify every target against
// the frozen library before rendering so a missing case cannot count as a vision failure.
export function scenes(o: Options, library: Record<string, AlgFile>): Scene[] {
  const sets: PhotoAlgSet[] = o.size === 3 ? ['oll','pll','zbll','cmll','oll','pll','zbll','ollcp']
    : o.size === 4 ? ['pll-parity','oll-parity']
    : o.lastSlot ? [...POCKET_EXTENDED_PHOTO_ALG_SETS] : ['cll','ortega-oll','eg1','eg2','ortega-pbl'];
  const result: Scene[] = [], frames = standardColorFrames();
  const used = new Map<string, number>();
  for (let g = 0; g < o.groups; g++) {
    // Rotate the five pocket categories between blocks so no category is exclusive to holdout.
    const offsetInBlock = sets.length === 5 ? Math.floor(g / 5) : 0;
    const target = sets[(g + offsetInBlock) % sets.length], file = library[target];
    const seed = (o.seed + Math.imul(g + 1, 0x9e3779b1)) >>> 0;
    const group = 'g' + String(g).padStart(4, '0');
    const frame = frames[(g * 7 + o.seed % 24 + 24) % 24];
    const auf = ['', 'U', "U'", 'U2'][(seed >>> 16) % 4];
    const offset = used.get(target) ?? (seed % file.cases.length);
    const attempts = file.cases.length;
    let found = false;
    for (let j = 0; j < attempts && !found; j++) {
      const index = (offset + j) % file.cases.length, c = file.cases[index];
      const body = toMoveStringStrict(c.algs.flat()[0].alg);
      const extra = target === 'oll-parity' ? toMoveStringStrict(library['pll-parity'].cases[0].algs.flat()[0].alg) : '';
      const setup = [extra, invertMoveString(body), auf].filter(Boolean).join(' ');
      const state = o.size === 4 ? applyMoves(solved(4), 4, parseFourMoves(setup)) : applyScramble(o.size, setup);
      const facelet = toFaceletString(state);
      if (!photoAlgSets(facelet).includes(target)) continue;
      const match = findPhotoAlg(facelet, target, file);
      if (!match) continue;
      const applied = o.size === 4 ? applyMoves(state, 4, parseFourMoves(match.alg)) : applyScramble(o.size, setup + ' ' + match.alg);
      if (!photoAlgGoal(target, applied)) throw Error('Invalid reference: ' + target + '/' + c.name);
      const colors = Array.from(facelet, f => frame[f as keyof ColorFrame]);
      for (const [mode, light] of Object.entries(lights)) result.push({
        id: group + '-' + mode, group, mode, light, seed, split: g % 5 === 4 ? 'holdout' : 'dev',
        size: o.size, pocketStage: o.lastSlot ? 'last-slot' : undefined, caseName: c.name, target, setup, facelet, frame, colors,
      });
      used.set(target, index + 1);
      found = true;
    }
    if (!found) throw Error('No eligible reference state for ' + target);
  }
  return result;
}
