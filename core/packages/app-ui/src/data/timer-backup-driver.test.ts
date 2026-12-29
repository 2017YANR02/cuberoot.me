import { afterEach, expect, it, vi } from 'vitest';
import { IDBFactory, IDBRequest } from 'fake-indexeddb';
import { createTimerStoreData } from '@cuberoot/shared/timer';
import { indexedTimerRows } from '@cuberoot/timer-ui/timer-storage';
import { configureTimerStorage, CorruptTimerStoreError, IndexedDbTimerStoreDriver, TimerRepository } from './timer-repository';
afterEach(() => { configureTimerStorage(undefined); vi.unstubAllGlobals(); });

it('reads each IndexedDB result array once regardless of the number of records', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const rows = indexedTimerRows('read-once');
  const put = Array.from({ length: 64 }, (_, i): [string, string] => [String(i).padStart(2, '0'), String(i)]);
  await rows.commit({ expected: '', revision: 'one', put, remove: [] });
  const reads = vi.spyOn(IDBRequest.prototype, 'result', 'get');
  try {
    expect(await rows.read()).toEqual([...put, ['revision', 'one']]);
    expect(reads.mock.results.filter(result => Array.isArray(result.value))).toHaveLength(2);
  } finally {
    reads.mockRestore();
  }
});

it('reopens durable rows after a failed launch without replacing existing solves', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const backend = indexedTimerRows('launch');
  const read = vi.fn(backend.read);
  const commit = vi.fn(backend.commit);
  configureTimerStorage({ read, commit });
  const original = await new TimerRepository(new IndexedDbTimerStoreDriver()).addSolve({
    event: '333', scramble: 'R', timeMs: 12340, penalty: 'ok',
  });
  const repo = new TimerRepository(new IndexedDbTimerStoreDriver());
  commit.mockClear();
  read.mockRejectedValueOnce(new Error('storage busy'));
  await expect(repo.open()).rejects.toThrow('storage busy');
  // A readable but invalid header is cached by the row decoder. Retry must
  // discard that in-memory snapshot and read the actual database again.
  const rows = await backend.read();
  const header = JSON.parse(new Map(rows).get('header')!);
  header.envelope.schemaVersion = 999;
  read.mockResolvedValueOnce(rows.map(([k, v]) => [k, k === 'header' ? JSON.stringify(header) : v]));
  await expect(repo.open()).rejects.toBeInstanceOf(CorruptTimerStoreError);
  expect((await repo.open()).database).toEqual(original.database);
  expect(commit).not.toHaveBeenCalled();
});

it('reloads a competing write before retrying an append and preserves its target session', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const open = () => new TimerRepository(new IndexedDbTimerStoreDriver());
  const first = open();
  const second = open();
  const input = { event: '333' as const, scramble: 'R', timeMs: 13200, penalty: 'ok' as const };
  const original = (await first.load()).database.activeSessionId;
  await second.load();
  const a = await first.addSolve(input);
  await first.createSession('Other', '222');
  await second.addSolve({ ...input, timeMs: 14600 });
  const { database } = await open().load();
  expect(database.activeSessionId).not.toBe(original);
  expect(database.dataBySession[original]['333']?.map(row => row.timeMs)).toEqual([13200, 14600]);
  await expect(first.deleteSolves(original, '333', [a.database.dataBySession[original]['333']![0].id])).rejects.toThrow();
  expect((await first.load()).database).toEqual(database);
});

it('does not serialize unchanged solve rows on the first edit after reopening', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const data = createTimerStoreData(1, 'group', 'en');
  data.database.dataBySession.group = { '333': Array.from({ length: 100 }, (_, i) => ({
    id: 'record-' + i, event: '333', timeMs: 5000, penalty: 'ok', scramble: 'R', ts: i,
  })) };
  await new IndexedDbTimerStoreDriver().write(data);
  const reopened = new TimerRepository(new IndexedDbTimerStoreDriver());
  await reopened.load();
  const stringify = vi.spyOn(JSON, 'stringify');
  try {
    await reopened.updateSettings({ showCubePreview: false });
    expect(stringify.mock.calls.filter(([row]) => row?.event === '333' && row?.id)).toHaveLength(0);
  } finally {
    stringify.mockRestore();
  }
});

