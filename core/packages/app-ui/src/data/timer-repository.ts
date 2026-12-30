import { chunkedTimerRows, indexedTimerRows, TimerRecordStore, timerRecoveryAction, type TimerRecoveryAction, type TimerRows } from '@cuberoot/timer-ui/timer-storage';
import { decodeWatchTimerRecord, watchTimerSolve, type WatchTimerRecord } from '../watch-timer';
import { consumeTimerSeed, type TimerSeedTicket } from '@cuberoot/shared/timer/sync-seed';
import { advanceTimerAutoBackupCadence, TIMER_BACKUP_KEEP, type TimerLocalBackupEntry } from '@cuberoot/shared/timer/backup-client';
import { appendTimerImportSessions, type TimerImportPlan } from '@cuberoot/shared/timer/import-timer';
import { type QuickCrossChange, reanalyzeTimerSession } from '@cuberoot/shared/timer';
import { upsertNetRecordedSolve } from '@cuberoot/shared/timer';
import {
  MAX_TIMER_BACKUP_BYTES,
  activateTimerSession,
  activateTimerSessionForEvent,
  associateTimerSessionEvent,
  clearTimerSession,
  clearTimerSessionEvent,
  createAndActivateTimerSession,
  createTimerStoreData,
  decodeTimerStoreData,
  decodeTimerStoreUpdate,
  decodeTimerSolve,
  deleteTimerSession,
  deleteTimerSessionSolves,
  moveTimerSolveToSession,
  parseTimerStoreJson,
  renameTimerSession,
  restoreTimerHistorySolve,
  selectTimerEventSession,
  serializeTimerStoreData,
  summarizeTimerDatabase,
  timerDefaultSessionName,
  timerSessionSelectedEvent,
  saveTimerSessionScramble,
  timerSessionScramble,
  type TimerScrambleSourceKind,
  type TimerSessionScramble,
  type EventId,
  type Solve,
  type TimerSessionMutationFailure,
  type TimerSessionMutationResult,
  type TimerStoreData,
  type TimerStoreSettings,
} from '@cuberoot/shared/timer';

export interface TimerStoreDriver {
  /** Forget in-memory rows only. A new launch/retry must read the durable revision. */
  invalidate?(): void;
  createBackup?(data: TimerStoreData): Promise<void>;
  listBackups?(): Promise<TimerLocalBackupEntry[]>;
  readBackup?(key: string): Promise<string | undefined>;
  read(): Promise<unknown | undefined>;
  /** Last successful read or commit. Consumers must use immutable updates. */
  lastValidated?(): TimerStoreData | undefined;
  readRecovery(): Promise<unknown | undefined>;
  recoveryAction?(): TimerRecoveryAction;
  hasReceipt?(id: string): Promise<boolean>;
  write(data: TimerStoreData, canCommit?: () => boolean, receipt?: string): Promise<void>;
  writeWithRecovery(data: TimerStoreData, recovery: unknown, canCommit?: () => boolean, action?: 'restore' | 'import'): Promise<void>;
}

/** Functional updates merge nested preferences against the latest queued snapshot. */
export type TimerSettingsUpdate = Partial<TimerStoreSettings> | ((current: TimerStoreSettings) => Partial<TimerStoreSettings>);

export interface TimerImportPreview {
  current: ReturnType<typeof summarizeTimerDatabase>;
  incoming: ReturnType<typeof summarizeTimerDatabase>;
}

export interface TimerRepositoryEnvironment {
  now(): number;
  createId(): string;
  language(): 'en' | 'zh';
}

export class CorruptTimerStoreError extends Error {
  constructor() {
    super('Stored timer data is invalid');
    this.name = 'CorruptTimerStoreError';
  }
}

export type TimerSessionRepositoryFailure = TimerSessionMutationFailure | 'write-failure';

export class TimerSessionRepositoryError extends Error {
  constructor(
    readonly failure: TimerSessionRepositoryFailure,
    options?: ErrorOptions,
  ) {
    super(`Timer session operation failed: ${failure}`, options);
    this.name = 'TimerSessionRepositoryError';
  }
}

