import { TimerRecordStore, indexedTimerRows, timerRecoveryAction, webTimerDatabaseName } from '@cuberoot/timer-ui/timer-storage';
import { appendTimerImportSessions } from '@cuberoot/shared/timer/import-timer';
import { createNetOutboxStorage } from '@cuberoot/timer-ui';
import { uploadNetRecordedAttempt, decodeNetBattleSession } from '@cuberoot/shared/timer';
import * as netBattleClient from '@/lib/battle-room-api';
import { NetRecordingOutbox, upsertNetRecordedSolve } from '@cuberoot/shared/timer';
/**
 * Hydrated before TimerShell mounts. localStorage is the legacy migration source.
 *
 * v3 adds a SESSION layer on top of the v2 per-event model (cstimer / dctimer
 * style named sessions). loadAll()/saveAll() still operate on the ACTIVE
 * session so existing SoloView calls keep working; new listSessions() /
 * setActiveSession() / createAndActivateSession() / … manage the session set.
 *
 * Migration chain (loses no data):
 *   v1 (sessions[] → flat byEvent) → v2 (byEvent) → v3 (single "default"
 *   session holding the migrated byEvent, marked active).
 *
 * Schema versioned via `version` so we can migrate later.
 */

import {
  createTimerDatabase,
  decodeTimerDatabase,
  parseTimerDatabaseJson,
  summarizeTimerDatabase,
  type EventId,
  type Solve,
  type TimerDatabase,
  type TimerSessionMeta,
  type TimerSolvesByEvent,
} from '../types';
import {
  activateTimerSession,
  activateTimerSessionForEvent as activateSharedTimerSessionForEvent,
  associateTimerSessionEvent,
  clearTimerSession as clearSharedTimerSession,
  createAndActivateTimerSession,
  deleteTimerSession as deleteSharedTimerSession,
  deleteTimerSessionSolves,
  moveTimerSolveToSession,
  renameTimerSession as renameSharedTimerSession,
  selectTimerEventSession,
  timerDefaultSessionName,
  timerSessionEvent,
  timerSessionSelectedEvent,
  saveTimerSessionScramble,
  type TimerSessionScramble,
  timerSessionSnapshot,
  type TimerSessionMutationFailure,
  type TimerSessionMutationResult,
  type TimerSessionSelectionResult,
} from '@cuberoot/shared/timer';
import { getSettings } from '../settings';
import { BACKUP_LS_PREFIX, idbBackupGet, idbBackupList, idbBackupPut } from './backup-idb';
import { isQuotaError, persistItem } from '@/lib/safe-storage';

const KEY = 'cuberoot-timer.v3';
const RECOVERY_PREFIX = `${KEY}.recovery.`;
const LEGACY_V2_KEY = 'cuberoot-timer.v2';
const LEGACY_V1_KEY = 'cuberoot-timer.v1';
const SAVE_COUNTER_KEY = 'cuberoot-timer.saveCounter';
const BACKUP_KEEP = 10;

type ByEvent = TimerSolvesByEvent;
export type SessionMeta = TimerSessionMeta;
type DbShapeV3 = TimerDatabase;

