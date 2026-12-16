// Masato Fujiwara's browser engine owns candidate generation, constraints,
// physical times and final ranking. Never feed it CubeRoot's heuristic scores.
import { decodeLocks, holds } from './yubi';
import type { Start } from './search';
import type { Document, Engine, Exact, Hands, Placement, ReconInput, Regrip, Request, Route, Row, Runtime, Segment, Side } from './yubi-types';

export type Query = {
  alg: string; left: Start['L']; right: Start['R']; yc: string; yl: string; yp: number;
  yPath: string; yRecon: string; yEdit: string;
};
export const cleanQuery = { yp: 1, yl: '', yc: '', yPath: '', yRecon: '', yEdit: '' };
const auto = { L: 'auto', R: 'auto' };
export type Edit =
  | { kind: 'pin'; key: string }
  | { kind: 'insert'; hand: Side; hold: string }
  | { kind: 'remove'; rg: Regrip }
  | { kind: 'move'; rg: Regrip; boundary: number }
  | { kind: 'auto' | 'unpin' | 'clear' };
export type Progress = (done: number, total: number) => void;
export function checked<T>(value: T | undefined | null, message = 'empty'): T {
  if (!value) throw new Error(message);
  return value;
}
export async function post<T>(engine: Engine, url: string, data: unknown, signal?: AbortSignal): Promise<T> {
  const response = await engine.api('/api/' + url, { method: 'POST', body: JSON.stringify(data), signal });
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = typeof body?.error === 'string' ? body.error : '';
    const move = /Unsupported model move: ([a-zA-Z][23]?'?)/.exec(message);
    if (move) throw Error('unsupported:' + move[1]);
    if (message.includes('270-degree authored strokes')) throw Error('unsupported3');
    if (message.includes('Invalid notation')) throw Error('input');
    throw Error('empty');
  }
  return response.json();
}
export function normalize(engine: Engine, input: string) {
  if (/[p↑↓｜|·]/.test(input.replace(/\/\/[^\n]*/g, ''))) throw Error('marks'); /* allow-middot: 中起手标记 */
  let tokens: string[];
  try { tokens = engine.lib.expandAndSimplify(input.replace(/\/\/[^\n]*/g, '')); }
  catch { throw Error('input'); }
  if (tokens.length > 100) throw Error('limit');
  if (!tokens.length) throw Error('input');
  return tokens.join(' ');
}
function enrich(engine: Engine, route: Route) {
  const result = engine.lib.enrich(engine.lib.validateRoute(route), engine.rows);
  // Fixed replay omits the search-only lane index. Link strokes by their
  // stable event ID, even when another finger starts moving at the same time.
  const indices = new Map(result.moves.map(m => [m.id, m.i]));
  for (const events of Object.values(result.lanes)) for (const e of events)
    if (e.event_id && indices.has(e.event_id)) e.moveIndex = indices.get(e.event_id);
  return result;
}
async function find(engine: Engine, request: Request, signal?: AbortSignal) {
  const { routes } = await post<{ routes: Route[] }>(engine, 'search', request, signal);
  const available = engine.lib.filterRoutes(routes, request.constraints);
  checked(available.length);
  return available.map(r => enrich(engine, r));
}
export function single(routes: Route[], rank: number, request: Request, source: Document['source']): Document {
  routes = routes.map((r, index) => ({ ...r, rank: index + 1 }));
  const route = checked(routes[rank] ?? routes[0]);
  if (source === 'record') request = { ...request, start_holds: route.initial_holds };
  return { parts: [{ route, routes, request, alg: route.alg, comment: '' }], source, route };
}
export function section(doc: Document, index: number) {
  const n = Math.max(0, doc.route.segments?.findIndex(s => index >= s.move_start && index < s.move_start + s.move_count) ?? 0);
  const part = doc.parts[n] ?? doc.parts[0];
  const offset = doc.parts.length > 1 ? doc.route.segments?.[n]?.move_start ?? 0 : 0;
  return { n, part, offset, local: index - offset };
}
export function options(engine: Engine, route: Route, index: number) {
  const turn = route.moves[index];
  const wrists: Partial<Hands> = { ...route.initial_wrist_poses };
  for (const key of route.path.slice(0, turn.path_index)) {
    const step = engine.rows.find(row => row.engine_key === key);
    if (step?.execution === 'hold_only') { delete wrists.L; delete wrists.R; }
    else Object.assign(wrists, step?.end_wrists);
  }
  return engine.rows.filter(r => r.move === turn.row.move && (!turn.input_move?.includes('3') || r.authored_move === turn.input_move)
    && (r.hold_before === '*' || (r.hand !== 'BOTH' && r.hold_before === turn.holds_before[r.hand]))
    && (!r.required_wrist_pose || (r.hand !== 'BOTH' && wrists[r.hand] === r.required_wrist_pose))
    && Object.entries(r.required_holds ?? {}).every(([side, value]) => turn.holds_before[side as Side] === value));
}

