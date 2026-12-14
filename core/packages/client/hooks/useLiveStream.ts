import { ensureCompetitionAccess } from '@/lib/competition-access';
import { useEffect, useRef, useState } from 'react';
import type { fetchCubingLiveRound } from '@cuberoot/shared/cubing-live';
import { apiUrl } from '@/lib/api-base';
import { competitionRetryMs, isCompetitionThrottle, readCompetitionJson } from '@/lib/competition-refresh';

export interface LiveResultRow {
  i: number; c: number; n: number; e: string; r: string; f: string;
  b: number; a: number; v: number[]; sr: string; ar: string | number;
  pS?: number; pA?: number;
  sk?: unknown; ak?: unknown;
}

/**
 * 实时源只带成绩和地区纪录，不带首屏 API 算好的个人纪录名次/日掩信息。
 * 对应成绩没变时保留 enrich；成绩一变就立即丢弃旧 enrich，避免展示过期名次。
 */
export function mergeLiveRoundRows<T extends LiveResultRow>(
  previous: readonly T[],
  incoming: readonly T[],
): T[] {
  const keyOf = (row: LiveResultRow): string | null => {
    if (row.i > 0) return `i:${row.i}`;
    if (row.n > 0) return `n:${row.n}`;
    return null;
  };
  const previousByKey = new Map<string, T>();
  for (const row of previous) {
    const key = keyOf(row);
    if (key) previousByKey.set(key, row);
  }

  return incoming.map(row => {
    const key = keyOf(row);
    const old = key ? previousByKey.get(key) : undefined;
    if (!old) return row;

    const merged = { ...row };
    if (row.b === old.b) {
      if (merged.pS === undefined && old.pS !== undefined) merged.pS = old.pS;
      if (merged.sk === undefined && old.sk !== undefined) merged.sk = old.sk;
    }
    if (row.a === old.a) {
      if (merged.pA === undefined && old.pA !== undefined) merged.pA = old.pA;
      if (merged.ak === undefined && old.ak !== undefined) merged.ak = old.ak;
    }
    return merged;
  });
}

export interface RoundMetaForSort {
  i: string; e: string; f: string;
}

export type WsStatus = 'idle' | 'connecting' | 'open' | 'closed' | 'error' | 'blocked';

/** 上游 live.min.js 的比较器,移植 1:1。f=`a`/`m`/`''` 用平均优先,其余用单次。 */
function compareResult(a: LiveResultRow, b: LiveResultRow, format: string): number {
  let r = 0;
  if (format === 'a' || format === 'm') {
    if (a.a > 0 && b.a <= 0) return -1;
    if (b.a > 0 && a.a <= 0) return 1;
    r = a.a - b.a;
  }
  if (r === 0) {
    if (a.b > 0 && b.b <= 0) return -1;
    if (b.b > 0 && a.b <= 0) return 1;
    r = a.b - b.b;
  }
  // 同分按号码升序兜底,跟 upstream 一致
  if (r === 0) r = a.n - b.n;
  return r;
}

interface UseLiveStreamArgs {
  cubingSlug: string | null;
  focusRound: LiveRoundRef | null;
  rounds?: LiveRoundRef[];
  applyPatch: (patch: LivePatch) => void;
}

export interface LiveRoundRef {
  eventId: string;
  roundTypeId: string;
  roundNumber: number;
}
export type LivePatch =
  | { kind: 'result.new'; result: LiveResultRow; roundFormat: string }
  | { kind: 'result.update'; result: LiveResultRow; roundFormat: string }
  | { kind: 'result.all'; eventId: string; roundTypeId: string; results: LiveResultRow[] }
  | { kind: 'round.update'; round: { i: string; e: string; s?: number; rn?: number; tt?: number; n?: number; name?: string } }
  | { kind: 'users'; users: Record<string, { number: number; name: string; wcaid: string; region: string }> };