function genSessionId(): string {
  return 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function defaultSessionLanguage(): 'en' | 'zh' {
  // Only supply names for new or unnamed sessions. Existing names are user data.
  const language = typeof document !== 'undefined' && document.documentElement.lang;
  return /^zh/i.test(language || globalThis.navigator?.language || 'en') ? 'zh' : 'en';
}

function defaultSessionName(): string {
  return timerDefaultSessionName(defaultSessionLanguage());
}

function databaseEnvironment() {
  return {
    nowMs: Date.now(),
    sessionId: genSessionId(),
    language: defaultSessionLanguage(),
  };
}

function emptyDb(): DbShapeV3 {
  const environment = databaseEnvironment();
  return createTimerDatabase(environment.nowMs, environment.sessionId, environment.language);
}


function createRecordRuntime() {
  return {
    records: undefined as TimerRecordStore | undefined,
    opening: undefined as Promise<void> | undefined,
    volatileDatabase: null as DbShapeV3 | null,
    writes: Promise.resolve(),
    pendingWrites: 0,
    persistRequested: false,
    writeFailure: false,
    discardRecovery: false,
  };
}

// Fast Refresh may replace this module while TimerBootstrap stays mounted.
// Keep the hydrated store, snapshot and pending writes together for this tab.
// A new page still opens IndexedDB normally. Never share state across SSR requests.
type DevelopmentWindow = Window & { __timerRecordRuntime?: ReturnType<typeof createRecordRuntime> };
const runtime = process.env.NODE_ENV === 'development' && typeof window !== 'undefined'
  ? ((window as DevelopmentWindow).__timerRecordRuntime ??= createRecordRuntime())
  : createRecordRuntime();

export function timerWriteFailed() { return runtime.writeFailure; }
export function flushTimerWrites() { return runtime.writes; }
export function currentTimerDatabase() { return loadRaw(); }
export async function mergeSyncedTimerData(update: (current: DbShapeV3) => DbShapeV3, valid: () => boolean) {
  await runtime.writes;
  if (!valid()) return false;
  const current = loadRaw();
  const original = runtime.volatileDatabase?.dataBySession;
  const next = update(current);
  if (next === current) return false;
  await enqueue(next, {}, () => valid() && runtime.volatileDatabase?.dataBySession === original);
  return true;
}
export function timerUndoAction() {
  return !runtime.discardRecovery && runtime.records?.get('recovery') ? timerRecoveryAction(runtime.records.get('recoveryAction')) : null;
}
export function canUndoTimerImport() { return timerUndoAction() !== null; }

export function openTimerDatabase() {
  return runtime.opening ??= (async () => {
    const store = new TimerRecordStore(indexedTimerRows(webTimerDatabaseName));
    const current = await store.load();
    const raw = current ? null :
      localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_V2_KEY) ?? localStorage.getItem(LEGACY_V1_KEY);
    const database = current ? decodeTimerDatabase(current.database, databaseEnvironment())
      : raw === null ? emptyDb() : parseTimerDatabaseJson(raw, databaseEnvironment());
    if (!database) throw new Error('Unreadable timer data');
    if (!current) await store.save({ database });
    runtime.records = store;
    if (database.sessions.some(session => Object.values(database.dataBySession[session.id]).some(list => list?.length))) {
      runtime.persistRequested = true;
      void navigator.storage?.persist?.().catch(() => false);
    }
    rememberDatabase(database);
    window.addEventListener('beforeunload', event => {
      if (runtime.pendingWrites || runtime.writeFailure) { event.preventDefault(); event.returnValue = true; }
    });
  })().catch(error => { runtime.opening = undefined; throw error; });
}

function enqueue(db: DbShapeV3, extra?: Record<string,string|undefined>, canCommit?: () => boolean) {
  const store = runtime.records!;
  const previous = runtime.volatileDatabase;
  if (!extra) rememberDatabase(db);
  runtime.pendingWrites++;
  const task = runtime.writes.catch(() => undefined).then(async () => {
    // A superseded import must lose its undo point in the same transaction
    // that persists the local solve. Keep the guard through failed retries.
    const changes = runtime.discardRecovery
      ? { recovery: undefined, recoveryAction: undefined, ...extra } : extra;
    await store.save({ database: db }, changes, canCommit);
    runtime.discardRecovery = false;
    // A local solve can be queued between the IDB revision check and completion.
    // Leave the remote cursor untouched so the next exchange replays this page.
    if (extra && runtime.volatileDatabase !== previous) {
      if (extra.recovery) runtime.discardRecovery = true;
      throw new Error('Concurrent timer edit');
    }
    if (extra) rememberDatabase(db);
  });
  // A cancelled import has a caller that handles its error. It must not block
  // subsequent sync attempts when all ordinary local changes were persisted.
  runtime.writes = extra ? task.catch(error => { if (runtime.writeFailure) throw error; }) : task;
  if (extra) void runtime.writes.catch(() => undefined);
  void task.then(() => {
    runtime.pendingWrites--;
    runtime.writeFailure = false;
    window.dispatchEvent(new Event('timer-saved'));
  }, () => {
    runtime.pendingWrites--;
    if (!extra) runtime.writeFailure = true;
    window.dispatchEvent(new Event('timer-save-error'));
  });
  return task;
}

