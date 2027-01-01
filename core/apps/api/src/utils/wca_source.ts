// Public competition reads only. Keep no completed WCIF/GraphQL bodies here:
// reminders must recheck current data, and a championship WCIF can exceed 10 MB.
const REST = 'https://www.worldcubeassociation.org';
const LIVE = 'https://live.worldcubeassociation.org/api';
const MAX_WAIT_MS = 5_000;
const MAX_QUEUED = 16;
const MAX_ACTIVE = 3;

type Reply = { body: Blob | null; status: number; headers: Headers };
type Listener = { resolve: (response: Response) => void; reject: (reason: unknown) => void };
type Job = {
  key: string; url: string; body?: string; urgent: boolean;
  controller: AbortController; listeners: Set<Listener>; expiry?: ReturnType<typeof setTimeout>;
};

function unavailable(status: number, seconds: number): Reply {
  return { status, body: null, headers: new Headers({
    'Cache-Control': 'no-store', 'Retry-After': String(Math.max(1, Math.ceil(seconds))),
  }) };
}

function retryDelay(value: string | null, now: number): number {
  if (!value) return 0;
  const ms = /^\d+(?:\.\d+)?$/.test(value) ? Number(value) * 1000 : Date.parse(value) - now;
  return Number.isFinite(ms) && ms > 0 ? ms : 0;
}

export class WcaSizeLimitError extends Error {}

// Bound decoded size too, including when the upstream is compressed or chunked.
async function readBody(response: Response, limit: number): Promise<Blob | null> {
  if (!response.body) return null;
  const bounded = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      limit -= chunk.byteLength;
      if (limit < 0) throw new WcaSizeLimitError('WCA response exceeds size limit');
      controller.enqueue(chunk);
    },
  }));
  return new Response(bounded).blob();
}

class WcaBudget {
  private jobs = new Map<string, Job>();
  private queue: Job[] = [];
  private wake?: ReturnType<typeof setTimeout>;
  private active = 0;
  private nextStart = 0;
  private cooldownUntil = 0;
  private cooldownStatus = 429;
  private strikes = 0;

  constructor(private gapMs: number, private maxBytes: number, private timeoutMs: number) {}

  request(url: string, body: string | undefined, signal: AbortSignal | null | undefined, urgent: boolean): Promise<Response> {
    signal?.throwIfAborted();
    const key = body ? url + '\n' + body : url;
    const existing = this.jobs.get(key);
    if (!existing && this.queue.length >= (urgent ? MAX_QUEUED : MAX_QUEUED - 2)) {
      return Promise.resolve(new Response(null, unavailable(503, 5)));
    }
    const job: Job = existing ?? { key, url, body, urgent, controller: new AbortController(), listeners: new Set() };
    if (job.listeners.size >= 64) return Promise.resolve(new Response(null, unavailable(503, 5)));
    if (!existing) {
      this.jobs.set(key, job);
      this.queue.push(job);
      job.expiry = setTimeout(() => this.finish(job, unavailable(503, 5)), MAX_WAIT_MS);
    }
    if (urgent) job.urgent = true;
    return new Promise((resolve, reject) => {
      // A cancelled tab must not abort another viewer's or a monitor's read.
      const cancel = () => {
        job.listeners.delete(listener);
        reject(signal!.reason);
        if (!job.listeners.size) {
          job.controller.abort();
          this.remove(job);
        }
      };
      const listener: Listener = {
        resolve: response => { signal?.removeEventListener('abort', cancel); resolve(response); },
        reject: error => { signal?.removeEventListener('abort', cancel); reject(error); },
      };
      job.listeners.add(listener);
      signal?.addEventListener('abort', cancel, { once: true });
      this.pump();
    });
  }

  private remove(job: Job) {
    clearTimeout(job.expiry);
    if (this.jobs.get(job.key) === job) this.jobs.delete(job.key);
    const index = this.queue.indexOf(job);
    if (index >= 0) this.queue.splice(index, 1);
  }

  private finish(job: Job, reply: Reply | null, error?: unknown) {
    this.remove(job);
    for (const listener of job.listeners) {
      // Independent streams and headers backed by one immutable blob.
      if (reply) listener.resolve(new Response(reply.body, reply));
      else listener.reject(error);
    }
    job.listeners.clear();
  }

  private pump() {
    if (!this.queue.length) return;
    const now = Date.now();
    if (this.cooldownUntil > now) {
      const reply = unavailable(this.cooldownStatus, (this.cooldownUntil - now) / 1000);
      for (const job of [...this.queue]) this.finish(job, reply);
      return;
    }
    if (this.active >= MAX_ACTIVE || this.wake) return;
    if (now < this.nextStart) {
      this.wake = setTimeout(() => { this.wake = undefined; this.pump(); }, this.nextStart - now);
      return;
    }
    const index = this.queue.findIndex(job => job.urgent);
    const [job] = this.queue.splice(Math.max(0, index), 1);
    clearTimeout(job.expiry);
    this.active++;
    this.nextStart = now + this.gapMs;
    void this.load(job).then(reply => this.finish(job, reply), error => this.finish(job, null, error))
      .finally(() => { this.active--; this.pump(); });
    this.pump();
  }

