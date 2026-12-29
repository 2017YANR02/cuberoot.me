import { apiUrl, SITE_READER_HEADERS } from './api-base';
import { SQ1_CS_VERSION, type AlgFile } from '@cuberoot/shared/alg';

// Only serve named public training sets. Never forward credentials or admin parameters.
const threeByThree = new Set([
  'pll', 'oll', 'f2l', 'adv-f2l', 'cmll', 'oh-cmll', 'zbll', 'coll', 'ollcp', 'ell', '2-look-oll', '2-look-pll', '1lll',
]);
function allowed(puzzle: string, set: string) {
  return puzzle === '3x3' ? threeByThree.has(set) : puzzle === 'sq1' && set === 'cs';
}

export function publicTrainingSet(value: unknown, set: string, puzzle = '3x3'): value is AlgFile {
  const file = value as AlgFile;
  if (!allowed(puzzle, set) || file?.puzzle !== puzzle || file.set !== set || !Array.isArray(file.cases) || !file.cases.length) return false;
  if ((set === 'pll' && file.cases.length !== 21) || (set === 'oll' && file.cases.length !== 57)) return false;
  const ids = new Set<number>();
  return file.cases.every(c => {
    if (!c?.id || !Number.isSafeInteger(c.id) || c.id < 1 || ids.has(c.id) || typeof c.name !== 'string' || !c.name.trim()) return false;
    ids.add(c.id);
    // The solved SQ1 shape has no setup and intentionally requires zero moves.
    const solved = puzzle === 'sq1' && set === 'cs' && c.name === 'Square / Square' && c.subgroup === 'Solved' && c.setup === '';
    return Array.isArray(c.algs) && c.algs.some(a => Array.isArray(a) && a.length)
      && c.algs.every(a => Array.isArray(a) && a.every(item => typeof item?.alg === 'string'
        && (item.alg.trim() !== '' || (solved && item.alg === ''))));
  });
}

// Share concurrent reads only. A new request sees edits and can recover after an outage.
const pending = new Map<string, Promise<string>>();
async function readLive(path: string, puzzle: string, set: string) {
  const response = await fetch(apiUrl(path), {
    headers: SITE_READER_HEADERS, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(3500),
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error('Public formula HTTP ' + response.status);
  }
  const data = await response.json();
  if (!publicTrainingSet(data, set, puzzle)) throw new Error('Invalid public formula set');
  return JSON.stringify(data);
}

export async function devPublicAlg(set: string, { puzzle = '3x3', search = '' }:
  { puzzle?: string; search?: string } = {}): Promise<Response | undefined> {
  if (process.env.NODE_ENV !== 'development' || process.env.CUBEROOT_LOCAL_DB === '1' ||
    process.env.NEXT_PUBLIC_API_ORIGIN || process.env.LOCAL_DOMAINS?.split(',').some(d => d.trim() === 'alg') ||
    !allowed(puzzle, set)) return;
  if (search && !(puzzle === 'sq1' && set === 'cs' && search === `?v=${SQ1_CS_VERSION}`)) return;
  const path = `/v1/alg/sets/${puzzle}/${set}${search}`;
  let task = pending.get(path);
  if (!task) {
    task = readLive(path, puzzle, set).finally(() => pending.delete(path));
    pending.set(path, task);
  }
  try {
    return new Response(await task, { headers: {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store',
      'X-CubeRoot-Alg-Source': 'live',
    } });
  } catch {
    // Fall through to the existing development rewrite on failure.
    return;
  }
}