export async function replaceTimerData(db: DbShapeV3, canCommit: () => boolean, action: 'import' | 'restore' | 'undo' = 'restore') {
  if (!runtime.records || !canCommit()) throw new Error('Timer not ready');
  const original = runtime.volatileDatabase;
  const current = loadRaw();
  await enqueue(db, {
    recovery: action === 'undo' ? undefined : JSON.stringify(current),
    recoveryAction: action === 'undo' ? undefined : action,
  }, () => canCommit() && original === runtime.volatileDatabase);
}
export async function undoTimerImport() {
  if (!canUndoTimerImport()) throw new Error('No recovery');
  const db = parseImportedDb(runtime.records?.get('recovery') ?? '');
  if (!db) throw new Error('No recovery');
  await replaceTimerData(db, () => true, 'undo');
}


function rememberDatabase(database: DbShapeV3): DbShapeV3 {
  runtime.volatileDatabase = database;
  return database;
}

function loadRaw(): DbShapeV3 {
  if (runtime.records && runtime.volatileDatabase) {
    const db = runtime.volatileDatabase;
    return { ...db, sessions: db.sessions.slice(), dataBySession: Object.fromEntries(
      Object.entries(db.dataBySession).map(([id, events]) => [id, { ...events }]),
    ) };
  }
  try {
    const s = localStorage.getItem(KEY);
    if (s) {
      const parsed = parseTimerDatabaseJson(s, databaseEnvironment());
      if (parsed) return rememberDatabase(parsed);
      // An unreadable current database is not a fresh install. In particular,
      // do not replace it with an empty database or a stale legacy migration.
      return runtime.volatileDatabase ?? rememberDatabase(emptyDb());
    }
    // Migrate forward: v2 first, then v1.
    const v2 = localStorage.getItem(LEGACY_V2_KEY);
    if (v2) {
      const migrated = parseTimerDatabaseJson(v2, databaseEnvironment());
      if (migrated) {
        saveRaw(migrated);
        return rememberDatabase(migrated);
      }
    }
    const v1 = localStorage.getItem(LEGACY_V1_KEY);
    if (v1) {
      const migrated = parseTimerDatabaseJson(v1, databaseEnvironment());
      if (migrated) {
        saveRaw(migrated);
        return rememberDatabase(migrated);
      }
    }
    if (runtime.volatileDatabase) return runtime.volatileDatabase;
    const created = emptyDb();
    if (!saveRaw(created)) runtime.volatileDatabase = created;
    return created;
  } catch {
    if (runtime.volatileDatabase) return runtime.volatileDatabase;
    return rememberDatabase(emptyDb());
  }
}

function saveRaw(db: DbShapeV3): boolean {
  if (runtime.records) { void enqueue(db); return true; }
  try {
    const current = localStorage.getItem(KEY);
    if (current && !parseTimerDatabaseJson(current, databaseEnvironment())) {
      // Keep the exact original bytes before any replacement, including an
      // explicit import. Recovery copies are not rotating/evictable backups.
      const base = `${RECOVERY_PREFIX}${Date.now()}`;
      let key = base;
      for (let suffix = 1; ; suffix++) {
        const previous = localStorage.getItem(key);
        if (previous === current) break;
        if (previous === null) {
          if (!persistItem(key, current)) return false;
          break;
        }
        key = `${base}.${suffix}`;
      }
    }
  } catch {
    // A failed read must never become permission to overwrite unknown data.
    return false;
  }
  // 活库写入:配额满时 persistItem 会先驱逐可再生缓存再重试,尽量保住真实数据。
  const saved = persistItem(KEY, JSON.stringify(db));
  if (saved) runtime.volatileDatabase = db;
  return saved;
}

export class TimerSessionWriteError extends Error {
  constructor() {
    super('Could not persist timer session change');
    this.name = 'TimerSessionWriteError';
  }
}

