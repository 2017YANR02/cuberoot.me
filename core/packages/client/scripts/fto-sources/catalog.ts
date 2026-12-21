import assert from 'node:assert/strict';
import {
  ftoEifStickerPermutation, ftoEifStickerState, isFtoEifSolved, reduceFtoEifAlgorithm,
} from '@cuberoot/shared/fto-notation';
import type { AlgCase, AlgEntry } from '@cuberoot/shared/alg-types';
import { strict, type SourceCase } from './common';
import { l2cCases } from './l2c';
import { lbtAudit } from './lbt';
import { l3tAudit } from './l3t';
import { pairCases } from './pairs';
import { tcpCases, tcpExcluded } from './tcp';
import { technique } from './methods';

export type Exclusion = { id: string; raw: string; source: string; reason: string; alignment?: string };
type OldCase = AlgCase & { position: number };
export type CatalogRow = {
  set: string; position: number; item: AlgCase; before?: OldCase; evidence: SourceCase;
};
const signature = (setup: string) => Object.values(ftoEifStickerState(strict(setup))).join('');
const alignments = ['', 'Fo', "Fo'"].flatMap(a => ['', 'F', "F'"].map(b => (a + ' ' + b).trim()));
const stageGroups: Record<string, string> = { core: 'Basic', advanced: 'Advanced', rare: 'Rare', colbt: 'COLBT' };

export function priorCases(snapshot: string, set: string): OldCase[] {
  const source = snapshot.split('$lowcubes_fto_' + set + '$');
  assert.equal(source.length, 3);
  return JSON.parse(source[1]);
}

// Do not rely on case IDs, group order, or similar-looking names. Build a
// bijection between the archived LowCubes diagrams and the source colours.
function alignPrevious(snapshot: string, set: string, cases: SourceCase[], excluded: Exclusion[]) {
  const byState = new Map(cases.map(c => [signature(c.setup), c]));
  assert.equal(byState.size, cases.length);
  const matched = new Map<string, OldCase>();
  for (const old of priorCases(snapshot, set)) {
    if (!old.setup) {
      assert.equal(set + '/' + old.name, '1l3t/1.E.1');
      assert.deepEqual(old.algs, [[]]);
      continue;
    }
    const matches = new Set<SourceCase>();
    for (const first of alignments) for (const last of alignments) {
      const hit = byState.get(signature([first, old.setup, last].join(' ')));
      if (hit) matches.add(hit);
    }
    assert.equal(matches.size, 1, 'ambiguous or missing ' + old.name);
    const [c] = matches;
    assert(!matched.has(c.id), old.name);
    matched.set(c.id, old);
    for (const entry of old.algs.flat()) {
      const source = 'LowCubes/' + set + '/' + old.name;
      const raw = strict(entry.alg);
      // Some published alternatives start from a different top angle.
      // Align them to the same 72 slots. Never borrow another case's setup.
      const prefix = alignments.find(turn => {
        const seq = [c.setup, turn, raw].join(' ');
        return ['', 'F', "F'"].some(end => isFtoEifSolved(seq + ' ' + end));
      });
      if (prefix === undefined) {
        excluded.push({ id: c.id, raw, source, reason: 'mismatch' });
        continue;
      }
      const suffix = ['', 'F', "F'"].find(turn => isFtoEifSolved([c.setup, prefix, raw, turn].join(' ')))!;
      const eif = reduceFtoEifAlgorithm([prefix, raw, suffix].join(' '));
      assert(eif && isFtoEifSolved(c.setup + ' ' + eif), source);
      c.algs.push({ raw, source, eif, suffix, prefix });
    }
  }
  assert.equal(matched.size, cases.length, set);
  return matched;
}

