import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFileSync, readdirSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import { atlasExamples, cleanQuery, displayRoute, editRoute, formatFingerScore, importDocument, normalize, openDocument, options, reconstruct, restoreImport, savedRoute, selectRoute, serializeImport, snapshot, type Query } from '@/app/[lang]/sim/fingertricks/yubi-engine';
import { roleOf } from '@/app/[lang]/sim/fingertricks/yubi-labels';
import type { Api, Atlas, Case, Engine, Runtime } from '@/app/[lang]/sim/fingertricks/yubi-types';

// Exercise the actual published WASM and weights. The shim only replaces
// Worker transport, which is unavailable in Vitest's Node environment.
const path = (file: string) => new URL('../public/yubi-gui/' + file, import.meta.url);
const requirePublic = createRequire(import.meta.url);
const load = (file: string) => requirePublic(fileURLToPath(path(file)));
let e: Engine;
const query: Query = { ...cleanQuery, alg: "R U R' U' F R U R' U' F'", left: 'auto', right: 'auto' };
// These edits need the right thumb to start on F and move to U, regardless of the model's ranking.
const wristFromF = { ...query, yl: '0-R__R_R_WRIST_CW__FROM_F' };
const noop = () => {};
beforeAll(async () => {
  const dist = 'engine/releases/' + readdirSync(path('engine/releases/'))[0] + '/dist/';
  const { default: init, Engine } = load(dist + 'yubi_engine.js');
  await init({ module_or_path: readFileSync(path(dist + 'yubi_engine_bg.wasm')) });
  const { applyCfop, CFOP_SHA } = load('engine/preference.js');
  const bundle = JSON.parse(readFileSync(path(dist + 'bundle.json'), 'utf8'));
  const model = readFileSync(path('engine/models/cfop-' + CFOP_SHA + '.bin'));
  const wasm = new Engine(JSON.stringify(applyCfop(bundle, model.buffer)));
  const book = JSON.parse(readFileSync(path('engine/massan.json'), 'utf8'));
  const presentation = JSON.parse(readFileSync(path('product/dist/x_presentation.json'), 'utf8'));
  const lib: Runtime = {
    ...load('core.js'), ...load('workbench.js'), ...load('massan.js'),
    loadMassan: async () => book,
    presentX: async route => load('assets/x_presentation.js').addXPresentation(route, presentation),
  };
  const rows = bundle.catalog_response.rows;
  const api = (async (url: string, init?: RequestInit) => {
    const method = url.slice(5).replaceAll('-', '_') + (init ? '' : '_json');
    try { return new Response(wasm[method](init?.body)); }
    catch (error) { return new Response(JSON.stringify({ error: String(error) }), { status: 400 }); }
  }) as Api;
  e = { lib, api, rows, table: lib.shareTable(rows) };
});

it('distinguishes the same R from F and preserves the exact path on replay', async () => {
  const doc = await openDocument(e, wristFromF, noop);
  const choices = options(e, doc.route, 0);
  expect(choices.map(r => r.action_id)).toContain('R_R_WRIST_CW');
  const ring = choices.find(r => r.action_id === 'R_R_RING_PULL_CW')!;
  const changed = await editRoute(e, doc, 0, { kind: 'pin', key: ring.engine_key });
  expect(changed.route.moves[0].holds_after.R).toBe('F');
  const restored = await openDocument(e, { ...query, ...snapshot(e, changed) }, noop);
  expect(restored.route.path).toEqual(changed.route.path);
  expect(restored.route.initial_holds).toEqual(changed.route.initial_holds);
  const legacy = structuredClone(changed.route);
  Reflect.deleteProperty(legacy, 'path');
  expect((await importDocument(e, [legacy], noop)).route.path).toEqual(changed.route.path);
  for (const even of [true, false]) {
    const view = await displayRoute(e, changed.route, even);
    expect(view.id).toBe(changed.route.id);
    expect(view.preference_score).toBe(changed.route.preference_score);
    expect(view.displayAdjustments?.[view.moves[0].path_index]?.multiplier).toBeGreaterThan(0);
    expect(view.moves.length).toBe(10);
    expect(view.lanes['R.ring'].some(l => l.role === 'driving')).toBe(true);
  }
  const offline = { ...e, api: Object.assign(async () => new Response(null, { status: 503 }), { dispose() {} }) };
  const fallback = await displayRoute(offline, changed.route, false);
  expect(fallback.displayFallback).toBe(true);
  expect(fallback.path).toEqual(changed.route.path);
});

it('restores a reordered file only when the selected candidate matches the URL', async () => {
  const found = await openDocument(e, query, noop);
  const routes = [...found.parts[0].routes].reverse();
  const doc = await importDocument(e, routes, noop);
  const next = doc.parts[0].routes.find(r => r.initial_holds.R !== doc.route.initial_holds.R)!;
  const selected = await selectRoute(e, doc, 0, next);
  expect(selected.parts[0].request.start_holds).toEqual(next.initial_holds);
  const cache = serializeImport(e, selected);
  const code = snapshot(e, selected).yPath!;
  const restored = await restoreImport(e, code, cache);
  expect(restored?.route.path).toEqual(next.path);
  expect(restored?.parts[0].routes.map(r => r.path)).toEqual(routes.map(r => r.path));
  expect(await restoreImport(e, snapshot(e, doc).yPath!, cache)).toBeUndefined();
  expect(await restoreImport(e, code, JSON.stringify({ ...JSON.parse(cache), selected: 0 }))).toBeUndefined();
  await expect(openDocument(e, { ...query, alg: 'd2' }, noop)).rejects.toThrow('unsupported:d2');
});

