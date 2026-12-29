import { resetTimerSyncSeed, timerSeedTicket } from '@cuberoot/shared/timer/sync-seed';
import { describe, expect, it } from 'vitest';

import {
  MAX_TIMER_BACKUP_BYTES,
  resetTimerStoreSettings,
  quickCrossChange,
  TIMER_SCRAMBLE_CLICK_ACTIONS,
  activeTimerSolves,
  createTimerManualEntryDraft,
  timerWcaCompetitionScrambleSlotIdentity,
  validateTimerManualEntry,
  type TimerDatabase,
  type TimerStoreData,
} from '@cuberoot/shared/timer';
import {
  CorruptTimerStoreError,
  TimerRepository,
  TimerSessionRepositoryError,
  type TimerStoreDriver,
} from './timer-repository';

class MemoryDriver implements TimerStoreDriver {
  data: TimerStoreData | unknown | undefined;
  recovery: unknown | undefined;
  failWrites = false;
  failWritesRemaining = 0;
  commitThenFailOnce = false;
  writeCount = 0;

  async read(): Promise<unknown | undefined> {
    return structuredClone(this.data);
  }

  async write(data: TimerStoreData): Promise<void> {
    if (this.failWrites) throw new Error('disk full');
    if (this.failWritesRemaining > 0) {
      this.failWritesRemaining -= 1;
      throw new Error('transient write failure');
    }
    this.writeCount += 1;
    this.data = structuredClone(data);
    if (this.commitThenFailOnce) {
      this.commitThenFailOnce = false;
      throw new Error('ambiguous write completion');
    }
  }

  async readRecovery(): Promise<unknown | undefined> {
    return structuredClone(this.recovery);
  }

  async writeWithRecovery(data: TimerStoreData, recovery: unknown): Promise<void> {
    if (this.failWrites) throw new Error('disk full');
    this.writeCount += 1;
    this.recovery = structuredClone(recovery);
    this.data = structuredClone(data);
  }
}

function repository(driver = new MemoryDriver()) {
  let now = 100;
  let id = 0;
  return {
    driver,
    repo: new TimerRepository(driver, {
      now: () => now++,
      createId: () => `id-${id++}`,
      language: () => 'en',
    }),
  };
}