async function replay(engine: Engine, exact: Exact, initial_state?: object, signal?: AbortSignal) {
  const { alg, path, initial_holds } = exact;
  const raw = await post<Route>(engine, 'refresh-schedule', { alg, path, initial_holds, initial_state }, signal);
  checked(JSON.stringify(raw.path) === JSON.stringify(path) && raw.initial_holds.L === initial_holds.L && raw.initial_holds.R === initial_holds.R);
  return enrich(engine, engine.lib.replayAliases(raw, 'replay-' + path.join('.')));
}
// The atlas is indexed by legal placement, not just the move or action ID.
// Use an exact path so a search can never silently substitute a different finger.
export type AtlasExample = { exact: Exact; code: string; prep?: Row };
export function atlasExamples(lib: Runtime, catalog: Row[], placements: Placement[]) {
  const table = lib.shareTable(catalog);
  const actions = new Map(catalog.map(r => [r.engine_key, r]));
  const examples = new Map<string, AtlasExample>();
  for (const item of placements) {
    const pose = actions.get(item.key)?.required_wrist_pose;
    const { hand } = item;
    // Four middle-slice actions need a slide to establish the entry wrist pose.
    const prep = hand !== 'BOTH' && pose ? catalog.find(r => !r.required_wrist_pose &&
      r.hand === hand && r.hold_after === item.hold_before && r.end_wrists?.[hand] === pose) : undefined;
    // A schedule cannot contain only a regrip. Demonstrate it before an
    // ordinary U by the other hand and disclose that move in the link.
    const regrip = item.move === 'REGRIP';
    const follow = regrip ? placements.find(r => r.move === 'U' && r.hand !== 'BOTH' &&
      r.hand !== hand && r.hold_before === item.holds_after[r.hand]) : undefined;
    if ((pose && !prep) || (regrip && !follow)) continue;
    const exact = {
      alg: (prep ? prep.move + ' ' : '') + (follow?.move ?? item.move),
      initial_holds: item.holds_before, start_holds: item.holds_before,
      path: [...(prep ? [prep.engine_key] : []), item.key, ...(follow ? [follow.key] : [])],
    };
    examples.set(item.key, { exact, prep, code: lib.encodeShareCode(exact, table) });
  }
  return examples;
}