  private async load(job: Job): Promise<Reply> {
    const response = await fetch(job.url, {
      method: job.body ? 'POST' : 'GET', body: job.body,
      headers: { Accept: 'application/json', 'User-Agent': 'cuberoot.me-server/1.0 (+https://cuberoot.me)',
        ...(job.body ? { 'Content-Type': 'application/json' } : {}) },
      signal: AbortSignal.any([job.controller.signal, AbortSignal.timeout(this.timeoutMs)]),
      credentials: 'omit', redirect: 'error',
    });
    const { status, headers } = response;
    const now = Date.now();
    if (status === 429 || (status === 503 && headers.has('retry-after'))) {
      const backoff = status === 429 ? 60_000 * 2 ** Math.min(this.strikes++, 4) : 10_000;
      const delay = retryDelay(headers.get('retry-after'), now) || backoff;
      // Jitter is additive: never shorten Retry-After or an outstanding cooldown.
      this.cooldownUntil = Math.max(this.cooldownUntil, now + delay + Math.floor(Math.random() * 1000));
      this.cooldownStatus = status;
      console.warn('[wca-source] upstream cooldown', {
        source: job.body ? 'live' : 'rest', status, retryAfterSeconds: Math.ceil((this.cooldownUntil - now) / 1000),
      });
      void response.body?.cancel().catch(() => {});
      this.pump();
      return unavailable(status, (this.cooldownUntil - now) / 1000);
    }
    if (response.ok && this.cooldownUntil <= now) this.strikes = 0;
    return { status, headers, body: await readBody(response, this.maxBytes) };
  }
}

// Separate process-wide start budgets. Reserve queue space for active rounds and
// delivery-time rechecks while bulk monitors and prewarm use normal priority.
const rest = new WcaBudget(600, 24 * 1024 * 1024, 30_000);
const live = new WcaBudget(250, 8 * 1024 * 1024, 15_000);

/** Public JSON requests share one fixed header set. Never pool private data,
 *  mutations, conditional responses or arbitrary redirect targets. */
export async function wcaFetch(input: string | URL, init: RequestInit = {}, priority?: 'urgent'): Promise<Response> {
  const url = new URL(input);
  const method = init.method?.toUpperCase() ?? 'GET';
  if (url.username || url.password || url.hash || url.href.length > 2048
    || (init.credentials && init.credentials !== 'omit')
    || [...new Headers(init.headers).keys()].some(key => !['accept', 'user-agent', 'content-type'].includes(key))) {
    throw new TypeError('Only public WCA JSON reads can be shared');
  }
  if (url.origin === REST && !url.search && method === 'GET' && init.body == null
    && /^\/api\/v1\/competitions\/(live\/records|[A-Za-z0-9_]+\/live\/rounds(\/[A-Za-z0-9]+-r[1-9]\d*)?)$/.test(url.pathname)) {
    return rest.request(url.href, undefined, init.signal, priority === 'urgent');
  }
  if (url.origin === REST && /^\/api\/v0\/(competitions|persons)(\/|$)/.test(url.pathname)
    && method === 'GET' && init.body == null) {
    return rest.request(url.href, undefined, init.signal, priority === 'urgent');
  }
  if (url.href === LIVE && method === 'POST' && typeof init.body === 'string' && init.body.length <= 65_536) {
    const query = JSON.parse(init.body)?.query;
    if (typeof query === 'string' && /^\s*(query\b|\{)/.test(query) && !/\b(mutation|subscription)\b/.test(query)) {
      return live.request(url.href, init.body, init.signal, priority === 'urgent');
    }
  }
  throw new TypeError('Unsupported WCA read');
}

export class WcaReadDeferred extends Error {
  constructor(message: string, readonly retryAfterSeconds: number) { super(message); }
}

/** A deferred source check never authorizes a reminder or counts as a delivery. */
export function requireWcaResponse(response: Response, label: string): void {
  if (response.ok) return;
  const message = `${label} HTTP ${response.status}`;
  if (response.status === 413 && !response.headers.has('retry-after')) throw new WcaSizeLimitError(message);
  const seconds = Number(response.headers.get('retry-after'));
  if ((response.status === 429 || response.status === 503) && seconds > 0) {
    throw new WcaReadDeferred(message, seconds);
  }
  throw new Error(message);
}
