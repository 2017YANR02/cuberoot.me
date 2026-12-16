/** Fetch-compatible, opt-in adapter. The existing UI is not modified.
 * const apiFetch = await createEngineFetch({mode:'wasm'});
 * const response = await apiFetch('/api/search', {method:'POST', body:JSON.stringify({alg})});
 * Browser-only inference. HTTP inference and fallback are disabled.
 */
import { loadBundle } from '../../../preference.ts';
import { dispatch, methodFor, messageOf, type Job, type Reply, type Result } from './protocol.ts';
import type { Preference } from '../../../preference.ts';

interface Channel {
  postMessage(job: Job): void;
  terminate(): void;
  onmessage: ((event: MessageEvent<Reply>) => void) | null;
  onerror: ((event: ErrorEvent) => void) | null;
  onmessageerror: ((event: MessageEvent) => void) | null;
}
interface Options {
  mode?: 'wasm';
  preference?: Preference;
  fetchImpl?: typeof fetch;
  WorkerImpl?: typeof Worker;
  localEngineFactory?: (preference: Preference) => Promise<Channel>;
  startupTimeoutMs?: number;
}
interface Pending {
  cleanup(): void;
  resolve(response: Response): void;
  reject(reason: unknown): void;
}
export type EngineFetch = typeof fetch & {
  backend: 'wasm';
  execution: 'main-thread' | 'worker';
  readonly disposed: boolean;
  dispose(): void;
};

// WebViews that cannot start module Workers can still run the same WASM locally.
export async function createLocalEngineWorker(preference: Preference = 'bld'): Promise<Channel> {
  const { default: init, Engine } = await import('../dist/yubi_engine.js');
  const [bundle] = await Promise.all([
    loadBundle(new URL('../dist/bundle.json', import.meta.url), preference),
    init(),
  ]);
  const engine = new Engine(bundle);
  let closed = false;
  return {
    onmessage: null,
    onerror: null,
    onmessageerror: null,
    postMessage(this: Channel, job) {
      // Yield before synchronous inference so the UI can show its busy state.
      setTimeout(() => {
        if (closed) return;
        let data: Result;
        try {
          data = dispatch(engine, job);
        } catch (error) {
          if (error instanceof WebAssembly.RuntimeError || error instanceof RangeError) {
            closed = true;
            this.onerror?.(new ErrorEvent('error', { message: messageOf(error) }));
            return;
          }
          data = { id: job.id, status: 400, body: JSON.stringify({ error: messageOf(error) }) };
        }
        this.onmessage?.(new MessageEvent('message', { data }));
      }, 0);
    },
    terminate() {
      if (!closed) {
        closed = true;
        engine.free();
      }
    },
  };
}