export function encode(engine: Engine, route: Route, start?: Hands) {
  return engine.lib.encodeShareCode({ ...route, start_holds: start ?? route.initial_holds }, engine.table);
}
export function snapshot(engine: Engine, doc: Document): Partial<Pick<Query, 'yPath' | 'yc' | 'yRecon'>> {
  if (doc.source === 'recon') {
    return { yRecon: JSON.stringify({ ...doc.draft, paths: doc.parts.map(p => encode(engine, p.route, p.request.start_holds)) }) };
  }
  const recorded = doc.source === 'record';
  return { yPath: encode(engine, doc.route, recorded ? doc.route.initial_holds : doc.parts[0].request.start_holds),
    ...(recorded ? { yc: doc.route.massanId } : {}) };
}
export function readDraft(json: string): ReconInput & { paths?: string[] } {
  const data = JSON.parse(json);
  if (!data || !['solution', 'scramble', 'time'].every(k => typeof data[k] === 'string')
    || data.paths && (!Array.isArray(data.paths) || data.paths.some((p: unknown) => typeof p !== 'string'))) throw Error('input');
  return data;
}
function join(engine: Engine, parts: Segment[], draft: ReconInput, scramble: string[], seconds?: number): Document {
  const combined = engine.lib.combineSegments(parts, scramble);
  // The scheduler's i is local to each segment. Do not shift timing, IDs
  // or pose bindings. Attach a separate global index for lane clicks.
  const indices = new Map<string, number>();
  parts.forEach((part, i) => {
    const offset = combined.segments![i].move_start;
    for (const events of Object.values(part.route.lanes)) {
      for (const event of events) {
        const i = event.moveIndex ?? event.i;
        if (event.id && i != null && !indices.has(event.id)) indices.set(event.id, offset + i);
      }
    }
  });
  for (const lane of Object.values(combined.lanes))
    for (const event of lane) if (event.id) event.moveIndex = indices.get(event.id);
  combined.solveSeconds = seconds;
  return { source: 'recon', route: enrich(engine, combined), parts, draft, scramble, seconds };
}
export async function reconstruct(engine: Engine, draft: ReconInput & { paths?: string[] }, start: Hands, progress: Progress, signal?: AbortSignal) {
  const scramble = engine.lib.parseScramble(draft.scramble);
  const seconds = engine.lib.parseTime(draft.time) ?? undefined;
  const lines = engine.lib.parseSolution(draft.solution);
  checked(!seconds || Number.isFinite(seconds), 'input');
  checked(lines.length && (!draft.paths || draft.paths.length === lines.length), 'input');
  if (lines.some(line => line.alg.split(' ').length > 100) || lines.reduce((n, line) => n + line.alg.split(' ').length, 0) > 500) throw Error('reconLimit');
  const parts: Segment[] = [];
  for (const [i, line] of lines.entries()) {
    progress(i, lines.length);
    const request = { alg: line.alg, constraints: [], initial_state: parts.at(-1)?.route.end_state, start_holds: i ? auto : start };
    const code = draft.paths?.[i];
    const exact = code && engine.lib.decodeShareCode(code, engine.table);
    if (exact) {
      checked(exact.alg === line.alg);
      if (!i) request.start_holds = exact.start_holds ?? exact.initial_holds;
    }
    const routes = exact ? [await replay(engine, exact, request.initial_state, signal)] : await find(engine, request, signal);
    parts.push({ ...line, request, routes, route: routes[0] });
  }
  return join(engine, parts, draft, scramble, seconds);
}
function samePath(a: Exact, b: Exact) {
  return a.alg === b.alg && a.initial_holds.L === b.initial_holds.L && a.initial_holds.R === b.initial_holds.R
    && a.path.length === b.path.length && a.path.every((key, i) => key === b.path[i]);
}
export async function openDocument(engine: Engine, query: Query, progress: Progress, signal?: AbortSignal, incoming?: object) {
  const { alg, yl, yc, yp, left, right, yPath, yRecon, yEdit } = query;
  const { lib, api, table } = engine;
  const start_holds = incoming ? auto : { L: holds[left], R: holds[right] };
  if (yRecon) return reconstruct(engine, readDraft(yRecon), start_holds, progress, signal);
  const exact = yPath ? lib.decodeShareCode(yPath, table) : null;
  if (yc) {
    const book = await lib.loadMassan();
    const entry = checked(book.cases[yc]);
    checked(entry.alg === (exact?.alg ?? alg));
    const recorded = await lib.replayMassan(book, yc, api);
    const routes = recorded.map(r => enrich(engine, lib.replayAliases(r, r.id)));
    // Never attribute a user-edited path to the original author.
    const rank = exact ? routes.findIndex(r => samePath(r, exact)) : yp - 1;
    checked(rank >= 0 && routes[rank]);
    return single(routes, rank, { alg: entry.alg, start_holds, constraints: [] }, 'record');
  }
  if (exact) {
    const route = await replay(engine, exact, undefined, signal);
    return single([route], 0, { alg: route.alg, start_holds: exact.start_holds ?? start_holds, constraints: [] }, 'share');
  }
  const normalized = normalize(engine, alg);
  const constraints = Array.from(decodeLocks(yl), ([pos, action_id]) => ({ pos, action_id }));
  const edits = yEdit ? JSON.parse(yEdit) : null;
  const request: Request = { alg: normalized, start_holds, constraints: edits?.constraints ?? constraints,
    prefix: edits?.prefix, initial_state: incoming };
  if (!Array.isArray(request.constraints) || request.constraints.some(p => !Number.isInteger(p.pos) || p.pos < 0 || p.pos >= normalized.split(' ').length)) throw Error('empty');
  const routes = await find(engine, request, signal);
  const doc = single(routes, yp - 1, request, 'search');
  const order: number[] = edits?.order;
  if (Array.isArray(order) && order.length === routes.length && new Set(order).size === routes.length &&
    order.every(i => Number.isInteger(i) && i >= 1 && i <= routes.length))
    doc.parts[0].routes = order.map(i => doc.parts[0].routes[i - 1]);
  return doc;
}