it('keeps the previous final grip and physical clock on repeat, reload and subsequent edits', async () => {
  const repeat = { ...query, alg: 'R' };
  const first = await openDocument(e, repeat, noop);
  const incoming = e.lib.continuationState(first.route)!;
  const next = await openDocument(e, repeat, noop, undefined, incoming);
  expect(next.route.origin).toBeGreaterThan(0);
  expect(next.route.initial_holds).toEqual(first.route.moves.at(-1)!.holds_after);
  const code = snapshot(e, next).yPath!;
  const restored = (await restoreImport(e, code, serializeImport(e, next)))!;
  expect(restored.parts[0].request.initial_state).toEqual(incoming);
  expect(restored.route.path).toEqual(next.route.path);
  const opened = await importDocument(e, [savedRoute(e, next)], noop);
  expect(opened.parts[0].request.initial_state).toEqual(incoming);
  const changed = await editRoute(e, opened, 0, { kind: 'pin', key: opened.route.moves[0].key });
  expect(changed.route.origin).toBe(next.route.origin);
  expect(changed.route.path).toEqual(next.route.path);
  const link = await openDocument(e, { ...repeat, yPath: code }, noop);
  expect(link.route.path).toEqual(next.route.path);
  expect(link.parts[0].request.initial_state).toBeUndefined();
});

it('inserts a real regrip before step 3, preserves the prefix and rolls back a conflict', async () => {
  const doc = await openDocument(e, wristFromF, noop);
  const previous = [...doc.route.path];
  const changed = await editRoute(e, doc, 2, { kind: 'insert', hand: 'R', hold: 'F' });
  expect(changed.route.path.slice(0, 2)).toEqual(previous.slice(0, 2));
  const rg = changed.route.regrips.find(r => r.hand === 'R' && r.after_pos === 1 && r.hold_to === 'F')!;
  expect(rg).toBeTruthy();
  const moved = await editRoute(e, changed, 3, { kind: 'move', rg, boundary: 3 });
  // U' with the left hand may already be in flight. Match the path boundary,
  // not the on-screen column (which includes setup and overlapping turns).
  // The new plan may also return to F earlier. Check both coordinates on the same regrip.
  expect(moved.route.regrips.filter(r => !r.initial_setup)).toContainEqual(expect.objectContaining({
    hand: 'R', hold_to: 'F', after_pos: 2, path_index: moved.route.moves[2].path_index + 1,
  }));
  await expect(editRoute(e, changed, 3, { kind: 'move', rg, boundary: -1 })).rejects.toThrow('segment');
  const reverted = await editRoute(e, changed, 2, { kind: 'remove', rg });
  expect(reverted.route.regrips.some(r => r.after_pos === 1)).toBe(false);
  await expect(editRoute(e, doc, 2, { kind: 'pin', key: 'INVALID' })).rejects.toThrow();
  expect(doc.route.path).toEqual(previous);
});

it('reopens a timed reconstruction without re-ranking its segments', async () => {
  const draft = { solution: "R U // start\nR' U' # finish", time: '1:02.34', scramble: "U R U' R'" };
  const doc = await reconstruct(e, draft, { L: 'auto', R: 'auto' }, noop);
  expect(doc.parts[1].request.initial_state).toEqual(doc.parts[0].route.end_state);
  expect(doc.seconds).toBe(62.34);
  const restored = await openDocument(e, { ...query, ...snapshot(e, doc) }, noop);
  expect(restored.route.path).toEqual(doc.route.path);
  expect(restored.route.scramble_setup).toEqual(doc.scramble);
  expect(restored.parts[1].comment).toBe('finish');
  // Original YUBI exports do not carry CubeRoot's draft or per-section codes.
  expect((await importDocument(e, [doc.route], noop)).route.path).toEqual(doc.route.path);
  const imported = await importDocument(e, [savedRoute(e, doc)], noop);
  expect(imported.seconds).toBe(62.34);
  expect(imported.route.path).toEqual(doc.route.path);
  expect(imported.route.lanes['L.index'].some(event => event.moveIndex === 3)).toBe(true);
  const changed = await editRoute(e, doc, 0, { kind: 'pin', key: 'R__R_R_RING_PULL_CW__FROM_F' });
  expect(changed.parts[1].request.initial_state).toEqual(changed.parts[0].route.end_state);
  expect(changed.parts[1].request.initial_state).not.toEqual(doc.parts[1].request.initial_state);
});