export async function createEngineFetch({
  mode = 'wasm',
  preference = 'bld',
  fetchImpl = globalThis.fetch.bind(globalThis),
  WorkerImpl = globalThis.Worker,
  localEngineFactory = createLocalEngineWorker,
  startupTimeoutMs = 15000,
}: Options = {}): Promise<EngineFetch> {
  if (mode !== 'wasm') throw new TypeError('Only browser WASM inference is supported');
  if (!['cfop', 'bld'].includes(preference)) throw new TypeError('Unknown finger preference');
  let worker: Channel | undefined,
    sequence = 0,
    disposed = false,
    execution: EngineFetch['execution'] = 'worker';
  const pending = new Map<number, Pending>();
  try {
    const workerURL = new URL('./engine.worker.js', import.meta.url);
    workerURL.searchParams.set('preference', preference);
    const thread = new WorkerImpl(workerURL, { type: 'module' });
    worker = thread;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('WASM worker startup timed out')), startupTimeoutMs);
      const succeed = () => {
        clearTimeout(timer);
        resolve();
      };
      const fail = (error: Error) => {
        clearTimeout(timer);
        reject(error);
      };
      thread.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (!('type' in data)) return;
        if (data.type === 'ready') succeed();
        if (data.type === 'init-error') fail(new Error(data.message));
      };
      thread.onerror = (e) => fail(new Error(e.message || 'WASM worker failed to initialize'));
    });
  } catch (error) {
    worker?.terminate();
    try {
      worker = await localEngineFactory(preference);
      execution = 'main-thread';
    } catch (localError) {
      const reason = `Worker: ${messageOf(error)}; browser WASM: ${messageOf(localError)}`;
      throw new Error(reason);
    }
  }
  const channel = worker;
  const stop = (error: Error) => {
    if (disposed) return;
    disposed = true;
    for (const item of pending.values()) {
      item.cleanup();
      item.reject(error);
    }
    pending.clear();
    try {
      channel.terminate();
    } catch {
      /* A trapped local WASM instance cannot be freed safely. */
    }
  };
  channel.onmessage = ({ data }) => {
    if ('type' in data) {
      if (data.type === 'fatal') stop(new Error(data.message || 'WASM engine trapped'));
      return;
    }
    const item = pending.get(data.id);
    if (!item) return;
    pending.delete(data.id);
    item.cleanup();
    try {
      item.resolve(
        new Response(data.body, {
          status: data.status,
          headers: { 'content-type': 'application/json; charset=utf-8' },
        })
      );
    } catch (error) {
      item.reject(error);
    }
  };
  channel.onerror = (e) => stop(new Error(e.message || 'WASM worker failed'));
  channel.onmessageerror = () => stop(new Error('WASM worker message could not be decoded'));
  const apiFetch: typeof fetch = async (input, options = {}) => {
    const request = input instanceof Request ? input : null;
    const url = new URL(request?.url || String(input), globalThis.location?.href || 'http://localhost/');
    const method = (options.method || request?.method || 'GET').toUpperCase();
    const origin = globalThis.location?.origin || 'http://localhost';
    if (!url.pathname.startsWith('/api/')) return fetchImpl(input, options);
    if (url.origin !== origin || methodFor(url.pathname) !== method)
      return new Response(JSON.stringify({ error: 'Server API requests are disabled' }), {
        status: 400,
        headers: { 'content-type': 'application/json' },
      });
    if (disposed) throw new Error('Engine has been disposed');
    const signal = options.signal || request?.signal;
    if (signal?.aborted) throw new DOMException('The operation was aborted', 'AbortError');
    const id = ++sequence;
    return new Promise<Response>((resolve, reject) => {
      const cleanup = () => signal?.removeEventListener('abort', abort);
      const abort = () => {
        pending.delete(id);
        cleanup();
        reject(new DOMException('The operation was aborted', 'AbortError'));
      };
      const finish = (value: unknown) => {
        if (!pending.has(id)) return;
        pending.delete(id);
        cleanup();
        if (value instanceof Response) resolve(value);
        else reject(value);
      };
      // Register before reading a Request body: dispose/abort/error must settle
      // the caller even if its stream never produces another byte.
      pending.set(id, { resolve, reject, cleanup });
      signal?.addEventListener('abort', abort, { once: true });
      if (signal?.aborted) {
        abort();
        return;
      }
      (async () => {
        let payload;
        if (method === 'POST') {
          const body = options.body ?? (request ? await request.clone().text() : '');
          if (disposed || !pending.has(id)) return;
          try {
            payload = JSON.parse(String(body));
          } catch {
            finish(
              new Response(JSON.stringify({ error: 'Invalid JSON' }), {
                status: 400,
                headers: { 'content-type': 'application/json' },
              })
            );
            return;
          }
        }
        if (disposed || !pending.has(id)) return;
        channel.postMessage({ id, path: url.pathname, payload });
      })().catch(finish);
    });
  };
  const api = Object.assign(apiFetch, {
    backend: 'wasm' as const,
    execution,
    dispose() {
      stop(new Error('Engine has been disposed'));
    },
  });
  return Object.defineProperty(api, 'disposed', { get: () => disposed }) as EngineFetch;
}
