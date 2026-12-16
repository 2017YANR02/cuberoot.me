import { useEffect, useRef, useState } from 'react';
import { parseAsString, useQueryState } from 'nuqs';
import { persistItem } from '@/lib/safe-storage';
import { useFingerT } from './finger-locale';
import { gripFor, readYubiURL, runtime, yubiLink, type Model } from './yubi';
import { importDocument, cleanQuery, editRoute, openDocument, restoreImport, section, selectRoute, serializeImport, snapshot, type Edit, type Query } from './yubi-engine';
import type { Api, Document, Engine, Route, Row } from './yubi-types';

export type Settings = {
  preference: 'bld' | 'cfop'; recorded: boolean; cubeU: string; cubeF: string;
  style: 'stickered' | 'stickerless' | 'legacy'; compare?: boolean; view: string; even: boolean; diff: boolean; speed: string;
  width: number; height: number; hidden: boolean; collapsed: boolean; zoom: number; list: boolean; recon: boolean;
};
export const defaults: Settings = {
  preference: 'cfop', recorded: false, cubeU: 'yellow', cubeF: 'green',
  style: 'stickered', view: 'right', even: true, diff: true, speed: '1',
  width: 0, height: 0, hidden: false, collapsed: false, zoom: 1, list: false, recon: false,
};
const importKey = 'sim.fingertricks.yubi.import.v1';
const resumeKey = 'sim.fingertricks.yubi.resume.v1';
const layoutKey = 'sim.fingertricks.yubi.layout.v2';
export type Configure = (patch: Partial<Settings>) => void;
export function useYubiSettings() {
  const [value, set] = useState(defaults);
  // Upstream's optional contact comparison uses the previous cube geometry
  // for this visit only. Keep the everyday model in storage.
  const [compare] = useQueryState('cubeCompare', parseAsString);
  const [legacy, setLegacy] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(layoutKey) ?? '{}');
      const changes = Object.entries(defaults).filter(([k, v]) => typeof saved[k] === typeof v)
        .map(([k]) => [k, saved[k]]);
      set({ ...defaults, ...Object.fromEntries(changes) });
    } catch { /* Private browsing or older settings */ }
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) persistItem(layoutKey, JSON.stringify(value));
  }, [ready, value]);
  const configure: Configure = ({ style, ...patch }) => {
    if (style) setLegacy(style === 'legacy');
    set(old => ({ ...old, ...patch, style: style && style !== 'legacy' ? style : old.style }));
  };
  const settings: Settings = compare === null ? value : { ...value, compare: true, style: legacy ? 'legacy' : value.style };
  return { settings, configure };
}

// Keep only the inputs which can change a search. Changing the language,
// resizing, scrubbing and opening the atlas must never launch another job.
function inputKey({ alg, left, right, yc, yl, yp, yPath, yRecon, yEdit }: Query) {
  return JSON.stringify({ alg, left, right, yc, yl, yp, yPath, yRecon, yEdit });
}
// Keep the last YUBI position out of shared links. A plain CubeRoot visit
// must still open its own solver, even after a YUBI practice session.
export function readPractice() {
  try {
    const saved = JSON.parse(localStorage.getItem(resumeKey) ?? 'null');
    if (typeof saved?.url !== 'string' || !Number.isSafeInteger(saved.step) || saved.step < 0) return;
    const query = readYubiURL(new URLSearchParams(saved.url));
    if (query.engine === 'cube') return;
    return { query, step: saved.step as number, caseId: typeof saved.caseId === 'string' ? saved.caseId : undefined };
  } catch { /* Private browsing, full storage or obsolete data. */ }
}
export type Practice = NonNullable<ReturnType<typeof readPractice>>;

