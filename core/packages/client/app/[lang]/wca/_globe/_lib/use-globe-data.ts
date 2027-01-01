import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchCompetitionDetail, fetchCompetitions, fetchPersonByWcaId,
  type WcaCompDetail,
} from '@cuberoot/shared/wca-search';
import { fetchAllPastCompsJson, type PastCompRecord } from '@cuberoot/shared/wca-competition-data';
import type { WcaPerson } from '@cuberoot/shared/types';

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (t: T, i: number) => Promise<R>,
  signal: AbortSignal,
  onProgress?: (done: number, total: number) => void,
): Promise<(R | undefined)[]> {
  const out: (R | undefined)[] = new Array(items.length);
  let cursor = 0;
  let done = 0;
  const worker = async () => {
    while (!signal.aborted && cursor < items.length) {
      const i = cursor++;
      try { out[i] = await fn(items[i], i); }
      catch { /* */ }
      done++;
      if (!signal.aborted) onProgress?.(done, items.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

// 全量历史比赛 JSON(含坐标)单例:选手轨迹 / 比赛搜索 / includePast 共用,整页生命周期内只下载一次。
let _pastCompsPromise: Promise<PastCompRecord[]> | null = null;
function loadPastCompsOnce(): Promise<PastCompRecord[]> {
  if (!_pastCompsPromise) _pastCompsPromise = fetchAllPastCompsJson().catch(error => {
    _pastCompsPromise = null;
    throw error;
  });
  return _pastCompsPromise;
}

// 比赛 id → 坐标详情 查表,从全量 JSON 构建一次后缓存。选手 /competitions 返回的都是已结束比赛,
// 绝大多数能在此命中,无需逐场打 WCA API(Max Park 这类几百场的选手由此从「几百次请求」降到「一次本地 join」)。
let _pastCoordMap: Map<string, WcaCompDetail> | null = null;
export async function loadPastCoordMap(): Promise<Map<string, WcaCompDetail>> {
  if (_pastCoordMap) return _pastCoordMap;
  const list = await loadPastCompsOnce();
  const m = new Map<string, WcaCompDetail>();
  for (const c of list) {
    if (c.latitude_degrees == null || c.longitude_degrees == null) continue; // 多地代码(XW/XA)无真实坐标
    m.set(c.id, {
      id: c.id,
      name: c.name,
      city: c.city,
      country_iso2: c.country,
      start_date: c.start_date,
      end_date: c.end_date,
      latitude_degrees: c.latitude_degrees,
      longitude_degrees: c.longitude_degrees,
      url: `https://www.worldcubeassociation.org/competitions/${c.id}`,
    });
  }
  _pastCoordMap = m;
  return m;
}

// Loading and failure are outputs, never triggers. Searching and toggling
// the overlay share a single request, including during React effect replays.
export function useGlobeHistory(enabled: boolean) {
  const [pastComps, setPastComps] = useState<PastCompRecord[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!enabled || pastComps !== null) return;
    let live = true;
    setFailed(false);
    loadPastCompsOnce().then(
      list => { if (live) setPastComps(list); },
      () => { if (live) setFailed(true); },
    );
    return () => { live = false; };
  }, [enabled, pastComps, attempt]);
  return {
    pastComps, pastLoading: enabled && !pastComps && !failed,
    pastFailed: enabled && failed, retryPast: () => setAttempt(n => n + 1),
  };
}

type Progress = { done: number; total: number };
async function fetchPath(id: string, signal: AbortSignal, progress: (value: Progress) => void) {
  // Attach the fallback immediately, even when the player has no competitions.
  const coords = loadPastCoordMap().catch(() => new Map<string, WcaCompDetail>());
  const comps = await fetchCompetitions(id);
  if (signal.aborted) return;
  if (!comps) throw new Error('Missing competition history');
  if (!comps.length) return { patched: [], skipped: [] };
  const sorted = [...comps].sort((a, b) => a.start_date.localeCompare(b.start_date));
  const coordMap = await coords;
  if (signal.aborted) return;
  // 本地 join:命中坐标表的瞬时;只有缺失的少数(刚结束、未进周更 dump)才回退逐场 fetch。
  const details: (WcaCompDetail | undefined)[] = new Array(sorted.length);
  const missingIdx: number[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const hit = coordMap.get(sorted[i].id);
    if (hit) details[i] = hit;
    else missingIdx.push(i);
  }
  if (missingIdx.length > 0) {
    progress({ done: 0, total: missingIdx.length });
    const fetched = await mapWithConcurrency(
      missingIdx,
      6,
      (i) => fetchCompetitionDetail(sorted[i].id),
      signal,
      (done, total) => progress({ done, total }),
    );
    if (signal.aborted) return;
    for (let k = 0; k < missingIdx.length; k++) details[missingIdx[k]] = fetched[k] ?? undefined;
  }

  const valid: WcaCompDetail[] = [];
  const skipped: { id: string; name?: string }[] = [];
  for (let i = 0; i < details.length; i++) {
    const d = details[i];
    if (d && typeof d.latitude_degrees === 'number') valid.push(d);
    else skipped.push({ id: sorted[i].id, name: sorted[i].name });
  }
  valid.sort((a, b) => a.start_date.localeCompare(b.start_date));

  const patched: WcaCompDetail[] = [];
  let lastLat: number | null = null;
  let lastLng: number | null = null;
  for (const c of valid) {
    const isZero = c.latitude_degrees === 0 && c.longitude_degrees === 0;
    if (isZero) {
      if (lastLat !== null && lastLng !== null) {
        patched.push({ ...c, latitude_degrees: lastLat, longitude_degrees: lastLng });
      } else {
        skipped.push({ id: c.id, name: c.name });
      }
    } else {
      patched.push(c);
      lastLat = c.latitude_degrees;
      lastLng = c.longitude_degrees;
    }
  }

  if (!patched.length) throw new Error('No available competition coordinates');
  return { patched, skipped };
}

export function useCuberPath() {
  const pending = useRef<AbortController | null>(null);
  const [failed, setFailed] = useState<WcaPerson | string | null>(null);
  const [cuber, setCuber] = useState<WcaPerson | null>(null);
  const [cuberComps, setCuberComps] = useState<WcaCompDetail[]>([]);
  const [skippedComps, setSkippedComps] = useState<{ id: string; name?: string }[]>([]);
  const [loadProgress, setLoadProgress] = useState<Progress | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  useEffect(() => () => pending.current?.abort(), []);

  const loadCuberPath = useCallback(async (target: WcaPerson | string | null) => {
    pending.current?.abort();
    setFailed(null);
    setCuber(typeof target === 'string' ? null : target);
    setCuberComps([]);
    setSkippedComps([]);
    setCurrentIndex(0);
    setPlaying(false);
    setLoadProgress(target ? { done: 0, total: 0 } : null);
    if (!target) return;
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    try {
      const person = typeof target === 'string' ? await fetchPersonByWcaId(target) : target;
      if (signal.aborted) return;
      if (!person) throw new Error('Missing player');
      setCuber(person);
      const result = await fetchPath(person.wcaId, signal, setLoadProgress);
      if (signal.aborted || !result) return;
      setCuberComps(result.patched);
      setSkippedComps(result.skipped);
      const urlI = Number.parseInt(new URLSearchParams(window.location.search).get('i') ?? '', 10);
      const length = result.patched.length;
      setCurrentIndex(urlI >= 0 && urlI < length ? urlI : Math.max(0, length - 1));
    } catch {
      if (!signal.aborted) setFailed(target);
    } finally {
      if (!signal.aborted) setLoadProgress(null);
    }
  }, []);

  return { cuber, cuberComps, skippedComps, currentIndex, setCurrentIndex, playing, setPlaying,
    loadProgress, loadCuberPath, retryPath: failed ? () => loadCuberPath(failed) : null };
}