it('shares unchanged history across queued edits and publishes only validated commits', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const backend = indexedTimerRows('edits');
  const commit = vi.fn(backend.commit);
  configureTimerStorage({ read: backend.read, commit });
  const open = () => new TimerRepository(new IndexedDbTimerStoreDriver());
  const repo = open();
  const input = { event: '333' as const, scramble: 'R', timeMs: 13200, penalty: 'ok' as const };
  await repo.addSolve(input);
  const start = await repo.addSolve(input);
  const session = start.database.activeSessionId;
  const original = start.database.dataBySession[session]['333']!;
  const [settings, event, edited] = await Promise.all([
    repo.updateSettings({ showCubePreview: false }),
    repo.selectEvent('222'),
    repo.updateSolve('333', original[1].id, { comment: 'updated' }),
  ]);
  expect(settings.database).toBe(start.database);
  expect(event.database.dataBySession[session]['333']).toBe(original);
  const saved = edited.database.dataBySession[session]['333']!;
  expect(saved[0]).toBe(original[0]);
  expect(original[1].comment).toBeUndefined();
  expect(saved[1].comment).toBe('updated');
  expect(edited.settings).toMatchObject({ showCubePreview: false, event: '222' });

  commit.mockRejectedValueOnce(new Error('disk full'));
  await expect(repo.deleteSolve('333', original[0].id)).rejects.toThrow('disk full');
  await expect(repo.updateSolve('333', original[1].id, { bld: { memoMs: 20000 } }))
    .rejects.toBeInstanceOf(CorruptTimerStoreError);
  await expect(repo.updateSettings({ holdMs: -1 })).rejects.toBeInstanceOf(CorruptTimerStoreError);
  const next = await repo.updateSettings({ showCubePreview: true });
  expect(next.database.dataBySession[session]['333']).toEqual(saved);
  const reopened = open();
  const loaded = await reopened.load();
  expect(loaded).toEqual(next);
  expect((await reopened.updateSettings({ holdMs: 320 })).database).toBe(loaded.database);
});

it('keeps watch receipts atomic and earlier snapshots intact through retries and feedback', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const backend = indexedTimerRows('watch');
  const commit = vi.fn(backend.commit);
  configureTimerStorage({ read: backend.read, commit });
  const open = () => new TimerRepository(new IndexedDbTimerStoreDriver());
  const repo = open();
  const initial = await repo.save(createTimerStoreData(1, 'main', 'en'));
  const record = {
    version: 1, id: 'one', timeMs: 13000, ts: 100, penalty: 'ok', inspectionMs: 0,
    slot: { id: 'slot', sessionId: 'missing', sessionName: 'A', event: '333',
      eventName: '3x3', scramble: 'R', holdMs: 300, inspectionSec: 0 },
  } as const;
  commit.mockRejectedValueOnce(new Error('disk full'));
  await expect(repo.importWatchSolve(record)).rejects.toThrow('disk full');
  expect(await repo.load()).toEqual(initial);
  const first = await repo.importWatchSolve(record);
  const session = 'watch-recovered-missing';
  const original = first.database.dataBySession[session]['333']!;
  expect(original).toHaveLength(1);
  expect(initial.database.sessions).toHaveLength(1);
  const revised = await repo.importWatchSolve({ ...record, reconRevision: 2, reconOk: true });
  expect(original[0].reconOk).toBeUndefined();
  expect(revised.database.dataBySession[session]['333']![0].reconOk).toBe(true);
  expect(await open().importWatchSolve({ ...record, reconRevision: 1, reconOk: false })).toEqual(revised);
  await repo.deleteSolves(session, '333', [original[0].id]);
  expect((await open().importWatchSolve(record)).database.dataBySession[session]['333']).toHaveLength(0);
});

