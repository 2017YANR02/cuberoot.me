import { loadAlg, type AlgCatalogSnapshot, type AlgCase, type AlgEntry, type AlgFile } from '@cuberoot/shared/alg';
import { hasBalancedGrouping, stripComments } from '@cuberoot/shared/alg-notation';
import { alignAlgFile, caseAlgIssue, sourceAlgCase, sourceCaseEntry } from '@/lib/alg_case_alignment';
import { apiUrl } from '@/lib/api-base';
import { preferredAlgRef } from '@/lib/alg-preferred-algs';
import { displayCaseAlg, displayCaseAlgHtml } from '@/lib/alg_display';
import { algHtmlMatchesText, algHtmlRuns, algHtmlText } from '@/lib/alg_html';
import { hasFingerMarks, playbackFingerAnnotations } from '@/lib/alg-finger-marks';
import { simFingerMarkSource } from './alg-manipulation';
import { parseNxnItems, type NxnPlayItem } from './nxnPlayItems';

// A 3×3 library alignment may adjust U turns and restore the final cube orientation.
// This key only narrows the cases to validate; matchSimFormula still checks every move and mark.
export function formulaSearchKey(items: readonly NxnPlayItem[]): string {
  return signature(items).moves.filter(move => !/^[Uxyz](?:2'?|')?$/.test(move)).join(' ');
}

function extraFormulas(c: AlgCase) {
  return [['standard', c.standard], ['coep', c.meta?.coep?.alg]] as const;
}

export function simVariantRef(set: string, c: AlgCase, orientation: number, entry: AlgEntry) {
  const source = sourceCaseEntry(entry);
  const parts = [set, c.id ?? c.name, orientation, preferredAlgRef(source)];
  if (!source.altId) {
    // Legacy rows can have identical moves with a different contact or OH technique.
    if (source.tags?.includes('oh')) parts.push('oh');
    if (source.algHtml && hasFingerMarks(source.algHtml)) {
      const marks = algHtmlRuns(source.algHtml).flatMap(run => {
        const cues = run.tags.filter(tag => /^<(s|em|u)[ >]/.test(tag));
        return cues.length && run.text.trim() ? [run.start + '-' + run.end + cues.join('')] : [];
      });
      if (marks.length) parts.push(marks.join(','));
    }
  }
  return parts.join('/');
}

export interface SimVariant {
  ref: string;
  set: string;
  c: AlgCase;
  alignedCase?: AlgCase;
  orientation: number;
  number: number;
  kind?: 'standard' | 'coep';
  entry: AlgEntry;
}

type Signature = { moves: string[]; marks: Map<number, string[]> };

function signature(items: readonly NxnPlayItem[]): Signature {
  const moves: string[] = [];
  const marks = new Map<number, string[]>();
  function mark(value: string) {
    const row = marks.get(moves.length) ?? [];
    row.push(value);
    marks.set(moves.length, row);
  }
  for (const item of items) {
    if (item.kind === 'grip') { mark(item.side + ':' + item.grip); continue; }
    if (item.annotation?.finger) mark(item.annotation.finger);
    if (item.annotation?.contact) mark(item.annotation.contact);
    if (item.push) mark('push');
    if (item.ftn !== undefined) mark('ftn:' + item.ftn);
    moves.push(item.action.value.replace(/^([URFDLB])w/, (_, face: string) => face.toLowerCase()));
  }
  return { moves, marks };
}

type Indexed = { variant: SimVariant; marks: Signature['marks']; referenceOnly?: boolean };
type Buckets = Map<string, Indexed[]>;
export interface SimFormulaIndex { originals: Buckets; aliases: Buckets; longest: number }