it('exports both hands in scores for rotations without altering playback data', async () => {
  const { route } = await openDocument(e, { ...query, alg: "x R y U z F" }, noop);
  const original = JSON.stringify(route.moves);
  const score = formatFingerScore(e.lib, route);
  expect(score).not.toContain('[object Object]');
  expect(score.split('\n\n')).toHaveLength(2);
  expect(score).toMatch(/L=\w+,R=\w+/);
  expect(JSON.stringify(route.moves)).toBe(original);
});

it('keeps the full atlas and all legal U/F color pairs', async () => {
  const { rows, count }: Atlas = await (await e.api('/api/action-lanes')).json();
  expect(count).toBe(286);
  expect(new Set(rows.map(r => r.key))).toEqual(new Set(e.rows.map(r => r.engine_key)));
  expect(new Set(rows.map(r => r.action_id)).size).toBe(206);
  expect(e.lib.filterActions(rows, { hand: '', move: 'REGRIP', hold: '', query: '' })).toHaveLength(40);
  const demos = atlasExamples(e.lib, e.rows, rows);
  expect(demos.size).toBe(count);
  expect([...demos.values()].filter(d => d.prep)).toHaveLength(4);
  for (const row of rows) {
    const { code, exact } = demos.get(row.key)!;
    const { route, parts } = await openDocument(e, { ...query, alg: exact.alg, yPath: code }, noop);
    expect(parts[0].request.start_holds, row.key).toEqual(row.holds_before);
    expect(route.path, row.key).toEqual(exact.path);
    const action = row.move === 'REGRIP' ? route.regrips.find(rg => !rg.initial_setup && rg.path_index === 0) : route.moves.at(-1);
    expect(action?.row.engine_key, row.key).toBe(row.key);
  }
  const events = rows.flatMap(r => Object.values(r.lanes).flat());
  for (const role of ['anchor', 'wrist_motion']) {
    const nonExclusive = events.filter(ev => ev.role === role && ev.exclusive === false && ev.kind === 'stroke');
    expect(nonExclusive.length).toBeGreaterThan(0);
    expect(nonExclusive.every(ev => roleOf(ev) === role)).toBe(true);
  }
  const layouts = new Set();
  for (const up of ['yellow', 'white', 'orange', 'red', 'blue', 'green']) {
    const fronts = e.lib.validFronts(up);
    expect(fronts).toHaveLength(4);
    for (const front of fronts) {
      const scheme = e.lib.schemeFor(up, front)!;
      expect(scheme.U).toBe(up);
      expect(scheme.F).toBe(front);
      expect(new Set(Object.values(scheme)).size).toBe(6);
      layouts.add(JSON.stringify(scheme));
    }
  }
  expect(layouts.size).toBe(24);
});

it('keeps wide, repeated and nested notation and rejects invalid or oversized searches', () => {
  expect(normalize(e, "Rw2' [R,U] (F B)2")).toBe("r2' R U R' U' F2 B2");
  expect(normalize(e, "[R: [F,U]]")).toBe("R F U F' U' R'");
  expect(() => normalize(e, "R R'")).toThrow();
  expect(() => normalize(e, "(R U)51")).toThrow('limit');
  expect(() => normalize(e, "R ↑U")).toThrow('marks');
});

// A green upstream suite alone cannot detect a broken CubeRoot adapter.
it('replays all recorded path choices without substituting a model result and round-trips their share codes', async () => {
  const { tasks }: { tasks: Case[] } = await (await e.api('/api/label-tasks')).json();
  const book = await e.lib.loadMassan();
  expect(tasks).toHaveLength(958);
  expect(tasks.filter(row => !book.cases[row.id]).map(r => r.id)).toEqual(['PLL:Y']);
  let paths = 0;
  for (const [yc, entry] of Object.entries(book.cases)) {
    const doc = await openDocument(e, { ...query, yc, alg: entry.alg }, noop);
    expect(doc.parts[0].routes.length, yc).toBe(entry.paths.length);
    for (const route of doc.parts[0].routes) {
      const view = await displayRoute(e, route, true);
      const shared = snapshot(e, { ...doc, route });
      expect(shared.yc).toBe(yc);
      if (entry.paths.length > 1) {
        const restored = await openDocument(e, { ...query, ...shared }, noop);
        expect(restored.route.path, yc).toEqual(route.path);
        expect(restored.parts[0].request.start_holds, yc).toEqual(route.initial_holds);
      }
      const restoredFile = await importDocument(e, [route], noop);
      expect(restoredFile.route.massanId, yc).toBe(yc);
      expect(restoredFile.route.path, yc).toEqual(route.path);
      const exact = e.lib.decodeShareCode(shared.yPath!, e.table);
      expect(exact.alg, yc).toBe(entry.alg);
      expect(exact.path, yc).toEqual(route.path);
      expect(exact.initial_holds, yc).toEqual(route.initial_holds);
      expect(view.moves.length, yc).toBe(entry.alg.split(' ').length);
      expect(view.moves.every(m => m.holds_before && m.holds_after && Number.isFinite(m.end)), yc).toBe(true);
      paths++;
    }
  }
  expect(paths).toBe(963);
}, 30000);