export class TimerSessionMutationError extends Error {
  constructor(readonly failure: TimerSessionMutationFailure) {
    super(`Timer session operation failed: ${failure}`);
    this.name = 'TimerSessionMutationError';
  }
}

function persistSessionMutation<T extends TimerSessionMutationResult>(result: T): T {
  if (result.failure) throw new TimerSessionMutationError(result.failure);
  if (result.changed && !saveRaw(result.database)) throw new TimerSessionWriteError();
  return result;
}

/** Read the active session's byEvent map (always an object). */
function activeByEvent(db: DbShapeV3): ByEvent {
  return db.dataBySession[db.activeSessionId] ?? {};
}

/* ---------- Public API: solves (active session) ---------- */

export function loadAll(): Record<string, Solve[]> {
  const db = loadRaw();
  return activeByEvent(db) as Record<string, Solve[]>;
}

/**
 * 自动备份的写入计数器 —— 存 localStorage,不是模块变量。
 *
 * 它原来是 `let _saveCounter = 0`,每次刷新页面归零,于是设置里那句「每 N 次
 * 写入触发」实际的意思变成了「**单次页面会话里**连续存够 N 次才触发」。默认
 * N=10,而开发时热更新和手动刷新极频繁,计数器基本到不了 10 —— 实测两个月只
 * 落下过一条备份,真丢数据时几乎没有可回滚的点。计数器跟着库一起持久化之后,
 * N 次写入就是 N 次写入,和刷新无关。
 *
 * 返回 -1 表示计数不可用(localStorage 读写抛了,隐私模式 / 配额满)。这时候
 * **不备份** —— 而不是当成 0 —— 否则 `0 % every === 0` 会让每一次保存都触发一
 * 次全量备份,在本来就写不进去的环境里雪上加霜。
 */
function bumpSaveCounter(): number {
  let prev = 0;
  try {
    prev = Number(localStorage.getItem(SAVE_COUNTER_KEY));
  } catch {
    return -1;
  }
  const next = Number.isFinite(prev) && prev > 0 ? Math.floor(prev) + 1 : 1;
  persistItem(SAVE_COUNTER_KEY, String(next));
  return next;
}

export function saveAll(byEvent: Record<string, Solve[]>): void {
  const db = loadRaw();
  db.dataBySession[db.activeSessionId] = byEvent as ByEvent;
  saveSolveChange(db);
}

// Include bulk mutations in the backup cadence without writing the same data
// back through the active session a second time.
function saveSolveChange(db: DbShapeV3): boolean {
  if (!saveRaw(db)) return false;
  if (runtime.records && !runtime.persistRequested) {
    runtime.persistRequested = true;
    void navigator.storage?.persist?.().catch(() => false);
  }
  const n = bumpSaveCounter();
  const every = getSettings().autoBackupEvery | 0;
  if (every > 0 && n > 0 && n % every === 0) {
    void runtime.writes.then(() => pushBackup()).catch(() => {}); // fire-and-forget:备份失败不影响保存本体
  }
  return true;
}

/* ---------- Public API: sessions ---------- */

export function listSessions(): SessionMeta[] {
  return loadRaw().sessions.slice();
}

export function getSessionSnapshot() {
  return timerSessionSnapshot(loadRaw());
}

/** Read one session's byEvent map (empty object if the id is unknown). */
export function loadSessionData(id: string): Record<string, Solve[]> {
  return (loadRaw().dataBySession[id] ?? {}) as Record<string, Solve[]>;
}

/**
 * Read every session's byEvent map keyed by session id — for cross-session
 * aggregate stats. Order matches `listSessions()`.
 */
export function loadAllSessionData(): Array<{ session: SessionMeta; byEvent: Record<string, Solve[]> }> {
  const db = loadRaw();
  return db.sessions.map(session => ({
    session,
    byEvent: (db.dataBySession[session.id] ?? {}) as Record<string, Solve[]>,
  }));
}

export function getActiveSessionId(): string {
  return loadRaw().activeSessionId;
}

/** Explicit association, or a safe inference for a legacy single-event session. */
export function getSessionEvent(id: string): EventId | null {
  return timerSessionEvent(loadRaw(), id);
}

