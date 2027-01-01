import type { TimerDatabase, TimerStoreData, EventId, Solve } from '@cuberoot/shared/timer';

/** Older recovery snapshots don't identify which operation created them. */
export type TimerRecoveryAction = 'import' | 'restore' | 'unknown';
export function timerRecoveryAction(value: string | undefined): TimerRecoveryAction {
  return value === 'import' || value === 'restore' ? value : 'unknown';
}

export type TimerPatch = { expected: string; revision: string; put: [string, string][]; remove: string[] };
export interface TimerRows {
  read(): Promise<[string, string][]>;
  commit(patch: TimerPatch, valid?: () => boolean): Promise<void>;
}

// Keep individual native rows below Android CursorWindow and ArkWeb limits,
// including the before-import snapshot. Split before encoding on the bridge.
export function chunkedTimerRows(rows: TimerRows): TimerRows {
  const widths = new Map<string, number>();
  const part = (key: string, i: number) => '@' + i + ':' + key;
  return {
    async read() {
      const raw = await rows.read();
      // Ordinary solves fit in one row. Let TimerRecordStore index them once.
      if (!raw.some(([key, value]) => key.startsWith('@') || value.startsWith('chunks:'))) return raw;
      const all = new Map(raw);
      if (all.size !== raw.length) throw new Error('Duplicate timer row');
      const result: [string,string][] = [];
      for (const [key, content] of all) {
        if (key.startsWith('@')) continue;
        if (!content.startsWith('chunks:')) { result.push([key,content]); continue; }
        const n = Number(content.slice(7));
        if (!Number.isSafeInteger(n) || n < 1 || n > all.size) throw new Error('Invalid timer row');
        let joined = '';
        for (let i=0; i<n; i++) {
          const block = all.get(part(key,i));
          if (block === undefined) throw new Error('Missing timer row');
          joined += block;
        }
        widths.set(key, n);
        result.push([key,joined]);
      }
      if (!result.length) throw new Error('Missing timer row');
      return result;
    },
    async commit(patch, valid) {
      const remove = [...patch.remove];
      const put: [string,string][] = [];
      const next = new Map(widths);
      for (const key of [...remove, ...patch.put.map(([key]) => key)]) {
        for (let i=0; i<(widths.get(key) ?? 0); i++) remove.push(part(key,i));
        next.delete(key);
      }
      for (const [key,value] of patch.put) {
        if (value.length < 128000) { put.push([key,value]); continue; }
        let n = 0;
        for (let i=0; i<value.length;) {
          let end = i + 128000;
          if (/[\uD800-\uDBFF]/.test(value.charAt(end-1))) end--;
          put.push([part(key,n++),value.slice(i,end)]);
          i = end;
        }
        next.set(key,n);
        put.push([key,'chunks:' + n]);
      }
      await rows.commit({ ...patch, remove, put }, valid);
      widths.clear();
      next.forEach((n,k) => widths.set(k,n));
    },
  };
}

class TimerRevisionConflict extends Error {}

export function indexedTimerRows(name: string): TimerRows {
  const open = () => new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => req.result.createObjectStore('records');
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Blocked timer database'));
    req.onsuccess = () => resolve(req.result);
  });
  return {
    async read() {
      const db = await open();
      try {
        return await new Promise<[string,string][]>((resolve, reject) => {
          const tx = db.transaction('records');
          const store = tx.objectStore('records');
          const keys = store.getAllKeys();
          const values = store.getAll();
          tx.onabort = () => reject(tx.error);
          tx.oncomplete = () => {
            // WebKit can materialize the whole getAll result on every property
            // access. Hold it once so opening a long history stays linear.
            const contents = values.result;
            resolve(keys.result.map((key, i) => [String(key), contents[i]]));
          };
        });
      } finally { db.close(); }
    },
    async commit({ expected, revision, put, remove }, valid) {
      const db = await open();
      try {
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction('records', 'readwrite');
          const store = tx.objectStore('records');
          tx.oncomplete = () => resolve();
          tx.onabort = () => reject(tx.error ?? new Error('Concurrent timer edit'));
          const check = store.get('revision');
          check.onsuccess = () => {
            if (valid && !valid()) { reject(new Error('Import cancelled')); tx.abort(); return; }
            if ((check.result ?? '') !== expected) {
              reject(new TimerRevisionConflict('Concurrent timer edit'));
              tx.abort();
              return;
            }
            for (const key of remove) store.delete(key);
            for (const [key, value] of put) store.put(value, key);
            store.put(revision, 'revision');
          };
        });
      } finally { db.close(); }
    },
  };
}

type Snapshot = { database: TimerDatabase } & Partial<Omit<TimerStoreData, 'database'>>;
type Layout = [string, EventId, number][];
const rowKey = (session: string, event: EventId, index: number) => JSON.stringify([session, event, index]);

// Decoding a session can reorder event and scrambleSettings. Compare JSON
// objects by key, keeping session, layout and other array order significant.
function sameHeader(a: string | undefined, b: string | undefined) {
  if (a === b) return true;
  if (!a || !b || a.length !== b.length) return false;
  const normalize = (text: string) => JSON.stringify(JSON.parse(text), (_, value) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]]))
      : value);
  return normalize(a) === normalize(b);
}

/** Each event is chronological. An append changes one row and the small directory.
 * Compare the revision inside the same transaction to reject stale tabs/windows. */
