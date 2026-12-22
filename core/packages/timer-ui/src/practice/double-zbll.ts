/** Downloaded public corpus; no solver or pruning table runs in the browser. */
import type { AlgCase, AlgFile } from '@cuberoot/shared/alg';
import { decodeDoubleZbll, validDoubleZbllManifest, type DoubleZbllManifest } from '@cuberoot/shared/double-zbll';
import { caseKey } from '@cuberoot/shared/practice/trainer-case-key';
import { bestErgonomicOrientationIndex, rotateMovesToFrame } from '../stage-solver/rotate-solution';

import { assetUrl } from './services';
const CACHE = 'cuberoot-double-zbll-data-v1';
export const DOUBLE_ZBLL_APP_CACHE = 'cuberoot-double-zbll-app-v4';
interface Corpus { manifest: DoubleZbllManifest; file: AlgFile; data: Uint8Array; indices: Map<string, number> }
let corpus: Corpus | undefined;
let pending: Promise<Corpus> | undefined;
let checkedVersion = false;

async function digest(bytes: ArrayBuffer): Promise<string> {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), b => b.toString(16).padStart(2, '0')).join('');
}

async function readCorpus(read: (path: string) => Promise<Response | undefined>): Promise<Corpus> {
  const manifestResponse = await read(`${assetUrl('/data/double-zbll/')}manifest.json`);
  if (!manifestResponse?.ok) throw new Error('Double ZBLL corpus unavailable');
  const manifest = await manifestResponse.json() as DoubleZbllManifest;
  if (!validDoubleZbllManifest(manifest)) throw new Error('Invalid Double ZBLL manifest');
  const [dataResponse, casesResponse] = await Promise.all([read(assetUrl('/data/double-zbll/') + manifest.dataFile), read(assetUrl('/data/double-zbll/') + manifest.casesFile)]);
  if (!dataResponse?.ok || !casesResponse?.ok) throw new Error('Incomplete Double ZBLL corpus');
  const [dataBytes, casesBytes] = await Promise.all([dataResponse.arrayBuffer(), casesResponse.arrayBuffer()]);
  if (dataBytes.byteLength !== manifest.dataBytes || await digest(dataBytes) !== manifest.dataSha256
    || await digest(casesBytes) !== manifest.casesSha256) throw new Error('Double ZBLL checksum mismatch');
  const file = JSON.parse(new TextDecoder().decode(casesBytes)) as AlgFile;
  const indices = new Map(file.cases.map((c, i) => [caseKey(c), i]));
  if (file.cases.length !== manifest.caseCount || indices.size !== manifest.caseCount) throw new Error('Invalid Double ZBLL cases');
  if (manifest.caseCount === 493 && file.cases.some((c,i) => isDoubleZbllPllCase(c) !== (i >= 472))) throw new Error('Invalid Double ZBLL PLL cases');
  const data = new Uint8Array(dataBytes);
  for (let i = 0; i < manifest.pairCount; i++) decodeDoubleZbll(data, manifest.caseCount, Math.floor(i / manifest.caseCount), i % manifest.caseCount);
  return { manifest, file, data, indices };
}

export function doubleZbllReady(): boolean { return !!corpus; }
export const isDoubleZbllPllCase = (c: Pick<AlgCase,'subgroup'>): boolean => c.subgroup.startsWith('PLL/');
export function doubleZbllPllCases(): AlgCase[] { return corpus?.file.cases.filter(isDoubleZbllPllCase) ?? []; }
export function doubleZbllSupports(cases: AlgCase[]): boolean { return !!corpus && cases.every(c => corpus!.indices.has(caseKey(c))); }
export function doubleZbllScramble(top: string, bottom: string): string {
  if (!corpus) throw new Error('Double ZBLL corpus is not loaded');
  return decodeDoubleZbll(corpus.data, corpus.manifest.caseCount, corpus.indices.get(top) ?? -1, corpus.indices.get(bottom) ?? -1);
}

/** Keep the optimal solution, choosing only its easiest axis-preserving frame. */
export function orientDoubleZbllScramble(scramble: string): { scramble: string; swapped: boolean; rotation: string } {
  const candidates = [false, true].flatMap(swapped => ['', 'y', 'y2', "y'"].map(y => {
    const rotation = [swapped ? 'z2' : '', y].filter(Boolean).join(' ');
    return { scramble: rotateMovesToFrame(scramble, rotation), swapped, rotation };
  }));
  return candidates[bestErgonomicOrientationIndex(candidates.map(candidate => candidate.scramble))];
}

export function doubleZbllTrainingPair(top: string, bottom: string): { key: string; bottomKey: string; scramble: string } {
  const oriented = orientDoubleZbllScramble(doubleZbllScramble(top, bottom));
  return { key: oriented.swapped ? bottom : top, bottomKey: oriented.swapped ? top : bottom, scramble: oriented.scramble };
}

/** Check for a new version once per page load; retain the verified offline copy on failure. */
export async function loadDoubleZbll(): Promise<Corpus> {
  if (corpus && checkedVersion) return corpus;
  if (pending) return pending;
  pending = (async () => {
    const cache = typeof caches === 'undefined' ? undefined : await caches.open(CACHE);
    let saved = corpus;
    if (!saved && cache) {
      try { saved = await readCorpus(path => cache.match(path)); } catch { /* absent or evicted */ }
    }
    const responses = new Map<string, Response>();
    let result: Corpus;
    try {
      // The query also bypasses manifest entries held by an older cache-first
      // service worker. Only publish the canonical cache key after validation.
      const fresh = await fetch(`${assetUrl('/data/double-zbll/')}manifest.json?check=1`, { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      if (!fresh.ok) throw new Error('Double ZBLL version unavailable');
      const version = await fresh.clone().json() as DoubleZbllManifest;
      if (saved && version.dataSha256 === saved.manifest.dataSha256 && version.casesSha256 === saved.manifest.casesSha256) {
        corpus = saved; checkedVersion = true; return saved;
      }
      result = await readCorpus(async path => {
        const response = path.endsWith('/manifest.json') ? fresh.clone()
          : (await cache?.match(path)) ?? await fetch(path, { cache: 'no-cache', signal: AbortSignal.timeout(60000) });
        responses.set(path, response.clone());
        return response;
      });
    } catch (error) {
      if (!saved) throw error;
      corpus = saved; checkedVersion = true; return saved;
    }
    // Publish the manifest last, after both immutable resources are safely stored.
    if (cache) {
      for (const [path, response] of responses) if (!path.endsWith('/manifest.json')) await cache.put(path, response);
      await cache.put(`${assetUrl('/data/double-zbll/')}manifest.json`, responses.get(`${assetUrl('/data/double-zbll/')}manifest.json`)!);
    }
    corpus = result;
    checkedVersion = true;
    return result;
  })().finally(() => { pending = undefined; });
  return pending;
}

export async function cachedDoubleZbllCases(): Promise<AlgFile | undefined> {
  const zbllOnly = (file: AlgFile): AlgFile => ({ ...file, cases: file.cases.filter(c => !isDoubleZbllPllCase(c)) });
  if (corpus) return zbllOnly(corpus.file);
  if (typeof caches === 'undefined') return undefined;
  try { corpus = await readCorpus(path => caches.open(CACHE).then(cache => cache.match(path))); return zbllOnly(corpus.file); }
  catch { return undefined; }
}
