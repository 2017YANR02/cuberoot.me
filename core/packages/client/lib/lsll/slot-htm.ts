import { invertMoveString } from '@cuberoot/shared/alg-notation';
import { compareAlgGroupLabel } from '../alg_group_order';
import { allZblsCases, canonPhi, displayPhi, rawPhi, rotPhi } from './class3';
import { applyAlg, extractLsll, solvedCube } from './cube333';
import { categoryBySlug } from './model';
import algorithms from './slot-htm.json';

// Bit order in a target mask matches the generator's four columns.
export const goals = [1, 2, 4, 8];
export const masks = [1, 2, 4, 8, 15, 3, 5, 9, 6, 10, 12, 7, 11, 13, 14];
const turns = ['', 'U', 'U2', "U'"];
const byCode: Record<string, string[]> = algorithms;
export const slots = allZblsCases().map(c => {
  const algs = byCode[c.code];
  const family = categoryBySlug(c.family)!;
  return {
    ...c, letter: family.letter, pure: !!family.pureLL, weight: 4 / c.stab, algs,
    lengths: algs.map(a => a.split(' ').filter(Boolean).length - Number(a.startsWith('U'))),
  };
}).sort((a, b) => compareAlgGroupLabel(a.letter, b.letter) || a.id - b.id);
export type Slot = typeof slots[number];

export function shortest(slot: Slot, mask: number) {
  return Math.min(...slot.lengths.filter((_, i) => mask & goals[i]));
}

export function distribution(rows: Slot[], mask: number) {
  const hist = new Map<number, number>();
  let total = 0, sum = 0, wins = 0;
  for (const row of rows) {
    const n = shortest(row, mask);
    total += row.weight;
    sum += n * row.weight;
    if (n < row.lengths[0]) wins += row.weight;
    hist.set(n, (hist.get(n) ?? 0) + row.weight);
  }
  const min = Math.min(...hist.keys()), max = Math.max(...hist.keys());
  const bins = Array.from({length: max - min + 1}, (_, i) => [min + i, hist.get(min + i) ?? 0] as const);
  return { mask, bins, avg: sum / total, total, wins, max };
}

export function findSlot(scramble: string) {
  try {
    const result = extractLsll(applyAlg(solvedCube(), scramble));
    if ('broken' in result) return null;
    const raw = rawPhi(result.state);
    return { slot: slots.find(s => s.id === canonPhi(raw))!, raw };
  } catch {
    return null;
  }
}

// Re-align the free AUF to the actual scramble, including symmetric cases.
export function solutions(slot: Slot, raw = displayPhi(slot.id)) {
  return slot.algs.map(alg => {
    const body = alg.split(' ');
    const u = alg.startsWith('U') ? turns.indexOf(body.shift()!) : 0;
    const target = rotPhi(displayPhi(slot.id), u);
    const pre = turns.find((_, i) => rotPhi(raw, i) === target);
    if (pre === undefined) throw Error('Invalid slot orientation');
    return { pre, body: body.join(' ') };
  });
}

export function exportSlots(rows: Slot[]) {
  return rows.flatMap(slot => Array.from({ length: slot.weight }, (_, i) => {
    const raw = rotPhi(displayPhi(slot.id), i);
    const scramble = [invertMoveString(slot.algs[0]), turns[i]].filter(Boolean).join(' ');
    return [slot.letter, slot.code, raw, scramble, ...solutions(slot, raw).flatMap(({pre, body}, j) =>
      [slot.lengths[j], pre, body])].join(',');
  }));
}
