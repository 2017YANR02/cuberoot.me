import { verifyPageRole } from '@/lib/page-admin-session';
import { breakdownEnd, readBreakdown } from '@/lib/admin-protection.server';
import { collectTraffic } from '@/lib/admin-traffic.server';
import { archiveEnd, readArchive } from '@/lib/admin-traffic-cache.server';
import { chartHistory, PERIODS, type HistoricalPeriod } from '@/lib/admin-traffic-history';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
let cached: { until: number; data: ReturnType<typeof collectTraffic> } | undefined;
let archive: { until: number; data: ReturnType<typeof readArchive> } | undefined;

export async function GET(request: Request) {
  const headers = { 'Cache-Control': 'private, no-store', Vary: 'Authorization' };
  const json = (body: unknown, status: number) => Response.json(body, { status, headers });
  if (process.env.NODE_ENV !== 'development') return json({ error: 'Not found' }, 404);
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') || '')?.[1];
  if (!token) return json({ error: 'Unauthorized' }, 401);
  try {
    if (await verifyPageRole(token) !== 'admin') return json({ error: 'Forbidden' }, 403);
    const params = new URL(request.url).searchParams;
    const range = params.get('range') ?? '2h';
    const source = params.get('breakdown');
    if (source !== null) {
      if ((source !== 'cdn' && source !== 'web' && source !== 'api') || (range !== '2h' && range !== '1d'))
        return json({ error: 'Invalid breakdown' }, 400);
      const end = breakdownEnd(range, params.get('end'), Date.now());
      if (end === null) return json({ error: 'Invalid snapshot' }, 400);
      return json(await readBreakdown(source, range, end), 200);
    }
    if (!PERIODS.some(value => value === range)) return json({ error: 'Invalid range' }, 400);
    if (range !== '2h') {
      if (!archive || Date.now() >= archive.until) {
        const data = readArchive();
        archive = { until: Date.now() + 60_000, data };
        void data.catch(() => { if (archive?.data === data) archive = undefined; });
      }
      const { history, offline } = await archive.data;
      const end = archiveEnd(history, Date.now());
      return json({ ...chartHistory(history, range as HistoricalPeriod, end), savedAt: history.savedAt, offline }, 200);
    }
    if (!cached || Date.now() >= cached.until) {
      const data = collectTraffic();
      cached = { until: Date.now() + 30_000, data };
      void data.catch(() => { if (cached?.data === data) cached = undefined; });
    }
    return json({ points: await cached.data }, 200);
  } catch {
    return json({ error: 'Traffic unavailable' }, 503);
  }
}
