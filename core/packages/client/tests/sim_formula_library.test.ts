import { describe, expect, it, vi } from 'vitest';
import { configureAlgFileLoader, type AlgFile } from '@cuberoot/shared/alg';
import { buildSimFormulaIndex, formulaSearchKey, loadSimFormulaIndex, matchSimFormula, simHandProfile, simVariantRef } from '@/app/[lang]/sim/formulaLibrary';
import { parseNxnItems } from '@/app/[lang]/sim/nxnPlayItems';

const body = "L2' U S U2 S' U L2'";
const source = body + " U'";
function file(set: string, name: string, id: number, algs: AlgFile['cases'][number]['algs']): AlgFile {
  return { puzzle: '3x3', set, source: '', scrapedAt: '', cases: [{ name, id, subgroup: '', setup: '', sticker: { kind: 'f2l', fl: '' }, algs }] };
}
const pll = file('pll', 'U+', 4322, [[{ alg: source }]]);
const f2l = file('f2l', 'A+', 3823, [[{ alg: 'r U', altId: '123' }], [{ alg: 'r U', altId: '124' }]]);
const oll = file('oll', 'OLL 1', 1, [[{ alg: 'F↑ R' }, { alg: 'F↑R' }]]);
const index = buildSimFormulaIndex([pll, f2l, oll]);
function lookup(text: string, ref?: string) {
  return matchSimFormula(index, text, parseNxnItems(text), ref);
}

describe('simulator library variants', () => {
  it.each(['oll', 'pll'])('retains the linked %s when a workbench mark also matches another library', (set) => {
    const reference = file(set, 'Reference', 3918, [[{ alg: "F' U F" }]]);
    reference.cases[0].standard = "F' U F";
    const alternative = file('1lll', 'Shared moves', 17, [[{ alg: "F' U F", algHtml: "F' <s>U</s> F" }]]);
    const directory = buildSimFormulaIndex([reference, alternative]);
    const items = parseNxnItems("F' U F");
    if (items[1].kind === 'move') items[1].annotation = { finger: 'middle' };
    expect(matchSimFormula(directory, "F' U F", items, `${set}/3918/standard`)).toMatchObject({
      selected: { set, kind: 'standard' }, custom: true,
    });
    expect(matchSimFormula(directory, "F' U F", items)?.selected?.set).toBe('1lll');
  });
  it('keeps the complete U+ and its displayed body on the same profile, including appended AUF', () => {
    for (const input of [source, body, source.replaceAll("'", '′')]) {
      const match = lookup(input)!;
      expect(simHandProfile(match.selected!)).toBe('L');
      expect(match.tail).toBe('');
    }
    expect(lookup(source + ' U2′')?.tail).toBe("U2'");
    expect(lookup(source.replace("L2'", 'L2'))).toBeUndefined();
    expect(lookup('U ' + source)).toBeUndefined();
    expect(lookup(source + ' F')).toBeUndefined();
  });
  it('retains ambiguous orientations, validates link identity and accepts wide notation', () => {
    const ref = simVariantRef('f2l', f2l.cases[0], 1, f2l.cases[0].algs[1][0]);
    expect(lookup('(Rw U)', ref)?.selected?.orientation).toBe(1);
    expect(lookup('r U', 'pll/garbage')?.selected).toBeUndefined();
    expect(lookup('R U')).toBeUndefined();
  });
  it('keeps legacy variants with distinct finger marks addressable after reordering', () => {
    const nail = { alg: 'F U', algHtml: '<u>F</u> U' };
    const thumb = { alg: 'F U', algHtml: '<em>F</em> U' };
    const rows = file('oll', 'OLL 2', 2, [[nail, thumb]]);
    const ref = simVariantRef('oll', rows.cases[0], 0, nail);
    rows.cases[0].algs[0].reverse();
    const all = buildSimFormulaIndex([rows]);
    const items = parseNxnItems('F U');
    expect(matchSimFormula(all, 'F U', items)?.candidates).toHaveLength(2);
    expect(matchSimFormula(all, 'F U', items, ref)?.selected?.number).toBe(2);
    if (items[0].kind === 'move') items[0].annotation = { contact: 'nail' };
    expect(matchSimFormula(all, 'F U', items)?.selected?.ref).toBe(ref);
  });
  it('resolves explicit grip sides without inventing them on plain input', () => {
    expect(lookup('F R')?.candidates).toHaveLength(2);
    expect(lookup('F↑ R')?.selected?.number).toBe(1);
    expect(lookup('F↑R')?.selected?.number).toBe(2);
    expect(lookup('F↓R')?.custom).toBe(true);
  });
});