function queryFor(engine: Engine, doc: Document) {
  const { request, route, routes } = doc.parts[0];
  const yp = route.rank ?? routes.indexOf(route) + 1;
  if (doc.source === 'record') return { ...cleanQuery, yc: route.massanId, yp };
  if (doc.source === 'file') return { ...cleanQuery, ...snapshot(engine, doc),
    left: gripFor(route.initial_holds.L), right: gripFor(route.initial_holds.R) };
  if (doc.source !== 'search' || request.initial_state) return { ...cleanQuery, ...snapshot(engine, doc) };
  const { prefix, constraints } = request;
  const order = routes.some((r, i) => r.rank !== i + 1) ? routes.map(r => r.rank) : undefined;
  return { ...cleanQuery, yp, yEdit: prefix || constraints.length || order ? JSON.stringify({ prefix, constraints, order }) : '' };
}

export function useYubi(model: Model, query: Query, caseId: string | undefined, update: (patch: Partial<Query>, fresh: boolean) => void) {
  const t = useFingerT();
  const [session, setSession] = useState<Engine & { model: Model }>();
  const engine = session?.model === model ? session : undefined;
  const [attempt, retry] = useState(0);
  const [doc, setDoc] = useState<Document>();
  const [playable, setPlayable] = useState<Route>();
  const liveApi = useRef<Api | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  const [progress, setProgress] = useState('');
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!busy || engine) return;
    const id = window.setTimeout(() => setSlow(true), 20_000);
    return () => window.clearTimeout(id);
  }, [busy, engine, model, attempt]);
  const [target, setTarget] = useState<{ step: number; regrip?: number; time?: number }>({ step: 0 });
  const [active, setActive] = useState(0);
  const [past, setPast] = useState<Document[]>([]);
  const [future, setFuture] = useState<Document[]>([]);
  const current = useRef<AbortController | null>(null);
  const handled = useRef('');
  const key = inputKey(query);
  const autoRank = doc?.source === 'search' && !past.length && !future.length
    && !doc.parts[0].request.initial_state && !query.yEdit && !query.yl && query.yp === 1;
  const progressUpdate = (n: number, count: number) => setProgress(n + ' / ' + count);
  useEffect(() => {
    let closed = false;
    let api: Api | undefined;
    setSession(undefined);
    // A shallow preference change can briefly re-render the previous model.
    // Keep the whole document and undo stack until the search inputs change.
    const keep = model !== 'cube' && doc && !autoRank && handled.current === key;
    if (!keep) {
      setDoc(undefined);
      handled.current = '';
      setPast([]); setFuture([]);
    }
    setIssue('');
    setProgress('');
    if (model === 'cube') { setBusy(false); return; }
    setBusy(true);
    void (async () => {
      const lib = await runtime();
      if (closed) return;
      api = await lib.createEngineFetch({ preference: model });
      if (closed) { api.dispose(); return; }
      const res = await api('/api/catalog');
      if (!res.ok) throw Error();
      const rows: Row[] = (await res.json()).rows;
      if (closed) return;
      liveApi.current = api;
      setSession({ model, lib, api, rows, table: lib.shareTable(rows) });
      if (keep) setBusy(false);
    })().catch(() => { if (!closed) { setIssue('engine'); setBusy(false); } });
    return () => {
      closed = true;
      liveApi.current = undefined;
      current.current?.abort();
      api?.dispose();
    };
  }, [model, attempt]);

  async function run(task: (signal: AbortSignal) => Promise<Document>, apply: (next: Document) => void) {
    current.current?.abort();
    const control = current.current = new AbortController();
    setBusy(true); setProgress(''); setIssue('');
    try {
      const next = await task(control.signal);
      if (control.signal.aborted) return false;
      apply(next);
      setDoc(next);
      return true;
    } catch (error) {
      if (!control.signal.aborted) setIssue(error instanceof Error ? error.message || 'input' : 'input');
      return false;
    } finally {
      if (!control.signal.aborted) { setBusy(false); setProgress(''); }
    }
  }

  useEffect(() => {
    if (!engine || !doc) return;
    try {
      if (doc.source === 'file' || doc.source === 'search' && doc.parts[0].request.initial_state)
        sessionStorage.setItem(importKey, serializeImport(engine, doc));
      // Retain the last imported candidate set while the default example is
      // on screen. restoreImport verifies the exact path before reusing it.
    } catch { /* Storage disabled or full. The URL still selects the exact path. */ }
  }, [engine, doc]);

  useEffect(() => {
    if (!engine || !doc || playable !== doc.route || busy || issue || handled.current !== key) return;
    const url = yubiLink('', { ...JSON.parse(key), engine: model });
    if (!active && url === yubiLink('', { engine: model })) return;
    persistItem(resumeKey, JSON.stringify({ url, step: active, caseId }));
  }, [engine, doc, playable, busy, issue, model, key, active, caseId]);

  function reset(step = 0) {
    setTarget({ step }); setActive(step); setPast([]); setFuture([]);
  }
  useEffect(() => {
    // During effect reactivation (e.g. Fast Refresh), the previous render
    // can still expose a worker which was just disposed. Wait for its successor.
    if (!engine || liveApi.current !== engine.api || handled.current === key) return;
    // A shallow URL change can briefly render the previous Next search
    // parameters. Do not replay them over the just-imported candidate set.
    if (handled.current && inputKey(readYubiURL(new URL(window.location.href))) !== key) return;
    const initial = !handled.current;
    handled.current = key;
    const incoming: Query = JSON.parse(key);
    const last = readPractice();
    const resume = last?.query.engine === model && inputKey(last.query) === key ? last : undefined;
    void run(async signal => {
      if ((initial || resume) && incoming.yPath && !incoming.yc && !incoming.yRecon) {
        try {
          const json = sessionStorage.getItem(importKey);
          const restored = json && await restoreImport(engine, incoming.yPath, json, signal);
          if (restored) return restored;
        } catch { /* A stale import must never prevent replay of a valid link. */ }
      }
      return openDocument(engine, incoming, progressUpdate, signal);
    }, result => {
      reset(Math.min(resume?.step ?? 0, result.route.moves.length - 1));
      if (!incoming.yPath) return;
      const start = result.parts[0].request.start_holds;
      const left = gripFor(start.L), right = gripFor(start.R);
      if (result.route.alg !== incoming.alg || left !== incoming.left || right !== incoming.right)
        applyQuery({ alg: result.route.alg, left, right });
    });
  }, [engine, key]);

  function applyQuery(patch: Partial<Query>, fresh = false) {
    handled.current = inputKey({ ...query, ...patch });
    update(patch, fresh);
  }
  function open(patch: Partial<Query>, carry = false) {
    if (!engine) return Promise.resolve(false);
    const next = { ...query, ...cleanQuery, ...patch };
    return run(async signal => {
      let previous: object | null | undefined;
      if (carry) {
        try { previous = doc && engine.lib.continuationState(doc.route); } catch { throw Error('carry'); }
        if (!previous) throw Error('carry');
      }
      return openDocument(engine, next, progressUpdate, signal, previous ?? undefined);
    }, result => {
      const state = { ...cleanQuery, ...patch };
      if (next.yPath) {
        const grips = result.parts[0].request.start_holds;
        Object.assign(state, { alg: result.route.alg, left: gripFor(grips.L), right: gripFor(grips.R) });
      }
      if (carry) Object.assign(state, { left: 'auto', right: 'auto' }, snapshot(engine, result));
      applyQuery(state, true);
      reset();
    });
  }
  function openFile(routes: Route[]) {
    if (!engine) return Promise.resolve(false);
    return run(signal => importDocument(engine, routes, progressUpdate, signal), result => {
      const start = result.parts[0].request.start_holds;
      applyQuery({ ...cleanQuery, alg: result.route.alg, left: gripFor(start.L), right: gripFor(start.R),
        ...snapshot(engine, result) }, true);
      reset();
    });
  }
  function change(step: number, task: (signal: AbortSignal) => Promise<Document>, regrip?: number) {
    if (!engine || !doc) return;
    return run(task, next => {
      applyQuery(queryFor(engine, next));
      setPast(p => [...p.slice(-49), doc]);
      setFuture([]);
      setTarget({ step, regrip });
    });
  }
  function position(step: number, time: number) {
    const index = Math.max(0, step);
    setTarget({ step: index, time });
    setActive(index);
  }
  function edit(step: number, action: Edit) {
    if (!engine || !doc || busy) return;
    return change(step, signal => editRoute(engine, doc, step, action, signal));
  }
  function choose(route: Route, step: number, regrip?: number) {
    if (!engine || !doc || busy) return;
    const { n, part, offset } = section(doc, active);
    const index = Math.min(doc.route.moves.length - 1, step + offset);
    const rg = regrip === undefined ? undefined : doc.parts.slice(0, n).reduce((s, p) => s + p.route.regrips.length, regrip);
    if (part.route === route) { setTarget({ step: index, regrip: rg }); return; }
    return change(index, signal => selectRoute(engine, doc, n, route, signal), rg);
  }
  function reorder(from: number, to: number) {
    if (!doc || !engine || busy) return;
    const { n, part } = section(doc, active);
    const routes = part.routes.slice();
    if (!routes[from] || !routes[to] || from === to) return;
    routes.splice(to, 0, routes.splice(from, 1)[0]);
    const parts = doc.parts.slice();
    parts[n] = { ...part, routes };
    setPast(p => [...p.slice(-49), doc]);
    setFuture([]);
    const next = { ...doc, parts };
    setDoc(next);
    if (doc.source === 'search') applyQuery(queryFor(engine, next));
  }
  function history(redo: boolean) {
    const stack = redo ? future : past;
    const next = stack.at(-1);
    if (!doc || !engine || !next || busy) return;
    (redo ? setFuture : setPast)(stack.slice(0, -1));
    (redo ? setPast : setFuture)(prev => [...prev, doc]);
    setIssue('');
    setDoc(next);
    applyQuery(queryFor(engine, next));
    setTarget({ step: Math.min(active, next.route.moves.length - 1) });
  }
  const messages: Record<string, string> = {
    engine: t('未能加载 YUBI 引擎。', 'Could not load the YUBI engine.'),
    limit: t('YUBI 最多支持 100 步，请缩短公式或切回 CubeRoot。', 'YUBI supports up to 100 moves. Shorten the algorithm or switch to CubeRoot.'),
    reconLimit: t('复盘最多 500 步，每行最多 100 步。', 'Up to 500 moves, 100 per line.', '復元は合計500手、各行は100手までです。'),
    unsupported3: t("YUBI 仅支持 R 和 L 的 270° 转动。", "YUBI only supports 270° turns for R and L.", "YUBI の270度回転は R と L のみ対応しています。"),
    marks: t('请切回 CubeRoot 播放带推或握姿标记的公式。', 'Switch to CubeRoot for push or grip notation.'),
    carry: t('无法沿用收手，请先重新搜索上一条公式。', 'Search the previous algorithm again before carrying its final grips.',
      '前の手順を再探索してから終了状態を引き継いでください。'),
    segment: t('换手只能在当前段内移动。', 'Move a regrip within its section.', '同じ区間内で動かしてください。'),
    setup: t('起手准备不可移动。', 'Initial setup cannot be moved.', '開始姿勢は移動できません。'),
    empty: t('没有可用方案，请调整起手或解除锁定。', 'No matches. Change starting grips or clear pins.'),
  };
  const move = issue.startsWith('unsupported:') && issue.slice('unsupported:'.length);
  const error = move ? t('YUBI 暂不支持动作 ' + move + '，可切回 CubeRoot。', 'YUBI does not support ' + move + '. Try CubeRoot.', 'YUBI は ' + move + ' に未対応です。CubeRoot に切り替えてください。') : issue && (messages[issue] ?? t('无法读取公式或路径，请检查输入。', 'Check your algorithm or path.', '手順または経路を確認してください。'));
  return {
    engine, doc: engine ? doc : undefined, busy, slow, progress, error, setIssue, retry: () => retry(n => n + 1),
    active, setActive, playable, setPlayable, target, position, autoRank, choose, edit, reorder, open, openFile, undo: past.length ? () => history(false) : undefined,
    redo: future.length ? () => history(true) : undefined,
  };
}
export type Controller = ReturnType<typeof useYubi>;
export type Ready = Controller & { engine: Engine; doc: Document };