/** Update the event that should be selected when this session is activated. */
export function setSessionEvent(id: string, event: EventId): void {
  const db = loadRaw();
  persistSessionMutation(associateTimerSessionEvent(db, id, event));
}

/**
 * Activate a session associated with `event`, preferring the current session.
 * Returns the matching id, or null when no unambiguous association exists.
 */
export function activateSessionForEvent(event: EventId): string | null {
  const db = loadRaw();
  const mutation = activateSharedTimerSessionForEvent(db, event);
  if (mutation.failure === 'no-matching-session') return null;
  const result = persistSessionMutation<TimerSessionSelectionResult>(mutation);
  return result.sessionId;
}

export function selectSessionForEvent(
  event: EventId,
  autoSessionForEvent: boolean,
): TimerSessionSelectionResult {
  return persistSessionMutation(selectTimerEventSession(loadRaw(), event, autoSessionForEvent));
}

export function saveSessionScramble(sessionId: string, event: EventId, settings: TimerSessionScramble) {
  const db = loadRaw();
  const next = saveTimerSessionScramble(db, sessionId, event, settings);
  if (next !== db) saveRaw(next);
}

export function getSelectedSessionEvent(
  sessionId: string | null,
  currentEvent: EventId,
  autoEventForSession: boolean,
): EventId {
  return timerSessionSelectedEvent(
    loadRaw(),
    sessionId,
    currentEvent,
    autoEventForSession,
  );
}

export function setActiveSession(id: string): void {
  const db = loadRaw();
  persistSessionMutation(activateTimerSession(db, id));
}

/** Create and activate with one durable write for the shared switcher host. */
export function createAndActivateSession(name: string, event: EventId): string {
  const db = loadRaw();
  let id = genSessionId();
  let created = createAndActivateTimerSession(db, {
    id,
    name,
    fallbackName: defaultSessionName(),
    createdTs: Date.now(),
    event,
  });
  while (created.failure === 'duplicate-session-id') {
    id = genSessionId();
    created = createAndActivateTimerSession(db, {
      id,
      name,
      fallbackName: defaultSessionName(),
      createdTs: Date.now(),
      event,
    });
  }
  persistSessionMutation(created);
  return id;
}

export interface NamedSessionImport {
  name: string;
  /** Empty, unmapped source sessions may omit an event association. */
  event?: EventId;
  solves: Solve[];
}

export interface NamedSessionImportResult {
  sessionCount: number;
  solveCount: number;
}

/**
 * Add multiple named sessions in source order with one transaction.
 * Existing sessions and the active-session selection are left untouched.
 * A populated source session without an event is rejected before any write.
 */
export async function migrateSessions(sources: readonly NamedSessionImport[], canCommit: () => boolean) {
  void navigator.storage?.persist?.().catch(() => false);
  const next = appendTimerImportSessions(loadRaw(), [...sources], { createId: genSessionId, now: Date.now, defaultName: defaultSessionName() });
  await replaceTimerData(next, canCommit, 'import');
  return next;
}

export function importNamedSessions(
  sources: readonly NamedSessionImport[],
): NamedSessionImportResult | null {
  if (sources.length === 0 || sources.some(source => source.solves.length > 0 && !source.event)) {
    return null;
  }

  const db = appendTimerImportSessions(loadRaw(), [...sources], { createId: genSessionId, now: Date.now, defaultName: defaultSessionName() });
  if (!saveRaw(db)) return null;
  return { sessionCount: sources.length, solveCount: sources.reduce((count, source) => count + source.solves.length, 0) };
}

export function renameSession(id: string, name: string): void {
  persistSessionMutation(renameSharedTimerSession(loadRaw(), id, name));
}

/** Wipe a session's solves (keep the session). */
export function clearSession(id: string): void {
  persistSessionMutation(clearSharedTimerSession(loadRaw(), id));
}

/**
 * Delete a session and its solves. Refuses to delete the last session.
 * If the active session is deleted, falls back to the first remaining one.
 * Returns the new active session id only when deleting the active session.
 */
export function deleteSession(id: string): string | null {
  return persistSessionMutation(deleteSharedTimerSession(loadRaw(), id)).sessionId;
}