export class TimerRecordStore {
  private rows = new Map<string, string>();
  private ready = false;
  private needsRevisionCheck = false;
  private snapshot?: Snapshot;
  constructor(private backend: TimerRows) {}

  async load(): Promise<Snapshot | undefined> {
    if (this.ready) return this.snapshot;
    const source = await this.backend.read();
    const rows = new Map(source);
    if (rows.size !== source.length) throw new Error('Duplicate timer row');
    const header = rows.get('header');
    if (rows.size && (!header || !rows.get('revision'))) throw new Error('Incomplete timer store');
    if (header) {
      const { envelope, sessions, layout } = JSON.parse(header) as {
        envelope: Snapshot; sessions: string[]; layout: Layout;
      };
      const events = Object.create(null) as TimerDatabase['dataBySession'];
      for (const id of sessions) events[id] = Object.create(null);
      let count = 0;
      for (const [id, event, n] of layout) {
        if (!Number.isSafeInteger(n) || n < 0 || n > rows.size || events[id][event]) throw new Error('Invalid timer layout');
        const list: Solve[] = [];
        for (let i = 0; i < n; i++) list.push(JSON.parse(rows.get(rowKey(id, event, i))!));
        events[id][event] = list;
        count += n;
      }
      if (count !== [...rows.keys()].filter(key => key.startsWith('[')).length) throw new Error('Unexpected timer records');
      envelope.database.dataBySession = events;
      this.snapshot = envelope;
    }
    this.rows = rows;
    this.ready = true;
    return this.snapshot;
  }

  get(key: string) { return this.rows.get(key); }

  /** The decoder returns new objects and may sort old histories. Reuse its
   * immutable rows for diffing only if the physical row order still matches. */
  useValidatedRows(source: Snapshot, validated: TimerStoreData) {
    if (source !== this.snapshot || source.schemaVersion !== validated.schemaVersion) return;
    for (const [id, events] of Object.entries(source.database.dataBySession)) {
      for (const [event, rows] of Object.entries(events)) {
        const next = validated.database.dataBySession[id]?.[event as EventId];
        if (!rows || !next || rows.length !== next.length || rows.some((row, i) => row.id !== next[i].id)) return;
      }
    }
    this.snapshot = validated;
  }

  async save(value: Snapshot, extras: Record<string, string | undefined> = {}, canCommit = () => true) {
    await this.load();
    const { dataBySession, ...database } = value.database;
    const layout: Layout = [];
    const previous = this.snapshot?.database.dataBySession;
    const put: [string,string][] = [];
    const remove: string[] = [];
    const set = (key: string, content?: string) => {
      if (content === this.rows.get(key)) return;
      if (content === undefined) remove.push(key);
      else put.push([key, content]);
    };
    for (const [id, events] of Object.entries(dataBySession)) {
      for (const [raw, list] of Object.entries(events)) {
        const event = raw as EventId;
        if (!list) continue;
        layout.push([id, event, list.length]);
        const old = previous?.[id]?.[event];
        if (list === old) continue;
        for (let i = 0; i < list.length; i++) {
          if (list[i] !== old?.[i]) set(rowKey(id,event,i), JSON.stringify(list[i]));
        }
      }
    }
    for (const [id, events] of Object.entries(previous ?? {})) {
      for (const [raw, list] of Object.entries(events)) {
        const event = raw as EventId;
        for (let i = dataBySession[id]?.[event]?.length ?? 0; i < (list?.length ?? 0); i++) remove.push(rowKey(id,event,i));
      }
    }
    const header = JSON.stringify({ envelope: { ...value, database }, sessions: Object.keys(dataBySession), layout });
    if (!sameHeader(this.rows.get('header'), header)) set('header', header);
    for (const [key, content] of Object.entries(extras)) set(key, content);
    if (!canCommit()) throw new Error('Import cancelled');
    // A reverted edit can equal the cached snapshot even when a different tab
    // has changed the database. A failed commit must pass a real revision check.
    if (!put.length && !remove.length && !this.needsRevisionCheck) return;
    const revision = crypto.randomUUID();
    this.needsRevisionCheck = true;
    const patch = { expected: this.rows.get('revision') ?? '', revision, put, remove };
    try {
      await this.backend.commit(patch, canCommit);
    } catch (error) {
      if (!(error instanceof TimerRevisionConflict) || !patch.expected) throw error;
      // An older tab may already have rewritten the same header. Retry once
      // against the new revision only if the entire original snapshot matches.
      const current = new Map(await this.backend.read());
      const expected = current.get('revision');
      if (!expected || current.size !== this.rows.size || !sameHeader(current.get('header'), this.rows.get('header'))) throw error;
      for (const [key, content] of this.rows) {
        if (key !== 'revision' && key !== 'header' && current.get(key) !== content) throw error;
      }
      await this.backend.commit({ ...patch, expected }, canCommit);
    }
    this.needsRevisionCheck = false;
    for (const key of remove) this.rows.delete(key);
    for (const [key, content] of put) this.rows.set(key,content);
    this.rows.set('revision', revision);
    // Copy the containers: legacy callers replace arrays on existing event maps.
    this.snapshot = { ...value, database: { ...database, dataBySession: Object.fromEntries(
      Object.entries(dataBySession).map(([id, events]) => [id, { ...events }]),
    ) } };
  }
}

export const webTimerDatabaseName = 'cuberoot-timer-records';
