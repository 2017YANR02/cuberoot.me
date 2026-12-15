import { createHash, randomUUID } from 'node:crypto';
import { rename } from 'node:fs/promises';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import type { TransactionSql } from 'postgres';
import { isWcaIdFormat } from '@cuberoot/shared/account';
import type { TrailFilmView } from '@cuberoot/shared/trail-film';
import { sql, transactionQuery } from '../db/connection.js';
import { requireAppUserId } from '../utils/app_user_auth.js';
import { activeMembershipSql } from '../utils/membership.js';
import { insertNotifications } from '../utils/notify.js';
import { checkRateLimit } from '../utils/rate_limit.js';
import { miniStorage, relayHasRoom, relayOnline, relayStream, relayTicket, RelayUnavailable } from '../utils/trail_film_relay.js';
import { storedVideoResponse, streamVideoResponse } from '../utils/video_upload.js';
import {
  appendMovie, diskAvailable, filmChunkBytes, MAX_VIDEO_BYTES, mediaProof, moviePath, partialPath,
  sameSecret, storedMovie, sweepMovies, verifyMovie,
} from '../utils/trail_film_media.js';

export const trailFilmRoutes = new Hono();
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const configured = () => /^[a-f0-9]{64}$/.test(process.env.TRAIL_FILM_WORKER_SHA256 ?? '')
  && (miniStorage() || process.env.TRAIL_FILM_STORAGE === 'api');
const available = () => configured() && (!miniStorage() || relayOnline());
const hasRoom = () => !miniStorage() || relayHasRoom();
const queueKey = 414901;
const member = () => activeMembershipSql(sql`u.wca_id`);
const eligible = () => sql`EXISTS (SELECT 1 FROM app_users u WHERE u.id=f.user_id AND u.merged_into_user_id IS NULL AND u.wca_id=f.wca_id AND ${member()})`;
const active = () => sql`state IN ('queued','rendering') AND requested_at > now() - interval '24 hours'`;
const leaseTime = () => sql`now() + interval '90 seconds'`;

trailFilmRoutes.use('*', async (c, next) => {
  c.header('Cache-Control', 'private, no-store');
  c.header('Vary', 'Authorization');
  await next();
});

trailFilmRoutes.onError((error, c) => {
  if (error instanceof RelayUnavailable) return c.json({ error: 'offline' }, 503, { 'Retry-After': '5' });
  throw error;
});

trailFilmRoutes.get('/availability', c => c.json({
  available: available(), mode: configured() ? process.env.TRAIL_FILM_STORAGE : 'disabled',
}));

async function reconcile(tx: TransactionSql) {
  await tx`UPDATE trail_films f SET state='failed', failure='expired', lease=NULL, lease_until=NULL
    WHERE state IN ('queued','rendering') AND (requested_at <= now() - interval '24 hours'
      OR (lease_until <= now() AND attempts >= 3) OR NOT ${eligible()})`;
  await tx`UPDATE trail_films SET state='queued', progress=0, lease=NULL, lease_until=NULL
    WHERE state='rendering' AND lease_until <= now()`;
}

async function personalView(tx: TransactionSql, uid: number, create: boolean): Promise<TrailFilmView> {
  if (create) await tx`SELECT pg_advisory_xact_lock(${queueKey})`;
  // Resolve the current binding even if a legacy token still contains a former WCA ID.
  const [account] = await tx`SELECT u.wca_id, ${member()} AS paid FROM app_users u WHERE u.id=${uid} AND u.merged_into_user_id IS NULL
    ${create ? sql`FOR UPDATE OF u` : sql``}`;
  const who = account?.wca_id;
  if (!who || !isWcaIdFormat(who)) return { state: 'link' };
  if (!account.paid) return { state: 'subscribe' };
  if (create) await reconcile(tx);
  const [row] = await tx`SELECT f.*,
    (requested_at <= now() - interval '24 hours') AS expired,
    (checked_at > now() - interval '1 day') AS fresh,
    (checked_at > now() - interval '7 days') AS retained,
    greatest(0,ceil(extract(epoch FROM requested_at+interval '5 minutes'-now())))::int AS retry,
    (SELECT count(*)::int FROM trail_films q WHERE q.user_id <> f.user_id AND q.state IN ('queued','rendering')
       AND (q.state='rendering' OR (q.requested_at,q.job_id)<(f.requested_at,f.job_id))) AS ahead
    FROM trail_films f WHERE f.user_id=${uid} AND f.wca_id=${who}
    ${create ? sql`FOR UPDATE OF f` : sql``}`;
  if (row && !row.expired) {
    if (row.state === 'queued') return { state: 'queued', ahead: row.ahead };
    if (row.state === 'rendering') return { state: 'rendering', progress: row.progress };
  }
  if (!available()) return { state: 'offline' };
  const usable = row?.retained && await storedMovie(row.media_id, row.media_size);
  if (usable && (row.fresh || !create) && (row.state === 'ready' || row.state === 'failed')) {
    const expires = Date.now() + 5 * 60_000;
    const proof = mediaProof(row.media_id, row.job_id, expires);
    return { state: 'ready', checked: row.checked_at.toISOString(), expires, refreshable: !row.fresh && hasRoom() && !row.retry,
      playback: `/v1/trail-films/${row.job_id}/video?expires=${expires}&proof=${proof}` };
  }
  if (!hasRoom()) return { state: 'full' };
  if (row?.state === 'failed' && (!create || row.retry > 0)) {
    return { state: 'failed', reason: row.failure, retryAfter: row.retry };
  }
  if (!create) {
    if (row?.expired && row.state !== 'ready') return { state: 'failed', reason: 'expired', retryAfter: 0 };
    return { state: 'idle' };
  }
  const [{ count }] = await tx`SELECT count(*)::int AS count FROM trail_films WHERE ${active()}`;
  if (count >= 30) return { state: 'full' };
  // Never carry a previous binding's video across a relink.
  await tx`INSERT INTO trail_films (user_id,wca_id,job_id,state)
    VALUES (${uid},${who},${randomUUID()},'queued')
    ON CONFLICT (user_id) DO UPDATE SET wca_id=excluded.wca_id,job_id=excluded.job_id,requested_at=now(),
      state='queued',progress=0,attempts=0,lease=NULL,lease_until=NULL,failure=NULL,
      media_id=${usable ? row.media_id : null},media_size=${usable ? row.media_size : null},
      fingerprint=${usable ? row.fingerprint : null},checked_at=${usable ? row.checked_at : null}`;
  return { state: 'queued', ahead: count };
}