// Work on a new array. Any rejected suffix leaves every previous row intact.
async function rebuild(engine: Engine, doc: Document, parts: Segment[], first: number, signal?: AbortSignal) {
  for (let i = first; i < parts.length; i++) {
    const part = parts[i];
    const request = { ...part.request, initial_state: i ? parts[i - 1].route.end_state : part.request.initial_state };
    const routes = (await find(engine, request, signal)).map((r, i) => ({ ...r, rank: i + 1 }));
    parts[i] = { ...part, request, route: routes[0], routes };
  }
  if (doc.source === 'recon') return join(engine, parts, doc.draft!, doc.scramble!, doc.seconds);
  return { ...doc, route: parts[0].route, parts, source: 'search' as const };
}
export function selectRoute(engine: Engine, doc: Document, n: number, route: Route, signal?: AbortSignal) {
  const parts = doc.parts.slice();
  const { request } = parts[n];
  parts[n] = { ...parts[n], route, request: doc.source === 'record' || doc.source === 'file' ? { ...request, start_holds: route.initial_holds } : request };
  if (doc.source !== 'recon') return Promise.resolve({ ...doc, parts, route });
  return rebuild(engine, doc, parts, n + 1, signal);
}
export function regripBounds(doc: Document, rg: Regrip) {
  const n = rg.segment_index ?? 0;
  const start = doc.route.segments?.[n]?.move_start ?? 0;
  return { start, end: start + doc.parts[n].route.moves.length };
}
export async function editRoute(engine: Engine, doc: Document, index: number, edit: Edit, signal?: AbortSignal) {
  const parts = doc.parts.slice();
  if (edit.kind === 'clear') {
    return rebuild(engine, doc, parts.map(p => ({ ...p, request: { ...p.request, constraints: [], prefix: null } })), 0, signal);
  }
  const regrip = 'rg' in edit ? edit.rg : undefined;
  if (regrip?.initial_setup) throw Error('setup');
  const n = regrip?.segment_index ?? section(doc, index).n;
  const part = checked(parts[n]);
  const { route, request } = part;
  const count = route.moves.length;
  const offset = doc.route.segments?.[n]?.move_start ?? 0;
  const boundary = regrip ? regrip.after_pos + 1 - offset : index - offset;
  const pos = Math.min(count - 1, boundary);
  let pins = request.constraints.slice();
  let prefix: Request['prefix'] = null;
  if (edit.kind === 'move') {
    const { start, end } = regripBounds(doc, edit.rg);
    if (!Number.isInteger(edit.boundary) || edit.boundary < start || edit.boundary > end) throw Error('segment');
    const dest = edit.boundary - offset;
    pins = engine.lib.movedRegripPins(pins, boundary, dest, edit.rg, count);
  } else if (edit.kind === 'unpin') {
    pins = pins.filter(p => p.pos !== pos || !p.action_id);
  } else {
    if (edit.kind !== 'auto') {
      const cut = pos ? route.moves[pos - 1].path_index + 1 : 0;
      prefix = { path: route.path.slice(0, cut), initial_holds: route.initial_holds };
    }
    if (edit.kind === 'pin') {
      pins = pins.filter(p => p.pos !== pos || !p.action_id);
      pins.push({ pos, action_id: edit.key });
      const rg = route.regrips.find(r => r.after_pos === pos - 1 && !r.initial_setup);
      if (rg && !pins.some(p => p.pos === pos && p.regrip_before))
        pins.push({ pos, regrip_before: { hand: rg.hand, to_hold: rg.hold_to } });
    } else {
      pins = pins.filter(p => !(p.pos === boundary && (p.regrip_before || p.no_regrip_before)) &&
        !(p.pos === boundary - 1 && p.regrip_after !== undefined));
      if (edit.kind === 'insert') pins.push({ pos, regrip_before: { hand: edit.hand, to_hold: edit.hold } });
      if (edit.kind === 'remove') {
        if (boundary === count) {
          pins.push({ pos, regrip_after: false });
          if (!pins.some(p => p.pos === pos && p.action_id)) pins.push({ pos, action_id: route.moves[pos].key });
        } else pins.push({ pos, no_regrip_before: true });
      }
    }
  }
  parts[n] = { ...part, request: { ...request, prefix, constraints: pins } };
  const result = await rebuild(engine, doc, parts, n, signal);
  if (prefix) checked(prefix.path.every((key, i) => result.parts[n].route.path[i] === key));
  result.route.moves.forEach((m, i) => {
    const old = doc.route.moves[i];
    if (i !== index && (old?.key !== m.key || old.holds_before.L !== m.holds_before.L || old.holds_before.R !== m.holds_before.R))
      m.changed = true;
  });
  return result;
}

