import assert from 'node:assert/strict';
import {
  ftoEifStickerPermutation, ftoEifStickerState, invertFtoEifAlgorithm, isFtoEifSolved,
  reduceFtoEifAlgorithm, type FtoEifStickerKey,
} from '@cuberoot/shared/fto-notation';
import {
  L2C_COLORS, L2C_SECTORS, L2C_SIDES, renderL2cSvg,
} from '@cuberoot/puzzle-render-core/fto-l2c-diagram';
import { validateL2c } from '../../lib/fto-l2c-goal';
import { toEif, type SourceCase } from './common';
import { l2cDiagrams, l2cFile, l2cInk, solvedL2c } from './l2c-data';

const greenEdges = (hex: string) => [0, 2, 4].filter(index => hex[index] === 'G').length;

// Normalize the grip for comparison only. Rw holds the completed white block
// still. Rotating D directly would break a triple even though the diagram matches.
function fixedGrip(eif: string) {
  const wide = eif.split(' ').filter(move => move.startsWith('Rw')).join(' ');
  return (eif + ' ' + invertFtoEifAlgorithm(wide)).trim();
}

const alignments = ['', 'F', "F'"].flatMap(top =>
  ['', "Rw F Rw'", "Rw F' Rw'"].map(bottom => [top, bottom].join(' ').trim()));

function example(mask: FtoEifStickerKey[], diagram: string, eif: string, label: string) {
  // Apply the formula to *only* the marked colours. Unknown stickers may never
  // supply a required colour, even if an inverse setup could fill in the gap.
  const labels = new Map(mask.map((key, i) => [key, diagram[i]]));
  const replay = (moves: string) => {
    const perm = ftoEifStickerPermutation(moves);
    return mask.map(key => labels.get(perm[key]) ?? '?').join('');
  };
  const moves = fixedGrip(eif);
  if (mask.length === 18) {
    assert.equal(replay(moves), solvedL2c.join(''), label);
    return invertFtoEifAlgorithm(moves);
  }

  // Only after proving the split matches a printed insert do we choose a
  // reachable representative for the unmarked stickers in the player.
  for (const alignment of alignments) {
    const split = replay(moves + ' ' + alignment);
    for (const [, top, bottom, finish] of l2cDiagrams.slice(0, 4)) {
      if (top + bottom !== split) continue;
      const complete = [moves, alignment, fixedGrip(toEif(finish))].join(' ');
      if (!isFtoEifSolved(complete)) return invertFtoEifAlgorithm(complete);
    }
  }
  throw Error(`${label} does not reach a joinable 4-2`);
}

export function l2cCases(): SourceCase[] {
  const counts: Record<string, number> = {};
  const seen = new Set<string>();
  const cases = l2cDiagrams.map(([page, top, bottom, raw, outer = '']) => {
    const group = page === 1 ? '4-2' : greenEdges(bottom) + '-' + greenEdges(top);
    counts[group] = (counts[group] ?? 0) + 1;
    const id = group.replace('-', '') + '-' + String(counts[group]).padStart(2, '0');
    const source = l2cFile + '#' + page;
    const label = `${source} ${id} ${raw}`;
    const diagram = top + bottom + outer;
    assert(!seen.has(diagram), 'Duplicate L2C diagram ' + label);
    seen.add(diagram);
    const mask = [...L2C_SECTORS, ...(outer ? L2C_SIDES : [])];
    const eif = toEif(raw);
    const setup = reduceFtoEifAlgorithm(example(mask, diagram, eif, label));
    assert(setup && validateL2c(setup, eif), label);
    const state = ftoEifStickerState(setup, L2C_COLORS);
    const fills = new Map(Array.from(renderL2cSvg(setup).matchAll(/data-sticker="(\w+)"[^>]*fill="(#[0-9a-f]+)"/g),
      ([, key, color]) => [key, color]));
    mask.forEach((key, i) => {
      assert.equal(state[key], l2cInk[diagram[i]], label + ' ' + key);
      assert.equal(fills.get(key), state[key], label + ' SVG ' + key);
    });
    return { set: 'l2c', group, id, setup, mask, colors: L2C_COLORS, algs: [{ raw, eif, source }] };
  });
  assert.deepEqual(counts, { '4-2': 4, '3-0': 4, '0-3': 4, '2-1': 18, '1-2': 20 });
  return cases;
}