describe('mobile timer repository contract', () => {
  it('retains a disabled smart cube turn sound across restarts', async () => {
    const { repo, driver } = repository();
    expect((await repo.load()).settings.liveCubeTurnSound).toBe(true);
    await repo.updateSettings({ liveCubeTurnSound: false });
    expect((await repository(driver).repo.load()).settings.liveCubeTurnSound).toBe(false);
  });

  it('seed retries preserve position across failed, ambiguous and cancelled writes', async () => {
    const { repo, driver } = repository();
    await repo.updateSettings(current => resetTimerSyncSeed(current, 'seed'));
    const ticket = timerSeedTicket((await repo.load()).settings)!;
    driver.failWrites = true;
    await expect(repo.commitSeed(ticket, () => true)).rejects.toThrow('disk full');
    expect((await repo.load()).settings.syncSeedCounter).toBe(0);
    driver.failWrites = false;
    await expect(repo.commitSeed(ticket, () => false)).rejects.toThrow('cancelled');
    driver.commitThenFailOnce = true;
    await expect(repo.commitSeed(ticket, () => true)).rejects.toThrow('ambiguous');
    expect((await repo.commitSeed(ticket, () => true)).settings.syncSeedCounter).toBe(1);
    await repo.updateSettings(current => resetTimerSyncSeed(current));
    await expect(repo.commitSeed(ticket, () => true)).rejects.toThrow('position changed');
    expect((await repo.load()).settings.syncSeedCounter).toBe(0);
  });
  it('checks import ownership inside the repository queue before committing', async () => {
    const { repo, driver } = repository();
    const before = await repo.load();
    const text = await repo.exportJson();
    const count = driver.writeCount;
    await expect(repo.importJson(text, () => false)).rejects.toThrow('Import cancelled');
    expect(await repo.load()).toEqual(before);
    expect(driver.writeCount).toBe(count);
  });
  it('appends imported groups atomically, keeps empty groups and leaves the original group active', async () => {
    const { repo, driver } = repository(); const before = await repo.load();
    const imported = [{ name: 'Imported', event: '222' as const, solves: [{ id:'incoming', event:'333' as const, timeMs: 1000, penalty:'ok' as const, ts: 10, scramble:'R' }] }, { name: 'Empty', solves: [] }];
    driver.failWrites = true;
    await expect(repo.importSessions(imported)).rejects.toThrow();
    expect(await repo.load()).toEqual(before);
    driver.failWrites = false;
    const after = await repo.importSessions(imported);
    expect(after.database.activeSessionId).toBe(before.database.activeSessionId);
    expect(after.database.sessions.map(session => session.name)).toEqual(['Default','Imported','Empty']);
    expect(after.database.dataBySession[after.database.sessions[1].id]['222']?.[0].event).toBe('222');
    expect(after.database.dataBySession[after.database.sessions[2].id]).toEqual({});
  });

  it('saves a recorded online attempt in its original session and only updates its penalty on retry', async () => {
    const { repo } = repository();
    const original = (await repo.load()).database.activeSessionId;
    const solve = { id: 'net-attempt', ts: 123, timeMs: 1000, penalty: 'ok' as const,
      scramble: 'R', event: '333' as const, moves: [{ m: "R'", ts: 0 }] };
    await repo.createSession('Another session', '333');
    await repo.saveNetSolve(original, solve);
    const other = (await repo.load()).database.activeSessionId;
    await repo.saveNetSolve(other, { ...solve, ts: 999, moves: undefined, penalty: '+2' });
    const data = await repo.load();
    expect(data.database.activeSessionId).not.toBe(original);
    expect(activeTimerSolves(data, '333')).toEqual([]);
    await repo.activateSession(original);
    expect(activeTimerSolves(await repo.load(), '333')).toEqual([{ ...solve, penalty: '+2' }]);
  });

  it('resets preferences in queue without changing solves, sessions, recovery, or host preferences', async () => {
    const { repo, driver } = repository();
    await repo.addSolve({ timeMs: 1234, penalty: 'ok', scramble: 'R', event: '333' });
    await repo.updateSettings({ event: '222', language: 'zh', theme: 'dark', metronomeBpm: 600,
      soundsEnabled: true, inspectionBeepAt: [5], keymap: { startStop: null }, dailySolveGoal: 50 });
    const before = await repo.load();
    driver.recovery = { marker: 'existing import recovery' };
    await Promise.all([
      repo.updateSettings({ language: 'en' }),
      repo.updateSettings(resetTimerStoreSettings),
      repo.addSolve({ timeMs: 2345, penalty: '+2', scramble: 'U', event: '333' }),
    ]);
    const after = await repo.load();
    expect(after.database.sessions).toEqual(before.database.sessions);
    expect(after.database.activeSessionId).toBe(before.database.activeSessionId);
    expect(activeTimerSolves(after, '333').map(s => s.timeMs)).toEqual([1234, 2345]);
    expect(after.settings).toMatchObject({ event: '222', language: 'en', theme: 'dark', metronomeBpm: 600,
      soundsEnabled: false, inspectionBeepAt: [], keymap: {}, dailySolveGoal: null });
    expect(driver.recovery).toEqual({ marker: 'existing import recovery' });
    const restarted = repository(driver).repo;
    expect((await restarted.load()).settings).toEqual(after.settings);
    await restarted.updateSettings({ soundsEnabled: true });
    driver.failWrites = true;
    await expect(restarted.updateSettings(resetTimerStoreSettings)).rejects.toThrow('disk full');
    expect((await restarted.load()).settings.soundsEnabled).toBe(true);
  });

  it('persists reconstruction feedback without dropping moves or device provenance', async () => {
    const { repo } = repository();
    const data = await repo.addSolve({
      timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333',
      moves: [{ m: "R'", ts: 0 }],
      device: { name: 'GAN test', model: 'gan-v4' },
    });
    const solve = activeTimerSolves(data, '333')[0]!;
    const accepted = activeTimerSolves(await repo.updateSolve('333', solve.id, { reconOk: false }), '333')[0]!;
    expect(accepted).toEqual({ ...solve, reconOk: false });
    const cleared = activeTimerSolves(await repo.updateSolve('333', solve.id, { reconOk: undefined }), '333')[0]!;
    expect(cleared.reconOk).toBeUndefined();
    expect(cleared.moves).toEqual(solve.moves);
    expect(cleared.device).toEqual(solve.device);
  });
  it('creates and persists an empty store on first load', async () => {
    const { driver, repo } = repository();
    const data = await repo.load();
    expect(data.database.activeSessionId).toBe('id-0');
    expect(data.settings.scrambleClickAction).toBe('start');
    expect(data.settings).toMatchObject({ showCubePreview: true, prefer3D: false });
    expect(driver.data).toEqual(data);
  });

  it('serializes concurrent additions without losing a solve', async () => {
    const { repo } = repository();
    await Promise.all([
      repo.addSolve({ timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' }),
      repo.addSolve({ timeMs: 2_000, penalty: '+2', scramble: 'U', event: '333' }),
    ]);
    expect(activeTimerSolves(await repo.load(), '333').map((solve) => solve.timeMs)).toEqual([1_000, 2_000]);
  });

  it('retries one failed solve write without losing or duplicating the solve', async () => {
    const { driver, repo } = repository();
    await repo.load();
    driver.failWritesRemaining = 1;
    await repo.addSolve({ timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' });
    expect(activeTimerSolves(await repo.load(), '333')).toHaveLength(1);

    driver.commitThenFailOnce = true;
    await repo.addSolve({ timeMs: 2_000, penalty: 'ok', scramble: 'U', event: '333' });
    expect(activeTimerSolves(await repo.load(), '333').map((solve) => solve.timeMs)).toEqual([1_000, 2_000]);
  });

  it.each(['video-clip', 'legacy'])('updates the same %s recording after editing its grip and solution', async id => {
    const { repo, driver } = repository();
    const session = (await repo.load()).database.activeSessionId;
    const solved = { id, ts: 100, timeMs: 1000, event: '333' as const, scramble: "R'", moves: [{m: 'R', ts: 1000}],
      penalty: '+2' as const, videoReconstruction: 'solved' as const };
    await repo.saveVideoSolve(session, solved);
    const save = (text: string, grip: string) => repo.saveVideoSolve(session, {
      ...solved, id: 'video-clip', ts: 200, penalty: 'ok', videoNotation: { method: 'cfop', grip,
        result: { text, scramble: "R'", inspection: grip, turns: 1, stm: 1, seconds: 1, tps: 1, rotations: [],
          lines: [], blindPairs: 0, cameraNotation: true } },
    });
    await save('R', '');
    await save("y F", 'y');
    const rows = activeTimerSolves(await repository(driver).repo.load(), '333');
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ id, ts: 100, penalty: '+2', videoNotation: { grip: 'y', result: { text: 'y F' } } });
  });

  it('retains the timed solve identity across delayed retries and identical manual additions', async () => {
    const { driver, repo } = repository();
    const session = (await repo.load()).database.activeSessionId;
    const input = { timeMs: 0, penalty: 'ok' as const, scramble: 'R', event: '333' as const };
    const timed = repo.prepareSolve(input);
    driver.failWritesRemaining = 2;
    await expect(repo.savePreparedSolve(timed, session)).rejects.toThrow('transient write failure');
    await repo.addSolve(input, session);
    await repo.savePreparedSolve(timed, session);
    const solves = activeTimerSolves(await repo.savePreparedSolve(timed, session), '333');
    expect(solves).toHaveLength(2);
    expect(solves.filter(s => s.id === timed.id)).toEqual([timed]);
  });

  it('can save once after a persistent failure is cleared', async () => {
    const { driver, repo } = repository();
    await repo.load();
    const solve = { timeMs: 1_000, penalty: 'ok' as const, scramble: 'R', event: '333' as const };
    driver.failWritesRemaining = 2;
    await expect(repo.addSolve(solve)).rejects.toThrow('transient write failure');

    await repo.addSolve(solve);
    expect(activeTimerSolves(await repo.load(), '333')).toHaveLength(1);
  });

  it('confirms a final ambiguous write before exposing a retry', async () => {
    const { driver, repo } = repository();
    await repo.load();
    driver.failWritesRemaining = 1;
    driver.commitThenFailOnce = true;

    await repo.addSolve({ timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' });
    expect(activeTimerSolves(await repo.load(), '333')).toHaveLength(1);
  });

  it('retries pending solves into their original sessions', async () => {
    const { driver, repo } = repository();
    const first = await repo.load();
    const firstId = first.database.activeSessionId;
    const second = await repo.createSession('Second', '222');
    const secondId = second.database.activeSessionId;
    const third = await repo.createSession('Third', '333oh');
    const thirdId = third.database.activeSessionId;

    driver.failWritesRemaining = 2;
    const firstSolve = { timeMs: 1_000, penalty: 'ok' as const, scramble: 'R', event: '333' as const };
    await expect(repo.addSolve(firstSolve, firstId)).rejects.toThrow('transient write failure');
    await repo.addSolve(firstSolve, firstId);
    await repo.addSolve({ timeMs: 2_000, penalty: 'ok', scramble: 'U', event: '222' }, secondId);

    const data = await repo.load();
    expect(data.database.activeSessionId).toBe(thirdId);
    expect(data.database.dataBySession[firstId]?.['333']).toHaveLength(1);
    expect(data.database.dataBySession[secondId]?.['222']).toHaveLength(1);
    expect(data.database.dataBySession[thirdId]?.['333']).toBeUndefined();
  });

  it('does not redirect a pending solve when its original session was deleted', async () => {
    const { repo } = repository();
    const first = await repo.load();
    const firstId = first.database.activeSessionId;
    await repo.createSession('Second', '222');
    await repo.deleteSession(firstId);

    await expect(repo.addSolve(
      { timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' },
      firstId,
    )).rejects.toMatchObject({ failure: 'unknown-session' });
  });

  it('round-trips the shared smart-cube reconstruction payload', async () => {
    const { repo } = repository();
    const stageSegments = {
      crossDoneMs: 300, f2lDoneMs: 700, ollDoneMs: 900, solvedMs: 1_000,
      crossMs: 300, f2lMs: 400, ollMs: 200, pllMs: 100,
      crossHtm: 4, f2lHtm: 8, ollHtm: 7, pllHtm: 11,
      crossSide: 'D-cross', ollCase: 'OLL skip', pllCase: 'PLL T',
    };
    await repo.addSolve({
      device: { model: 'gan-v4', name: 'GAN 16 ui' },
      event: '333',
      moves: [{ m: 'R', ts: 0 }, { m: "R'", ts: 1_000 }],
      penalty: 'ok',
      scramble: 'R',
      stageSegments,
      timeMs: 1_000,
    });

    expect(activeTimerSolves(await repo.load(), '333')[0]).toMatchObject({
      device: { model: 'gan-v4', name: 'GAN 16 ui' },
      moves: [{ m: 'R', ts: 0 }, { m: "R'", ts: 1_000 }],
      stageSegments,
    });
  });

  it('persists the exact reviewed WCA occurrence identity even when move text repeats', async () => {
    const { repo } = repository();
    const firstSlot = timerWcaCompetitionScrambleSlotIdentity({
      competitionId: 'BrockportBolt2025', eventId: '333', roundTypeId: '1',
      groupId: 'A', isExtra: false, scrambleNumber: 1,
    });
    const secondSlot = timerWcaCompetitionScrambleSlotIdentity({
      competitionId: 'BrockportBolt2025', eventId: '333', roundTypeId: '1',
      groupId: 'A', isExtra: false, scrambleNumber: 2,
    });
    expect(firstSlot).not.toBe(secondSlot);

    await repo.addSolve({
      timeMs: 1_234,
      penalty: 'ok',
      scramble: "R U R'",
      event: '333',
      scrambleSource: { kind: 'wca', identity: firstSlot },
    });
    const saved = activeTimerSolves(await repo.load(), '333')[0]!;
    expect(saved.scramble).toBe("R U R'");
    expect(saved.scrambleSource).toEqual({ kind: 'wca', identity: firstSlot });
    expect(saved.scrambleSource?.identity).not.toBe(secondSlot);
  });

  it('persists every shared manual-entry result shape without losing metadata', async () => {
    const { repo } = repository();
    const normal = validateTimerManualEntry({
      ...createTimerManualEntryDraft('333', "R U R'"),
      comment: 'judge note',
      penalty: 'DNS',
      time: '12.34',
    }).value;
    const fmc = validateTimerManualEntry({
      ...createTimerManualEntryDraft('333fm', "R U R' U'"),
      comment: 'transcribed',
      fmcSolution: "U R U' R'",
    }).value;
    const mbld = validateTimerManualEntry({
      ...createTimerManualEntryDraft('333mbld', 'multi scramble'),
      mbldAttempted: '2',
      mbldSolved: '1',
      time: '10:00',
    }).value;
    if (!normal || !fmc || !mbld) throw new Error('valid shared manual-entry fixture rejected');

    await repo.addSolve(normal);
    await repo.addSolve(fmc);
    await repo.addSolve(mbld);

    const data = await repo.load();
    expect(activeTimerSolves(data, '333')[0]).toMatchObject({
      comment: 'judge note',
      event: '333',
      penalty: 'DNS',
      scramble: "R U R'",
      timeMs: 12_340,
    });
    expect(activeTimerSolves(data, '333fm')[0]).toMatchObject({
      comment: "U R U' R'\ntranscribed",
      event: '333fm',
      penalty: 'ok',
      timeMs: 4_000,
    });
    expect(activeTimerSolves(data, '333mbld')[0]).toMatchObject({
      event: '333mbld',
      mbld: { solved: 1, attempted: 2 },
      penalty: 'DNF',
      timeMs: 600_000,
    });
  });

  it('persists a flat v1 app envelope as nested v2 on load', async () => {
    const driver = new MemoryDriver();
    driver.data = {
      schemaVersion: 1,
      sessions: [{ id: 'legacy', name: 'Legacy', createdTs: 1 }],
      activeSessionId: 'legacy',
      dataBySession: { legacy: {} },
      settings: { event: '333', inspectionSec: 0, holdMs: 300, language: 'en', theme: 'system' },
    };
    const { repo } = repository(driver);

    await expect(repo.load()).resolves.toMatchObject({ schemaVersion: 2, database: { version: 3 } });
    expect(driver.data).toMatchObject({ schemaVersion: 2, database: { version: 3 } });
    expect((driver.data as TimerStoreData).settings.statsRollingColumns).toEqual(['ao5', 'ao12']);
    expect((driver.data as TimerStoreData).settings.scrambleClickAction).toBe('start');
    expect((driver.data as TimerStoreData).settings).toMatchObject({
      showCubePreview: true,
      prefer3D: false,
      timerFont: 'lcd', timerFontScale: 1, scrambleFont: 'liberation', scrambleFontScale: 1,
    });
  });

  it('round-trips typography and normalizes invalid stored values without changing solves', async () => {
    const driver = new MemoryDriver();
    const { repo } = repository(driver);
    await repo.addSolve({ timeMs: 12340, penalty: 'ok', scramble: 'R', event: '333' });
    const fonts = { timerFont: 'sans', timerFontScale: 1.5, scrambleFont: 'mono', scrambleFontScale: 1.25 } as const;
    await repo.updateSettings(fonts);
    await repo.updateSettings(current => ({ soloLayout: { ...current.soloLayout, timerGap: 48, cubeScale: 1.5 } }));
    const loaded = await repository(driver).repo.load();
    expect(loaded.settings).toMatchObject(fonts);
    expect(loaded.settings.soloLayout).toMatchObject({ timerGap: 48, cubeScale: 1.5 });
    const solves = activeTimerSolves(loaded, '333');
    (driver.data as TimerStoreData).settings = { ...loaded.settings,
      timerFont: 'invalid' as 'sans', timerFontScale: Infinity, scrambleFontScale: 20 };
    const normalized = await repository(driver).repo.load();
    expect(normalized.settings).toMatchObject({ timerFont: 'lcd', timerFontScale: 1, scrambleFont: 'mono', scrambleFontScale: 2.5 });
    expect(activeTimerSolves(normalized, '333')).toEqual(solves);
  });
  it('updates penalty/comment and deletes one solve', async () => {
    const { repo } = repository();
    let data = await repo.addSolve({ timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' });
    const sessionId = data.database.activeSessionId;
    const solve = activeTimerSolves(data, '333')[0];
    data = await repo.updateSolve('333', solve.id, { penalty: 'DNF', comment: 'turn' });
    expect(activeTimerSolves(data, '333')[0]).toMatchObject({ penalty: 'DNF', comment: 'turn' });
    data = await repo.deleteSolve('333', solve.id);
    expect(activeTimerSolves(data, '333')).toEqual([]);
    data = await repo.restoreSolve(sessionId, solve);
    expect(activeTimerSolves(data, '333')).toEqual([solve]);
    await expect(repo.restoreSolve(sessionId, solve)).resolves.toEqual(data);
  });

  it('serializes field-level solve updates without reverting a sibling field', async () => {
    const { repo } = repository();
    const created = await repo.addSolve({ timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' });
    const solve = activeTimerSolves(created, '333')[0];

    await Promise.all([
      repo.updateSolve('333', solve.id, { penalty: '+2' }),
      repo.updateSolve('333', solve.id, { comment: 'PB' }),
    ]);

    expect(activeTimerSolves(await repo.load(), '333')[0]).toMatchObject({
      comment: 'PB',
      penalty: '+2',
    });
  });

  it('clears only the requested event in the active session', async () => {
    const { repo } = repository();
    await repo.addSolve({ timeMs: 2_220, penalty: 'ok', scramble: "R U R'", event: '222' });
    let data = await repo.addSolve({ timeMs: 3_330, penalty: 'ok', scramble: 'R U', event: '333' });
    const activeSessionId = data.database.activeSessionId;

    data = await repo.clearSessionEvent(activeSessionId, '222');
    expect(activeTimerSolves(data, '222')).toEqual([]);
    expect(activeTimerSolves(data, '333').map((solve) => solve.timeMs)).toEqual([3_330]);

    const unchanged = await repo.clearSessionEvent(activeSessionId, '222');
    expect(activeTimerSolves(unchanged, '333').map((solve) => solve.timeMs)).toEqual([3_330]);
  });

  it('persists the active event and isolates solve mutations by event bucket', async () => {
    const { repo } = repository();
    await repo.updateSettings({
      event: '222',
      manualScrambles: "R U R'\nF2",
      scramble222Mode: 'wca',
      scramble222Type: 'eg1',
      genByStepsOn: true,
      genStepsMetric: 'qtm',
      genSteps: [10, 11, 12],
      scrambleClickAction: 'next',
    });
    await repo.addSolve({ timeMs: 2_220, penalty: 'ok', scramble: "R U R'", event: '222' });
    await repo.addSolve({ timeMs: 3_330, penalty: 'ok', scramble: 'R U', event: '333' });

    let data = await repo.load();
    expect(data.settings.event).toBe('222');
    expect(data.settings.manualScrambles).toBe("R U R'\nF2");
    expect(data.settings.scramble222Mode).toBe('wca');
    expect(data.settings.scramble222Type).toBe('eg1');
    expect(data.settings.genByStepsOn).toBe(true);
    expect(data.settings.genStepsMetric).toBe('qtm');
    expect(data.settings.genSteps).toEqual([10, 11, 12]);
    expect(data.settings.scrambleClickAction).toBe('next');
    expect(activeTimerSolves(data, '222').map((solve) => solve.timeMs)).toEqual([2_220]);
    expect(activeTimerSolves(data, '333').map((solve) => solve.timeMs)).toEqual([3_330]);

    const twoByTwo = activeTimerSolves(data, '222')[0];
    data = await repo.updateSolve(twoByTwo.event, twoByTwo.id, { penalty: '+2', comment: '222 only' });
    expect(activeTimerSolves(data, '222')[0]).toMatchObject({ penalty: '+2', comment: '222 only' });
    expect(activeTimerSolves(data, '333')[0].penalty).toBe('ok');
    expect(activeTimerSolves(data, '333')[0]).not.toHaveProperty('comment');

    data = await repo.deleteSolve(twoByTwo.event, twoByTwo.id);
    expect(activeTimerSolves(data, '222')).toEqual([]);
    expect(activeTimerSolves(data, '333')).toHaveLength(1);
  });

  it('round-trips export/import and rejects corrupt data without overwriting it', async () => {
    const source = repository();
    await source.repo.addSolve({ timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333' });
    const backup = await source.repo.exportJson();

    const target = repository();
    await target.repo.addSolve({ timeMs: 2_000, penalty: 'ok', scramble: 'U', event: '333' });
    await target.repo.importJson(backup);
    expect(activeTimerSolves(await target.repo.load(), '333')).toHaveLength(1);
    expect(activeTimerSolves(target.driver.recovery as TimerStoreData, '333')[0].timeMs).toBe(2_000);
    const previous = structuredClone(target.driver.data);
    await expect(target.repo.importJson('{bad')).rejects.toBeInstanceOf(CorruptTimerStoreError);
    expect(target.driver.data).toEqual(previous);
  });

  it('previews website backups, preserves app preferences, and can undo an import', async () => {
    const target = repository();
    await target.repo.updateSettings({ language: 'zh', theme: 'dark' });
    await target.repo.addSolve({ timeMs: 2_000, penalty: 'ok', scramble: 'U', event: '333' });
    const websiteBackup: TimerDatabase = {
      version: 3,
      sessions: [{ id: 'web', name: 'Web', createdTs: 10 }],
      activeSessionId: 'web',
      dataBySession: {
        web: {
          '333': [{ id: 'web-solve', timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333', ts: 20 }],
        },
      },
    };

    await expect(target.repo.previewImport(JSON.stringify(websiteBackup))).resolves.toEqual({
      current: { sessionCount: 1, solveCount: 1 },
      incoming: { sessionCount: 1, solveCount: 1 },
    });
    const imported = await target.repo.importJson(JSON.stringify(websiteBackup));
    expect(imported.settings).toMatchObject({ language: 'zh', theme: 'dark' });
    expect(await target.repo.hasImportRecovery()).toBe(true);
    expect(activeTimerSolves(await target.repo.restoreImportRecovery(), '333')[0].timeMs).toBe(2_000);
    expect(await target.repo.hasImportRecovery()).toBe(false);
    await expect(target.repo.restoreImportRecovery()).rejects.toBeInstanceOf(CorruptTimerStoreError);
  });

  it('accepts a valid backup when the existing local state is corrupt', async () => {
    const source = repository();
    const backup = await source.repo.exportJson();
    const driver = new MemoryDriver();
    driver.data = { schemaVersion: 999 };
    const target = repository(driver);
    await expect(target.repo.importJson(backup)).resolves.toMatchObject({ schemaVersion: 2 });
    expect(driver.recovery).toEqual({ schemaVersion: 999 });
    expect(await target.repo.hasImportRecovery()).toBe(false);
  });

  it('rejects oversized backups before parsing or overwriting', async () => {
    const { driver, repo } = repository();
    await repo.load();
    const previous = structuredClone(driver.data);
    await expect(repo.importJson('x'.repeat(MAX_TIMER_BACKUP_BYTES + 1)))
      .rejects.toBeInstanceOf(CorruptTimerStoreError);
    expect(driver.data).toEqual(previous);
    expect(driver.recovery).toBeUndefined();
  });

  it('rejects invalid persisted state instead of silently replacing it', async () => {
    const driver = new MemoryDriver();
    driver.data = { schemaVersion: 999 };
    const { repo } = repository(driver);
    await expect(repo.load()).rejects.toBeInstanceOf(CorruptTimerStoreError);
    expect(driver.data).toEqual({ schemaVersion: 999 });
  });

  it('validates setting ranges at the repository boundary', async () => {
    const { repo } = repository();
    await expect(repo.updateSettings({ holdMs: -1 })).rejects.toBeInstanceOf(CorruptTimerStoreError);
    await expect(repo.updateSettings({ runningPrecision: 4 as 3 })).rejects.toBeInstanceOf(CorruptTimerStoreError);
    await expect(repo.updateSettings({ scrambleClickAction: 'invalid' as 'copy' }))
      .rejects.toBeInstanceOf(CorruptTimerStoreError);
    await expect(repo.updateSettings({ showCubePreview: 'yes' as unknown as boolean }))
      .rejects.toBeInstanceOf(CorruptTimerStoreError);
    await expect(repo.updateSettings({ prefer3D: 1 as unknown as boolean }))
      .rejects.toBeInstanceOf(CorruptTimerStoreError);
  });

  it('persists scramble preview visibility and 2D/3D preference independently', async () => {
    const { repo } = repository();
    await repo.updateSettings({ showCubePreview: false, prefer3D: true });
    await expect(repo.load()).resolves.toMatchObject({
      settings: { showCubePreview: false, prefer3D: true },
    });
    await repo.updateSettings({ showCubePreview: true });
    await expect(repo.load()).resolves.toMatchObject({
      settings: { showCubePreview: true, prefer3D: true },
    });
  });

  it('persists every shared scramble click action', async () => {
    const { repo } = repository();
    for (const scrambleClickAction of TIMER_SCRAMBLE_CLICK_ACTIONS) {
      await repo.updateSettings({ scrambleClickAction });
      await expect(repo.load()).resolves.toMatchObject({ settings: { scrambleClickAction } });
    }
  });

  it.each(['none', 'copy', 'next'] as const)('migrates hidden %s once and preserves new choices after restart', async (legacy) => {
    const { repo, driver } = repository();
    const data = await repo.load();
    data.settings.scrambleClickAction = legacy;
    delete data.settings.scrambleClickStartMigrated;
    driver.data = data;
    const migrated = repository(driver).repo;
    expect((await migrated.load()).settings).toMatchObject({
      scrambleClickAction: 'start', scrambleClickStartMigrated: true,
    });
    await migrated.updateSettings({ scrambleClickAction: 'copy' });
    expect((await repository(driver).repo.load()).settings.scrambleClickAction).toBe('copy');
  });

  it('persists all shared timing settings without a Mobile-only schema', async () => {
    const { repo } = repository();
    const data = await repo.updateSettings({
      timingEnabled: false,
      manualInput: true,
      inspectionSec: 15,
      holdMs: 650,
      autoSessionForEvent: true,
      autoEventForSession: true,
      hideTime: true,
      runningPrecision: 1,
      precision: 2,
    });
    expect(data.settings).toMatchObject({
      timingEnabled: false,
      manualInput: true,
      inspectionSec: 15,
      holdMs: 650,
      autoSessionForEvent: true,
      autoEventForSession: true,
      hideTime: true,
      runningPrecision: 1,
      precision: 2,
    });
    await expect(repo.load()).resolves.toMatchObject({ settings: data.settings });
  });

  it('persists and normalizes the same compact rolling-stat columns as the website', async () => {
    const { repo } = repository();
    const data = await repo.updateSettings({ statsRollingColumns: ['ao100', 'mo3'] });
    expect(data.settings.statsRollingColumns).toEqual(['mo3', 'ao100']);
    await expect(repo.load()).resolves.toMatchObject({
      settings: { statsRollingColumns: ['mo3', 'ao100'] },
    });

    const restoredDefaults = await repo.updateSettings({ statsRollingColumns: [] });
    expect(restoredDefaults.settings.statsRollingColumns).toEqual(['ao5', 'ao12']);
    await expect(repo.updateSettings({ statsRollingColumns: ['invalid' as 'ao5'] }))
      .rejects.toBeInstanceOf(CorruptTimerStoreError);
  });

  it('persists create/switch/rename/clear/delete with active fallback and event isolation', async () => {
    const { driver, repo } = repository();
    await repo.addSolve({ timeMs: 3_000, penalty: 'ok', scramble: 'R', event: '333' });
    const initial = await repo.load();
    const firstId = initial.database.activeSessionId;

    let data = await repo.createSession('  Pocket  ', '222');
    const pocketId = data.database.activeSessionId;
    expect(pocketId).not.toBe(firstId);
    expect(data.database.sessions.find((session) => session.id === pocketId)).toMatchObject({
      name: 'Pocket', event: '222',
    });
    expect(activeTimerSolves(data, '333')).toEqual([]);

    data = await repo.addSolve({ timeMs: 2_000, penalty: 'ok', scramble: 'U', event: '222' });
    expect(activeTimerSolves(data, '222')).toHaveLength(1);
    data = await repo.activateSession(firstId);
    expect(data.database.activeSessionId).toBe(firstId);
    expect(activeTimerSolves(data, '333').map((solve) => solve.timeMs)).toEqual([3_000]);
    expect(activeTimerSolves(data, '222')).toEqual([]);

    data = await repo.renameSession(pocketId, '  Two by two  ');
    expect(data.database.sessions.find((session) => session.id === pocketId)?.name).toBe('Two by two');
    data = await repo.clearSession(pocketId);
    expect(data.database.dataBySession[pocketId]).toEqual({});

    await repo.activateSession(pocketId);
    data = await repo.deleteSession(pocketId);
    expect(data.database.activeSessionId).toBe(firstId);
    expect(data.database.sessions.map((session) => session.id)).toEqual([firstId]);
    expect(data.database.dataBySession).not.toHaveProperty(pocketId);

    const restarted = new TimerRepository(driver, {
      now: () => 999,
      createId: () => 'restart-id',
      language: () => 'en',
    });
    const restored = await restarted.load();
    expect(restored.database.activeSessionId).toBe(firstId);
    expect(activeTimerSolves(restored, '333').map((solve) => solve.timeMs)).toEqual([3_000]);
  });

  it('surfaces unknown/last-session/write failures without replacing valid data', async () => {
    const { driver, repo } = repository();
    const initial = await repo.load();
    const activeId = initial.database.activeSessionId;

    await expect(repo.activateSession('missing')).rejects.toMatchObject({
      failure: 'unknown-session',
    });
    await expect(repo.renameSession('missing', 'X')).rejects.toMatchObject({
      failure: 'unknown-session',
    });
    await expect(repo.deleteSession(activeId)).rejects.toMatchObject({
      failure: 'last-session',
    });
    expect(driver.data).toEqual(initial);

    driver.failWrites = true;
    await expect(repo.renameSession(activeId, 'Renamed')).rejects.toMatchObject({
      failure: 'write-failure',
    });
    expect(driver.data).toEqual(initial);
    await expect(repo.renameSession(activeId, 'Renamed')).rejects.toBeInstanceOf(
      TimerSessionRepositoryError,
    );
  });

  it('serializes concurrent session creates and an activate-then-add sequence', async () => {
    const { driver, repo } = repository();
    const initial = await repo.load();
    const firstId = initial.database.activeSessionId;

    await Promise.all([
      repo.createSession('Second', '222'),
      repo.createSession('Third', '333oh'),
    ]);
    let data = await repo.load();
    expect(data.database.sessions.map((session) => session.name)).toEqual([
      'Default', 'Second', 'Third',
    ]);
    expect(data.database.activeSessionId).toBe(
      data.database.sessions.find((session) => session.name === 'Third')?.id,
    );

    const writesBefore = driver.writeCount;
    const [, added, latest] = await Promise.all([
      repo.activateSession(firstId),
      repo.addSolve({ timeMs: 4_000, penalty: 'ok', scramble: 'F', event: '333' }),
      repo.load(),
    ]);
    expect(added.database.activeSessionId).toBe(firstId);
    expect(activeTimerSolves(added, '333').map((solve) => solve.timeMs)).toEqual([4_000]);
    expect(latest).toEqual(added);
    expect(driver.writeCount - writesBefore).toBe(2);
    data = await repo.load();
    expect(data).toEqual(added);
  });

  it('persists canonical association/select/activate-for-event semantics', async () => {
    const { driver, repo } = repository();
    let data = await repo.load();
    const firstId = data.database.activeSessionId;

    data = await repo.selectEvent('222');
    expect(data.settings.event).toBe('222');
    expect(data.database.sessions[0]?.event).toBe('222');
    const second = await repo.createSession('OH', '333oh');
    const secondId = second.database.activeSessionId;
    await repo.activateSession(firstId);

    const matched = await repo.activateSessionForEvent('333oh');
    expect(matched.sessionId).toBe(secondId);
    expect(matched.data.database.activeSessionId).toBe(secondId);
    const noMatch = await repo.activateSessionForEvent('fto');
    expect(noMatch.sessionId).toBeNull();
    expect(noMatch.data.database.activeSessionId).toBe(secondId);

    const restarted = new TimerRepository(driver, {
      now: () => 999,
      createId: () => 'restart-id',
      language: () => 'en',
    });
    const restored = await restarted.load();
    expect(restored.settings.event).toBe('222');
    expect(restored.database.activeSessionId).toBe(secondId);
    expect(restored.database.sessions.find((session) => session.id === firstId)?.event).toBe('222');
  });

  it('matches Web auto event/session coupling in one persisted transaction', async () => {
    const { repo } = repository();
    let data = await repo.load();
    const firstId = data.database.activeSessionId;
    await repo.setSessionEvent(firstId, '333');
    data = await repo.createSession('Pocket', '222');
    const pocketId = data.database.activeSessionId;

    await repo.updateSettings({
      autoSessionForEvent: true,
      autoEventForSession: true,
    });
    data = await repo.activateSession(firstId);
    expect(data.settings.event).toBe('333');
    data = await repo.activateSession(pocketId);
    expect(data.settings.event).toBe('222');

    data = await repo.selectEvent('333');
    expect(data.database.activeSessionId).toBe(firstId);
    expect(data.settings.event).toBe('333');

    data = await repo.selectEvent('fto');
    expect(data.database.activeSessionId).toBe(firstId);
    expect(data.database.sessions.find((session) => session.id === firstId)?.event).toBe('fto');
    expect(data.settings.event).toBe('fto');
  });

  it('applies quick Cross settings to the destination session even when returning from a different puzzle', async () => {
    const { repo } = repository();
    const initial = await repo.load();
    const id = initial.database.activeSessionId;
    await repo.setSessionEvent(id, '333');
    await repo.updateSessionSource(id, 'wca');
    await repo.createSession('Pocket', '222');
    await repo.updateSettings({ autoSessionForEvent: true });
    const selected = await repo.selectEvent('333', quickCrossChange({ stage: 'xcross', colors: 'WY', level: null }, 'medium', 'random'));
    expect(selected.database.activeSessionId).toBe(id);
    expect(selected.database.sessions.find(s => s.id === id)?.scrambleSettings)
      .toMatchObject({ scrambleSource: 'random', genDiffStage: 'xcross', genDiffColors: 'WY', genDiffSteps: [7] });
    const same = await repo.selectEvent('333', quickCrossChange({ stage: 'xxxxcross', colors: 'W', level: null }, 'medium', 'random'));
    expect(same.database.sessions.find(s => s.id === id)?.scrambleSettings)
      .toMatchObject({ scrambleSource: 'wca', wcaDiffStage: 'xxxxcross', wcaDiffColors: 'W', wcaDiffSteps: [13] });
  });

  it('does not change the selected event when deleting an inactive session', async () => {
    const { repo } = repository();
    let data = await repo.load();
    const firstId = data.database.activeSessionId;
    data = await repo.createSession('Pocket', '222');
    const pocketId = data.database.activeSessionId;
    await repo.updateSettings({ autoEventForSession: true, event: '333' });

    data = await repo.deleteSession(firstId);
    expect(data.database.activeSessionId).toBe(pocketId);
    expect(data.settings.event).toBe('333');
  });

  it('moves a solve through the same shared operation and rejects stale ids', async () => {
    const { repo } = repository();
    let data = await repo.addSolve({
      timeMs: 1_000, penalty: 'ok', scramble: 'R', event: '333',
    });
    const sourceId = data.database.activeSessionId;
    const solveId = activeTimerSolves(data, '333')[0]!.id;
    data = await repo.createSession('Target', '333');
    const targetId = data.database.activeSessionId;
    await repo.activateSession(sourceId);

    data = await repo.moveSolveToSession(solveId, targetId);
    expect(activeTimerSolves(data, '333')).toEqual([]);
    expect(data.database.dataBySession[targetId]?.['333']?.[0]?.id).toBe(solveId);
    await expect(repo.moveSolveToSession('missing', targetId)).rejects.toMatchObject({
      failure: 'unknown-solve',
    });
  });
});

it('bulk deletes atomically from the captured session and preserves data on write failure', async () => {
  const {repo,driver} = repository();
  const initial = await repo.load();
  const sourceId = initial.database.activeSessionId;
  await repo.addSolve({event:'333',timeMs:1000,penalty:'ok',scramble:'R'});
  const withSecond = await repo.addSolve({event:'333',timeMs:2000,penalty:'ok',scramble:'U'});
  const ids = activeTimerSolves(withSecond,'333').map(solve => solve.id);
  const other = await repo.createSession('Other','333');
  const targetId = other.database.activeSessionId;
  driver.failWrites = true;
  await expect(repo.deleteSolves(sourceId,'333',ids)).rejects.toThrow();
  expect((driver.data as TimerStoreData).database.dataBySession[sourceId]['333']).toHaveLength(2);
  driver.failWrites = false;
  const result = await repo.deleteSolves(sourceId,'333',ids);
  expect(result.database.activeSessionId).toBe(targetId);
  expect(result.database.dataBySession[sourceId]['333']).toEqual([]);
});
