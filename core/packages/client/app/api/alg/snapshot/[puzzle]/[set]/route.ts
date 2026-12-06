import { ALG_CATALOG, type AlgPuzzle } from '@cuberoot/shared/alg';
import { loadCompressedAlgSnapshot } from '@/lib/alg-snapshot-server';

// Public PG-derived snapshots are built with the site and served from its CDN.
// The library always checks the live API in the background; this is a cold-start
// fallback, never the source for admin writes or training validation.
export const runtime = 'nodejs';
export const dynamic = 'force-static';
export const dynamicParams = false;
export const revalidate = 60;
export function generateStaticParams() {
  return Object.entries(ALG_CATALOG).flatMap(([puzzle, sets]) =>
    sets.map(set => ({ puzzle, set: set.slug })));
}
export async function GET(_request: Request, context: { params: Promise<{ puzzle: string; set: string }> }) {
  const { puzzle, set } = await context.params;
  if (!ALG_CATALOG[puzzle as AlgPuzzle] || !/^[a-z0-9][a-z0-9+-]*$/.test(set)) {
    return Response.json({ error: 'Unknown set' }, { status: 404 });
  }
  const body = await loadCompressedAlgSnapshot(puzzle, set);
  return new Response(new Uint8Array(Buffer.from(body, 'base64')), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Encoding': 'gzip' },
  });
}
