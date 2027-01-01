import { beforeEach, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { createTimerDatabase, createTimerStoreSettings, decodeTimerSession, timerSessionScramble, type Solve } from '@cuberoot/shared/timer';
import { planTimerImport, previewTimerMigration } from '@cuberoot/shared/timer/import-timer';
import { parseCstimerExport } from '@cuberoot/shared/timer/import-cstimer';
import { TimerRecordStore, chunkedTimerRows, indexedTimerRows, type TimerPatch } from '@cuberoot/timer-ui/timer-storage';

vi.mock('@/lib/douyin-content', () => ({ isDouyinToolSurface: () => false }));
const first: Solve = { event:'333',id:'a',scramble:'R',penalty:'ok',ts:1000,timeMs:10245 };
const legacy = () => ({ version:3 as const, activeSessionId:'s',
  sessions:[{id:'s',name:'Old',createdTs:1}], dataBySession:{s:{'333':[first]}} });
const key = 'cuberoot-timer.v3';
beforeEach(() => {
  vi.resetModules();
  const values = new Map([[key,JSON.stringify(legacy())]]);
  vi.stubGlobal('localStorage',{getItem:(k:string) => values.get(k) ?? null, setItem:(k:string,v:string)=> values.set(k,v)});
  vi.stubGlobal('window',new EventTarget());
  vi.stubGlobal('indexedDB',new IDBFactory());
});

it('keeps the active drills and pending writes through development hot reloads', async () => {
  vi.stubEnv('NODE_ENV', 'development');
  try {
    const db = await import('@/app/[lang]/timer/_lib/storage/db');
    await db.openTimerDatabase();
    const solve = { ...first, id: '2g', event: '2gll' as const };
    db.saveAll({ ...db.loadAll(), '2gll': [solve] });
    vi.resetModules();
    const refreshed = await import('@/app/[lang]/timer/_lib/storage/db');
    expect(refreshed.loadAll()['2gll']).toEqual([solve]);
    refreshed.saveAll({ ...refreshed.loadAll(), lse: [{ ...first, id: 'six', event: 'lse' }] });
    await refreshed.flushTimerWrites();
    vi.stubGlobal('window', new EventTarget());
    vi.resetModules();
    const reopened = await import('@/app/[lang]/timer/_lib/storage/db');
    await reopened.openTimerDatabase();
    expect(reopened.loadAll()['2gll']).toEqual([solve]);
    expect(reopened.loadAll().lse).toHaveLength(1);
  } finally {
    vi.unstubAllEnvs();
  }
});

it('migrates without touching the previous DB, persists changes, restores across reloads', async () => {
  const db = await import('@/app/[lang]/timer/_lib/storage/db');
  await db.openTimerDatabase();
  expect(db.loadAll()['333']).toEqual([first]);
  db.saveAll({'333':[first,{...first,id:'b'}]});
  await db.flushTimerWrites();
  await db.migrateSessions([{name:'Import',event:'333',solves:[first]}],()=>true);
  expect(db.listSessions()).toHaveLength(2);
  vi.resetModules();
  const next = await import('@/app/[lang]/timer/_lib/storage/db');
  await next.openTimerDatabase();
  expect(next.listSessions()).toHaveLength(2);
  expect(next.canUndoTimerImport()).toBe(true);
  expect(next.timerUndoAction()).toBe('import');
  await next.undoTimerImport();
  expect(next.timerUndoAction()).toBeNull();
  expect(next.listSessions()).toHaveLength(1);
  expect(next.loadAll()['333']).toHaveLength(2);
  expect(localStorage.getItem(key)).toEqual(JSON.stringify(legacy()));
});

it('replaces the import undo point with the pre-restore snapshot, including after reload', async () => {
  const db = await import('@/app/[lang]/timer/_lib/storage/db');
  await db.openTimerDatabase();
  await db.migrateSessions([{name:'Import',event:'333',solves:[first]}],()=>true);
  expect(await db.restoreTimerJson(JSON.stringify(legacy()), () => true)).toBe(true);
  vi.resetModules();
  const reopened = await import('@/app/[lang]/timer/_lib/storage/db');
  await reopened.openTimerDatabase();
  expect(reopened.timerUndoAction()).toBe('restore');
  await reopened.undoTimerImport();
  expect(reopened.listSessions()).toHaveLength(2);
  expect(reopened.timerUndoAction()).toBeNull();
});

it('refuses to overwrite a damaged migration source',async () => {
  localStorage.setItem(key,'{broken');
  const db = await import('@/app/[lang]/timer/_lib/storage/db');
  await expect(db.openTimerDatabase()).rejects.toThrow();
  expect(localStorage.getItem(key)).toBe('{broken');
});

it('writes only one new row and the header, rejects stale writers, and reassembles large native values',async () => {
  const backend = indexedTimerRows('test');
  const patches: TimerPatch[] = [];
  const writer = new TimerRecordStore(chunkedTimerRows({read:backend.read,commit:async patch => {
    patches.push(patch); await backend.commit(patch);
  }}));
  const database = createTimerDatabase(0,'s','en');
  database.dataBySession.s = {'333':[first]};
  const large = 'x'.repeat(127999) + '🌙' + '中'.repeat(270000);
  await writer.save({database},{ recovery:large });
  const stale = new TimerRecordStore(chunkedTimerRows(backend));
  await stale.load();
  expect(stale.get('recovery')).toBe(large);
  database.dataBySession.s = {'333':[first,{...first,id:'b'}]};
  await writer.save({database});
  expect(patches[1].put).toHaveLength(2);
  await expect(stale.save({database})).rejects.toThrow();
  const after = await new TimerRecordStore(chunkedTimerRows(backend)).load();
  expect(after?.database).toEqual(database);
});

it('rejects an orphaned backup or duplicate records instead of treating damaged data as a new store', async () => {
  const commit = vi.fn();
  const orphan = chunkedTimerRows({ read: async () => [['@0:recovery', 'fragment']], commit });
  await expect(new TimerRecordStore(orphan).load()).rejects.toThrow('Missing timer row');
  const duplicate = chunkedTimerRows({ read: async () => [['revision', 'a'], ['revision', 'b']], commit });
  await expect(new TimerRecordStore(duplicate).load()).rejects.toThrow('Duplicate timer row');
  expect(commit).not.toHaveBeenCalled();
});

it('deduplicates by full result including metadata and keeps separate identical attempts',() => {
  const source = parseCstimerExport(JSON.stringify({ session1:[[[0,10245],'R','',1],[[0,10245],'R','',1],[[0,10245],'R','different',1]] }));
  const preview = previewTimerMigration(planTimerImport(source,{'1':'333'}),legacy());
  expect(preview.duplicates).toBe(1);
  expect(preview.added).toBe(2);
  expect(preview.sessions[0].solves[1].comment).toBe('different');
});

it('merges sync retries once by id, retaining local changes and chronological order', async () => {
  const { mergeTimerEntries } = await import('@cuberoot/timer-ui');
  const db = legacy();
  const session = db.sessions[0];
  const page = [
    { session, solve: { ...first, comment: 'stale' } },
    { session, solve: { ...first, id: 'prior', ts: 50 } },
    { session: { ...session, id: 'new' }, solve: { ...first, id: 'later' } },
  ];
  const next = mergeTimerEntries(db, page);
  expect(next.dataBySession.s['333']).toEqual([page[1].solve, first]);
  expect(next.dataBySession.new['333']).toEqual([page[2].solve]);
  expect(mergeTimerEntries(next, page)).toBe(next);
  expect(db).toEqual(legacy());
});

it('does not block later sync after cancelling an import', async () => {
  const db = await import('@/app/[lang]/timer/_lib/storage/db');
  await db.openTimerDatabase();
  let allowed = true;
  const pending = db.replaceTimerData(createTimerDatabase(0,'other','en'), () => allowed);
  allowed = false;
  await expect(pending).rejects.toThrow();
  await db.flushTimerWrites();
  expect(db.loadAll()['333']).toEqual([first]);
  expect(db.canUndoTimerImport()).toBe(false);
});

it('discards the undo point when a solve arrives just after the import commits', async () => {
  const db = await import('@/app/[lang]/timer/_lib/storage/db');
  const { TimerRecordStore } = await import('@cuberoot/timer-ui/timer-storage');
  await db.openTimerDatabase();
  const save = TimerRecordStore.prototype.save;
  const solves = [first, { ...first, id: 'new' }];
  const spy = vi.spyOn(TimerRecordStore.prototype, 'save').mockImplementationOnce(async function (this: TimerRecordStore, ...args) {
    await save.apply(this, args);
    db.saveAll({ '333': solves });
  });
  try {
    await expect(db.migrateSessions([{ name: 'Late', event: '333', solves: [first] }], () => true)).rejects.toThrow('Concurrent timer edit');
    await expect(db.undoTimerImport()).rejects.toThrow('No recovery');
    await db.flushTimerWrites();
    expect(db.canUndoTimerImport()).toBe(false);
    vi.resetModules();
    const reopened = await import('@/app/[lang]/timer/_lib/storage/db');
    await reopened.openTimerDatabase();
    expect(reopened.canUndoTimerImport()).toBe(false);
    expect(reopened.loadAll()['333']).toEqual(solves);
    expect(reopened.listSessions()).toHaveLength(1);
  } finally {
    spy.mockRestore();
  }
});

it('does not invalidate another tab when decoding a session reorders event and scrambleSettings', async () => {
  const rows = indexedTimerRows('session-order');
  const database = createTimerDatabase(1, 's');
  const scrambleSettings = timerSessionScramble(createTimerStoreSettings(), 'random');
  const session = { ...database.sessions[0], event: 'f2l' as const, scrambleSettings };
  database.sessions = [session];
  database.dataBySession.s = { '333': [first] };
  const writer = new TimerRecordStore(rows);
  await writer.save({ database });
  const revision = writer.get('revision')!;
  const reopened = new TimerRecordStore(rows);
  await reopened.load();
  await reopened.save({ database: { ...database, sessions: [decodeTimerSession(session)!] } });
  expect(reopened.get('revision')).toBe(revision);

  // An older tab can still write the reordered header. The pending change
  // must survive that conflict without ignoring changes to individual solves.
  const header = JSON.parse(writer.get('header')!);
  header.envelope.database.sessions = [decodeTimerSession(session)];
  await rows.commit({ expected: revision, revision: 'legacy', put: [['header', JSON.stringify(header)]], remove: [] });
  const next = { ...database, sessions: [{ ...session, event: 'zbll' as const,
    scrambleSettings: { ...scrambleSettings, scrambleSource: 'manual' as const } }] };
  await writer.save({ database: next });
  expect((await new TimerRecordStore(rows).load())?.database).toEqual(next);

  const other = new TimerRecordStore(rows);
  await other.load();
  await other.save({ database: { ...next, dataBySession: { s: { '333': [{ ...first, comment: 'new' }] } } } });
  await expect(writer.save({ database })).rejects.toThrow('Concurrent timer edit');
});

it('keeps the write error when a stale tab reverts a conflicting edit to its cached value', async () => {
  const db = await import('@/app/[lang]/timer/_lib/storage/db');
  await db.openTimerDatabase();
  const { webTimerDatabaseName } = await import('@cuberoot/timer-ui/timer-storage');
  const other = new TimerRecordStore(indexedTimerRows(webTimerDatabaseName));
  await other.load();
  await other.save({ database: createTimerDatabase(1, 'other', 'en') });
  for (const comment of ['edit', undefined]) {
    db.saveAll({ '333': [{ ...first, comment }] });
    await expect(db.flushTimerWrites()).rejects.toThrow();
    expect(db.timerWriteFailed()).toBe(true);
  }
});
