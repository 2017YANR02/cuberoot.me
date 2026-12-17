import { useEffect, useState } from 'react';
import type { Api, Runtime } from './yubi-types';
export type { Book, Frame, Route, Stage, Turn } from './yubi-types';
import { createLoader, createSerializer, parseAsInteger, parseAsString, parseAsStringEnum } from 'nuqs';
import { params } from './plans';
import type { Start } from './search';

export const models = ['cube', 'cfop', 'bld'] as const;
export type Model = typeof models[number];
export const yubiParams = {
  engine: parseAsStringEnum([...models]).withDefault('cube'),
  yPath: parseAsString.withDefault(""), yRecon: parseAsString.withDefault(""), yEdit: parseAsString.withDefault(""),
  yc: parseAsString.withDefault(''), yp: parseAsInteger.withDefault(1), yl: parseAsString.withDefault(''),
};
const pathParams = { ...yubiParams, alg: params.alg, left: params.left, right: params.right };
export const yubiLink = createSerializer(pathParams);
export const readYubiURL = createLoader(pathParams);
export type YubiBookmark = { yc: string; engine: Model; alg: string; yp: number; yl: string; left: Start['L']; right: Start['R'] };
export const bookmarkKey = 'sim.fingertricks.yubi.v1';
export function loadBookmarks(): YubiBookmark[] {
  try {
    const data = JSON.parse(localStorage.getItem(bookmarkKey) ?? '[]');
    if (Array.isArray(data)) return data.filter(s => s && ['cfop', 'bld'].includes(s.engine) &&
      typeof s.yc === 'string' && typeof s.alg === 'string' && typeof s.yl === 'string' && Number.isInteger(s.yp) &&
      params.left.parse(s.left) && params.right.parse(s.right));
  } catch { /* Storage may be disabled. */ }
  return [];
}
export const holds = { auto: 'auto', home: 'F', up: 'U', down: 'D', half: 'B_CW', halfDown: 'B_CCW' } as const;
export const gripFor = (hold: string) => (Object.keys(holds) as Start['L'][]).find(g => holds[g] === hold) ?? 'auto';
export async function runtime(): Promise<Runtime> {
  const modules = await Promise.all(['runtime', 'workbench'].map(name => {
    const url = '/yubi-gui/' + name + '.js';
    return import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url);
  }));
  return Object.assign({}, ...modules);
}

// The atlas and cases can be opened before switching away from CubeRoot.
export function useYubiData<T>(load: (lib: Runtime, api: Api) => Promise<T>, shared?: Api) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let own: Api | undefined;
    setError(false);
    void runtime().then(async lib => {
      if (!active) return;
      const api = shared ?? (own = await lib.createEngineFetch({ preference: 'cfop' }));
      if (!active) return;
      const value = await load(lib, api);
      if (active) setData(value);
    }).catch(() => { if (active) setError(true); }).finally(() => own?.dispose());
    return () => { active = false; own?.dispose(); };
  }, [load, shared, attempt]);
  return { data, error, retry: () => setAttempt(x => x + 1) };
}

export function download(name: string, data: unknown) {
  const a = document.createElement('a');
  const text = typeof data === 'string';
  const file = data instanceof Blob ? data : new Blob([text ? data : JSON.stringify(data, null, 2)],
    { type: text ? 'text/plain;charset=utf-8' : 'application/json' });
  const url = URL.createObjectURL(file);
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
export function decodeLocks(text: string) {
  const locks = new Map<number, string>();
  if (text) for (const item of text.split('.')) {
    const match = /^(\d{1,2})-([A-Za-z0-9_]{1,128})$/.exec(item);
    if (!match || locks.has(+match[1])) throw Error('locks');
    locks.set(+match[1], match[2]);
  }
  return locks;
}