export function buildSimFormulaIndex(files: AlgFile[], aligned: AlgFile[] = []): SimFormulaIndex {
  const originals: Buckets = new Map(), aliases: Buckets = new Map();
  const variants = new Map<string, SimVariant>();
  let longest = 0;
  function add(map: Buckets, variant: SimVariant, alg: string, html?: string) {
    if (!alg.trim() || !hasBalancedGrouping(alg)) return;
    let items: NxnPlayItem[];
    try { items = parseNxnItems(alg); } catch { return; }
    if (html && hasFingerMarks(html) && algHtmlMatchesText(alg, html)) {
      // Imported rich text sometimes differs in whitespace. Offsets belong to the HTML text.
      const formatted = algHtmlText(html);
      try {
        const annotations = playbackFingerAnnotations(formatted, html, simFingerMarkSource(formatted));
        const turns = items.filter(item => item.kind === 'move');
        if (annotations.length === turns.length) turns.forEach((turn, i) => { turn.annotation = annotations[i]; });
      } catch { /* Unusable rich text still has a searchable move sequence. */ }
    }
    const { moves, marks } = signature(items);
    const key = moves.join(' ');
    if (!key) return;
    longest = Math.max(longest, moves.length);
    const bucket = map.get(key) ?? [];
    const referenceOnly = !!variant.kind && bucket.some(row => row.variant.c === variant.c);
    if (!bucket.some(row => row.variant.ref === variant.ref)) bucket.push({ variant, marks, referenceOnly });
    map.set(key, bucket);
  }
  const alignedCases = new Map(aligned.flatMap(file => file.cases.map(c => [sourceAlgCase(c), c] as const)));
  for (const file of files) for (const c of file.cases) {
    const alignedCase = alignedCases.get(sourceAlgCase(c));
    c.algs.forEach((rows, orientation) => rows.forEach((entry, i) => {
      const variant = { ref: simVariantRef(file.set, c, orientation, entry),
        set: file.set, c, alignedCase, orientation, number: i + 1, entry };
      variants.set(variant.ref, variant);
      add(originals, variant, entry.alg, entry.algHtml);
      const shown = displayCaseAlg(file.puzzle, file.set, entry.alg);
      if (shown !== entry.alg) add(aliases, variant, shown, entry.algHtml && displayCaseAlgHtml(file.puzzle, file.set, entry.algHtml));
    }));
    for (const [kind, alg] of extraFormulas(c)) {
      if (!alg) continue;
      const variant = { ref: [file.set, c.id ?? c.name, kind].join('/'), set: file.set, c, alignedCase,
        orientation: 0, number: 1, kind, entry: { alg } };
      add(originals, variant, alg);
      const shown = displayCaseAlg(file.puzzle, file.set, alg);
      if (shown !== alg) add(aliases, variant, shown);
    }
  }
  // Index only alignments verified by the library, including the published display form.
  // This admits a real case-specific leading adjustment without stripping arbitrary leading U turns.
  for (const file of aligned) for (const c of file.cases) {
    c.algs.forEach((group, orientation) => group.forEach(entry => {
      if (caseAlgIssue(entry)) return;
      const source = sourceCaseEntry(entry);
      const variant = variants.get(simVariantRef(file.set, c, orientation, source));
      if (!variant || source.alg === entry.alg) return;
      add(aliases, variant, entry.alg, entry.algHtml);
      const shown = displayCaseAlg(file.puzzle, file.set, entry.alg);
      if (shown !== entry.alg) add(aliases, variant, shown, entry.algHtml && displayCaseAlgHtml(file.puzzle, file.set, entry.algHtml));
    }));
  }
  return { originals, aliases, longest };
}

type SourceCase = { file: AlgFile; c: AlgCase };
type FormulaDirectory = Map<string, SourceCase[]>;

async function indexSet(file: AlgFile): Promise<FormulaDirectory> {
  const directory: FormulaDirectory = new Map();
  for (const [i, c] of file.cases.entries()) {
    if (i && i % 64 === 0) await new Promise(resolve => setTimeout(resolve, 0));
    const keys = new Set<string>();
    const algs = c.algs.flat().map(entry => entry.alg);
    for (const [, alg] of extraFormulas(c)) if (alg) algs.push(alg);
    for (const alg of algs) {
      try { keys.add(formulaSearchKey(parseNxnItems(alg))); }
      catch {
        // The library repairs unmatched legacy parentheses in its display form.
        try { keys.add(formulaSearchKey(parseNxnItems(displayCaseAlg('3x3', file.set, alg)))); }
        catch { /* This entry has no playable form. */ }
      }
    }
    for (const key of keys) {
      const group = directory.get(key);
      if (group) group.push({ file, c });
      else directory.set(key, [{ file, c }]);
    }
  }
  return directory;
}

