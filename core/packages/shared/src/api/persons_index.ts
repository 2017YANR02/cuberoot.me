// 本地全量 WCA 选手索引 —— 替代 WCA /search/users 的网络请求
// 默认读取已发布索引；显式本地统计模式与其他统计数据遵循同一配置。
// 只持久化校验通过的压缩文件，查询在内存中完成。
import type { WcaPerson } from '../types';
import { statsUrl, usesLocalStats } from './stats-base';

const URL = '/stats/persons_search.json.gz';

interface Loaded {
  records: Array<[string, string, string]>;  // [wcaId, name, iso2]
  haystacks: string[];                       // 同序，预小写化的 "id|name" 用于 includes
}

let loaded: Loaded | null = null;
let loadPromise: Promise<Loaded> | null = null;

// NOTE: 280k 条 lowercase 一次性 .map 会阻主线程 ~50-100ms。分批让出给浏览器,
// 输入响应 / 动画不会卡。JSON.parse 本身没法分片,只能尽量在用户搜索前就完成。
function yieldMain() { return new Promise<void>(r => setTimeout(r, 0)); }

export interface IndexDiagnostic {
  stage: 'network' | 'http' | 'download' | 'decompress' | 'parse' | 'cache-read' | 'cache-write';
  attempt: number;
  status: number;
  expected: number;
  received: number;
  cached: boolean;
}
type Reporter = (event: IndexDiagnostic) => void;

async function decode(bytes: ArrayBuffer, event: IndexDiagnostic): Promise<Loaded> {
  event.stage = 'decompress';
  const stream = new Response(bytes).body!.pipeThrough(new DecompressionStream('gzip'));
  const text = await new Response(stream).text();
  await yieldMain();
  event.stage = 'parse';
  const records = JSON.parse(text) as Loaded['records'];
  if (!Array.isArray(records) || !records.length) throw new Error('Invalid persons index');
  await yieldMain();
  const haystacks: string[] = new Array(records.length);
  const CHUNK = 20000;
  for (let i = 0; i < records.length; i += CHUNK) {
    const end = Math.min(i + CHUNK, records.length);
    for (let j = i; j < end; j++) {
      const row = records[j];
      if (!Array.isArray(row) || typeof row[0] !== 'string' || typeof row[1] !== 'string' || typeof row[2] !== 'string') {
        throw new Error('Invalid person record');
      }
      haystacks[j] = `${records[j][0].toLowerCase()}|${records[j][1].toLowerCase()}`;
    }
    if (end < records.length) await yieldMain();
  }
  return { records, haystacks };
}

const CACHE = 'cuberoot-persons-v1';
const FRESH_MS = 300_000;

async function fetchAndParse(report?: Reporter): Promise<Loaded> {
  const url = statsUrl(URL);
  let cache: Cache | undefined;
  const event: IndexDiagnostic = { stage: 'cache-read', attempt: 0, status: 0, expected: 0, received: 0, cached: false };
  function record() {
    try { report?.({ ...event }); } catch { /* Diagnostics must never affect search. */ }
  }

  async function refresh(): Promise<Loaded> {
    for (let attempt = 1; ; attempt++) {
      Object.assign(event, { stage: 'network', attempt, status: 0, expected: 0, received: 0 });
      try {
        // A corrupt HTTP cache entry must not be replayed on retry.
        const response = attempt === 1 ? await fetch(url) : await fetch(url, { cache: 'reload' });
        event.status = response.status;
        event.stage = 'http';
        if (response.status !== 200) throw new Error('persons index fetch ' + response.status);
        event.stage = 'download';
        event.expected = Number(response.headers.get('content-length')) || 0;
        if (!response.body) throw new Error('Missing persons index body');
        // Count bytes before a stream error discards the partial response.
        const counted = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            event.received += chunk.byteLength;
            controller.enqueue(chunk);
          },
        }));
        const bytes = await new Response(counted).arrayBuffer();
        if (event.expected && event.expected !== event.received) throw new Error('Incomplete persons index');
        const index = await decode(bytes, event);
        if (cache) {
          event.stage = 'cache-write';
          try {
            await cache.put(url, new Response(bytes, { headers: { 'x-saved-at': String(Date.now()) } }));
          } catch { record(); }
        }
        return index;
      } catch (error) {
        record();
        const permanent = event.status >= 400 && event.status < 500 && ![408, 429].includes(event.status);
        if (permanent || attempt === 3) throw error;
        await new Promise(resolve => setTimeout(resolve, 400 * attempt));
      }
    }
  }

  if (!usesLocalStats() && typeof window !== 'undefined') {
    try {
      cache = await window.caches?.open(CACHE);
      const saved = await cache?.match(url);
      if (saved) {
        const bytes = await saved.arrayBuffer();
        event.received = bytes.byteLength;
        const index = await decode(bytes, event);
        event.cached = true;
        if (Number(saved.headers.get('x-saved-at')) + FRESH_MS <= Date.now()) {
          // Serve the last good snapshot immediately, even during an outage.
          void refresh().then(next => { loaded = next; }).catch(() => {});
        }
        return index;
      }
    } catch {
      event.stage = 'cache-read';
      record();
    }
  }
  return refresh();
}

export function loadPersonsIndex(report?: Reporter): Promise<Loaded> {
  if (loaded) return Promise.resolve(loaded);
  if (loadPromise) return loadPromise;
  loadPromise = fetchAndParse(report).then(d => { loaded = d; loadPromise = null; return d; }).catch(error => {
    loadPromise = null;
    throw error;
  });
  return loadPromise;
}

// 是否已加载完。Picker 用来决定是走本地还是 fallback WCA API
export function isPersonsIndexReady(): boolean {
  return loaded !== null;
}

// 本地搜索；未加载完返回 null（让调用方 fallback）
export function searchLocalPersons(query: string, limit = 20): WcaPerson[] | null {
  if (!loaded) return null;
  const ql = query.trim().toLowerCase();
  if (!ql) return [];
  const { records, haystacks } = loaded;
  const out: WcaPerson[] = [];
  for (let i = 0; i < haystacks.length && out.length < limit; i++) {
    if (haystacks[i].includes(ql)) {
      const r = records[i];
      out.push({ wcaId: r[0], name: r[1], iso2: r[2], avatarUrl: '' });
    }
  }
  return out;
}
