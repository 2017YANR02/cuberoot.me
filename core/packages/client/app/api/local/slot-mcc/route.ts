import { readFile } from 'node:fs/promises';
import path from 'node:path';

export const dynamic = 'force-dynamic';

// Unpublished review corpus, one case at a time. No production data path.
export async function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development') return new Response(null, { status: 404 });
  const query = new URL(request.url).searchParams;
  const method = query.get('method'), code = query.get('code');
  if ((method !== 'ILS' && method !== 'LLS') || !code || !/^[a-z0-9]{1,3}$/.test(code))
    return new Response(null, { status: 400 });
  const root = path.resolve(process.cwd(), '../../../.local-data/lsll-slot-htm');
  try {
    const run = (await readFile(path.join(root, 'review.txt'), 'utf8')).trim();
    if (!/^[0-9a-f]{12}$/.test(run)) throw Error('Invalid review version');
    const json = await readFile(path.join(root, run, method, code + '.json'), 'utf8');
    return new Response(json, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