export interface TimerRepositorySessionSelection {
  data: TimerStoreData;
  sessionId: string | null;
}

function defaultEnvironment(): TimerRepositoryEnvironment {
  return {
    now: () => Date.now(),
    createId: () => globalThis.crypto?.randomUUID?.()
      ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`,
    language: () => navigator.language.toLowerCase().startsWith('zh') ? 'zh' : 'en',
  };
}

function replaceEventSolves(data: TimerStoreData, sessionId: string, event: EventId, solves: Solve[]): TimerStoreData {
  const { database } = data;
  const { dataBySession } = database;
  return {
    ...data,
    database: {
      ...database,
      dataBySession: { ...dataBySession, [sessionId]: { ...dataBySession[sessionId], [event]: solves } },
    },
  };
}

/** A received solve can have been moved to another session since delivery. */
function locateSolve(data: TimerStoreData, id: string) {
  for (const [sessionId, events] of Object.entries(data.database.dataBySession)) {
    for (const solves of Object.values(events)) {
      const solve = solves?.find(row => row.id === id);
      if (solve && solves) return { sessionId, solves, solve };
    }
  }
}

/**
 * Serial repository queue prevents two nearly simultaneous stop gestures or
 * imports from reading the same snapshot and dropping one write.
 */
export class TimerRepository {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly driver: TimerStoreDriver,
    private readonly environment: TimerRepositoryEnvironment = defaultEnvironment(),
  ) {}

  private run<T>(operation: () => Promise<T>): Promise<T> {
    const task = this.queue.then(operation, operation);
    this.queue = task.then(() => undefined, () => undefined);
    return task;
  }

  private async loadUnlocked(mode: 'snapshot' | 'detached' = 'snapshot'): Promise<TimerStoreData> {
    const raw = await this.driver.read();
    if (raw === undefined) {
      const created = createTimerStoreData(
        this.environment.now(),
        this.environment.createId(),
        this.environment.language(),
      );
      await this.driver.write(created);
      return created;
    }
    // The installed driver already validates the rows during its first read.
    // Only callers that may mutate their input need a separate object graph.
    const cached = mode === 'snapshot' ? this.driver.lastValidated?.() : undefined;
    const decoded = cached ?? decodeTimerStoreData(raw);
    if (!decoded) throw new CorruptTimerStoreError();
    const storedSchemaVersion = raw !== null && typeof raw === 'object'
      ? (raw as { schemaVersion?: unknown }).schemaVersion
      : undefined;
    if (storedSchemaVersion !== decoded.schemaVersion) await this.driver.write(decoded);
    return decoded;
  }

  // Queue ownership and the driver's revision check still apply. Keep raw reads
  // and arbitrary imports separate from these immutable, in-process edits.
  private async currentSnapshot(): Promise<TimerStoreData> {
    return this.driver.lastValidated?.() ?? this.loadUnlocked();
  }

  private async writeSessionData(
    data: TimerStoreData,
    options: { previous?: TimerStoreData; canCommit?: () => boolean } = {},
  ): Promise<TimerStoreData> {
    const decoded = options.previous ? decodeTimerStoreUpdate(options.previous, data) : decodeTimerStoreData(data);
    if (!decoded) throw new CorruptTimerStoreError();
    try {
      await this.driver.write(decoded, options.canCommit);
    } catch (cause) {
      throw new TimerSessionRepositoryError('write-failure', { cause });
    }
    return decoded;
  }

  private async persistSessionMutation(
    data: TimerStoreData,
    mutation: TimerSessionMutationResult,
    selectedSessionId: string | null = null,
    followGroupEvent = data.settings.autoEventForSession,
  ): Promise<TimerStoreData> {
    if (mutation.failure) throw new TimerSessionRepositoryError(mutation.failure);
    const effectiveEvent = timerSessionSelectedEvent(
      mutation.database,
      selectedSessionId,
      data.settings.event,
      followGroupEvent,
    );
    const profile = selectedSessionId && selectedSessionId !== data.database.activeSessionId
      ? mutation.database.sessions.find(item => item.id === selectedSessionId)?.scrambleSettings : undefined;
    const settingsChanged = effectiveEvent !== data.settings.event || !!profile;
    if (!mutation.changed && !settingsChanged) return data;
    return this.writeSessionData({
      ...data,
      database: mutation.database,
      settings: settingsChanged
        ? { ...data.settings, ...profile, event: effectiveEvent }
        : data.settings,
    }, { previous: data });
  }

  open(): Promise<TimerStoreData> {
    return this.run(() => {
      this.driver.invalidate?.();
      return this.loadUnlocked();
    });
  }

  load(): Promise<TimerStoreData> {
    return this.run(() => this.loadUnlocked());
  }

  save(data: TimerStoreData): Promise<TimerStoreData> {
    return this.run(async () => {
      const decoded = decodeTimerStoreData(data);
      if (!decoded) throw new CorruptTimerStoreError();
      await this.driver.write(decoded);
      return decoded;
    });
  }

  /** Durable receipt and solve share a transaction, including after clear/delete/import. */
  importWatchSolve(input: WatchTimerRecord): Promise<TimerStoreData> {
    return this.run(async () => {
      const record = decodeWatchTimerRecord(input);
      if (!record || !this.driver.hasReceipt) throw new Error('Invalid or unsupported watch record');
      const data = await this.currentSnapshot();
      const solve = watchTimerSolve(record);
      const received = await this.driver.hasReceipt(solve.id);
      const match = locateSolve(data, solve.id);
      let next = data;
      // A restored backup may contain a solve without a receipt. Feedback can
      // advance independently, but a deleted solve must never be resurrected.
      if (match && (record.reconRevision ?? 0) > (match.solve.watchReconRevision ?? 0)) {
        const updated = { ...match.solve, reconOk: record.reconOk, watchReconRevision: record.reconRevision };
        next = replaceEventSolves(data, match.sessionId, match.solve.event,
          match.solves.map(row => row === match.solve ? updated : row));
      } else if (received) {
        return data;
      } else if (!match) {
        const { database } = data;
        const sessionId = database.dataBySession[record.slot.sessionId]
          ? record.slot.sessionId : `watch-recovered-${record.slot.sessionId}`;
        const events = database.dataBySession[sessionId];
        if (!events) {
          const prefix = { en: 'Recovered ', zh: '已恢复 ' }[data.settings.language];
          const recovered = { id: sessionId, name: prefix + record.slot.sessionName, event: solve.event, createdTs: record.ts };
          next = { ...data, database: { ...database, sessions: [...database.sessions, recovered] } };
        }
        next = replaceEventSolves(next, sessionId, solve.event, [...(events?.[solve.event] ?? []), solve]);
      }
      const decoded = decodeTimerStoreUpdate(data, next);
      if (!decoded) throw new CorruptTimerStoreError();
      await this.driver.write(decoded, undefined, solve.id);
      return decoded;
    });
  }

  // Assign the ID at stop time so a pending write, live share, retry and
  // persisted history all refer to the same attempt, even for identical times.
  prepareSolve(input: Omit<Solve, 'id' | 'ts'>): Solve {
    return { ...input, id: this.environment.createId(), ts: this.environment.now() };
  }

  addSolve(input: Omit<Solve, 'id' | 'ts'>, targetSessionId?: string): Promise<TimerStoreData> {
    return this.savePreparedSolve(this.prepareSolve(input), targetSessionId);
  }

  savePreparedSolve(solve: Solve, targetSessionId?: string): Promise<TimerStoreData> {
    return this.run(async () => {
      let sessionId = targetSessionId;
      for (let attempt = 0; attempt < 2; attempt += 1) {
        const data = await this.currentSnapshot();
        // A competing window can change the active session during the retry.
        sessionId ??= data.database.activeSessionId;
        const byEvent = data.database.dataBySession[sessionId];
        if (!byEvent) throw new TimerSessionRepositoryError('unknown-session');
        const solves = byEvent[solve.event] ?? [];
        if (solves.some((entry) => entry.id === solve.id)) return data;
        const validated = decodeTimerSolve(solve, solve.event);
        if (!validated) throw new CorruptTimerStoreError();
        const list = [...solves, validated];
        if (solves.length && solves[solves.length - 1].ts > validated.ts) list.sort((a,b) => a.ts - b.ts);
        const decoded = replaceEventSolves(data, sessionId, solve.event, list);
        try {
          await this.driver.write(decoded);
          return decoded;
        } catch (error) {
          if (attempt === 1) {
            const confirmed = await this.loadUnlocked().catch(() => null);
            const confirmedSolves = confirmed?.database
              .dataBySession[sessionId]?.[solve.event] ?? [];
            if (confirmed && confirmedSolves.some((entry) => entry.id === solve.id)) {
              return confirmed;
            }
            throw error;
          }
        }
      }
      throw new Error('Unreachable timer write retry state');
    });
  }

  updateSolve(
    event: EventId,
    id: string,
    changes: Partial<Pick<Solve, 'penalty' | 'comment' | 'bld' | 'reconOk'>>,
  ): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const { activeSessionId, dataBySession } = data.database;
      const solves = dataBySession[activeSessionId][event] ?? [];
      const index = solves.findIndex(solve => solve.id === id);
      if (index === -1) return data;
      const original = solves[index];
      const updated = decodeTimerSolve({ ...original, ...changes, id, ts: original.ts }, event);
      if (!updated) throw new CorruptTimerStoreError();
      const list = solves.slice();
      list[index] = updated;
      const next = replaceEventSolves(data, activeSessionId, event, list);
      await this.driver.write(next);
      return next;
    });
  }

  deleteSolve(event: EventId, id: string): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const { activeSessionId, dataBySession } = data.database;
      const solves = dataBySession[activeSessionId][event] ?? [];
      const kept = solves.filter(solve => solve.id !== id);
      if (solves.length === kept.length) return data;
      const next = replaceEventSolves(data, activeSessionId, event, kept);
      await this.driver.write(next);
      return next;
    });
  }

  deleteSolves(sessionId: string, event: EventId, ids: readonly string[]): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const mutation = deleteTimerSessionSolves(data.database, sessionId, event, new Set(ids));
      if (mutation.failure) throw new TimerSessionRepositoryError(mutation.failure);
      if (!mutation.changed) return data;
      return this.writeSessionData({ ...data, database: mutation.database }, { previous: data });
    });
  }

  saveNetSolve(sessionId: string, solve: Solve): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const target = locateSolve(data, solve.id)?.sessionId ?? sessionId;
      const byEvent = data.database.dataBySession[target];
      if (!byEvent) throw new TimerSessionRepositoryError('unknown-session');
      const solves = upsertNetRecordedSolve(byEvent[solve.event] ?? [], solve);
      return this.writeSessionData(replaceEventSolves(data, target, solve.event, solves), { previous: data });
    });
  }

  // Older recordings were keyed by the timed solve, not by clip ID. Remember
  // the match for subsequent edits after the first write fills videoNotation.
  private linkedVideo?: { clip: string; id: string };

  saveVideoSolve(sessionId: string, solve: Solve): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const linked = this.linkedVideo?.clip === solve.id ? this.linkedVideo.id : solve.id;
      const match = locateSolve(data, linked);
      const target = match?.sessionId ?? sessionId;
      const byEvent = data.database.dataBySession[target];
      if (!byEvent) throw new TimerSessionRepositoryError('unknown-session');
      const event = match?.solve.event ?? solve.event;
      const solves = byEvent[event] ?? [];
      const previous = match?.solve ?? solves.find(item =>
        item.videoReconstruction === 'solved' && !item.videoNotation && item.timeMs === solve.timeMs
        && item.scramble === solve.scramble && JSON.stringify(item.moves) === JSON.stringify(solve.moves));
      if (previous && previous.videoReconstruction !== 'solved') return data;
      if (previous && previous.id !== solve.id) this.linkedVideo = { clip: solve.id, id: previous.id };
      const updated = previous
        ? solves.map(item => item === previous ? { ...item, videoNotation: solve.videoNotation, gyro: solve.gyro } : item)
        : [...restoreTimerHistorySolve(solves, solve).solves];
      return this.writeSessionData(replaceEventSolves(data, target, event, updated), { previous: data });
    });
  }

  restoreSolve(sessionId: string, solve: Solve): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const byEvent = data.database.dataBySession[sessionId];
      if (!byEvent) throw new TimerSessionRepositoryError('unknown-session');
      const restored = restoreTimerHistorySolve(byEvent[solve.event] ?? [], solve);
      if (!restored.changed) return data;
      const next = replaceEventSolves(data, sessionId, solve.event, [...restored.solves]);
      return this.writeSessionData(next, { previous: data });
    });
  }

  commitSeed(ticket: TimerSeedTicket, canCommit: () => boolean): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      if (!canCommit()) throw new Error('Seed request cancelled');
      const patch = consumeTimerSeed(data.settings, ticket);
      if (!patch) throw new Error('Seed position changed');
      const next = this.withSessionSettings(data, { ...data.settings, ...patch });
      await this.driver.write(next, canCommit);
      return next;
    });
  }

  private withSessionSettings(data: TimerStoreData, settings: TimerStoreSettings): TimerStoreData {
    const id = data.database.activeSessionId;
    const profile = data.database.sessions.find(item => item.id === id)?.scrambleSettings;
    const database = profile ? saveTimerSessionScramble(data.database, id, settings.event,
      timerSessionScramble(settings, profile.scrambleSource)) : data.database;
    return { ...data, database, settings };
  }

  updateSessionSource(
    sessionId: string, source: TimerScrambleSourceKind, ivyMode?: TimerSessionScramble['ivyMode'],
  ): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const profile = timerSessionScramble(data.settings, source);
      if (ivyMode && data.settings.event === 'ivy') profile.ivyMode = ivyMode;
      const database = saveTimerSessionScramble(data.database, sessionId, data.settings.event, profile);
      return database === data.database ? data : this.writeSessionData({ ...data, database }, { previous: data });
    });
  }

  updateSettings(changes: TimerSettingsUpdate): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const patch = typeof changes === 'function' ? changes(structuredClone(data.settings)) : changes;
      const candidate = this.withSessionSettings(data, { ...data.settings, ...patch });
      const decoded = decodeTimerStoreUpdate(data, candidate);
      if (!decoded) throw new CorruptTimerStoreError();
      await this.driver.write(decoded);
      return decoded;
    });
  }

  activateSession(sessionId: string, options?: { followGroupEvent: boolean }): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const mutation = activateTimerSession(data.database, sessionId);
      return this.persistSessionMutation(
        data,
        mutation,
        mutation.sessionId,
        options?.followGroupEvent,
      );
    });
  }

  /** Create and activate with one queued IndexedDB write. */
  createSession(name: string, event: EventId): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      let sessionId = this.environment.createId();
      let created = createAndActivateTimerSession(data.database, {
        id: sessionId,
        name,
        createdTs: this.environment.now(),
        fallbackName: timerDefaultSessionName(data.settings.language),
        event,
      });
      while (created.failure === 'duplicate-session-id') {
        sessionId = this.environment.createId();
        created = createAndActivateTimerSession(data.database, {
          id: sessionId,
          name,
          createdTs: this.environment.now(),
          fallbackName: timerDefaultSessionName(data.settings.language),
          event,
        });
      }
      if (created.failure) throw new TimerSessionRepositoryError(created.failure);
      return this.persistSessionMutation(
        data,
        created,
        created.sessionId,
      );
    });
  }

  renameSession(sessionId: string, name: string): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      return this.persistSessionMutation(
        data,
        renameTimerSession(data.database, sessionId, name),
      );
    });
  }

  clearSession(sessionId: string): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      return this.persistSessionMutation(data, clearTimerSession(data.database, sessionId));
    });
  }

  clearSessionEvent(sessionId: string, event: EventId): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      return this.persistSessionMutation(
        data,
        clearTimerSessionEvent(data.database, sessionId, event),
      );
    });
  }

  deleteSession(sessionId: string): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const mutation = deleteTimerSession(data.database, sessionId);
      return this.persistSessionMutation(data, mutation, mutation.sessionId);
    });
  }

  setSessionEvent(sessionId: string, event: EventId): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      return this.persistSessionMutation(
        data,
        associateTimerSessionEvent(data.database, sessionId, event),
      );
    });
  }

  activateSessionForEvent(event: EventId): Promise<TimerRepositorySessionSelection> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const mutation = activateTimerSessionForEvent(data.database, event);
      if (mutation.failure === 'no-matching-session') return { data, sessionId: null };
      const persisted = await this.persistSessionMutation(data, mutation);
      return { data: persisted, sessionId: mutation.sessionId };
    });
  }

  /**
   * Match Web's event/session coupling atomically: auto-match selects an
   * existing associated session when possible; otherwise the active session
   * is associated with the newly selected event.
   */
  selectEvent(event: EventId, quick?: QuickCrossChange): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      const selected = selectTimerEventSession(
        data.database,
        event,
        data.settings.autoSessionForEvent,
      );
      if (selected.failure) throw new TimerSessionRepositoryError(selected.failure);
      if (!quick && data.settings.event === event && !selected.changed) return data;
      const profile = selected.activeSessionId !== data.database.activeSessionId
        ? selected.database.sessions.find(item => item.id === selected.activeSessionId)?.scrambleSettings : undefined;
      const settings = { ...data.settings, ...profile, ...quick?.settings, event };
      const database = quick ? saveTimerSessionScramble(selected.database, selected.activeSessionId, event,
        timerSessionScramble(settings, quick.source)) : selected.database;
      return this.writeSessionData({ ...data, database, settings }, { previous: data });
    });
  }

  moveSolveToSession(solveId: string, targetSessionId: string): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.currentSnapshot();
      return this.persistSessionMutation(
        data,
        moveTimerSolveToSession(data.database, solveId, targetSessionId),
      );
    });
  }

  mergeEntries(merge: (database: TimerStoreData['database']) => TimerStoreData['database'], valid: () => boolean) {
    return this.run(async () => {
      const current = await this.loadUnlocked('detached');
      const database = merge(current.database);
      if (database === current.database) return current;
      return this.writeSessionData({ ...current, database }, { canCommit: valid });
    });
  }

  importSessions(sessions: TimerImportPlan['sessions'], canCommit: () => boolean = () => true): Promise<TimerStoreData> {
    return this.run(async () => {
      const data = await this.loadUnlocked('detached');
      const database = appendTimerImportSessions(data.database, sessions, { createId: this.environment.createId, now: this.environment.now, defaultName: timerDefaultSessionName(data.settings.language) });
      if (!canCommit()) throw new Error('Import cancelled');
      const next = decodeTimerStoreData({ ...data, database });
      if (!next) throw new CorruptTimerStoreError();
      await this.driver.writeWithRecovery(next, data, canCommit, 'import');
      return next;
    });
  }

  reanalyze(sessionId: string): Promise<{ data: TimerStoreData; scanned: number; updated: number }> {
    return this.run(async () => {
      const data = await this.loadUnlocked('detached');
      const byEvent = data.database.dataBySession[sessionId];
      if (!byEvent) throw new TimerSessionRepositoryError('unknown-session');
      const result = reanalyzeTimerSession(byEvent);
      const next = result.updated ? await this.writeSessionData({ ...data, database: { ...data.database,
        dataBySession: { ...data.database.dataBySession, [sessionId]: result.byEvent },
      } }) : data;
      return { data: next, scanned: result.scanned, updated: result.updated };
    });
  }

  createBackup(): Promise<void> {
    return this.run(async () => {
      if (!this.driver.createBackup) throw new Error('Backup storage unavailable');
      await this.driver.createBackup(await this.loadUnlocked());
    });
  }
  listBackups(): Promise<TimerLocalBackupEntry[]> {
    if (!this.driver.listBackups) return Promise.reject(new Error('Backup storage unavailable'));
    return this.driver.listBackups();
  }
  async restoreBackup(key: string, canCommit: () => boolean = () => true): Promise<TimerStoreData> {
    const text = await this.driver.readBackup?.(key);
    if (!text) throw new Error('Backup unavailable');
    return this.importJson(text, canCommit);
  }

  exportJson(): Promise<string> {
    return this.run(async () => serializeTimerStoreData(await this.loadUnlocked()));
  }

  private assertBackupSize(text: string): void {
    if (new TextEncoder().encode(text).byteLength > MAX_TIMER_BACKUP_BYTES) {
      throw new CorruptTimerStoreError();
    }
  }

  private async importContext(): Promise<{
    current: TimerStoreData;
    raw: unknown;
  }> {
    const raw = await this.driver.read();
    const decoded = raw === undefined ? undefined : decodeTimerStoreData(raw);
    return {
      current: decoded ?? createTimerStoreData(
        this.environment.now(),
        this.environment.createId(),
        this.environment.language(),
      ),
      raw,
    };
  }

  private migrationEnvironment(language: TimerStoreSettings['language']) {
    return {
      nowMs: this.environment.now(),
      sessionId: this.environment.createId(),
      language,
    };
  }

  previewImport(text: string): Promise<TimerImportPreview> {
    return this.run(async () => {
      this.assertBackupSize(text);
      const { current } = await this.importContext();
      const incoming = parseTimerStoreJson(text, current.settings, this.migrationEnvironment(current.settings.language));
      if (!incoming) throw new CorruptTimerStoreError();
      return {
        current: summarizeTimerDatabase(current.database),
        incoming: summarizeTimerDatabase(incoming.database),
      };
    });
  }

  importJson(text: string, canCommit: () => boolean = () => true): Promise<TimerStoreData> {
    return this.run(async () => {
      this.assertBackupSize(text);
      const { current, raw } = await this.importContext();
      const parsed = parseTimerStoreJson(text, current.settings, this.migrationEnvironment(current.settings.language));
      if (!parsed) throw new CorruptTimerStoreError();
      if (!canCommit()) throw new Error('Import cancelled');
      await this.driver.writeWithRecovery(parsed, raw, canCommit, 'restore');
      return parsed;
    });
  }

  importRecoveryAction(): Promise<TimerRecoveryAction | null> {
    return this.run(async () => {
      if (!decodeTimerStoreData(await this.driver.readRecovery())) return null;
      return this.driver.recoveryAction?.() ?? 'unknown';
    });
  }

  async hasImportRecovery(): Promise<boolean> {
    return (await this.importRecoveryAction()) !== null;
  }

  restoreImportRecovery(): Promise<TimerStoreData> {
    return this.run(async () => {
      const recovery = decodeTimerStoreData(await this.driver.readRecovery());
      if (!recovery) throw new CorruptTimerStoreError();
      await this.driver.writeWithRecovery(recovery, undefined);
      return recovery;
    });
  }
}

const DB_NAME = 'cuberoot-mobile';
const DB_VERSION = 1;
const STORE_NAME = 'app-state';
const TIMER_KEY = 'timer';
const RECOVERY_KEY = 'timer-before-import';

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error('IndexedDB transaction failed'));
    transaction.onabort = () => reject(transaction.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open IndexedDB'));
    request.onblocked = () => reject(new Error('IndexedDB upgrade is blocked'));
  });
}

let installedRows: TimerRows | undefined;
export function configureTimerStorage(rows?: TimerRows) { installedRows = rows; }

export class IndexedDbTimerStoreDriver implements TimerStoreDriver {
  private records?: TimerRecordStore;
  private committed?: TimerStoreData;
  invalidate() {
    this.records = undefined;
    this.committed = undefined;
  }
  lastValidated() { return this.committed; }
  private get current() {
    return this.records ??= new TimerRecordStore(installedRows
      ? chunkedTimerRows(installedRows) : indexedTimerRows('cuberoot-installed-timer'));
  }
  private async commit(data: TimerStoreData, extras: Record<string, string | undefined>, canCommit?: () => boolean) {
    try {
      await this.current.save(data, extras, canCommit);
      this.committed = data;
    } catch (error) {
      // A conflict or a lost native acknowledgement can leave both the row
      // revision and the decoded snapshot stale. Read back before retrying.
      this.invalidate();
      throw error;
    }
  }
  private async legacy(key: string) {
    const db = await openDatabase();
    try { return await requestResult(db.transaction(STORE_NAME).objectStore(STORE_NAME).get(key)); }
    finally { db.close(); }
  }
  async createBackup(data: TimerStoreData): Promise<void> {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, 'readwrite'); const done = transactionDone(transaction);
      const store = transaction.objectStore(STORE_NAME);
      const backups = (await requestResult(store.get('timer-backups')) ?? []) as Array<TimerLocalBackupEntry & { json: string }>;
      const ts = Date.now(); const json = JSON.stringify(data.database);
      store.put([{ key: crypto.randomUUID(), ts, size: new TextEncoder().encode(json).byteLength, json }, ...backups].slice(0, TIMER_BACKUP_KEEP), 'timer-backups');
      await done;
    } finally { db.close(); }
  }
  private async backupEntries(): Promise<Array<TimerLocalBackupEntry & { json: string }>> {
    const db = await openDatabase();
    try {
      const transaction = db.transaction(STORE_NAME, 'readonly'); const done = transactionDone(transaction);
      const rows = await requestResult(transaction.objectStore(STORE_NAME).get('timer-backups')) ?? [];
      await done; return rows;
    } finally { db.close(); }
  }
  async listBackups(): Promise<TimerLocalBackupEntry[]> { return (await this.backupEntries()).map(({ json, ...entry }) => entry); }
  async readBackup(key: string): Promise<string | undefined> { return (await this.backupEntries()).find(entry => entry.key === key)?.json; }

  async read(): Promise<unknown | undefined> {
    const stored = await this.current.load();
    if (stored) {
      if (!this.committed) {
        this.committed = decodeTimerStoreData(stored) ?? undefined;
        if (this.committed) this.current.useValidatedRows(stored, this.committed);
      }
      return stored;
    }
    // Retain the previous store unchanged. Never initialize over unreadable data.
    const raw = await this.legacy(TIMER_KEY);
    if (raw === undefined) return undefined;
    const data = decodeTimerStoreData(raw);
    if (!data) return raw;
    const counter = await this.legacy('timer-backup-counter');
    await this.commit(data, { counter: String(counter ?? 0) });
    return data;
  }

  async hasReceipt(id: string): Promise<boolean> {
    await this.current.load();
    return !!this.current.get('receipt:' + id) || await this.legacy('receipt:' + id) === true;
  }

  async write(data: TimerStoreData, canCommit?: () => boolean, receipt?: string): Promise<void> {
    const previous = await this.current.load();
    const before = previous ? summarizeTimerDatabase(previous.database).solveCount : 0;
    const added = Math.max(0, summarizeTimerDatabase(data.database).solveCount - before);
    const cadence = advanceTimerAutoBackupCadence(Number(this.current.get('counter') ?? 0), added, data.settings.autoBackupEvery);
    const extras: Record<string,string> = { counter: String(cadence.next) };
    if (receipt) extras['receipt:' + receipt] = '1';
    await this.commit(data, extras, canCommit);
    if (added && typeof window !== 'undefined') window.dispatchEvent(new Event('timer-saved'));
    if (cadence.due) await this.createBackup(data).catch(() => undefined);
  }

  async readRecovery(): Promise<unknown | undefined> {
    await this.current.load();
    const copy = this.current.get(RECOVERY_KEY);
    return copy === undefined ? this.legacy(RECOVERY_KEY) : JSON.parse(copy) ?? undefined;
  }

  recoveryAction() {
    return timerRecoveryAction(this.current.get('recoveryAction'));
  }

  async writeWithRecovery(data: TimerStoreData, recovery: unknown, canCommit?: () => boolean, action?: 'restore' | 'import'): Promise<void> {
    await this.commit(data, { [RECOVERY_KEY]: JSON.stringify(recovery ?? null), recoveryAction: action }, canCommit);
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('timer-saved'));
  }
}
