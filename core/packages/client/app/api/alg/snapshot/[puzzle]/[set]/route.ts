import { ALG_CATALOG, type AlgPuzzle } from '@cuberoot/shared/alg';
import { loadAlgSnapshotJson, pendingFtoSets } from '@/lib/alg-snapshot-server';

// Public PG-derived snapshots are built with the site and served from its CDN.
// The library always checks the live API in the background; this is a cold-start
// fallback, never the source for admin writes or training validation.
export const runtime = 'nodejs';
export const dynamic = 'force-static';
export const dynamicParams = true;
export const revalidate = 3600;
export async function generateStaticParams() {
  const pending = await pendingFtoSets();
  const params = Object.entries(ALG_CATALOG).flatMap(([puzzle, sets]) =>
    sets.filter(set => puzzle !== 'fto' || !pending.has(set.slug)).map(set => ({ puzzle, set: set.slug })));
  if (process.env.NODE_ENV === 'development' && process.env.CUBEROOT_FTO_PREVIEW) {
    params.push({ puzzle: 'fto', set: 'catalog' });
  }
  return params;
}
export async function GET(_request: Request, context: { params: Promise<{ puzzle: string; set: string }> }) {
  const { puzzle, set } = await context.params;
  const preview = process.env.NODE_ENV === 'development' && process.env.CUBEROOT_FTO_PREVIEW
    && puzzle === 'fto' && set === 'catalog';
  if (!preview && (!Object.hasOwn(ALG_CATALOG, puzzle) || !ALG_CATALOG[puzzle as AlgPuzzle].some(row => row.slug === set))) {
    return Response.json({ error: 'Unknown set' }, { status: 404 });
  }
  if (process.env.NODE_ENV === 'development' && puzzle === '3x3') {
    const {devPublicAlg} = await import('@/lib/dev-public-alg');
    const data = await devPublicAlg(set);
    if (data) return data;
  }
  const body = await loadAlgSnapshotJson(puzzle, set);
  return new Response(body, {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
