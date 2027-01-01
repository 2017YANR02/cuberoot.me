import { verifyVideoRun, type VideoRunSource } from '@cuberoot/shared/recon-video-run';
import { apiUrl, SITE_READER_HEADERS } from '@/lib/api-base';
import { verifyPageRole } from '@/lib/page-admin-session';
import { findCheckoutRoot } from '@/lib/recon-test-history.server';
import { readLocalVideoRuns, writeLocalVideoRun } from '@/lib/recon-video-runs.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization', 'X-Robots-Tag': 'noindex, nofollow' };
const json = (body: unknown, status = 200) => Response.json(body, { headers, status });

// Local runs stay in the checkout. Deployed clients use the authenticated API
// and PostgreSQL. Both paths apply the same validation before a result is stored.
async function handle(req: Request) {
  if (process.env.NODE_ENV === 'production') return json({}, 404);
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.get('Authorization') ?? '')?.[1];
  if (!token) return json({}, 401);
  try {
    if (await verifyPageRole(token) !== 'admin') return json({}, 403);
    const root = findCheckoutRoot();
    if (!root) return json({}, 503);
    if (req.method === 'GET') {
      const id = new URL(req.url).searchParams.get('id');
      if (id !== null && !/^[1-9]\d{0,8}$/.test(id)) return json({}, 400);
      return json(await readLocalVideoRuns(root, id ? Number(id) : undefined));
    }
    const length = Number(req.headers.get('content-length'));
    if (!length || length > 32768) return json({}, 413);
    const input = await req.json().catch(() => null);
    if (!Number.isSafeInteger(input?.reconId) || input.reconId < 1 || input.reconId > 999999999) return json({}, 400);
    const resp = await fetch(apiUrl('/v1/recon/' + input.reconId + '?v=2'), {
      headers: { ...SITE_READER_HEADERS, Authorization: 'Bearer ' + token },
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) return json({}, resp.status === 404 ? 404 : 503);
    const row = await verifyVideoRun(input, await resp.json() as VideoRunSource);
    if (!row) return json({}, 422);
    if (!await writeLocalVideoRun(root, row)) return json({}, 409);
    return json({ ok: true }, 201);
  } catch {
    return json({ error: 'Video results unavailable' }, 503);
  }
}
export const GET = handle;
export const POST = handle;