export async function displayRoute(engine: Engine, route: Route, even: boolean, signal?: AbortSignal) {
  const { lib } = engine;
  let physical = route;
  if (!route.recon && !route.massanId && !route.origin && route.provenance !== 'synthetic-preview') {
    const { alg, path, initial_holds } = route;
    try {
      const { display, adjustments } = await post<{ display: Route; adjustments: Route['displayAdjustments'] }>(
        engine, 'display-schedule', { alg, path, initial_holds }, signal);
      physical = enrich(engine, { ...route, ...display, id: route.id, preference_score: route.preference_score,
        end_state: route.end_state, displayAdjustments: adjustments, time_warped: false,
        moves: display.moves.map((move, i) => ({ ...move, input_move: route.moves[i].input_move })) });
    } catch (error) {
      // As in YUBI GUI, a failed visual adjustment cannot invalidate a playable path.
      if (signal?.aborted) throw error;
      physical = { ...route, displayFallback: true };
    }
  }
  const adjusted = await lib.presentX(physical.time_warped ? physical : lib.warpRoute(physical));
  return even ? lib.uniformRoute(adjusted) : adjusted;
}

// On whole-cube rotations the engine supplies a pair of holds instead of
// a single letter. Render both without changing the route used for replay.
export function formatFingerScore(lib: Runtime, route: Route) {
  const pair = ({ L, R }: Hands) => 'L=' + L + ',R=' + R;
  const moves = route.moves.map(m => m.hand === 'BOTH'
    ? { ...m, hold_before: pair(m.holds_before), hold_after: pair(m.holds_after) } : m);
  const score = { ...route, moves };
  return lib.formatScore(score) + '\n\n' + lib.formatScore(score, true);
}

export function savedRoute(engine: Engine, doc: Document) {
  if (!doc.draft) {
    const initial = doc.parts[0].request.initial_state;
    return initial ? { ...doc.route, replay_initial_state: initial } : doc.route;
  }
  return { ...doc.route, reconDraft: doc.draft, reconPaths: doc.parts.map(p => encode(engine, p.route, p.request.start_holds)) };
}