it('checks restoration permission after opening IndexedDB, and before the first write', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const driver = new IndexedDbTimerStoreDriver();
  const original = createTimerStoreData(1, 'original', 'en');
  await driver.write(original);
  const replacement = createTimerStoreData(2, 'replacement', 'en');
  let allowed = true;
  const pending = driver.writeWithRecovery(replacement, original, () => allowed);
  allowed = false;
  await expect(pending).rejects.toThrow('cancelled');
  expect(await driver.read()).toEqual(original);
  expect(await driver.readRecovery()).toBeUndefined();
  await expect(driver.write(replacement, () => false)).rejects.toThrow('cancelled');
  expect(await driver.read()).toEqual(original);
});
it('backs up newly recorded solves at the configured interval and retains ten database-only snapshots', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const driver = new IndexedDbTimerStoreDriver();
  const data = createTimerStoreData(1, 'group', 'en'); data.settings.autoBackupEvery = 2;
  await driver.write(data);
  const add = async (n: number) => {
    data.database.dataBySession.group = { '333': Array.from({length:n}, (_,i) => ({id:String(i),event:'333' as const,timeMs:1000,penalty:'ok' as const,scramble:'R',ts:i})) };
    await driver.write(data);
  };
  await add(1); expect(await driver.listBackups()).toHaveLength(0);
  await add(2); expect(await driver.listBackups()).toHaveLength(1);
  for (let i=0;i<11;i++) await driver.createBackup(data);
  const entries = await driver.listBackups(); expect(entries).toHaveLength(10);
  const json = JSON.parse((await driver.readBackup(entries[0].key))!);
  expect(json).toEqual(data.database); expect(json.settings).toBeUndefined();
});

it('copies legacy app data once, reopens via the injected driver and rolls back an import', async () => {
  vi.stubGlobal('indexedDB', new IDBFactory());
  const original = createTimerStoreData(1, 'old', 'zh');
  const input = { event: '333' as const, scramble: 'R', penalty: 'ok' as const, timeMs: 13200 };
  const solve = { ...input, id: 'first', ts: 12 };
  original.database.dataBySession.old = { '333': [solve] };
  const legacy = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('cuberoot-mobile', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('app-state');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const tx = legacy.transaction('app-state', 'readwrite');
  tx.objectStore('app-state').put(original, 'timer');
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
  const open = () => {
    configureTimerStorage(indexedTimerRows('injected'));
    return new TimerRepository(new IndexedDbTimerStoreDriver());
  };
  const repo = open();
  expect((await repo.load()).database).toEqual(original.database);
  const before = await repo.addSolve(input);
  expect(before.database.dataBySession.old['333']).toHaveLength(2);
  await repo.importSessions([{ name: 'B', event: '333', solves: [{ ...solve, id: 'other' }] }]);
  const reopened = open();
  expect((await reopened.load()).database.sessions).toHaveLength(2);
  expect(await reopened.importRecoveryAction()).toBe('import');
  expect((await reopened.restoreImportRecovery()).database).toEqual(before.database);
  expect(await reopened.importRecoveryAction()).toBeNull();
  await reopened.importJson(JSON.stringify(original.database));
  expect(await open().importRecoveryAction()).toBe('restore');
  expect((await open().restoreImportRecovery()).database).toEqual(before.database);
  expect((await open().load()).database).toEqual(before.database);
  const raw = legacy.transaction('app-state').objectStore('app-state').get('timer');
  await new Promise<void>((resolve, reject) => {
    raw.onsuccess = () => resolve();
    raw.onerror = () => reject(raw.error);
  });
  expect(raw.result).toEqual(original);
  legacy.close();
});
