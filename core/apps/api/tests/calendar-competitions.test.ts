import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../src/utils/recon_helpers.js', () => ({
  requireAuth: async () => ({ wcaId: '2017ROOT01', name: 'Test' }), checkRateLimit: () => {},
}));
vi.mock('../src/utils/notify.js', () => ({ notify: async () => {} }));
import { calendarRoutes } from '../src/routes/calendar.js';
import { query, sql } from '../src/db/connection.js';

// Run only against a dedicated disposable database, never a user's development data.
describe.skipIf(process.env.CALENDAR_TEST_DATABASE !== '1')('personal calendar (PostgreSQL)', () => {
  const input = { id: 'Ningbo2026', title: 'Ningbo Open 2026', startDate: '2026-10-31', endDate: '2026-11-01', location: 'Ningbo' };
  const add = (restore = false, competitions = [input], owner = '2017ROOT01') => calendarRoutes.request('/calendar/competitions', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ competitions, restore, owner, tz: 'America/Los_Angeles' }),
  });
  const write = (path: string, method: string, body: object) => calendarRoutes.request(`/calendar/${path}`, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  beforeAll(async () => {
    if (!process.env.DB_NAME?.startsWith('calendar_test_')) throw new Error('Dedicated calendar_test_ database required');
    for (const name of ['0099_calendar.sql', '0101_calendar_imports.sql', '0299_calendar_competitions.sql', '0385_calendar_delete_undo.sql']) {
      await sql.unsafe(readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8'));
    }
    await query('CREATE TABLE app_users (id BIGINT PRIMARY KEY, wca_id TEXT, display_name TEXT, avatar_url TEXT)');
    const [calendar] = await query<{ id: string }>(`INSERT INTO calendars (owner_key, tz, created_at, updated_at)
      VALUES ('2017ROOT01', 'UTC', 1, 1) RETURNING id`);
    await query(`INSERT INTO calendar_events (calendar_id, owner_key, tz, start_ms, end_ms, created_at, updated_at)
      VALUES (?, '2017ROOT01', 'UTC', 1, 2, 1, 1)`, [calendar.id]);
    await sql.unsafe(readFileSync(new URL('../migrations/0351_calendar_event_status.sql', import.meta.url), 'utf8'));
    expect(await query('SELECT status FROM calendar_events')).toEqual([{ status: 'confirmed' }]);
  });
  beforeEach(async () => { await query('TRUNCATE calendars, calendar_competitions RESTART IDENTITY CASCADE'); });
  afterAll(async () => { await sql.end(); });
  it.each([
    { cut: 0, rrule: '', expected: '' },
    { cut: 2, rrule: '', expected: '' },
    { cut: 2, rrule: 'FREQ=WEEKLY;COUNT=7', expected: 'FREQ=WEEKLY;COUNT=7' },
    { cut: 2, rrule: 'FREQ=DAILY;COUNT=5', expected: 'FREQ=DAILY;COUNT=3' },
    { cut: 2, rrule: undefined, expected: 'FREQ=DAILY;COUNT=3' },
  ])('splits the series and its exceptions at day $cut with rule "$rrule"', async ({ cut, rrule, expected }) => {
    const boot = await (await calendarRoutes.request('/calendar/bootstrap')).json();
    const at = (day: number) => Date.UTC(2026, 11, 1 + day, 9);
    const duration = 3600000;
    const draft = { calendarId: boot.calendars[0].id, title: 'Old', start: at(0), end: at(0) + duration, rrule: 'FREQ=DAILY;COUNT=5' };
    const { event } = await (await write('events', 'POST', draft)).json();
    for (const day of [1, 3]) {
      const occurrenceMs = at(day);
      const response = await write(`events/${event.id}?scope=this`, 'PATCH', {
        occurrenceMs, start: occurrenceMs + 60000, end: occurrenceMs + duration,
      });
      expect(response.status).toBe(200);
    }
    const move = rrule === undefined ? 60000 : 0;
    const response = await write(`events/${event.id}?scope=following`, 'PATCH', {
      occurrenceMs: at(cut), title: 'New', rrule, ...(move && { start: at(cut) + move }),
    });
    expect(response.status).toBe(200);
    const tail = (await response.json()).event;
    const keep = expected === 'FREQ=DAILY;COUNT=3';
    expect(tail).toMatchObject({ start: at(cut) + move, end: at(cut) + move + duration, rrule: expected,
      exdates: keep ? [at(3) + move] : [] });
    const rows = await query('SELECT id::int, series_id::int, occurrence_ms, rrule, exdates FROM calendar_events ORDER BY id');
    if (cut) {
      expect(rows[0]).toMatchObject({ id: event.id, rrule: 'FREQ=DAILY;COUNT=2', exdates: String(at(1)) });
      expect(rows[1]).toMatchObject({ series_id: event.id, occurrence_ms: String(at(1)) });
      if (keep) expect(rows[2]).toMatchObject({ series_id: tail.id, occurrence_ms: String(at(3) + move) });
      expect(rows).toHaveLength(keep ? 4 : 3);
    } else {
      expect(tail.id).toBe(event.id);
      expect(rows).toHaveLength(1);
    }
  });
  it.each(['once', 'this', 'following', 'all'])('restores a deleted event (%s) with its original IDs and related records', async scope => {
    const boot = await (await calendarRoutes.request('/calendar/bootstrap')).json();
    const start = Date.UTC(2026, 11, 1);
    const occurrence = start + 86400000;
    const draft = { calendarId: boot.calendars[0].id, title: 'Undo', start, end: start + 3600000,
      rrule: scope === 'once' ? '' : 'FREQ=DAILY;COUNT=5' };
    const { event } = await (await write('events', 'POST', draft)).json();
    let childId = event.id;
    if (scope !== 'once') {
      const override = await (await write(`events/${event.id}?scope=this`, 'PATCH', {
        occurrenceMs: occurrence, start: occurrence + 60000, end: occurrence + 3600000,
      })).json();
      childId = override.event.id;
    }
    await query("INSERT INTO calendar_guests VALUES (?, '2018TEST01', 'accepted', 1)", [childId]);
    await query("INSERT INTO calendar_reminder_log VALUES (?, ?, 15, '2017ROOT01', 1)", [childId, occurrence]);
    await query("INSERT INTO calendar_competitions VALUES ('2017ROOT01', 'Test2026', ?)", [childId]);
    const read = () => query('SELECT id, series_id, title, start_ms, end_ms, rrule, exdates FROM calendar_events ORDER BY id');
    const before = await read();
    const response = await write(`events/${event.id}/delete?scope=${scope === 'once' ? 'all' : scope}&occurrence=${occurrence}`, 'POST', {});
    expect(response.status).toBe(200);
    const { undoToken } = await response.json();
    expect(await read()).not.toEqual(before);
    expect((await write('events/undo-delete', 'POST', { token: undoToken })).status).toBe(200);
    expect(await read()).toEqual(before);
    expect(await query('SELECT status FROM calendar_guests')).toEqual([{ status: 'accepted' }]);
    expect(await query('SELECT minutes FROM calendar_reminder_log')).toEqual([{ minutes: 15 }]);
    expect(await query('SELECT event_id FROM calendar_competitions')).toEqual([{ event_id: String(childId) }]);
    expect((await write('events/undo-delete', 'POST', { token: undoToken })).status).toBe(409);
  });
  it('coalesces concurrent registration/follow/manual imports with exclusive local midnights', async () => {
    const responses = await Promise.all([add(), add(), add(true)]);
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
    const rows = await query<{ start_ms: string; end_ms: string }>('SELECT start_ms, end_ms FROM calendar_events');
    expect(rows).toHaveLength(1);
    expect(Number(rows[0].start_ms)).toBe(Date.parse('2026-10-31T07:00:00Z'));
    expect(Number(rows[0].end_ms)).toBe(Date.parse('2026-11-02T08:00:00Z'));
  });
  it('adopts an existing event from another calendar without losing notes or edits', async () => {
    await add();
    await query('DELETE FROM calendar_competitions');
    const [cal] = await query<{ id: string }>(`INSERT INTO calendars (owner_key, name, tz, created_at, updated_at)
      VALUES ('2017ROOT01', 'Imported', 'UTC', 1, 1) RETURNING id`);
    const description = `Travel notes\r\nhttps://www.worldcubeassociation.org/competitions/${input.id}\r\nBring timer`;
    await query("UPDATE calendar_events SET calendar_id = ?, title = '我的比赛', description = ?, reminders = '30,60'", [cal.id, description]);
    expect((await add()).status).toBe(200);
    const events = await query<{ title: string; description: string; reminders: string; calendar_id: string }>('SELECT * FROM calendar_events');
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ title: '我的比赛', description, reminders: '30,60', calendar_id: cal.id });
  });
  it('finds an edited event across dates by its owner and competition ID, even after the link was removed', async () => {
    const { event } = await (await add(true)).json();
    const description = 'Personal notes';
    await query("UPDATE calendar_events SET description = ?, reminders = '30' WHERE id = ?", [description, event.id]);
    await query("INSERT INTO calendar_guests VALUES (?, '2018TEST01', 'accepted', 1)", [event.id]);
    const changed = { ...input, startDate: '2027-04-20', endDate: '2027-04-20' };
    const lookup = () => calendarRoutes.request(`/calendar/competitions/${input.id}`);
    expect(await (await lookup()).json()).toEqual({ event });
    expect(await (await add(true, [changed])).json()).toEqual({ ok: true, event });
    expect(await query('SELECT description, reminders FROM calendar_events')).toEqual([{ description, reminders: '30' }]);
    expect(await query('SELECT status FROM calendar_guests')).toEqual([{ status: 'accepted' }]);
    await query("UPDATE calendar_events SET owner_key = '2018ROOT01'");
    expect(await (await lookup()).json()).toEqual({ event: null });
  });
  it('respects deletion until explicitly added again', async () => {
    await add();
    await query('DELETE FROM calendar_events');
    expect((await add()).status).toBe(200);
    expect(await query('SELECT id FROM calendar_events')).toHaveLength(0);
    expect((await add(true)).status).toBe(200);
    expect(await query('SELECT id FROM calendar_events')).toHaveLength(1);
  });
  it('does not adopt another owner’s event and rejects a stale account request', async () => {
    await add();
    await query('DELETE FROM calendar_competitions');
    await query("UPDATE calendar_events SET owner_key = '2018ROOT01'");
    expect((await add()).status).toBe(200);
    expect(await query('SELECT id FROM calendar_events')).toHaveLength(2);
    expect((await add(false, [input], '2018ROOT01')).status).toBe(409);
  });

  it('preserves status on a time edit and shares a tentative recurrence override without private details', async () => {
    const boot = await (await calendarRoutes.request('/calendar/bootstrap')).json();
    expect(boot.supportsEventStatus).toBe(true);
    const start = Date.now();
    const draft = { calendarId: boot.calendars[0].id, title: 'Private title', description: 'Private note', location: 'Private place', start, end: start + 3600_000, rrule: 'FREQ=DAILY;COUNT=3' };
    const { event: series } = await (await write('events', 'POST', draft)).json();
    expect(series.status).toBe('confirmed');

    const occurrenceMs = start + 86_400_000;
    const { event: override } = await (await write(`events/${series.id}?scope=this`, 'PATCH', {
      occurrenceMs, start: occurrenceMs, end: occurrenceMs + 3600_000, status: 'tentative',
    })).json();
    const { event: moved } = await (await write(`events/${override.id}`, 'PATCH', { end: occurrenceMs + 5400_000 })).json();
    expect(moved).toMatchObject({ status: 'tentative', end: occurrenceMs + 5400_000 });

    const share = `calendar/public/${boot.share.token}`;
    const publicUrl = `/${share}?from=${start - 1}&to=${start + 4 * 86_400_000}`;
    await write('share', 'PUT', { enabled: true, detail: 'full' });
    const full = await (await calendarRoutes.request(publicUrl)).json();
    expect(full.events).toMatchObject([{ status: 'confirmed', title: draft.title }, { status: 'tentative', title: draft.title }]);

    await write('share', 'PUT', { detail: 'busy' });
    const redacted = await (await calendarRoutes.request(publicUrl)).json();
    expect(redacted.events).toMatchObject(['confirmed', 'tentative'].map(status => ({ status, title: '', description: '', location: '', guests: [], reminders: [] })));
    const feed = await (await calendarRoutes.request(`/${share}/ics`)).text();
    expect(feed).toContain('SUMMARY:Busy\r\nSTATUS:CONFIRMED');
    expect(feed).toContain('SUMMARY:Tentative time\r\nSTATUS:TENTATIVE');
    expect(feed).not.toContain('Private');
    expect(feed.match(new RegExp(`UID:cal-${series.id}@cuberoot\\.me`, 'g'))).toHaveLength(2);

    const { event: confirmed } = await (await write(`events/${override.id}`, 'PATCH', { status: 'confirmed' })).json();
    expect(confirmed.status).toBe('confirmed');
  });
});
