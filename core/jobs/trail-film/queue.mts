import { connectMedia, type Media } from './mini-media.mts';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

export const TRAIL_HEADERS = { 'User-Agent': 'CubeRoot/1.0 (trail-film)' } as const;
export type Job = { job: string; lease: string; wcaId: string; cached: string | null };
const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const hash = /^[a-f0-9]{64}$/;
const chunkSize = 512 * 1024;

export function queue(origin: string, key: string, fixture: boolean, media?: Media) {
  const local = /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(origin);
  if (!(fixture ? local : origin === 'https://api.cuberoot.me') || key.length < 32) {
    throw new Error('Explicit endpoint and dedicated worker key required');
  }
  async function send(job: Job | null, body: object, signal?: AbortSignal, offset?: number, path: 'claim' | 'connect' = 'claim') {
    const upload = offset !== undefined;
    const url = origin + '/v1/trail-films/node/' + (job?.job ?? path) + (upload ? '?offset=' + offset : '');
    const timeout = AbortSignal.timeout(15_000);
    const res = await fetch(url, {
      redirect: 'error', method: upload ? 'PUT' : 'POST',
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      headers: {
        ...TRAIL_HEADERS,
        'Content-Type': upload ? 'application/octet-stream' : 'application/json',
        'X-Trail-Worker': key, ...(job && { 'X-Trail-Lease': job.lease }),
      },
      body: upload ? body as Uint8Array<ArrayBuffer> : JSON.stringify(body),
    });
    if (!res.ok) {
      await res.body?.cancel();
      throw new Error('Queue HTTP ' + res.status);
    }
    return res.json();
  }
  async function connect(paused: () => boolean) {
    if (!media) throw new Error('Private media store required');
    const { ticket } = await send(null, {}, undefined, undefined, 'connect') as { ticket: string };
    return connectMedia(origin, ticket, media, paused);
  }
  async function claim(): Promise<Job | null> {
    const { job } = await send(null, {}) as { job: Job | null };
    if (!job) return null;
    if (!uuid.test(job.job) || !uuid.test(job.lease) || !/^\d{4}[A-Z]{4}\d{2}$/.test(job.wcaId)
      || (job.cached !== null && !hash.test(job.cached))) throw new Error('Invalid queue data');
    return job;
  }
  async function publish(job: Job, file: string, fingerprint: string, signal: AbortSignal, progress: (n: number) => void, sha256?: string) {
    if (job.cached === fingerprint) return send(job, { action: 'reuse', fingerprint }, signal);
    if (media) {
      if (!sha256 || !hash.test(sha256)) throw new Error('Missing renderer checksum');
      const saved = await media.save(file, sha256, signal);
      progress(99);
      return send(job, { action: 'publish', fingerprint, ...saved }, signal);
    }
    const { size } = await stat(file);
    if (!size || size > 320 * 1024 ** 2) throw new Error('Invalid movie size');
    const digest = createHash('sha256');
    let offset = 0;
    for await (const part of createReadStream(file, { highWaterMark: chunkSize, signal })) {
      const start = performance.now();
      const result = await send(job, part, signal, offset) as { offset: number };
      offset += part.length;
      if (result.offset !== offset) throw new Error('Incorrect upload offset');
      digest.update(part);
      progress(91 + Math.floor(8 * offset / size));
      // One request in flight and at most 4 MiB/s, including on loopback.
      await delay(Math.max(0, 125 - (performance.now() - start)), undefined, { signal });
    }
    if (offset !== size) throw new Error('Incomplete movie');
    return send(job, { action: 'publish', fingerprint, sha256: digest.digest('hex'), size }, signal);
  }
  return { claim, send, publish, connect };
}