async function ownFilm(c: Context) {
  const uid = await requireAppUserId(c);
  const create = c.req.method === 'POST';
  if (create) {
    checkRateLimit(String(uid), { bucket: 'trail-film-create', max: 6 });
    if (new URL(c.req.url).search || (c.req.raw.body && (await c.req.text()).trim())) {
      return c.json({ error: 'No input accepted' }, 400);
    }
  }
  const result = await sql.begin(tx => personalView(tx, uid, create));
  if (create && (result.state === 'subscribe' || result.state === 'link')) return c.json(result, 403);
  return c.json(result);
}
trailFilmRoutes.get('/', ownFilm);
trailFilmRoutes.post('/', bodyLimit({ maxSize: 256 }), ownFilm);

trailFilmRoutes.get('/:job/video', async c => {
  const job = c.req.param('job');
  const expires = Number(c.req.query('expires'));
  const proof = c.req.query('proof') ?? '';
  if (!uuid.test(job) || !Number.isSafeInteger(expires) || expires <= Date.now() || !/^[a-f0-9]{64}$/.test(proof)) return c.notFound();
  const [f] = await sql`SELECT f.media_id,f.media_size FROM trail_films f
    WHERE f.job_id=${job} AND f.checked_at > now()-interval '7 days' AND ${eligible()}`;
  if (!f?.media_id || !sameSecret(proof, mediaProof(f.media_id, job, expires))) return c.notFound();
  if (!available()) return c.json({ error: 'offline' }, 503);
  if (!await storedMovie(f.media_id, f.media_size)) return c.notFound();
  const video = { size: f.media_size, mime: 'video/mp4', rangeHeader: c.req.header('Range'), headOnly: c.req.method === 'HEAD' };
  const res = miniStorage()
    ? streamVideoResponse({ ...video, readRange: (start, end) => relayStream(f.media_id, f.media_size, start, end) })
    : storedVideoResponse({ ...video, filePath: moviePath(f.media_id) });
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('Referrer-Policy', 'no-referrer');
  res.headers.set('Content-Disposition', (c.req.query('download') === '1' ? 'attachment' : 'inline') + '; filename="CubeRoot-Trail.mp4"');
  return res;
});

trailFilmRoutes.use('/node/*', async (c, next) => {
  const key = c.req.header('X-Trail-Worker');
  if (!configured() || !key || key.length < 32 || !sameSecret(
    createHash('sha256').update(key).digest('hex'), process.env.TRAIL_FILM_WORKER_SHA256!,
  )) return c.notFound();
  await next();
});

trailFilmRoutes.post('/node/connect', c => miniStorage() ? c.json({ ticket: relayTicket() }) : c.notFound());

trailFilmRoutes.post('/node/claim', async c => {
  await sweepMovies();
  if (miniStorage() ? !relayHasRoom() : !await diskAvailable()) return c.json({ error: 'storage' }, 503);
  const job = await sql.begin(async tx => {
    await tx`SELECT pg_advisory_xact_lock(${queueKey})`;
    await reconcile(tx);
    const [row] = await tx`UPDATE trail_films SET state='rendering', lease=${randomUUID()}, lease_until=${leaseTime()},
      attempts=attempts+1, progress=1 WHERE user_id=(
        SELECT user_id FROM trail_films f WHERE state='queued' AND ${eligible()}
          AND NOT EXISTS(SELECT 1 FROM trail_films WHERE state='rendering')
          ORDER BY requested_at,job_id LIMIT 1 FOR UPDATE SKIP LOCKED)
      RETURNING job_id,wca_id,lease,fingerprint,media_id,media_size,checked_at > now()-interval '7 days' AS retained`;
    if (!row) return null;
    return { job: row.job_id, wcaId: row.wca_id, lease: row.lease,
      cached: row.retained && await storedMovie(row.media_id, row.media_size) ? row.fingerprint : null };
  });
  return c.json({ job });
});