// Replace just the refreshed set; other sets can keep their lookup tables.
const indexedSets = new Map<string, { file: AlgFile; directory: Promise<FormulaDirectory> }>();
let revision = 0;
const listeners = new Set<() => void>();
export const simAlgRevision = () => revision;
export function subscribeSimAlgs(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export function refreshSimAlgSet(file: AlgFile) {
  if (file.puzzle !== '3x3') return;
  const last = indexedSets.get(file.set);
  if (last?.file === file || last && JSON.stringify(last.file) === JSON.stringify(file)) return;
  indexedSets.set(file.set, { file, directory: indexSet(file) });
  searches.clear();
  revision++;
  listeners.forEach(listener => listener());
}

async function loadFormulaDirectory() {
  const response = await fetch(apiUrl('/v1/alg/sets/3x3/catalog?v=1'));
  if (!response.ok) throw new Error(`3×3 formula catalog HTTP ${response.status}`);
  const catalog: AlgCatalogSnapshot = await response.json();
  await Promise.all(catalog.sets.filter(set => set.count > 0).map(async ({ slug }) => {
    if (indexedSets.has(slug)) return;
    const file = await loadAlg('3x3', slug);
    if (!indexedSets.has(slug)) indexedSets.set(slug, { file, directory: indexSet(file) });
  }));
}

let directoryRequest: Promise<void> | undefined;
const searches = new Map<string, Promise<SimFormulaIndex>>();
export function loadSimFormulaIndex(key: string): Promise<SimFormulaIndex> {
  const cached = searches.get(key);
  if (cached) return cached;
  directoryRequest ??= loadFormulaDirectory().catch(error => { directoryRequest = undefined; throw error; });
  const request = directoryRequest.then(async () => {
    const sets = await Promise.all([...indexedSets.values()].map(set => set.directory));
    const files = sets.flatMap(directory => directory.get(key) ?? []).map(({ file, c }) => ({ ...file, cases: [c] }))
      .sort((a, b) => a.set.localeCompare(b.set));
    return buildSimFormulaIndex(files, await Promise.all(files.map(alignAlgFile)));
  }).catch(error => { if (searches.get(key) === request) searches.delete(key); throw error; });
  searches.set(key, request);
  if (searches.size > 32) searches.delete(searches.keys().next().value!);
  return request;
}

export function isLastLayerLibrary(set: string) {
  return set === 'oll' || set === 'pll';
}

export function matchSimFormula(index: SimFormulaIndex, text: string, items: readonly NxnPlayItem[], ref?: string) {
  const source = stripComments(text);
  if (!hasBalancedGrouping(source) || !items.length) return;
  const { moves, marks } = signature(items);
  const limit = Math.min(moves.length, index.longest);
  const isAuf = (move: string) => /^U2?'?$/.test(move);
  if (!moves.slice(limit).every(isAuf)) return;
  for (let n = limit; n > 0; n--) {
    const key = moves.slice(0, n).join(' ');
    const visible = (row: Indexed) => !row.referenceOnly || row.variant.ref === ref;
    const original = index.originals.get(key)?.filter(visible) ?? [];
    const alias = index.aliases.get(key)?.filter(visible) ?? [];
    if (original.length || alias.length) {
      const matchesMarks = (row: Indexed) => [...marks].every(([step, cues]) =>
        (step >= n && n < moves.length) || cues.every(cue => row.marks.get(step)?.includes(cue)));
      const exact = original.filter(matchesMarks);
      const displayed = alias.filter(matchesMarks);
      const markedPool = [...exact, ...displayed];
      // A workbench reference may add its own cues to the published OLL or PLL.
      // Another library can have exactly those marks on the same moves.
      const reference = ref && isLastLayerLibrary(ref.split('/', 1)[0])
        ? [...original, ...alias].find(row => row.variant.ref === ref) : undefined;
      const custom = !markedPool.length || !!reference && !matchesMarks(reference);
      const pool = !markedPool.length ? [...original, ...alias] : reference ? [reference, ...markedPool] : markedPool;
      const candidates = [...new Map(pool.map(row => [row.variant.ref, row.variant])).values()];
      const selected = candidates.find(v => v.ref === ref)
        ?? (exact.length === 1 ? exact[0].variant : candidates.length === 1 ? candidates[0] : undefined);
      return { candidates, selected,
        tail: moves.slice(n).join(' '), custom };
    }
    if (!isAuf(moves[n - 1])) break;
  }
}

// Bind choreography to the source variant, independent of its order in the library.
// Physical direction and explicit contact marks are also checked by the player.
const profiles = new Map([
  ["pll/4321/0/alg:R2 U' S' U2' S U' R2", 'R'],
  ["pll/4322/0/alg:L2' U S U2 S' U L2' U'", 'L'],
  ["pll/4305/0/alg:U↑ l2 B2 l' U' l B2 l' U l' U'", 'left-oh'],
  ["pll/4306/0/alg:U↑ l U' l B2 l' U l B2 l2' U'", 'left-oh'],
]);

export function simHandProfile(variant: SimVariant) {
  if (variant.entry.algHtml && hasFingerMarks(variant.entry.algHtml)) return;
  const key = [variant.set, variant.c.id, variant.orientation, 'alg:' + variant.entry.alg.trim().replace(/\s+/g, ' ')].join('/');
  const profile = profiles.get(key);
  if (profile === 'left-oh' && !variant.entry.tags?.includes('oh')) return;
  return profile;
}
