import { beforeEach, expect, it, vi } from 'vitest';
import { calendarRoutes } from '../src/routes/calendar.js';

const db = vi.hoisted(() => vi.fn());
vi.mock('../src/db/connection.js', () => ({
  query: db,
  withTransaction: (run: (query: typeof db) => Promise<unknown>) => run(db),
}));
vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async () => ({ wcaId: '2017ROOT01' }), checkRateLimit: () => {},
}));
vi.mock('../src/utils/notify.js', () => ({ notify: vi.fn() }));

const saved = {
  id: '24', start_ms: '1793462400000', end_ms: '1793548800000', tz: 'UTC', all_day: true,
  title: 'Private edits', reminders: '5,30', description: 'Private notes',
};
const event = { id: 24, start: Number(saved.start_ms), end: Number(saved.end_ms), tz: 'UTC', allDay: true };
const lookup = () => calendarRoutes.request('/calendar/competitions/Ningbo2026');

beforeEach(() => { db.mockReset(); });

it('reads only saved event coordinates and respects a deleted identity', async () => {
  db.mockResolvedValueOnce([saved]).mockResolvedValueOnce([{ id: null }]);
  const response = await lookup();
  expect(response.headers.get('cache-control')).toContain('no-store');
  expect(await response.json()).toEqual({ event });
  expect(db.mock.calls[0][1]).toEqual(['2017ROOT01', 'Ningbo2026']);
  expect(await (await lookup()).json()).toEqual({ event: null });
  expect(db).toHaveBeenCalledTimes(2);
});

it('finds an unlinked legacy import by competition ID without writing on a visit', async () => {
  db.mockResolvedValueOnce([]).mockResolvedValueOnce([saved]);
  expect(await (await lookup()).json()).toEqual({ event });
  expect(db.mock.calls[1][1]).toContain('https://www.worldcubeassociation.org/competitions/Ningbo2026');
  expect(db.mock.calls.every(([sql]) => sql.startsWith('SELECT'))).toBe(true);
});

it('returns the original event when a rescheduled competition is added again without rewriting personal edits', async () => {
  db.mockResolvedValueOnce([{ id: '2', tz: 'UTC', is_default: true }])
    .mockResolvedValueOnce([]).mockResolvedValueOnce([{ n: 1 }])
    .mockResolvedValueOnce([{ event_id: saved.id }]).mockResolvedValueOnce([saved]);
  const response = await calendarRoutes.request('/calendar/competitions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ restore: true, competitions: [{ id: 'Ningbo2026', startDate: '2027-01-01', endDate: '2027-01-02' }] }),
  });
  expect(await response.json()).toEqual({ ok: true, event });
  expect(db.mock.calls.every(([sql]) => sql.startsWith('SELECT'))).toBe(true);
});
