import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Hono } from 'hono';

const mocks = vi.hoisted(() => ({ actor: vi.fn(), query: vi.fn(), ready: vi.fn(), scramble: vi.fn() }));
vi.mock('../src/platform/auth.js', () => ({ requirePlatformActor: mocks.actor }));
vi.mock('../src/platform/db.js', () => ({
  platformDb: () => ({}), platformQuery: mocks.query,
  platformTransaction: async (run: (db: object) => Promise<unknown>) => run({}),
  withIdempotency: async (_c: unknown, _actor: unknown, _scope: unknown, _body: unknown, run: (db: object) => Promise<unknown>) => run({}),
  sendMutation: (c: { json: (body: unknown, status: number) => Response }, result: { body: unknown; status: number }) => c.json(result.body, result.status),
}));
vi.mock('../src/routes/video_rooms.js', () => ({ competitionSupervisionReady: mocks.ready }));
vi.mock('../src/utils/battle_scramble.js', () => ({ generateNetBattleScramble: mocks.scramble }));
import { platformCompetitionAttemptRoutes } from '../src/routes/platform_competition_attempts.js';

const app = new Hono().route('/v1', platformCompetitionAttemptRoutes);
const id = '11111111-1111-4111-8111-111111111111';
const path = `/v1/platform/competitions/registrations/${id}/attempts`;
let row: Record<string, unknown>;
let attempts: Array<Record<string, unknown>>;
let busy: boolean;
const post = (suffix: string, body = {}) => app.request(path + suffix, {
  method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': 'test-attempt' }, body: JSON.stringify(body),
});
beforeEach(() => {
  vi.clearAllMocks();
  row = { id, user_id: 1, supervisor_user_id: 2, supervisor_independent: true, status: 'confirmed', event_status: 'published', checked_in_at: '2026-09-10T12:00:00Z', in_check_in_window: true, has_started: true, competition_video_generation: id, competition_project: '333', result_recorded_at: null };
  attempts = []; busy = false;
  mocks.actor.mockResolvedValue({ userId: 2 });
  mocks.ready.mockResolvedValue(true);
  mocks.scramble.mockResolvedValue("R U R'");
  mocks.query.mockImplementation(async (_db, sql, params) => {
    if (sql.includes('SELECT r.id::text')) return [row];
    if (sql.includes('SELECT a.registration_id')) return busy ? [{ registration_id: 'other' }] : [];
    if (sql.includes('SELECT a.attempt_number')) return attempts;
    if (sql.includes('INSERT INTO platform_competition_attempts')) {
      attempts.push({ attemptNumber: params[1], scramble: params[2], issuedAt: '2026-09-10T12:00:01Z', recordedAt: null });
      return [{ registration_id: id }];
    }
    if (sql.includes('UPDATE platform_competition_attempts')) {
      const attempt = attempts.find(a => a.attemptNumber === params[1] && !a.recordedAt);
      if (!attempt) return [];
      Object.assign(attempt, { centiseconds: params[2], penalty: params[3], recordedAt: '2026-09-10T12:01:00Z' });
      return [{ attempt_number: params[1] }];
    }
    return [];
  });
});

describe('supervised attempts HTTP boundaries', () => {
  it('lets the entrant read but never issue or record their own attempt', async () => {
    mocks.actor.mockResolvedValue({ userId: 1 });
    expect((await app.request(path)).status).toBe(200);
    expect((await post('/next')).status).toBe(403);
    expect((await post('/1/result', { centiseconds: 1234, penalty: 'none' })).status).toBe(403);
    expect(mocks.scramble).not.toHaveBeenCalled();
  });
  it('rejects outsiders before exposing a scramble', async () => {
    mocks.actor.mockResolvedValue({ userId: 3 });
    expect((await app.request(path)).status).toBe(403);
  });
  it.each([
    { status: 'cancelled' }, { event_status: 'draft' }, { checked_in_at: null }, { in_check_in_window: false }, { result_recorded_at: '2026-09-10T12:00:00Z' },
  ])('rejects an inactive supervision state %j', async change => {
    Object.assign(row, change);
    expect((await post('/next')).status).toBe(409);
    expect(mocks.scramble).not.toHaveBeenCalled();
  });
  it('fails closed if either live camera is unavailable', async () => {
    mocks.ready.mockResolvedValue(false);
    expect((await post('/next')).status).toBe(409);
    expect(mocks.scramble).not.toHaveBeenCalled();
  });
  it('resumes an issued attempt and no longer creates an individual first scramble', async () => {
    expect((await post('/next')).status).toBe(409);
    attempts.push({ attemptNumber: 1, scramble: 'R U', recordedAt: null });
    expect((await post('/next')).status).toBe(200);
    expect(mocks.scramble).not.toHaveBeenCalled();
  });
  it('does not allow one supervisor to issue simultaneous attempts to multiple entrants', async () => {
    attempts.push({ attemptNumber: 1, scramble: 'R U', recordedAt: '2026-09-10T12:01:00Z' });
    busy = true;
    expect((await post('/next')).status).toBe(409);
    expect(mocks.scramble).not.toHaveBeenCalled();
  });
  it('rejects a manual smart-cube score even for the assigned supervisor and a legacy attempt', async () => {
    row.device = 'smart';
    attempts.push({ attemptNumber: 1, scramble: 'R U', recordedAt: null });
    const result = await post('/1/result', { centiseconds: 1000, penalty: 'none' });
    expect(result.status).toBe(409);
    expect(await result.json()).toMatchObject({ error: { message: 'Smart cube results require a verified device report' } });
    expect(attempts[0].recordedAt).toBeNull();
  });

  it('records only an issued attempt, exactly once, and advances to five', async () => {
    expect((await post('/1/result', { centiseconds: 1000, penalty: 'none' })).status).toBe(409);
    for (let n = 1; n <= 5; n++) {
      if (n === 1) attempts.push({ attemptNumber: 1, scramble: 'R U', recordedAt: null });
      else expect((await post('/next')).status).toBe(201);
      expect((await post(`/${n}/result`, { centiseconds: 1000 + n, penalty: 'none' })).status).toBe(200);
      expect((await post(`/${n}/result`, { centiseconds: 999, penalty: 'none' })).status).toBe(409);
    }
    expect((await post('/next')).status).toBe(409);
    expect(attempts.map(a => a.centiseconds)).toEqual([1001, 1002, 1003, 1004, 1005]);
  });
  it('rejects invalid times and out-of-range attempt numbers before mutation', async () => {
    expect((await post('/6/result', { centiseconds: 1000, penalty: 'none' })).status).toBe(400);
    expect((await post('/1/result', { centiseconds: -1, penalty: 'none' })).status).toBe(400);
    expect(mocks.query).not.toHaveBeenCalled();
  });
});


