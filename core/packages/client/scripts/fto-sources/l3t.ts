import assert from 'node:assert/strict';
import { ftoEifStickerState } from '@cuberoot/shared/fto-notation';
import { rotatedSetup, type SourceCase } from './common';
import { currentBook, diagramBook, l3tEntries } from './l3t-data';
import { extraAlignment, readDiagram, solution } from './l3t-state';

export { verifyL3tPdfs } from './l3t-pdf';

// Keep failures in the audit evidence so they are checked, never in the player.
// "current" is the beta6.2 table and "legacy" the separate 2.8 diagram series.
// The two series use different editorial choices, not a shared version number.
export const l3tRejected = {
  current: ['Zs+'],
  legacy: ['Qr0', 'Jl-', 'Lr-', 'Ba0', 'Zc-', 'Zr-', 'Zb+', 'Sl-', 'Sc0', 'Sa0', 'Sl0'],
};
type Candidate = SourceCase['algs'][number];
type Exclusion = { id: string; source: string; raw: string; reason: 'mismatch'; alignment?: string };

export function l3tAudit() {
  assert.equal(l3tEntries.length, 179);
  assert.equal(new Set(l3tEntries.map(([id]) => id)).size, 179);
  const unique = new Set<string>();
  const excluded: Exclusion[] = [];
  const cases: SourceCase[] = l3tEntries.map(([id, page, oldPage, samples, current, legacy]) => {
    const state = readDiagram(id, samples);
    const signature = Object.values(state).join('');
    assert(!unique.has(signature), id + ' duplicate diagram');
    unique.add(signature);

    const algs: Candidate[] = [];
    function check(raw: string, source: string, rejected: string[]) {
      const alg = solution(state, raw, source);
      assert.equal(!alg, rejected.includes(id), source + ' ' + id + ' ' + raw);
      if (alg) algs.push(alg);
      else {
        const alignment = extraAlignment(state, raw);
        assert.equal(!alignment, id === 'Zc-' || id === 'Zs+', source + ' alignment ' + id);
        excluded.push({ id, source, raw, reason: 'mismatch', ...(alignment && { alignment }) });
      }
    }
    check(legacy, diagramBook + '#' + oldPage, l3tRejected.legacy);
    for (const raw of current) check(raw, currentBook + '#' + page, l3tRejected.current);
    assert(algs.length > 0, id + ' no verified solution');

    // Keep both credits here. The importer compares move counts across
    // collections and merges equivalent finger tricks after normalization.
    const setup = rotatedSetup(algs[0].eif);
    assert.deepEqual(ftoEifStickerState(setup), state, id + ' player setup vs. diagram');
    return { set: '1l3t', id, group: id[0], setup, algs };
  });
  return { cases, excluded };
}

export function l3tCases() {
  return l3tAudit().cases;
}