/**
 * Move a single solve out of the ACTIVE session into `targetSessionId` (same
 * event). Removes it from the active session's event list and appends it to the
 * target session's same-event list (kept chronologically sorted). Returns true
 * if the solve was found and moved.
 */
export function moveSolveToSession(solveId: string, targetSessionId: string): boolean {
  const db = loadRaw();
  const result = moveTimerSolveToSession(db, solveId, targetSessionId);
  if (!result.changed) return false;
  return saveSolveChange(result.database);
}

/* ---------- Auto-backup ----------
 * 主路径 IndexedDB(backup-idb.ts,含存量 localStorage 备份的一次性迁移);
 * IDB 不可用(隐私模式等)才退回老的 localStorage 配额循环。
 * BackupEntry.key:IDB 条目 = String(ts)(纯数字);legacy = 完整 LS key。 */

export interface BackupEntry { key: string; ts: number; size: number; }

export async function pushBackup(): Promise<void> {
  const json = exportJson();
  try {
    await idbBackupPut(Date.now(), json, BACKUP_KEEP);
  } catch {
    pushBackupLS(json);
  }
}

export async function listBackups(): Promise<BackupEntry[]> {
  try {
    const list = await idbBackupList();
    return list.map(e => ({ key: String(e.ts), ts: e.ts, size: e.size }));
  } catch {
    return listBackupsLS();
  }
}

export async function restoreBackup(key: string, canCommit: () => boolean = () => true): Promise<boolean> {
  if (/^\d+$/.test(key)) {
    try {
      const v = await idbBackupGet(Number(key));
      if (v != null) return restoreTimerJson(v, canCommit);
    } catch { /* fall through to legacy */ }
  }
  try {
    const v = localStorage.getItem(key);
    if (!v) return false;
    return restoreTimerJson(v, canCommit);
  } catch {
    return false;
  }
}

/* ----- legacy localStorage fallback ----- */

function pushBackupLS(json: string): void {
  const key = BACKUP_LS_PREFIX + Date.now();
  let saved = false;
  // Keep the newest recovery point even if the replacement is too large.
  for (let attempts = 0; attempts < 16; attempts++) {
    try {
      // allow-raw-localstorage: 自带驱逐-重试循环,不能走吞异常的 persistItem
      localStorage.setItem(key, json);
      saved = true;
      break;
    } catch (error) {
      if (!isQuotaError(error)) throw error;
      const all = listBackupsLS();
      if (all.length <= 1) throw new Error('Backup storage full');
      localStorage.removeItem(all[all.length - 1]!.key);
    }
  }
  if (!saved) throw new Error('Backup storage full');
  // Rotate: keep only the most-recent BACKUP_KEEP entries.
  const all = listBackupsLS();
  if (all.length > BACKUP_KEEP) {
    for (const e of all.slice(BACKUP_KEEP)) {
      try { localStorage.removeItem(e.key); } catch { /* ignore */ }
    }
  }
}

function listBackupsLS(): BackupEntry[] {
  const out: BackupEntry[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(BACKUP_LS_PREFIX)) continue;
      const tsStr = k.slice(BACKUP_LS_PREFIX.length);
      const ts = Number(tsStr);
      if (!Number.isFinite(ts)) continue;
      const v = localStorage.getItem(k) ?? '';
      out.push({ key: k, ts, size: v.length });
    }
  } catch { /* ignore */ }
  out.sort((a, b) => b.ts - a.ts);
  return out;
}

export function newId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

/**
 * JSON export — full DB contents as a downloadable string (v3, all sessions).
 */
export function exportJson(): string {
  return JSON.stringify(loadRaw(), null, 2);
}

function parseImportedDb(json: string): DbShapeV3 | null {
  return parseTimerDatabaseJson(json, databaseEnvironment());
}

export interface NativeImportPreview {
  sessionCount: number;
  solveCount: number;
}

/** Validate a native CubeRoot backup without changing local data. */
export function inspectImportJson(json: string): NativeImportPreview | null {
  const db = parseImportedDb(json);
  if (!db) return null;
  return summarizeTimerDatabase(db);
}

