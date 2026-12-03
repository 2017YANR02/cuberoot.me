import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { verifyPageRole } from '@/lib/page-admin-session';
import { contributions, dayBounds, type CommitSnapshot } from '@/lib/team-activity';
import { collectTeamCommits } from '@/lib/team-commits.server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
let cached: { until: number; data: Promise<CommitSnapshot> } | undefined;
function snapshot() {
  if (!cached || Date.now() >= cached.until) {
    const data = process.env.NODE_ENV === 'production'
      ? readFile(join(process.cwd(),'.generated/team-activity.json'),'utf8').then(text => JSON.parse(text) as CommitSnapshot)
      : collectTeamCommits();
    cached = { until: Date.now()+60000, data };
    void data.catch(() => { if (cached?.data === data) cached = undefined; });
  }
  return cached.data;
}
export async function GET(request: Request) {
  const headers = { 'Cache-Control':'private, no-store', Vary:'Authorization' };
  const json = (body: unknown, status = 200) => Response.json(body,{headers,status});
  const token = /^Bearer\s+(\S+)$/i.exec(request.headers.get('Authorization') || '')?.[1];
  if (!token) return json({error:'Unauthorized'},401);
  try {
    if (await verifyPageRole(token) !== 'admin') return json({error:'Forbidden'},403);
    const days = Number(new URL(request.url).searchParams.get('days') ?? 30);
    if (![7,30,90].includes(days)) return json({error:'Invalid range'},400);
    const {from,to} = dayBounds(days);
    return json(contributions(await snapshot(),from,to));
  } catch { return json({error:'Commit history unavailable'},503); }
}