/** SSE invalidates snapshots; polling recovers missed events and disconnected streams. */
export function useLiveStream({ cubingSlug, focusRound, rounds, applyPatch }: UseLiveStreamArgs) {
  const [status, setStatus] = useState<WsStatus>('idle');
  const applyRef = useRef(applyPatch);
  const cooldown = useRef<{ slug: string; until: number } | null>(null);
  applyRef.current = applyPatch;
  const focusKey = focusRound ? JSON.stringify(focusRound) : '';
  const roundsKey = JSON.stringify(rounds ?? (focusRound ? [focusRound] : []));

  // Changing the selected round must not tear down the competition subscription.
  const selectRound = useRef<((round: LiveRoundRef | null) => void) | null>(null);
  const focusRef = useRef(focusRound);
  useEffect(() => {
    focusRef.current = focusKey ? JSON.parse(focusKey) : null;
    selectRound.current?.(focusRef.current);
  }, [focusKey]);

  useEffect(() => {
    const allRounds = JSON.parse(roundsKey) as LiveRoundRef[];
    if (!cubingSlug || !allRounds.length) { setStatus('idle'); return; }
    const path = '/v1/cubing-live/' + encodeURIComponent(cubingSlug);
    const dirty = new Set<LiveRoundRef>();
    let stopped = false;
    let pending: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    let stream: EventSource | undefined;
    let failures = 0;
    let connectionFailures = 0;
    let retryAt = cooldown.current?.slug === cubingSlug ? cooldown.current.until : 0;
    let nextFocusAt = 0;
    let flushBy = Infinity;
    let connecting = false;
    let opened = false;
    let recovering = false;
    const visible = () => !stopped && document.visibilityState !== 'hidden';
    const close = () => {
      clearTimeout(timer);
      clearTimeout(reconnect);
      stream?.close();
      stream = undefined;
      pending?.abort();
      pending = undefined;
    };
    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (!visible() || pending) return;
      const now = Date.now();
      const due = Math.min(now + ms, flushBy, focusRef.current ? nextFocusAt : Infinity);
      timer = setTimeout(refresh, Math.max(due, retryAt) - now);
    };
    // Keep the same object for dirty events, a selected round and reconnects.
    const focused = () => {
      const round = focusRef.current;
      return round && (allRounds.find(target => target.eventId === round.eventId && target.roundTypeId === round.roundTypeId) ?? round);
    };
    const refresh = async () => {
      if (!visible() || pending) return;
      if (Date.now() < retryAt) { schedule(0); return; }
      const focus = focused();
      if (focus && (!dirty.size || Date.now() >= nextFocusAt)) dirty.add(focus);
      const targets = [...dirty];
      const selected = focus ? targets.indexOf(focus) : -1;
      if (selected >= 3) targets.unshift(...targets.splice(selected, 1));
      flushBy = Infinity;
      if (!targets.length) return;
      dirty.clear();
      const controller = new AbortController();
      pending = controller;
      const refreshRound = async (target: LiveRoundRef) => {
        try {
          const { eventId, roundTypeId, roundNumber } = target;
          const url = apiUrl(path + '/round/' + encodeURIComponent(eventId) + '/' + roundNumber
            + '?roundTypeId=' + encodeURIComponent(roundTypeId) + '&v=5');
          const snapshot = await readCompetitionJson<Awaited<ReturnType<typeof fetchCubingLiveRound>>>(url, controller.signal);
          if (snapshot.round?.e !== eventId || snapshot.round?.i !== roundTypeId || !Array.isArray(snapshot.results) || !snapshot.users) {
            throw new Error('Invalid live round response');
          }
          if (controller.signal.aborted) return;
          if (target === focused()) nextFocusAt = Date.now() + 15_000;
          applyRef.current({ kind: 'users', users: snapshot.users });
          applyRef.current({ kind: 'round.update', round: snapshot.round });
          applyRef.current({ kind: 'result.all', eventId, roundTypeId, results: snapshot.results });
        } catch (error) {
          if (controller.signal.aborted) return;
          // A visibility change can abort slower siblings before the batch settles.
          // Remember the server's deadline as soon as this response arrives.
          const delay = competitionRetryMs(error, failures);
          if (delay === null) { stopped = true; close(); setStatus('blocked'); return; }
          retryAt = Math.max(retryAt, Date.now() + delay);
          if (isCompetitionThrottle(error)) cooldown.current = { slug: cubingSlug, until: retryAt };
          throw error;
        }
      };
      try {
        for (let offset = 0; offset < targets.length; offset += 3) {
          const batch = await Promise.allSettled(targets.slice(offset, offset + 3).map(refreshRound));
          if (controller.signal.aborted) return;
          // Successful siblings are already displayed. Retry only failed and
          // unstarted reads.
          let failed = false;
          for (const [index, result] of batch.entries()) {
            if (result.status !== 'rejected') continue;
            dirty.add(targets[offset + index]);
            failed = true;
          }
          if (failed) {
            targets.slice(offset + batch.length).forEach(target => dirty.add(target));
            failures++;
            setStatus('error');
            return;
          }
        }
        failures = 0;
        setStatus('open');
      } finally {
        if (pending === controller) {
          pending = undefined;
          schedule(dirty.size ? 500 : 15_000);
        }
      }
    };
    selectRound.current = round => {
      if (!visible()) return;
      clearTimeout(timer);
      nextFocusAt = 0;
      if (!round && !dirty.size) return;
      if (!pending) void refresh();
    };

    const retryConnection = () => {
      stream?.close();
      stream = undefined;
      if (!visible()) return;
      setStatus('connecting');
      clearTimeout(reconnect);
      reconnect = setTimeout(connect, Math.min(120_000, 2000 * 2 ** connectionFailures++));
    };
    const connect = async () => {
      if (connecting || stream || !visible() || typeof EventSource === 'undefined') return;
      if (retryAt > Date.now()) {
        clearTimeout(reconnect);
        reconnect = setTimeout(connect, retryAt - Date.now());
        return;
      }
      connecting = true;
      try { await ensureCompetitionAccess(); }
      catch (error) { if (competitionRetryMs(error, 0) !== null) retryConnection(); return; }
      finally { connecting = false; }
      if (!visible()) return;
      const source = new EventSource(apiUrl(path + '/stream?v=5'), { withCredentials: true });
      stream = source;
      const invalidate = (event: Event) => {
        if (source !== stream || !visible()) return;
        let target: LiveRoundRef | undefined;
        try {
          const message = JSON.parse((event as MessageEvent).data);
          const round = (message.payload ?? message).round;
          target = allRounds.find(ref => ref.eventId === round?.eventId && ref.roundNumber === round?.roundNumber);
        } catch { /* A generic invalidation falls back to the selected round. */ }
        const changed = target ?? focused();
        if (!changed) return;
        dirty.add(changed);
        // A trailing-only debounce starves live scores when updates never stop.
        flushBy = Math.min(flushBy, Date.now() + 2000);
        schedule(500);
      };
      source.onopen = () => {
        if (source !== stream) return;
        opened = true;
        connectionFailures = 0;
        // The first load already supplied the competition. Only missed events need reconciliation.
        if (recovering) {
          recovering = false;
          allRounds.forEach(round => dirty.add(round));
          schedule(500);
        }
      };
      source.onerror = () => {
        if (source !== stream) return;
        recovering ||= opened;
        retryConnection();
      };
      for (const event of ['round.updated', 'round.rules.updated', 'round.competitor.joined', 'round.competitor.quit',
        'result.updated', 'result.attempt.updated', 'result.checked', 'results.reranked', 'advancement.refreshed']) {
        source.addEventListener(event, invalidate);
      }
      source.onmessage = event => {
        try {
          const type = (JSON.parse(event.data) as { type?: string }).type;
          if (type && /^(round\.|result\.|results\.|advancement\.)/.test(type)) invalidate(event);
        } catch { /* Ignore malformed messages; polling will recover. */ }
      };
    };
    const resume = () => {
      if (!visible()) {
        // There is no event replay. Reconcile changes missed while backgrounded
        // just as on a dropped stream, even on views with no focused round.
        recovering ||= typeof EventSource !== 'undefined';
        flushBy = Infinity;
        close();
        return;
      }
      void connect();
      if (!recovering) void refresh();
      else {
        // Give the reconnect sweep a chance to supply the overdue focused round.
        nextFocusAt = Math.max(Date.now(), retryAt) + 2000;
        schedule(nextFocusAt - Date.now());
      }
    };
    setStatus('connecting');
    resume();
    document.addEventListener('visibilitychange', resume);
    return () => {
      stopped = true;
      selectRound.current = null;
      close();
      document.removeEventListener('visibilitychange', resume);
    };
  }, [cubingSlug, roundsKey]);
  return status;
}
/** 把 LivePatch 应用到 results 数组 (新建 + 重排) — 给 reducer 用。 */
export function applyResultPatch(
  arr: LiveResultRow[],
  patch: Extract<LivePatch, { kind: 'result.new' | 'result.update' }>,
): LiveResultRow[] {
  const [incoming] = mergeLiveRoundRows(arr, [patch.result]);
  const idx = arr.findIndex(r => r.i === incoming.i);
  let next: LiveResultRow[];
  if (idx >= 0) {
    next = arr.slice();
    next[idx] = incoming;
  } else {
    next = arr.concat(incoming);
  }
  next.sort((x, y) => compareResult(x, y, patch.roundFormat));
  return next;
}