function select(c: SourceCase, excluded: Exclusion[]): AlgEntry[] {
  const options = c.algs.map(a => ({ ...a, ...technique(a.eif) }));
  const methods = new Map<string, AlgEntry>();
  const lbtResults = new Map<string, number>();
  const min = Math.min(...options.map(a => a.cost));
  // Stable order on a tie: the printed method before a regripped archive
  // version. Length is a curation rule, never evidence of a wrong solution.
  const rank = (eif: string) => eif.split(' ').length;
  options.sort((a, b) => a.cost - b.cost || rank(a.eif) - rank(b.eif));
  for (const { source, raw, prefix, suffix, eif, key, cost } of options) {
    const prior = methods.get(key);
    // In LBT the next three triples are free. Keep distinct continuations.
    // If every piece ends up in the same place, prefer the shorter option.
    const result = c.set === 'lbt' ? Object.values(ftoEifStickerPermutation(key)).join('') : '';
    const credit = { source, raw, ...(prefix && { prefix }), ...(suffix && { suffix }) };
    if (prior) {
      if (!prior.ftoSources!.some(s => s.source === source && s.raw === raw)) prior.ftoSources!.push(credit);
      excluded.push({ id: c.id, raw, source, reason: 'duplicate' });
    } else if (result && (lbtResults.get(result) ?? Infinity) < cost) {
      excluded.push({ id: c.id, raw, source, reason: 'sameResultLonger' });
    } else if (cost > min + 2 && (c.set === 'tcp' || c.set === '1l3t')) {
      excluded.push({ id: c.id, raw, source, reason: 'longer' });
    } else {
      const alg = reduceFtoEifAlgorithm(eif);
      assert(alg);
      methods.set(key, { alg, ftoSources: [credit] });
      if (result) lbtResults.set(result, cost);
    }
  }
  assert(methods.size, c.id);
  return [...methods.values()];
}

export function catalog(snapshot: string) {
  const lbt = lbtAudit(), l3t = l3tAudit();
  const excluded: Exclusion[] = [...lbt.excluded, ...l3t.excluded, ...tcpExcluded];
  const tcp = tcpCases();
  const shared = l3t.cases.filter(c => c.group === 'T');
  assert.equal(shared.length, tcp.length);
  for (const t of tcp) {
    const c = shared.find(c => c.id === t.id);
    assert(c, t.id);
    assert.equal(signature(t.setup), signature(c.setup), 'TCP vs 1L3T ' + t.id);
    c.algs.unshift(...t.algs);
    t.algs = c.algs;
    t.setup = c.setup;
  }
  const data: CatalogRow[] = [];
  const oldL3t = alignPrevious(snapshot, '1l3t', l3t.cases, excluded);
  const oldTcp = alignPrevious(snapshot, 'tcp', tcp, excluded);
  const selected = new Map<string, AlgEntry[]>();
  function add(c: SourceCase, position: number, before?: OldCase) {
    const { id, set, group, mask } = c;
    const key = (set === 'tcp' ? '1l3t' : set) + '/' + id;
    if (!selected.has(key)) selected.set(key, select(c, excluded));
    const name = before?.name ?? id;
    // A subgroup named "1" would intercept /alg/fto/1lp/1 before the case router.
    const subgroup = before?.subgroup ?? (set === 'lbt' ? stageGroups[group] : set === '1lp' ? 'Missing ' + group : group);
    const setup = reduceFtoEifAlgorithm(c.setup);
    assert(setup && signature(c.setup) === signature(setup), id);
    const sticker = { kind: 'raw' as const, tag: 'fto-stage', attrs: {
      code: id, group, ...(mask ? { mask: mask.join(' ') } : {}),
    } };
    const item = { name, subgroup, setup, sticker, algs: [selected.get(key)!] };
    data.push({ set, position: before?.position ?? position, before, item, evidence: c });
  }
  l2cCases().forEach((c, i) => add(c, i));
  lbt.cases.forEach((c, i) => add(c, i));
  pairCases().forEach((c, i) => add(c, i));
  tcp.forEach((c, i) => add(c, i, oldTcp.get(c.id)));
  l3t.cases.forEach((c, i) => add(c, i, oldL3t.get(c.id)));
  assert.equal(data.length, 337);
  assert.equal(selected.size, 319);
  assert.equal(data.filter(d => d.before).length, 197);
  const reference = priorCases(snapshot, '1l3t').find(c => c.name === '1.E.1');
  assert(reference && !reference.setup && !reference.algs.flat().length);
  return { data, excluded, reference, lbtDiagrams: lbt.diagrams };
}
