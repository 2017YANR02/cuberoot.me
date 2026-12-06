import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { ALG_CATALOG, ALG_PUZZLES, CFOP_SET_SLUGS, type AlgFile, type AlgPuzzle } from '@cuberoot/shared/alg';
import { buildCaseSlugMap } from '@cuberoot/shared/recon/alg-case-link';
import { primaryCaseName } from '@cuberoot/shared/recon/alg-case-display';
import { loadCompressedAlgSnapshot } from '@/lib/alg-snapshot-server';
import { displayCaseAlg, shortOriName } from '@/lib/alg_display';
import type { FormulaSearchSet } from '@/lib/formula-search';

export const dynamic = 'force-static';
export const dynamicParams = false;
export const revalidate = 3600;
export function generateStaticParams() {
  return [{ group: 'cfop' }, { group: 'other' }];
}

const decompress = promisify(gunzip);

async function indexSet(puzzle: AlgPuzzle, set: string): Promise<FormulaSearchSet> {
  const data = await loadCompressedAlgSnapshot(puzzle, set);
  const file: AlgFile = JSON.parse((await decompress(Buffer.from(data, 'base64'))).toString());
  const { byId } = buildCaseSlugMap(file.cases, set);
  const cases: FormulaSearchSet['cases'] = [];
  for (const c of file.cases) {
    const slug = c.id === undefined ? undefined : byId.get(c.id);
    if (!slug) continue;
    const hasSlots = puzzle === '3x3' && (set === 'f2l' || set === 'adv-f2l') && !!c.oriNames?.length;
    const solutions = c.algs.some(entries => entries.length) ? c.algs : [[{ alg: c.standard ?? '' }]];
    const groups = hasSlots ? solutions : [solutions.flat()];
    for (const [i, entries] of groups.entries()) {
      const formulas = [...new Set(entries.map(entry => displayCaseAlg(puzzle, set, entry.alg)).filter(Boolean))];
      if (!formulas.length) continue;
      const slot = hasSlots ? shortOriName(c.oriNames?.[i] ?? '') : '';
      cases.push({ slug, name: primaryCaseName(puzzle, set, c), slot, formulas });
    }
  }
  return { puzzle, set, cases };
}

export async function GET(_request: Request, context: { params: Promise<{ group: string }> }) {
  const { group } = await context.params;
  if (group !== 'cfop' && group !== 'other') return new Response(null, { status: 404 });
  const sets = ALG_PUZZLES.flatMap(puzzle => ALG_CATALOG[puzzle]
    .filter(({ slug }) => (puzzle === '3x3' && CFOP_SET_SLUGS.has(slug)) === (group === 'cfop'))
    .map(({ slug }) => ({ puzzle, slug })));
  const index: FormulaSearchSet[] = [];
  // Bound concurrent reads of large sets during prerender and regeneration.
  for (let i = 0; i < sets.length; i += 4) {
    index.push(...await Promise.all(sets.slice(i, i + 4).map(({ puzzle, slug }) => indexSet(puzzle, slug))));
  }
  return Response.json(index);
}
