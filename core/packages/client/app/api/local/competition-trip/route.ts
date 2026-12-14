import { execFile } from 'node:child_process';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import { CompetitionTripCache, validTripTime } from '@cuberoot/shared/site-assistant';

export const runtime = 'nodejs';
const exec = promisify(execFile);
const trips = new CompetitionTripCache(32);
const headers = { 'Cache-Control': 'private, no-store', 'X-Trip-Backend': 'local' };
let active = 0;
let starts: number[] = [];

// Only the competition planner is local. Do not proxy chat, forward user
// credentials, or fall back to a published route after a preview failure.
export async function GET(request: Request) {
  if (process.env.NODE_ENV !== 'development') return new Response(null, { status: 404 });
  const site = request.headers.get('sec-fetch-site');
  if ((site && site !== 'same-origin') || request.headers.get('x-trip-preview') !== '1') {
    return new Response(null, { status: 403 });
  }
  const params = new URL(request.url).searchParams;
  const id = params.get('id') ?? '';
  const origin = params.get('origin')?.trim() ?? '';
  const lang = params.get('lang') === 'en' ? 'en' : 'zh';
  if (!/^[a-z][a-z0-9_]{1,89}20\d{2}$/i.test(id)) return Response.json({ error: 'invalid_competition' }, { status: 400, headers });
  if (!/^[\p{Script=Han}a-zA-Z’' -]{2,64}$/u.test(origin)) return Response.json({ error: 'invalid_city' }, { status: 400, headers });

  const arriveBy = params.get('arriveBy') ?? '';
  const leaveAt = params.get('leaveAt') ?? '';
  if ((arriveBy || leaveAt) && (!validTripTime(arriveBy) || !validTripTime(leaveAt))) {
    return Response.json({ error: 'invalid_time' }, { status: 400, headers });
  }
  const key = [id, origin, lang, arriveBy, leaveAt].join('|');
  if (params.get('refresh') === '1') trips.delete(key);
  const hit = trips.get(key);
  if (hit) return Response.json(hit, { headers });
  const now = Date.now();
  starts = starts.filter(at => at > now - 60_000);
  if (active >= 3 || starts.length >= 30) return Response.json({ error: 'busy' }, { status: 429, headers });
  starts.push(now);
  active++;
  try {
    // Fresh process per manual query picks up edits to API helpers as well
    // as the route itself. Keep this development CLI out of the web bundle.
    const { resolveWorkspacePath } = await import('../../../../../../scripts/resolve-workspace-path.mjs');
    const core = resolve(/* turbopackIgnore: true */ process.cwd(), '../..');
    const { stdout } = await exec(process.execPath, ['--import', 'tsx', 'scripts/preview-competition-trip.ts', id, origin, lang, arriveBy, leaveAt], {
      cwd: resolve(core, resolveWorkspacePath('@cuberoot/server', core)),
      env: { NODE_ENV: 'development', PATH: process.env.PATH, SystemRoot: process.env.SystemRoot },
      signal: request.signal, timeout: 15_000, maxBuffer: 256 * 1024, windowsHide: true,
    });
    const { body, status } = JSON.parse(stdout);
    if (status === 200 && body?.trip?.id === id && Array.isArray(body.sources)) trips.set(key, body);
    return Response.json(body, { status, headers });
  } catch {
    return Response.json({ error: 'local_trip_unavailable' }, { status: 503, headers });
  } finally {
    active--;
  }
}