describe('Ao5 leaderboard before check-in', () => {
  const arenaPath = `/v1/platform/competitions/registrations/${id}/arena`;
  const sessionId = '22222222-2222-4222-8222-222222222222';
  const serverNow = new Date('2026-09-10T12:00:05Z');
  const roster = [{ id, name: 'Entrant', wcaId: '2024TEST01', countryCode: 'CN', checkedIn: false, ready: false }];
  const players = [{ id: 'peer', name: 'Peer', wcaId: null, countryCode: null, attempts: [
    { attemptNumber: 1, centiseconds: 1021, penalty: 'none' },
  ] }];

  it.each([
    { hasStarted: false, roundNumber: null, completed: false, waitingForStart: true },
    { hasStarted: true, roundNumber: null, completed: false, waitingForStart: false },
    { hasStarted: false, roundNumber: 1, completed: false, waitingForStart: false },
    { hasStarted: true, roundNumber: 3, completed: false, waitingForStart: false },
    { hasStarted: true, roundNumber: 5, completed: true, waitingForStart: false },
  ])('keeps the public standings readable at $roundNumber / started=$hasStarted', async ({ hasStarted, roundNumber, completed, waitingForStart }) => {
    mocks.actor.mockResolvedValue({ userId: 1 });
    Object.assign(row, { session_id: sessionId, project: '333', device: 'smart', kind: 'self_service', format: 'average', checked: false, has_started: hasStarted });
    const visiblePlayers = roundNumber === null ? [] : players;
    const pendingSeat = hasStarted && roundNumber !== null && !completed;
    mocks.query.mockImplementation(async (_db, sql, params) => {
      if (sql.includes('SELECT r.id::text,r.user_id')) return [row];
      if (sql.includes('AS "lobbyPlayers"')) {
        expect(params).toEqual([sessionId, '333', 'smart']);
        expect(sql).toContain('LEFT JOIN app_users u ON u.id=r.user_id');
        return [{ sessionStartsAt: serverNow, hasStarted, lobbyPlayers: roster, totalEntrants: 1, checkedInCount: 0, readyCount: 0 }];
      }
      if (hasStarted && sql.includes('FROM platform_competition_arena_rounds') && sql.includes('FOR UPDATE')) {
        return roundNumber === null ? [] : [{
          id: 'arena-room', session_id: sessionId, project: '333', device: 'smart', number: roundNumber,
          starts_at: serverNow, completed_at: completed ? serverNow : null,
        }];
      }
      if (hasStarted && roundNumber === null && sql.includes('FOR UPDATE OF c,s')) return [];
      if (hasStarted && roundNumber === null && sql.includes('roster.entrants>0')) {
        expect(params.slice(0, 3)).toEqual([sessionId, '333', 'smart']);
        return [];
      }
      if (pendingSeat && sql.includes('SELECT clock_timestamp() AS now,s.ends_at')) return [{ now: serverNow, ends_at: new Date(+serverNow + 60000) }];
      if (pendingSeat && sql.includes('ORDER BY r.id FOR UPDATE OF r')) {
        return [{ id, checked_in_at: null, recorded_at: null, inspect_at: null, solve_at: null, late_device_connection: false }];
      }
      if (sql.includes('WITH clock AS')) {
        expect(params.slice(0, 4)).toEqual([sessionId, '333', 'smart', id]);
        expect(params[5]).toBe(hasStarted);
        expect(sql).toContain('CASE WHEN $6::boolean AND arena.starts_at<=clock.now THEN arena.scramble');
        // Even if the query were later changed to fetch private data, the HTTP response must exclude it.
        return [{ serverNow, roundNumber, completed, players: visiblePlayers,
          roomId: 'arena-room', startsAt: serverNow, seated: true, scramble: 'R U',
          credentials: { token: 'private' }, inspectAt: serverNow, solveAt: serverNow }];
      }
      throw new Error(`Unexpected query for an unchecked entry: ${sql}`);
    });

    const response = await app.request(arenaPath);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      lobbyPlayers: roster, waitingForStart, roundNumber, completed, players: visiblePlayers,
      checkedIn: false, seated: pendingSeat, roomId: pendingSeat ? 'arena-room' : null,
      startsAt: pendingSeat ? serverNow.toISOString() : null,
      scramble: pendingSeat ? 'R U' : null, credentials: null, inspectAt: null, solveAt: null,
    });
    expect(mocks.scramble).not.toHaveBeenCalled();
  });

  it('rejects another user before reading the roster or round', async () => {
    const response = await app.request(arenaPath);
    expect(response.status).toBe(403);
    expect(mocks.query).toHaveBeenCalledTimes(1);
  });
});