export async function importDocument(engine: Engine, list: Route[], progress: Progress, signal?: AbortSignal) {
  const routes = list.map((source, i) => {
    const r = enrich(engine, { ...source, id: 'file-' + i,
      provenance: source.provenance === 'synthetic-preview' ? source.provenance : 'imported-schedule' });
    checked(r.alg === list[0].alg && r.moves.length === list[0].moves.length);
    // Earlier JSON exports can omit path. Rebuild from legal placements, not
    // just the action ID, which can have multiple starting holds.
    const actions = [...r.moves, ...r.regrips.filter(rg => !rg.initial_setup)];
    if (!r.path?.length) {
      const indexed = actions.every(m => Number.isInteger(m.path_index));
      r.path = actions.sort((a, b) => indexed ? a.path_index - b.path_index : a.start - b.start).map((m, i) => {
        m.path_index = i;
        return m.row.engine_key;
      });
    }
    checked(Array.isArray(r.path) && r.path.length === actions.length && actions.every(m => m.row.engine_key === r.path[m.path_index]));
    const tokens = r.recon || r.massanId ? r.alg.trim().split(/\s+/) : engine.lib.expandAndSimplify(r.alg);
    checked(r.moves.length === tokens.length && r.moves.every((m, j) =>
      engine.lib.actionMatchesToken(m.row, tokens[j]) && m.holds_before && m.holds_after && Array.isArray(m.cube_segments)));
    return engine.lib.restoreRealTimes(r);
  });
  const first = checked(routes[0]);
  if (first.recon && first.segments?.length) {
    const draft = first.reconDraft ?? {
      scramble: first.scramble_setup?.join(' ') ?? '',
      solution: first.segments.map(s => s.alg + (s.comment ? ' // ' + s.comment : '')).join('\n'),
      time: first.solveSeconds ? String(first.solveSeconds) : '',
    };
    const paths = first.reconPaths ?? first.segments.map((s, n) => {
      const m = first.moves[s.move_start];
      const before = first.regrips.filter(r => r.segment_index === n && !r.initial_setup && r.path_index < m.path_index);
      const initial_holds = { ...m.holds_before };
      for (const rg of before.reverse()) initial_holds[rg.hand] = rg.hold_from;
      const segment = s as typeof s & { path_start: number; path_count: number };
      const path = first.path.slice(segment.path_start, segment.path_start + segment.path_count);
      return engine.lib.encodeShareCode({ alg: s.alg, path, initial_holds }, engine.table);
    });
    return reconstruct(engine, { ...draft, paths }, first.initial_holds, progress, signal);
  }
  if (routes.length === 1 && first.massanId) {
    const { massanId: yc } = first;
    const record = await openDocument(engine, { ...cleanQuery, yc, alg: first.alg, left: 'auto', right: 'auto',
      yPath: encode(engine, first) }, progress, signal);
    return record;
  }
  for (const r of routes) delete r.massanId;
  return single(routes, 0, { alg: first.alg, start_holds: first.initial_holds, constraints: [],
    initial_state: first.replay_initial_state }, 'file');
}

// A share code represents one path. Keep sibling candidates and their scores
// private to the importing tab, without making them part of a copied URL.
export function serializeImport(engine: Engine, doc: Document) {
  const { routes, route, request } = doc.parts[0];
  // Keep the prior solve's physical state local. A shared link only contains
  // the selected algorithm, holds and strokes, never the preceding solve.
  const continuation = doc.source === 'search' && request.initial_state ? request : undefined;
  return JSON.stringify({ path: snapshot(engine, doc).yPath, routes, selected: routes.indexOf(route), continuation },
    (key, value) => key === 'row' ? undefined : value);
}

export async function restoreImport(engine: Engine, code: string, json: string, signal?: AbortSignal) {
  const { path, routes, selected, continuation } = JSON.parse(json);
  if (path !== code || !Array.isArray(routes) || !Number.isInteger(selected) || !routes[selected]) return;
  const doc = await importDocument(engine, routes, () => {}, signal);
  if (doc.source !== 'file') return;
  const restored = await selectRoute(engine, doc, 0, doc.parts[0].routes[selected], signal);
  if (continuation?.initial_state && continuation.alg === restored.route.alg && Array.isArray(continuation.constraints)) {
    const parts = restored.parts.map(p => ({ ...p, request: continuation }));
    const search = { ...restored, parts, source: 'search' as const };
    if (snapshot(engine, search).yPath === code) return search;
  } else if (snapshot(engine, restored).yPath === code) return restored;
}
