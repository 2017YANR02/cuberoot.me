import { persistItem } from '@/lib/safe-storage';
import type { StudioCourse, StudioSelection } from './studio-model';
import type { Text } from '../lesson';

export type ResumeAt = StudioSelection & {
  caseId?: string; alternate?: boolean; step?: number; language?: keyof Text;
};

export type VersionSummary = {
  id: string;
  course: StudioCourse;
  time: number;
  manual: boolean;
  title: Text;
  selection: ResumeAt;
};
export type StudioVersion = VersionSummary & { json: string };

// The editor doesn't need to load twenty complete tutorials to offer recovery.
// The same interface can later read and write versions for a signed-in author.
export interface VersionStore {
  list(course: StudioCourse): Promise<VersionSummary[]>;
  read(id: string): Promise<StudioVersion | undefined>;
  put(version: StudioVersion): Promise<void>;
}

const table = 'versions';
const summaries = 'summaries';
const limit = 20;
const prefix = (course: StudioCourse) => 'cuberoot:tutorial-recovery:' + course + ':';

function summary(row: StudioVersion): VersionSummary | undefined {
  try {
    if (!row || typeof row.json !== 'string' || typeof row.id !== 'string'
      || !Number.isSafeInteger(row.time) || row.time < 0 || !Number.isFinite(new Date(row.time).getTime())) return;
    const title = row.title ?? JSON.parse(row.json).title;
    if (typeof title?.zh !== 'string' || typeof title.en !== 'string') return;
    return { id: row.id, course: row.course, time: row.time, manual: !!row.manual, title, selection: row.selection ?? {} };
  } catch { return; }
}

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('cuberoot-tutorial-versions', 2);
    request.onupgradeneeded = event => {
      const db = request.result;
      const headers = db.createObjectStore(summaries, { keyPath: 'id' });
      headers.createIndex('course', 'course');
      if (!event.oldVersion) {
        db.createObjectStore(table, { keyPath: 'id' });
        return;
      }
      const query = request.transaction!.objectStore(table).openCursor();
      query.onsuccess = () => {
        const cursor = query.result;
        if (!cursor) return;
        const entry = summary(cursor.value);
        if (entry) headers.put(entry);
        cursor.continue();
      };
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function query<T>(name: string, select: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = select(db.transaction(name).objectStore(name));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally { db.close(); }
}

const newest = (a: VersionSummary, b: VersionSummary) => b.time - a.time;

export const localVersions: VersionStore = {
  list: course => query<VersionSummary[]>(summaries, store => store.index('course').getAll(course)),
  read: id => query<StudioVersion | undefined>(table, store => store.get(id)),
  async put(version) {
    const entry = summary(version);
    if (!entry) throw new Error('Invalid tutorial version');
    const db = await open();
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = db.transaction([table, summaries], 'readwrite');
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
        const store = transaction.objectStore(table);
        const headers = transaction.objectStore(summaries);
        const existing = headers.get(entry.id);
        existing.onsuccess = () => {
          if (existing.result?.time > entry.time) return;
          store.put(version);
          headers.put(entry);
          const query = headers.index('course').getAll(version.course);
          query.onsuccess = () => {
            const rows: VersionSummary[] = query.result;
            for (const row of rows.sort(newest).slice(limit)) {
              store.delete(row.id);
              headers.delete(row.id);
            }
          };
        };
      });
    } finally { db.close(); }
  },
};

// Synchronous fallback for a closing tab, including browsers without IndexedDB.
export function backupVersion(row: StudioVersion) {
  try {
    return persistItem(prefix(row.course) + row.id, JSON.stringify(row));
  } catch { return false; }
}

function backups(course: StudioCourse) {
  const result: StudioVersion[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(prefix(course))) continue;
      try {
        const row: StudioVersion = JSON.parse(localStorage.getItem(key)!);
        if (row.course === course && key === prefix(course) + row.id && summary(row)) result.push(row);
      } catch { /* One broken entry must not hide the remaining drafts. */ }
    }
  } catch { /* The two stores can be blocked independently. */ }
  return result;
}

export function clearBackup(row: VersionSummary) {
  try {
    const key = prefix(row.course) + row.id;
    const entry = localStorage.getItem(key);
    if (entry && JSON.parse(entry).time <= row.time) localStorage.removeItem(key);
  } catch { /* The durable version is already committed. */ }
}

export async function versionHistory(course: StudioCourse, store: VersionStore) {
  const saved = await store.list(course).catch(() => []);
  const byId = new Map(saved.map(row => [row.id, row]));
  for (const row of backups(course)) {
    const current = byId.get(row.id);
    if (current && current.time >= row.time) clearBackup(current);
    else {
      byId.set(row.id, summary(row)!);
      void store.put(row).then(() => clearBackup(row), () => {});
    }
  }
  return [...byId.values()].sort(newest).slice(0, limit);
}

export async function readVersion(entry: VersionSummary, store: VersionStore) {
  const saved = await store.read(entry.id).catch(() => undefined);
  if (saved?.course === entry.course && saved.time >= entry.time) return saved;
  return backups(entry.course).find(row => row.id === entry.id) ?? store.read(entry.id);
}
