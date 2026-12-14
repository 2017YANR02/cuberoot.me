// Run one request with the checkout's current API code, without starting
// background jobs, importing credentials or binding another HTTP port.
import { Hono } from 'hono';
import { trimWcif, type RawWcif } from '@cuberoot/shared/comp-schedule';
import { serveCompetitionTrip } from '../src/routes/wca_schedule.js';
import { wcaFetch } from '../src/utils/wca_source.js';

if (process.env.NODE_ENV !== 'development') throw new Error('Development only');
const [id, origin, lang, arriveBy = '', leaveAt = ''] = process.argv.slice(2);
const app = new Hono();
app.get('/wca/comp/:id/trip', c => serveCompetitionTrip(c, async (compId, signal) => {
  const wcif = await wcaFetch('https://www.worldcubeassociation.org/api/v0/competitions/' + compId + '/wcif/public', { signal });
  if (!wcif.ok) return wcif;
  return Response.json({ schedule: trimWcif(await wcif.json() as RawWcif) });
}));

// Keep structured output separate from the normal source diagnostics.
console.log = console.error;
const response = await app.request('/wca/comp/' + encodeURIComponent(id) + '/trip?' + new URLSearchParams({ origin, lang, arriveBy, leaveAt }));
process.stdout.write(JSON.stringify({ status: response.status, body: await response.json() }));
