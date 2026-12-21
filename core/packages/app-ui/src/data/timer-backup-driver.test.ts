import { afterEach, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { createTimerStoreData } from '@cuberoot/shared/timer';
import { indexedTimerRows } from '@cuberoot/timer-ui/timer-storage';
import { configureTimerStorage, IndexedDbTimerStoreDriver, TimerRepository } from './timer-repository';
afterEach(() => { configureTimerStorage(undefined); vi.unstubAllGlobals(); });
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
  expect((await reopened.restoreImportRecovery()).database).toEqual(before.database);
  expect((await open().load()).database).toEqual(before.database);
  const raw = legacy.transaction('app-state').objectStore('app-state').get('timer');
  await new Promise<void>((resolve, reject) => {
    raw.onsuccess = () => resolve();
    raw.onerror = () => reject(raw.error);
  });
  expect(raw.result).toEqual(original);
  legacy.close();
});
