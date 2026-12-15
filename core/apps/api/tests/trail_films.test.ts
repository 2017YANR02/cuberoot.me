import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createHash, randomBytes } from 'node:crypto';
import { readFile, realpath, mkdtemp, readdir, rm, stat, utimes } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { createReadStream } from 'node:fs';
import { Hono } from 'hono';
import { createNodeWebSocket } from '@hono/node-ws';
import { serve } from '@hono/node-server';
import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { setTimeout as wait } from 'node:timers/promises';

const socket = process.env.TRAIL_TEST_SOCKET;
// Run only against a disposable Unix socket, never the app's configured DB.
describe.skipIf(!socket || !process.env.TRAIL_TEST_SAMPLE)('personal film authorization, leases and delivery', () => {
  let db: typeof import('../src/db/connection').sql;
  let login: (uid: number) => string;
  let store: string;
  let resumeJob: string | undefined;
  const app = new Hono();
  const { injectWebSocket, upgradeWebSocket } = createNodeWebSocket({ app });
  const key = randomBytes(32).toString('hex');
  const endpoint = '/v1/trail-films';
  const self = (uid: number, method='GET', input?: string) => app.request(endpoint, {
    method, headers: { Authorization: login(uid) }, body: input,
  });
  const node = (path: string, payload?: object, lease?: string) => app.request(endpoint+'/node/'+path, {
    method:'POST', headers:{ 'X-Trail-Worker':key,'X-Trail-Lease':lease ?? '' }, body:JSON.stringify(payload),
  });
  const claim = async () => (await (await node('claim')).json()).job;
  beforeAll(async () => {
    const dir = await realpath(socket!);
    if (!dir.endsWith('/.tmp/scratch/trail-service/pg')) throw new Error('Dedicated test socket required');
    store = await mkdtemp(join(dir, 'film-'));
    Object.assign(process.env, { DB_HOST:dir, DB_PORT:'55981', DB_NAME:'trail_test', DB_USER:'film_lab', DB_PASS:'',
      JWT_SECRET: randomBytes(32).toString('hex'), DRIVE_STORAGE_DIR:store, TRAIL_FILM_STORAGE:'api',
      TRAIL_FILM_WORKER_SHA256:createHash('sha256').update(key).digest('hex') });
    db = (await import('../src/db/connection')).sql;
    const [server] = await db`SELECT current_database() AS name, inet_server_addr() IS NULL AS socket, current_user AS who`;
    if (server.name!=='trail_test' || !server.socket || server.who!=='film_lab') throw new Error('Not disposable');
    if (process.env.TRAIL_TEST_RESUME === '1') {
      const [prior] = await db`SELECT job_id FROM trail_films WHERE user_id=2 AND wca_id='1982THAI01'
        AND state='queued' AND attempts=0`;
      if (!prior) throw new Error('No interrupted fixture in this disposable database');
      resumeJob = prior.job_id;
    }
    await db.unsafe(`DROP TABLE IF EXISTS trail_films, notifications, effective_memberships, app_users;
      CREATE TABLE app_users(id bigint PRIMARY KEY,display_name text,avatar_url text,avatar_source text,avatar_preset text,
        wca_id text, is_admin boolean DEFAULT false,merged_into_user_id bigint);
      CREATE TABLE effective_memberships(wca_id text,expires_at timestamptz);
      CREATE TABLE notifications(id serial PRIMARY KEY,user_key text,kind text,actor_key text,actor_name text,title text,excerpt text,link text,dedupe_key text);
      CREATE UNIQUE INDEX dedupe ON notifications(user_key,kind,dedupe_key) WHERE dedupe_key IS NOT NULL;
      INSERT INTO app_users(id,wca_id,is_admin) VALUES(1,'2004GALL01',false),(2,'1982THAI01',false),(3,NULL,false),(4,'2009ZEMD01',true);
      INSERT INTO effective_memberships VALUES ('2004GALL01',NULL),('1982THAI01',now()+interval '1 day'),('2009ZEMD01',now()-interval '1 day');`);
    await db.unsafe(await readFile(new URL('../migrations/0419_trail_films.sql', import.meta.url), 'utf8'));
    const { signSession } = await import('../src/utils/session');
    login = uid => 'Bearer '+signSession({uid, name:'Test'});
    app.onError((err,c) => {
      if (err.message.includes('Authentication required')) return c.json({},401);
      console.error(err);
      return c.json({},500);
    });
    const { authorizeRelay, relayEvents } = await import('../src/utils/trail_film_relay');
    app.get(endpoint + '/relay', authorizeRelay, upgradeWebSocket(relayEvents));
    app.route(endpoint,(await import('../src/routes/trail_films')).trailFilmRoutes);
  });
  afterAll(async () => {
    await db?.end();
    if (store) await rm(store, {recursive:true, force:true});
  });

  it('denies anonymous, unlinked, expired admin and caller-supplied subjects', async () => {
    expect((await app.request(endpoint,{method:'POST'})).status).toBe(401);
    expect((await self(3,'POST')).status).toBe(403);
    expect((await self(4,'POST')).status).toBe(403);
    expect((await self(1,'POST','{"wcaId":"2009ZEMD01"}')).status).toBe(400);
    expect((await app.request(endpoint+'/node/claim',{method:'POST'})).status).toBe(404);
    expect(await claim()).toBeNull();
  });
  it('merges simultaneous requests and fences stale leases',async () => {
    const results=await Promise.all([self(1,'POST'),self(1,'POST')]);
    for (const r of results) expect(await r.json()).toEqual({state:'queued',ahead:0});
    expect(await (await self(2,'POST')).json()).toEqual({state:'queued',ahead:1});
    const pairs=(await Promise.all([claim(),claim()])).filter(Boolean);
    expect(pairs).toHaveLength(1);
    const first=pairs[0]; expect(first.wcaId).toBe('2004GALL01');
    await db`UPDATE trail_films SET lease_until=now()-interval '1 second' WHERE user_id=1`;
    const next=await claim();
    expect(next.lease).not.toBe(first.lease);
    expect((await node(first.job,{action:'heartbeat',progress:44},first.lease)).status).toBe(409);
    expect((await node(next.job,{action:'heartbeat',progress:55},next.lease)).status).toBe(200);
    expect(await (await self(1)).json()).toEqual({state:'rendering',progress:55});
    expect((await node(next.job,{action:'release'},next.lease)).status).toBe(200);
  });

  it('checks bytes, publishes once, supports private ranges, reuses unchanged data and denies stale bindings',async () => {
    const {job,lease}=await claim();
    const mp4=await readFile(process.env.TRAIL_TEST_SAMPLE!);
    const put=(offset:number,body:Buffer)=>app.request(endpoint+'/node/'+job+'?offset='+offset,{
      method:'PUT', headers:{'X-Trail-Worker':key,'X-Trail-Lease':lease},body:new Uint8Array(body),
    });
    expect((await put(9,mp4.subarray(0,15))).status).toBe(409);
    for(let pos=0;pos<mp4.length;pos+=524288) {
      const chunk=mp4.subarray(pos,pos+524288);
      expect((await put(pos,chunk)).status).toBe(200);
      if (!pos) expect((await put(pos,chunk)).status).toBe(200);
    }
    const fingerprint='e'.repeat(64);
    const request={action:'publish',fingerprint,sha256:createHash('sha256').update(mp4).digest('hex'),size:mp4.length};
    expect((await node(job,{...request,sha256:'a'.repeat(64)},lease)).status).toBe(409);
    expect((await node(job,request,lease)).status).toBe(200);
    expect((await node(job,request,lease)).status).toBe(409);
    const {playback}=await (await self(1,'POST')).json();
    expect((await app.request(playback.split('?')[0])).status).toBe(404);
    const res=await app.request(playback,{headers:{Range:'bytes=4-7'}});
    expect(res.status).toBe(206);
    expect(res.headers.get('Cache-Control')).toContain('no-store');
    expect(await res.text()).toBe('ftyp');
    expect(await (await self(2)).json()).toEqual({state:'queued',ahead:0});
    await db`UPDATE effective_memberships SET expires_at=now()-interval '1 second' WHERE wca_id='1982THAI01'`;
    expect(await claim()).toBeNull();
    await db`UPDATE trail_films SET checked_at=now()-interval '2 days' WHERE user_id=1`;
    await self(1,'POST');
    const again=await claim();
    expect(again.cached).toBe(fingerprint);
    expect((await node(again.job,{action:'reuse',fingerprint},again.lease)).status).toBe(200);
    const [{user_key,kind}]=await db`SELECT * FROM notifications`;
    expect([user_key,kind]).toEqual(['2004GALL01','trail_film_ready']);
    expect(await db`SELECT id FROM notifications`).toHaveLength(1);
    const fresh=await (await self(1)).json();
    await db`UPDATE app_users SET wca_id=NULL WHERE id=1`;
    expect((await app.request(fresh.playback)).status).toBe(404);
    expect((await self(1,'POST')).status).toBe(403);
    await db`DELETE FROM app_users WHERE id=1`;
    expect(await db`SELECT * FROM trail_films WHERE user_id=1`).toHaveLength(0);
  });

  it('fences an active job at membership expiry and a binding change, including between chunks', async () => {
    await db`INSERT INTO app_users(id,wca_id) VALUES (5,'2025HUZE01')`;
    await db`INSERT INTO effective_memberships VALUES('2025HUZE01',NULL)`;
    expect((await (await self(5,'POST')).json()).state).toBe('queued');
    const active = await claim();
    await db`UPDATE effective_memberships SET expires_at=now() WHERE wca_id='2025HUZE01'`;
    expect((await node(active.job, {action:'heartbeat',progress:12},active.lease)).status).toBe(409);
    expect((await self(5,'POST')).status).toBe(403);
    await db`UPDATE effective_memberships SET expires_at=NULL WHERE wca_id='2025HUZE01'`;
    await db`UPDATE app_users SET wca_id='2017YANR02' WHERE id=5`;
    expect((await app.request(endpoint+'/node/'+active.job+'?offset=0', {
      method:'PUT', headers:{'X-Trail-Worker':key,'X-Trail-Lease':active.lease},body:new Uint8Array([1]),
    })).status).toBe(409);
    expect(await claim()).toBeNull();
  });

  async function requestFixture() {
    await db`UPDATE effective_memberships SET expires_at=NULL WHERE wca_id='1982THAI01'`;
    await db`DELETE FROM trail_films WHERE user_id=2`;
    expect(await (await self(2,'POST')).json()).toEqual({ state: 'queued', ahead: 0 });
    if (resumeJob) await db`UPDATE trail_films SET job_id=${resumeJob} WHERE user_id=2`;
  }

  // API-only delivery test. No worker, renderer, HTTP listener or external requests.
  it.skipIf(!process.env.TRAIL_TEST_CHECKPOINT)('accepts the checkpoint in bounded chunks under a fresh lease', async () => {
    const file = await realpath(process.env.TRAIL_TEST_CHECKPOINT!);
    const fingerprint = basename(dirname(file));
    const meta = JSON.parse(await readFile(join(dirname(file), 'metrics.json'), 'utf8'));
    expect(meta.id).toBe('1982THAI01');
    expect(meta.fromSnapshot).toBe(true);
    expect(meta.reusedFrames).toBeGreaterThan(0);
    expect(meta.frames).toBe(810);
    expect(meta.profile).toBe('1080p60');
    expect(fingerprint).toMatch(/^[0-9a-f]{64}$/);
    await requestFixture();
    const { job, lease, wcaId } = await claim();
    expect(job).toBe(resumeJob);
    expect(file.endsWith('/' + job + '/out/' + fingerprint + '/' + wcaId + '-1080p60.mp4')).toBe(true);
    let total = 0;
    for await (const bytes of createReadStream(file, { highWaterMark: 512 * 1024 })) {
      const result = await app.request(endpoint + '/node/' + job + '?offset=' + total, {
        method: 'PUT', headers: { 'X-Trail-Worker': key, 'X-Trail-Lease': lease }, body: new Uint8Array(bytes),
      });
      total += bytes.byteLength;
      expect(await result.json()).toEqual({ offset: total });
      await wait(250);
    }
    expect(total).toBe(meta.bytes);
    expect((await node(job, { action: 'publish', sha256: meta.sha256, size: total, fingerprint }, lease)).status).toBe(200);
    const film = await (await self(2)).json();
    const res = await app.request(film.playback + '&download=1', { headers: { Range: 'bytes=4-7' } });
    expect(res.status).toBe(206);
    expect(res.headers.get('Content-Disposition')).toContain('attachment');
    expect(await res.text()).toBe('ftyp');
    expect(await db`SELECT id FROM notifications WHERE user_key='1982THAI01'`).toHaveLength(1);
  }, 85_000);

  it.skipIf(!process.env.TRAIL_TEST_MINI_MOVIE)('delivers a real local film over the outbound relay without API files', async () => {
    const file = await realpath(process.env.TRAIL_TEST_MINI_MOVIE!);
    const meta = JSON.parse(await readFile(join(dirname(file), 'metrics.json'), 'utf8'));
    expect([meta.id, meta.profile, meta.fromSnapshot]).toEqual(['1982THAI01', '1080p60', true]);
    // Test-only imports. The production API does not depend on the Mac job package.
    const load = (name: string) => import(/* @vite-ignore */ new URL('../../../jobs/trail-film/' + name + '.mts', import.meta.url).href);
    const { miniMedia } = await load('mini-media');
    const { queue } = await load('queue');
    const dir = join(store, 'mini');
    const media = await miniMedia(dir);
    const diskFiles = () => readdir(join(store, 'trail-films')).catch(() => []);
    const before = await diskFiles();
    process.env.TRAIL_FILM_STORAGE = 'mini';
    await db`UPDATE effective_memberships SET expires_at=NULL WHERE wca_id='1982THAI01'`;
    await db`DELETE FROM trail_films WHERE user_id=2`;
    const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 });
    injectWebSocket(server);
    let relay;
    try {
      await once(server, 'listening');
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Expected TCP listener');
      const origin = 'http://127.0.0.1:' + address.port;
      const available = async () => (await (await app.request(endpoint + '/availability')).json()).available;
      expect(await available()).toBe(false);
      expect((await (await self(2, 'POST')).json()).state).toBe('offline');
      expect((await app.request(endpoint + '/node/connect', { method: 'POST' })).status).toBe(404);
      expect((await app.request(endpoint + '/relay')).status).toBe(404);
      const worker = queue(origin, key, true, media);
      let full = true;
      relay = await worker.connect(() => full);
      expect(await available()).toBe(true);
      expect((await (await self(2, 'POST')).json()).state).toBe('full');
      expect((await node('claim')).status).toBe(503);
      full = false;
      await relay.status();
      await wait(50);
      await requestFixture();
      const task = await worker.claim();
      expect(task.wcaId).toBe('1982THAI01');
      expect((await app.request(endpoint + '/node/' + task.job + '?offset=0', {
        method: 'PUT', headers: { 'X-Trail-Worker': key, 'X-Trail-Lease': task.lease }, body: 'x',
      })).status).toBe(404);
      const fingerprint = 'f'.repeat(64);
      const signal = new AbortController().signal;
      await worker.publish(task, file, fingerprint, signal, () => {}, meta.sha256);
      const { playback } = await (await self(2)).json();
      const url = origin + playback;
      expect((await fetch(url, { method: 'HEAD' })).headers.get('content-length')).toBe(String(meta.bytes));
      const seek = await fetch(url, { headers: { Range: 'bytes=4-7' } });
      expect(seek.status).toBe(206);
      expect(await seek.text()).toBe('ftyp');
      expect((await fetch(url, { headers: { Range: 'bytes=999999999-' } })).status).toBe(416);
      const held = await Promise.all([app.request(playback), app.request(playback)]);
      expect((await app.request(playback)).status).toBe(503);
      await Promise.all(held.map(r => r.body?.cancel()));
      const start = performance.now();
      const download = await fetch(url + '&download=1');
      expect(download.headers.get('content-disposition')).toContain('attachment');
      expect(download.headers.get('cache-control')).toContain('no-store');
      const digest = createHash('sha256');
      for await (const bytes of download.body!) digest.update(bytes);
      expect(digest.digest('hex')).toBe(meta.sha256);
      expect(performance.now() - start).toBeGreaterThan((meta.bytes - 262144) / (4 * 1024 ** 2) * 1000);
      expect(await diskFiles()).toEqual(before);
      const [name] = await readdir(dir);
      const stored = join(dir, name);
      expect((await stat(stored)).mode & 0o777).toBe(0o600);
      const then = new Date(Date.now() - 2 * 86400_000);
      await utimes(stored, then, then);
      await db`UPDATE trail_films SET checked_at=now()-interval '2 days', requested_at=now()-interval '2 days' WHERE user_id=2`;
      await self(2, 'POST');
      const reuse = await worker.claim();
      expect(reuse.cached).toBe(fingerprint);
      await worker.publish(reuse, file, fingerprint, signal, () => {});
      expect((await stat(stored)).mtimeMs).toBeGreaterThan(then.getTime());
      const fresh = await (await self(2)).json();
      await db`UPDATE effective_memberships SET expires_at=now() WHERE wca_id='1982THAI01'`;
      expect((await app.request(fresh.playback)).status).toBe(404);
      await db`UPDATE effective_memberships SET expires_at=NULL WHERE wca_id='1982THAI01'`;
      relay.close();
      await wait(50);
      expect(await available()).toBe(false);
      expect((await app.request(fresh.playback)).status).toBe(503);
      const expired = new Date(Date.now() - 7 * 86400_000);
      await utimes(stored, expired, expired);
      await media.sweep();
      expect(await readdir(dir)).toEqual([]);
    } finally {
      relay?.close();
      server.close();
      process.env.TRAIL_FILM_STORAGE = 'api';
    }
  }, 120_000);

  it.skipIf(process.env.TRAIL_TEST_RENDER !== '1')('renders the bound offline fixture through a loopback node', async () => {
    await requestFixture();
    const server = serve({ fetch: app.fetch, hostname: '127.0.0.1', port: 0 });
    try {
      await once(server, 'listening');
      const address = server.address();
      if (!address || typeof address === 'string') throw new Error('Expected TCP listener');
      const worker = fileURLToPath(new URL('../../../jobs/trail-film/worker.mts', import.meta.url));
      async function run(interrupt = false) {
        for (let i = 0; i < 10; i++) {
          const workerRun = promisify(execFile)(process.execPath, [worker, '--once', '--fixture'], {
            env: { PATH: process.env.PATH, TRAIL_FILM_WORKER_KEY: key,
              TRAIL_FILM_API: 'http://127.0.0.1:' + (address as {port:number}).port },
            timeout: 1250_000,
          });
          // Stop only this spawned fixture process, after the first complete segment.
          let signalled = false;
          const timer = interrupt ? setInterval(async () => {
            const [film] = await db`SELECT progress FROM trail_films WHERE user_id=2`;
            if (!signalled && film?.progress >= 60) signalled = workerRun.child.kill('SIGTERM');
          }, 1000) : undefined;
          const { stdout } = await workerRun.catch(error => {
            if (signalled && error.code === 2) return { stdout: String(error.stdout) };
            if (error.code === 2 && error.stderr?.trim() === 'Stopped: busy') {
              // Match the worker cooldown. Do not restart a memory or telemetry trip.
              return { stdout: 'cooldown' };
            }
            throw error;
          }).finally(() => clearInterval(timer));
          if (stdout === 'cooldown') {
            await wait(120_000);
            continue;
          }
          if (stdout.trim() !== 'busy') {
            console.log(stdout.trim());
            return JSON.parse(stdout);
          }
          await wait(3500);
        }
        throw new Error('No idle window');
      }
      const interrupt = !resumeJob && process.env.TRAIL_TEST_INTERRUPT === '1';
      if (interrupt) {
        expect((await run(true)).state).toBe('release');
        expect((await (await self(2)).json()).state).toBe('queued');
      }
      const first = await run();
      expect(first.frames).toBe(810);
      if (interrupt || resumeJob) expect(first.reusedFrames).toBeGreaterThan(0);
      expect(first.state).toBe('complete');
      expect(first.reused).toBe(false);
      expect(first.swapStart).toBe(first.swapEnd);
      const ready = await (await self(2)).json();
      expect(ready.state).toBe('ready');
      const res = await app.request(ready.playback + '&download=1', { headers: { Range: 'bytes=4-7' } });
      expect(res.headers.get('Content-Disposition')).toContain('attachment');
      expect(await res.text()).toBe('ftyp');
      await db`UPDATE trail_films SET checked_at=now()-interval '2 days',requested_at=now()-interval '2 days' WHERE user_id=2`;
      expect((await (await self(2,'POST')).json()).state).toBe('queued');
      expect((await run()).reused).toBe(true);
      expect(await db`SELECT id FROM notifications WHERE user_key='1982THAI01'`).toHaveLength(1);
    } finally { server.close(); }
  }, 2700_000);
});