it('discovers three-layer sets from the live directory and retains overlapping cases', async () => {
  const alg = "U' (↑ L U2' L' U' L) (F' L F L')2 U' L'";
  const files = [file('1lll', '1LLL case', 11, [[{ alg }]]), file('another-set', 'Other case', 12, [[{ alg }]])];
  const catalog = { puzzle: '3x3', sets: files.map(f => ({ slug: f.set, count: 1 })) };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(catalog)));
  configureAlgFileLoader(async (puzzle, slug) => {
    expect(puzzle).toBe('3x3');
    return files.find(f => f.set === slug)!;
  });
  try {
    const expanded = alg.replace("(F' L F L')2", "F' L F L' F' L F L'");
    const items = parseNxnItems(expanded);
    expect(parseNxnItems(alg)).toEqual(items);
    const index = await loadSimFormulaIndex(formulaSearchKey(items));
    expect(matchSimFormula(index, expanded, items)?.candidates.map(v => v.set)).toEqual(['1lll', 'another-set']);
    expect(parseNxnItems("[U] =F R*U")).toEqual(parseNxnItems('F R U'));
  } finally {
    configureAlgFileLoader(null);
    vi.unstubAllGlobals();
  }
});

// Run against an exported catalogue without adding a network dependency to CI.
it.skipIf(!process.env.SIM_CATALOG_DIR)('round-trips every exported source variant', async () => {
  const { readdir, readFile } = await import('node:fs/promises');
  const { canonicalize3x3AlgFile } = await import('@cuberoot/shared/alg');
  const names = (await readdir(process.env.SIM_CATALOG_DIR!)).filter(name => name.endsWith('.json'));
  const files: AlgFile[] = await Promise.all(names.map(async name =>
    canonicalize3x3AlgFile(JSON.parse(await readFile(process.env.SIM_CATALOG_DIR + '/' + name, 'utf8')))));
  const { alignAlgFile, sourceCaseEntry, caseAlgIssue } = await import('@/lib/alg_case_alignment');
  const aligned = await Promise.all(files.map(alignAlgFile));
  const all = buildSimFormulaIndex(files, aligned);
  for (const f of aligned) for (const c of f.cases) for (const [ori, rows] of c.algs.entries()) {
    for (const e of rows.filter(e => !caseAlgIssue(e))) {
      const ref = simVariantRef(f.set, c, ori, sourceCaseEntry(e));
      const items = parseNxnItems(e.alg);
      expect(formulaSearchKey(items), ref).toBe(formulaSearchKey(parseNxnItems(sourceCaseEntry(e).alg)));
      expect(matchSimFormula(all, e.alg, items, ref)?.selected?.ref, ref).toBe(ref);
    }
  }
  let total = 0, ambiguous = 0;
  for (const f of files) for (const c of f.cases) for (const [orientation, entries] of c.algs.entries()) {
    for (const entry of entries) {
      const ref = simVariantRef(f.set, c, orientation, entry);
      const items = parseNxnItems(entry.alg);
      const automatic = matchSimFormula(all, entry.alg, items);
      expect(automatic?.candidates.some(row => row.ref === ref), ref).toBe(true);
      if (!automatic?.selected) ambiguous++;
      expect(matchSimFormula(all, entry.alg, items, ref)?.selected?.ref, ref).toBe(ref);
      total++;
    }
  }
  console.info('Catalogue variants', { total, unique: total - ambiguous, ambiguous });
});