/**
 * Native JSON import — replaces contents. Accepts v3 (all sessions), v2
 * (byEvent → wrapped into a default session), or v1 (sessions[] → byEvent →
 * default session). Returns true on success.
 * For cstimer's export format, see `importCstimerJson` in `import_export.ts`.
 */
export async function restoreTimerJson(json: string, canCommit: () => boolean) {
  const db = parseImportedDb(json);
  if (!db) return false;
  if (!runtime.records) return canCommit() && saveRaw(db);
  await replaceTimerData(db, canCommit);
  return true;
}
export function importJson(json: string): boolean {
  const db = parseImportedDb(json);
  if (!db) return false;
  return saveRaw(db);
}

/**
 * Replace all solves for a single event in the ACTIVE session. Other events
 * are untouched. Used by csTimer per-session import.
 */
export function replaceSolves(eventId: EventId, solves: Solve[]): void {
  let db = loadRaw();
  const be = activeByEvent(db);
  be[eventId] = solves
    .map(solve => solve.event === eventId ? solve : { ...solve, event: eventId })
    .sort((a, b) => a.ts - b.ts);
  db.dataBySession[db.activeSessionId] = be;
  db = associateTimerSessionEvent(db, db.activeSessionId, eventId).database;
  saveRaw(db);
}

/**
 * Append solves to a single event in the ACTIVE session, preserving
 * chronological order. Used by csTimer per-session import.
 */
export function appendSolves(eventId: EventId, solves: Solve[]): void {
  let db = loadRaw();
  const be = activeByEvent(db);
  const existing = be[eventId] ?? [];
  const normalized = solves.map(solve => solve.event === eventId ? solve : { ...solve, event: eventId });
  be[eventId] = [...existing, ...normalized].sort((a, b) => a.ts - b.ts);
  db.dataBySession[db.activeSessionId] = be;
  db = associateTimerSessionEvent(db, db.activeSessionId, eventId).database;
  saveRaw(db);
}

/**
 * Bulk update existing solves for one event (active session) by id. Solves not
 * present in the `updates` array are left untouched; ids in `updates` that
 * don't exist in the event are silently dropped. Single read + single write —
 * used by the reanalyze migration.
 */
export function updateSolves(eventId: EventId, updates: Solve[]): void {
  if (updates.length === 0) return;
  const db = loadRaw();
  const be = activeByEvent(db);
  const existing = be[eventId];
  if (!existing || existing.length === 0) return;
  const byId = new Map<string, Solve>();
  for (const u of updates) byId.set(u.id, u);
  be[eventId] = existing.map(s => byId.get(s.id) ?? s);
  db.dataBySession[db.activeSessionId] = be;
  saveRaw(db);
}

/** A camera result may arrive after its solve was moved to another session. */
export function updateInactiveTimerSolve(eventId: EventId, id: string, patch: Partial<Solve>): void {
  const db = loadRaw();
  for (const [sessionId, byEvent] of Object.entries(db.dataBySession)) {
    if (sessionId === db.activeSessionId) continue;
    const solves = byEvent[eventId];
    const index = solves?.findIndex(solve => solve.id === id) ?? -1;
    if (index < 0 || !solves) continue;
    byEvent[eventId] = solves.map((solve,i) => i === index ? { ...solve, ...patch } : solve);
    saveRaw(db);
    return;
  }
}

/** Convenience: build a Solve. */
export function makeSolve(args: {
  timeMs: number;
  scramble: string;
  event: EventId;
  penalty?: Solve['penalty'];
  comment?: string;
}): Solve {
  return {
    id: newId(),
    timeMs: args.timeMs,
    penalty: args.penalty ?? 'ok',
    scramble: args.scramble,
    event: args.event,
    ts: Date.now(),
    comment: args.comment,
  };
}