const validLease = (job: string, lease: string) => sql`f.job_id=${job} AND f.state='rendering'
  AND f.lease=${lease} AND f.lease_until>clock_timestamp() AND ${eligible()}`;

// Bounded chunks keep the API memory footprint and proxy request sizes independent of film length.
trailFilmRoutes.put('/node/:job', bodyLimit({ maxSize: filmChunkBytes }), async c => {
  const job = c.req.param('job'), lease = c.req.header('X-Trail-Lease') ?? '';
  if (miniStorage()) return c.notFound();
  const offset = Number(c.req.query('offset'));
  if (!uuid.test(job) || !uuid.test(lease) || !Number.isSafeInteger(offset)) return c.json({ error: 'invalid' }, 400);
  const chunk = new Uint8Array(await c.req.arrayBuffer());
  const ok = await sql.begin(async tx => {
    const [row] = await tx`SELECT user_id FROM trail_films f WHERE ${validLease(job, lease)} FOR UPDATE`;
    return !!row && await appendMovie(lease, offset, chunk);
  });
  return ok ? c.json({ offset: offset + chunk.length }) : c.json({ error: 'stale' }, 409);
});

trailFilmRoutes.post('/node/:job', bodyLimit({ maxSize: 1024 }), async c => {
  const job = c.req.param('job'), lease = c.req.header('X-Trail-Lease') ?? '';
  const body = await c.req.json().catch(() => null);
  if (!uuid.test(job) || !uuid.test(lease) || !body || typeof body.action !== 'string') return c.json({ error: 'invalid' }, 400);
  const { action, progress, fingerprint, size, sha256 } = body;
  const valid = validLease(job, lease);
  if (action === 'heartbeat' && Number.isInteger(progress) && progress >= 1 && progress < 100) {
    const rows = await sql`UPDATE trail_films f SET progress=greatest(f.progress,${progress}),lease_until=${leaseTime()}
      WHERE ${valid} RETURNING user_id`;
    return rows.length ? c.json({ ok: true }) : c.json({ error: 'stale' }, 409);
  }
  if (action === 'release' || action === 'failed') {
    const reason = body.reason === 'no_results' ? 'no_results' : 'unavailable';
    const rows = await sql`UPDATE trail_films f SET lease=NULL,lease_until=NULL,progress=0,
      state=${action === 'release' ? 'queued' : 'failed'},failure=${action === 'release' ? null : reason},
      attempts=attempts-${action === 'release' ? 1 : 0}
      WHERE ${valid} RETURNING user_id`;
    return rows.length ? c.json({ ok: true }) : c.json({ error: 'stale' }, 409);
  }
  if (!['publish', 'reuse'].includes(action) || typeof fingerprint !== 'string' || !/^[0-9a-f]{64}$/.test(fingerprint)) {
    return c.json({ error: 'invalid' }, 400);
  }
  const result = await sql.begin(async tx => {
    const [row] = await tx`SELECT * FROM trail_films f WHERE ${valid} FOR UPDATE`;
    if (!row) return false;
    let media = row.media_id;
    if (action === 'reuse') {
      if (fingerprint !== row.fingerprint || !await storedMovie(media, row.media_size, true)) return false;
    } else if (miniStorage()) {
      media = body.mediaId;
      if (typeof media !== 'string' || !uuid.test(media) || !Number.isSafeInteger(size) || size < 32 || size > MAX_VIDEO_BYTES
        || !await storedMovie(media, size, true)) return false;
    } else {
      if (!await verifyMovie(lease, size, sha256)) return false;
      media = randomUUID();
      await rename(partialPath(lease), moviePath(media));
    }
    const updated = await tx`UPDATE trail_films f SET state='ready',progress=100,lease=NULL,lease_until=NULL,
      media_id=${media},media_size=${action === 'reuse' ? row.media_size : size},
      fingerprint=${fingerprint},checked_at=now() WHERE ${valid} RETURNING wca_id`;
    if (!updated.length) return false;
    if (action === 'publish') {
      await insertNotifications({ recipients: [row.wca_id], actorKey: 'system', actorName: 'CubeRoot',
        kind: 'trail_film_ready', title: row.wca_id, excerpt: '1080p 60 fps', link: '/account?film=1',
        dedupeKey: job, email: false }, transactionQuery(tx));
    }
    return true;
  });
  return result ? c.json({ ok: true }) : c.json({ error: 'stale_or_invalid' }, 409);
});
