import { configureAlgFileLoader, type AlgFile } from '@cuberoot/shared/alg';
import { mobileApiUrl } from './data/api-url';
import { configurePracticeServices } from '@cuberoot/timer-ui/practice/services';
import { configureLsllApi } from '@cuberoot/timer-ui/practice/lsll/optimal';
import { useTrainerStore, mixSessionId, type TrainerSolve } from '@cuberoot/timer-ui/practice/trainer-store';
import { resetAlgSrsProfile } from '@cuberoot/timer-ui/practice/alg-srs-store';
import { resetAlgSweepProfile } from '@cuberoot/timer-ui/practice/alg-sweep-store';
import { resetTrainerMarksProfile } from '@cuberoot/timer-ui/practice/trainer-marks';
import { resetPreferredAlgsProfile } from '@cuberoot/timer-ui/practice/alg-preferred-algs';
import { useSavedMixes } from '@cuberoot/timer-ui/practice/alg-mix-saved';
import { RECOGNIZE_SETS } from '@cuberoot/timer-ui/practice/recognize-sets';
import { resetRecognitionProfile } from '@cuberoot/timer-ui/practice/session-store';
import type { PllCaseInstance } from '@cuberoot/timer-ui/practice/scramble-generator';

export function installPracticeLoader() {
  configureAlgFileLoader(async (puzzle, set, options) => {
    const url = mobileApiUrl('/v1/alg/sets/' + encodeURIComponent(puzzle) + '/' + encodeURIComponent(set));
    const cache = await globalThis.caches?.open('practice-files-v1').catch(() => undefined);
    const cached = await cache?.match(url).catch(() => undefined);
    const refresh = async () => {
      const response = await fetch(url, { cache: 'no-cache', signal: options?.signal });
      if (!response.ok) throw new Error(String(response.status));
      const file: AlgFile = await response.json();
      if (file.puzzle !== puzzle || file.set !== set || !file.cases?.length) throw new Error('Invalid practice set');
      await cache?.put(url, new Response(JSON.stringify(file))).catch(() => undefined);
      return file;
    };
    if (!cached || options?.fresh) return refresh();
    void refresh().catch(() => undefined);
    return cached.json();
  });
}

export const assetUrl = (path: string) => path.startsWith('/v1/') ? mobileApiUrl(path) : new URL(path, 'https://cuberoot.me').href;

type OldSolve = { timeMs: number; key: string; setup: string; at: number; caseId?: number; penalty?: TrainerSolve['penalty'] };
type OldAnswer = { item: PllCaseInstance; expected: string; value: string; at: number; elapsed: number };

/** Keep the source intact. Each destination is written once, including empty histories after deletion. */
export function migratePractice(owner: string, storage: Storage) {
  const prefix = owner + ':';
  const keys = Array.from({ length: storage.length }, (_, i) => storage.key(i) ?? '');
  const read = <T,>(key: string): T[] | undefined => {
    try {
      const data = JSON.parse(storage.getItem(key) ?? 'null');
      if (Array.isArray(data)) return data;
    } catch { /* Leave damaged legacy entries untouched. */ }
  };
  const sessions = new Map<string, { selection?: string; results?: string }>();
  for (const key of keys) {
    if (key.startsWith(prefix + 'practice:')) {
      const id = key.slice((prefix + 'practice:').length);
      sessions.set(id, { ...sessions.get(id), results: key });
    } else if (key.startsWith(owner + '/') && key.endsWith(':selection')) {
      const [puzzle, sets, scope] = key.slice(owner.length + 1, -':selection'.length).split('/');
      if (!sets) continue;
      const id = puzzle + '/' + (sets.includes(',') ? mixSessionId(sets.split(',')) : sets) + (scope ? ':' + scope : '');
      sessions.set(id, { ...sessions.get(id), selection: key });
    }
  }
  for (const [id, { selection, results }] of sessions) {
    const key = prefix + 'trainer:' + id;
    if (storage.getItem(key) !== null) continue;
    const selected = selection ? read<string>(selection)?.filter(k => typeof k === 'string') : undefined;
    const solves = (results ? read<OldSolve>(results) ?? [] : []).filter(r =>
      r && Number.isFinite(r.timeMs) && r.timeMs >= 0 && typeof r.key === 'string').map((r, i) => {
      const caseKey = r.key.replace(id.split('/')[1] + ':', '');
      return { i, caseKey, caseName: caseKey.slice(caseKey.indexOf('|') + 1), scramble: r.setup,
        ms: r.timeMs, penalty: r.penalty ?? 'ok', at: r.at, caseId: r.caseId } satisfies TrainerSolve;
    });
    if (selected || solves.length) storage.setItem(key, JSON.stringify({ selected, solves, defaultAll: !selected }));
  }
  for (const bank of Object.values(RECOGNIZE_SETS)) {
    const key = prefix + bank.storageKey;
    if (storage.getItem(key) !== null) continue;
    const entries = read<OldAnswer>(prefix + 'recognize:' + bank.id);
    if (!entries?.length) continue;
    const results = entries.reverse().filter(r => r?.item?.name && Number.isFinite(new Date(r.at).getTime())
      && Number.isFinite(new Date(r.at - r.elapsed).getTime())).map(r => ({
      pllCase: r.item, started: new Date(r.at - r.elapsed).toISOString(), finished: new Date(r.at).toISOString(),
      mistake: r.value === r.expected ? '' : r.value,
    }));
    storage.setItem(key, JSON.stringify({ version: 0, state: { results, gameState: 'evaluationDone' } }));
  }
}

let profile: string | undefined;
export function bindPractice(owner: string, token: string) {
  const prefix = owner + ':';
  if (profile !== owner) {
    useTrainerStore.getState().resetProfile();
    resetAlgSrsProfile();
    resetAlgSweepProfile();
    resetTrainerMarksProfile();
    resetPreferredAlgsProfile();
    useSavedMixes.setState(useSavedMixes.getInitialState(), true);
    resetRecognitionProfile();
    try { migratePractice(owner, localStorage); } catch (error) { console.warn('[trainer] migration deferred', error); }
    profile = owner;
  }
  configureLsllApi(mobileApiUrl);
  configurePracticeServices({
    prefix, owner: () => owner, token: () => token, api: mobileApiUrl, asset: assetUrl,
    save(key, value) {
      try { localStorage.setItem(key, value); return true; } catch { return false; }
    },
    headers(json = true) {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = 'Bearer ' + token;
      if (json) headers['Content-Type'] = 'application/json';
      return headers;
    },
    request: (url, init) => fetch(url, init),
    async response(r) {
      if (!r.ok) throw new Error('API error ' + r.status);
      return r.json();
    },
  });
}