/**
 * 按「打乱 + 用时」把一条**对战**成绩认回本机记录。
 *
 * 对战记分板和本机计时记录是两本账:前者只存数字,后者存整把(转动流 / 姿态流 /
 * 分段)。智能魔方那条路会把同一把按 Solo 的格式也留一份(见 `useBattleCubes`),
 * 所以对战那一行**可能**有对应的复盘 —— 但两边没有共用的 id。
 *
 * 与其给对战自己的持久化格式加一个 id(那是要迁移的),不如按内容认:同一条打乱
 * 加上**没取整的**用时。两把要撞,得是同一条打乱、还得毫秒的小数位一模一样。
 * 只认带转动流的那些 —— 没有转动流就没有复盘可看,认回来也没用。
 *
 * 认不回来返回 null,绝大多数把都这样(没连魔方就没有转动流)。
 */
export function battleReconKey(scramble: string, timeMs: number): string {
  return `${timeMs}|${scramble}`;
}

/**
 * 一个事件下所有**能复盘**的把,按上面那个键索引;`solves` 是同一次读出来的整份
 * 列表(复盘面板要拿它算个人分段均值)。整份记录只读一次 —— 逐行去查会把一次
 * localStorage 解析乘上行数。
 */
export function battleReconIndex(eventId: EventId): { index: Map<string, Solve>; solves: Solve[] } {
  const solves = loadAll()[eventId] ?? [];
  const index = new Map<string, Solve>();
  for (const s of solves) {
    if (s.moves && s.moves.length > 0 && s.scramble) index.set(battleReconKey(s.scramble, s.timeMs), s);
  }
  return { index, solves };
}

/* ---------- Re-exports from import_export.ts ---------- */
// So callers can do `import { importCstimerJson } from './storage/db'`.
export {
  importCstimerJson,
  exportCsv,
  exportTsv,
  exportSpeedstacks,
} from './import_export';

/** Online recordings keep the session selected at attempt start. */
const netSolveSavedListeners = new Set<(sessionId: string, solve: Solve) => void>();
export function subscribeNetSolveSaved(listener: (sessionId: string, solve: Solve) => void): () => void {
  netSolveSavedListeners.add(listener);
  return () => { netSolveSavedListeners.delete(listener); };
}
export async function saveNetSolve(sessionId: string, solve: Solve): Promise<void> {
  const db = loadRaw();
  const existingSession = Object.entries(db.dataBySession).find(([, events]) => Object.values(events).some(solves => solves?.some(item => item.id === solve.id)));
  const byEvent = existingSession?.[1] ?? db.dataBySession[sessionId];
  if (!byEvent) throw new Error('Unknown timer session');
  byEvent[solve.event] = upsertNetRecordedSolve(byEvent[solve.event] ?? [], solve);
  if (!saveRaw(db)) throw new TimerSessionWriteError();
  await flushTimerWrites();
  for (const listener of netSolveSavedListeners) listener(existingSession?.[0] ?? sessionId, solve);
}

export const netRecordingOutbox = new NetRecordingOutbox(record => saveNetSolve(record.context.sessionId, record.solve), createNetOutboxStorage());

netRecordingOutbox.setUploader(record => uploadNetRecordedAttempt(record, netBattleClient, {
  load: async () => { const raw = sessionStorage.getItem('net_battle_session'); return raw ? decodeNetBattleSession(JSON.parse(raw)) : null; },
}));

export function deleteSessionSolves(sessionId: string, event: EventId, ids: readonly string[]): boolean {
  const mutation = deleteTimerSessionSolves(loadRaw(), sessionId, event, new Set(ids));
  return mutation.changed && saveSolveChange(mutation.database);
}

/** Captured-session patch: late analysis must not write into the newly active group. */
export function updateSessionSolves(sessionId: string, event: EventId, updates: Solve[]): void {
  const db = loadRaw();
  const current = db.dataBySession[sessionId];
  if (!current) throw new TimerSessionWriteError();
  const patches = new Map(updates.map(solve => [solve.id, solve]));
  const next = { ...db, dataBySession: { ...db.dataBySession, [sessionId]: { ...current,
    [event]: (current[event] ?? []).map(solve => patches.has(solve.id) ? { ...solve, stageSegments: patches.get(solve.id)!.stageSegments } : solve),
  } } };
  if (!saveRaw(next)) throw new TimerSessionWriteError();
}
