// Run one request with the checkout's current API code, without starting
// background jobs or binding another HTTP port. Only explicit flight
// requests load the local timetable credential.
import { readFile } from 'node:fs/promises';
import { Hono } from 'hono';
import { trimWcif, type RawWcif } from '@cuberoot/shared/comp-schedule';
import { serveCompetitionTrip } from '../src/routes/wca_schedule.js';
import { wcaFetch } from '../src/utils/wca_source.js';

if (process.env.NODE_ENV !== 'development') throw new Error('Development only');
const [id, origin, lang, arriveBy = '', leaveAt = '', flight = ''] = process.argv.slice(2);
if (flight && !process.env.SERPAPI_KEY) {
  const local = await readFile(new URL('../../../../.password.md', import.meta.url), 'utf8').catch(() => '');
  const key = /^SERPAPI_KEY=([a-f0-9]{64})$/im.exec(local)?.[1];
  if (key) process.env.SERPAPI_KEY = key;
}
const app = new Hono();
app.get('/wca/comp/:id/trip', c => serveCompetitionTrip(c, async (compId, signal) => {
  const wcif = await wcaFetch('https://www.worldcubeassociation.org/api/v0/competitions/' + compId + '/wcif/public', { signal });
  if (!wcif.ok) return wcif;
  return Response.json({ schedule: trimWcif(await wcif.json() as RawWcif) });
}));

// Keep structured output separate from the normal source diagnostics.
console.log = console.error;
const response = await app.request('/wca/comp/' + encodeURIComponent(id) + '/trip?' + new URLSearchParams({ origin, lang, arriveBy, leaveAt, flight }));
process.stdout.write(JSON.stringify({ status: response.status, body: await response.json() }));
