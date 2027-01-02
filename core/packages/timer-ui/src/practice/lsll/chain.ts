import type { AlgCase } from '@cuberoot/shared/alg';
import { normalizeWcaScramble } from '@cuberoot/shared/normalize-wca-scramble';
import { mergeAdjacentMoves } from '@cuberoot/shared/alg-notation';
import { caseKey } from '@cuberoot/shared/practice/trainer-case-key';
import { loadTrainingAlg } from '../practice-loader';
import { sortPreferredAlgs, preferredAlgSlot, usePreferredAlgs } from '../alg-preferred-algs';
import { applyAlg, embedLsll, extractLsll, isSolved, solvedCube, toFacelets, type Cube333 } from './cube333';
import { canonicalKey, classify, keyFromString, keyToString, unpackState } from './model';
import { listedZblsCases, phiOfState, zbllRoundKeys, zblsLibRefs, zbllLibRefs, solvedZbllKey, zbllFullLabel } from './class3';
import { ZBLS_COVERED_KEYS } from './zbls_overlay';
import { solutionForSetup, setupForCase } from './setup';
import { lsllOptimal, setupForPhase } from './optimal';

const aufs = ['', 'U', 'U2', "U'"];
const join = (...parts: string[]) => mergeAdjacentMoves(parts.filter(Boolean).join(' ')).replace(/2'/g, '2');
export const firstLooks = () => ZBLS_COVERED_KEYS.map(s => unpackState(keyFromString(s)!))
  .filter(s => !classify(s).category.pureLL).map(phiOfState);
const first = firstLooks();
const symmetric = new Set(listedZblsCases().filter(c => c.stab > 1).map(c => c.id));
const last = zbllRoundKeys();
type SetName = 'zbls' | 'zbll' | 'pll';
export type ChainStep = { id?: number; set: SetName; name: string; key: string; slug: string; alg: string };
export type Chain = { z: number; l: number; start: string; middle: string; first: ChainStep; last: ChainStep | null; auf: string };
export type Pair = { z: number; l: number };
const libraries = new WeakMap<AlgCase, Library>();
const targets = new WeakMap<AlgCase, Pair>();
export const targetOf = (c?: AlgCase | null) => c ? targets.get(c) : undefined;

// A symmetric ZBLS can lead to different ZBLLs from the same canonical scramble.
// Preserve the ending in the case identity, and the final word for legacy diagram readers.
export function restoreTarget(c: AlgCase, z: number, l: number) {
  if (!symmetric.has(z) || !last.includes(l)) return;
  targets.set(c, { z, l });
  c.name = c.name.replace(' ', ' @' + keyToString(l) + ' ');
}

// A stable bit per existing case. Never put a cartesian product in the URL or local storage.
function mask(universe: number[], selected: number[]) {
  const ids = new Set(selected);
  if (!ids.size || selected.some(n => !universe.includes(n))) throw Error('Invalid LSLL selection');
  if (ids.size === universe.length) return 'all';
  return Array.from({ length: Math.ceil(universe.length / 4) }, (_, i) =>
    universe.slice(i * 4, i * 4 + 4).reduce((v, n, j) => v | (Number(ids.has(n)) << j), 0).toString(16)
  ).join('').replace(/0+$/, '');
}
export function pairScope(z: number[], l: number[], batch = 1) {
  return ['pair', mask(first, z), mask(last, l), batch].join('-');
}
export function selection(scope: string) {
  const unmask = (keys: number[], bits: string) => bits === 'all' ? keys :
    keys.filter((_, i) => (parseInt(bits[i >> 2], 16) & (1 << (i % 4))) !== 0);
  const m = /^pair-([a-f0-9]+|all)-([a-f0-9]+|all)-(\d+)$/.exec(scope);
  const family = /^([a-z]+)(?:-eo(\d+))?$/.exec(scope);
  const matches = family && listedZblsCases().filter(c => c.family === family[1] && (!family[2] || c.eoBad === +family[2]));
  const z = m ? unmask(first, m[1]) : matches ? matches.map(c => c.id) : [];
  const l = m ? unmask(last, m[2]) : last;
  const batch = m ? Number(m[3]) : 1;
  const batches = z.length * l.length > 4096 ? Math.min(z.length, l.length) : 1;
  if (!z.length || !l.length || batch < 1 || batch > batches || (m && pairScope(z,l,batch) !== scope)) return null;
  return { z, l, batch, batches };
}
export function pairLabel(scope: string) {
  const s = selection(scope);
  if (!s) return scope;
  const refs = s.z.map(z => zblsLibRefs(z)?.[0]);
  const group = new Set(refs.map(r => r?.subgroup));
  const finishes = s.l.map(l => zbllLibRefs(keyToString(l))?.[0]);
  const families = new Set(finishes.map(r => r?.set === 'pll' ? 'PLL' : r?.subgroup.split('/')[0]));
  const a = refs.length === 1 ? refs[0]?.name : group.size === 1 ? refs[0]?.subgroup : 'ZBLS';
  const b = finishes.length === 1 ? zbllFullLabel(finishes[0]) ?? 'Skip' : families.size === 1 ? [...families][0] : 'ZBLL';
  return [a || 'ZBLS', '→', b || 'ZBLL'].join(' ');
}

type Formula = { moves: string; id?: number; key?: string };
type Index = Map<number, Formula>;
const isLL = (s: ReturnType<typeof unpackState>) => s.cp[4] === 4 && !s.co[4] && s.ep[4] === 4 && !s.eo.some(Boolean);
function indexAlg(index: Index, set: SetName, alg: string, c?: AlgCase, preferred = false) {
  try {
    const moves = normalizeWcaScramble(alg);
    if (!moves) return;
    const inv = extractLsll(applyAlg(solvedCube(), solutionForSetup(moves)));
    if ('broken' in inv || (set !== 'zbls' && !isLL(inv.state))) return;
    const key = set === 'zbls' ? phiOfState(inv.state) : canonicalKey(inv.state);
    if (c) {
      const rows = set === 'zbls' ? zblsLibRefs(key) : zbllLibRefs(keyToString(key));
      if (!rows?.some(r => r.name === c.name && r.subgroup === c.subgroup)) return;
    }
    if (!index.has(key) || preferred) index.set(key, { moves, id: c?.id, key: c && caseKey(c) });
    return true;
  } catch { /* Reject notation the fixed-frame verifier cannot replay. */ }
}
let offline: Promise<Record<SetName, Index>> | undefined;
async function fallback() {
  const [z, l, pll] = await Promise.all([import('@cuberoot/shared/data/zbls.json'),
    import('@cuberoot/shared/data/zbll.json'), import('@cuberoot/shared/data/pll.json')]);
  const out = { zbls: new Map<number, Formula>(), zbll: new Map<number, Formula>(), pll: new Map<number, Formula>() };
  for (const row of Object.values(z.default)) for (const alg of row.algs) indexAlg(out.zbls, 'zbls', alg);
  for (const row of Object.values(l.default)) for (const alg of row.algs) indexAlg(out.zbll, 'zbll', alg);
  for (const row of Object.values(pll.default)) indexAlg(out.pll, 'pll', solutionForSetup(row.noAuf));
  return out;
}
const indices = new WeakMap<AlgCase[], { prefs: object | undefined; index: Index }>();
async function formulas(set: SetName) {
  const prefs = usePreferredAlgs.getState().snapshots['3x3/' + set]?.items;
  try {
    const { cases } = await loadTrainingAlg('3x3', set);
    const cached = indices.get(cases);
    if (cached && cached.prefs === prefs) return cached.index;
    const index: Index = new Map();
    for (const c of cases) {
      const ref = prefs?.[preferredAlgSlot(c)];
      for (const { entry } of sortPreferredAlgs(c.algs.flat(), ref)) {
        if (indexAlg(index, set, entry.alg, c, !!ref)) break;
      }
    }
    indices.set(cases, { prefs, index });
    return index;
  } catch { return new Map<number, Formula>(); }
}
export async function chainLibrary() {
  const preferences = usePreferredAlgs.getState();
  await Promise.all(['zbls', 'zbll', 'pll'].map(set => preferences.load('3x3', set)));
  const [z, l, pll, local] = await Promise.all([formulas('zbls'), formulas('zbll'), formulas('pll'), offline ??= fallback()]);
  return {
    z: new Map([...local.zbls, ...z]),
    l: new Map([...local.zbll, ...local.pll, ...l, ...pll]),
  };
}
type Library = Awaited<ReturnType<typeof chainLibrary>>;
function step(set: SetName, r: { name: string; subgroup: string; slug: string }, formula: Formula, alg: string): ChainStep {
  return { set, name: r.name, slug: r.slug, key: formula.key ?? caseKey(r), id: formula.id, alg };
}
export function finishFor(cube: Cube333, lib: Library) {
  const mid = extractLsll(cube);
  if ('broken' in mid || !isLL(mid.state)) return null;
  const l = canonicalKey(mid.state);
  const skip = l === solvedZbllKey();
  const ref = zbllLibRefs(keyToString(l))?.[0];
  const formula = lib.l.get(l);
  if (!skip && (!formula || !ref)) return null;
  for (const pre of aufs) {
    const base = join(pre, formula?.moves ?? '');
    const end = applyAlg(cube, base);
    for (const post of aufs) if (isSolved(applyAlg(end, post))) {
      const alg = join(base, post);
      return { l, middle: toFacelets(cube), last: skip ? null : step(ref!.set as SetName, ref!, formula!, alg), auf: skip ? alg : '' };
    }
  }
  return null;
}
export function chainFor(scramble: string, lib: Library, expected?: Pair): Chain | null {
  const normalized = normalizeWcaScramble(scramble);
  if (!normalized) return null;
  return chainFromCube(applyAlg(solvedCube(), normalized), lib, expected);
}

function chainFromCube(cube: Cube333, lib: Library, expected?: Pair): Chain | null {
  const initial = extractLsll(cube);
  if ('broken' in initial) return null;
  const z = phiOfState(initial.state);
  const ref = zblsLibRefs(z)?.[0];
  const formula = lib.z.get(z);
  if (!ref || !formula || (expected && expected.z !== z)) return null;
  for (const pre of aufs) {
    const alg = join(pre, formula.moves);
    const end = finishFor(applyAlg(cube, alg), lib);
    if (end && (!expected || end.l === expected.l)) {
      return { z, start: toFacelets(cube), first: step('zbls', ref, formula, alg), ...end };
    }
  }
  return null;
}

function makePair(lib: Library, z: number, l: number): AlgCase {
  const alg = lib.z.get(z);
  if (!alg || (!lib.l.has(l) && l !== solvedZbllKey())) throw Error('Incomplete two-look library ' + z + '/' + l);
  const state = extractLsll(applyAlg(embedLsll(unpackState(l)), solutionForSetup(alg.moves)));
  if ('broken' in state || phiOfState(state.state) !== z) throw Error('Invalid LSLL pair');
  const letter = classify(state.state).category.letter;
  const c: AlgCase = { name: letter + ' ' + keyToString(canonicalKey(state.state)), subgroup: letter,
    sticker: { kind: 'raw', tag: 'lsll', attrs: {} }, setup: '', algs: [[]] };
  libraries.set(c, lib);
  targets.set(c, { z, l });
  restoreTarget(c, z, l);
  return c;
}

// Sample both steps independently. A random session retains just its actual draws,
// never an enumerated or truncated Cartesian product.
function randomPair(lib: Library) {
  return makePair(lib, first[Math.floor(Math.random() * first.length)], last[Math.floor(Math.random() * last.length)]);
}

export function sampleChain(seed: AlgCase) {
  return randomPair(libraries.get(seed)!);
}

// A room needs a finite queue. Pair every first step with a distinct random
// ending, without enumerating the Cartesian product or reusing solo history.
export function randomChainRoomKeys(seed: AlgCase) {
  const lib = libraries.get(seed)!;
  const endings = [...last];
  return first.map(z => {
    const index = Math.floor(Math.random() * endings.length);
    return caseKey(makePair(lib, z, endings.splice(index, 1)[0]));
  });
}

export function pairHref(pair: Pair, recall = false) {
  return '/timer?content=lsll&source=cases&train.pair=' + pairScope([pair.z], [pair.l])
    + (recall ? '&method=recall' : '');
}

export function pairName(pair?: Pair) {
  if (!pair) return;
  const z = zblsLibRefs(pair.z)?.[0];
  if (!z) return;
  return 'ZBLS ' + z.name + ' → ' + (zbllFullLabel(zbllLibRefs(keyToString(pair.l))?.[0]) ?? 'Skip');
}

// Progress stores canonical keys, not arbitrary scramble text. Derive both steps
// directly from that state without fetching a one-look solution per row.
export async function prepareChainProgress(cases: AlgCase[]) {
  if (!cases.length) return cases;
  const lib = await chainLibrary();
  for (const c of cases) {
    const key = keyFromString(c.name.split(' ').at(-1)!);
    if (key == null) continue;
    const chain = chainFromCube(embedLsll(unpackState(key)), lib, targetOf(c));
    if (!chain) continue;
    targets.set(c, { z: chain.z, l: chain.l });
    libraries.set(c, lib);
    const steps = [chain.first.alg, chain.last?.alg || chain.auf].filter(Boolean);
    c.setup = solutionForSetup(join(...steps));
    c.algs = [steps.map(alg => ({ alg }))];
  }
  return cases;
}

export async function loadChainCases(scope: string) {
  if (scope === 'random') return [randomPair(await chainLibrary())];
  const round = /^zbls(?:-r(\d+))?$/.exec(scope);
  const chosen = selection(scope);
  if (!chosen && !round) throw Error('Invalid LSLL scope');
  const n = Number(round?.[1] ?? 1);
  if (n < 1 || n > last.length) throw Error('Invalid LSLL round');
  const lib = await chainLibrary();
  const rows: AlgCase[] = [];
  const add = (z: number, l: number) => rows.push(makePair(lib, z, l));
  if (chosen) {
    const { z, l, batch, batches } = chosen;
    if (batches === 1) for (const a of z) for (const b of l) add(a,b);
    else if (z.length >= l.length) z.forEach((a,i) => add(a, l[(i+batch-1)%l.length]));
    else l.forEach((b,i) => add(z[(i+batch-1)%z.length], b));
  } else first.forEach((a,i) => add(a, last[(n-1+i)%last.length]));
  return rows;
}

export async function caseLibrary(c?: AlgCase | null) {
  return (c && libraries.get(c)) || await chainLibrary();
}
export async function referenceChain(scramble: string, c?: AlgCase | null, expected = targetOf(c)) {
  return chainFor(scramble, await caseLibrary(c), expected);
}
export async function resolveChain(c: AlgCase) {
  const pair = targets.get(c);
  const lib = libraries.get(c) ?? await chainLibrary();
  const key = keyFromString(c.name.split(' ').at(-1)!);
  if (key == null) return null;
  const state = unpackState(key);
  const opt = await lsllOptimal(key);
  let setup = opt && setupForPhase(opt.alg, state);
  if (!setup) {
    try { setup = await setupForCase(state); }
    catch {
      // A key claimed from a room may not have been generated on this device.
      // Reconstruct its two steps even when the optimal API and worker are offline.
      const restored = chainFromCube(embedLsll(state), lib, pair);
      if (!restored) return null;
      setup = solutionForSetup(join(restored.first.alg, restored.last?.alg || restored.auf));
    }
  }
  const chain = chainFor(setup, lib, pair);
  return chain ? { setup, alg: [chain.first.alg, chain.last?.alg || chain.auf].filter(Boolean).join(' ') } : null;
}
