import { describe, expect, it } from 'vitest';
import { computeCalendarLayout, localParts, simpleTimeLabel, type ScheduleData } from '@/lib/comp-schedule';
import { compDeadlinePassed, formatCompDateTime, formatCubingDeadline } from '@/lib/wca-date';
import { competitionSessionTime } from '@/components/competitions/competition-registration';

const losAngeles = 'America/Los_Angeles';

describe('competition display time zone', () => {
  it('compacts online sessions across Shanghai midnight without dropping the month boundary', () => {
    const startsAt = '2026-06-29T15:30:00Z';
    expect(competitionSessionTime({ startsAt, endsAt: '2026-06-29T16:30:00Z' }))
      .toEqual({ date: '2026-06-29~30', time: '23:30 – 00:30', minutes: 60 });
    expect(competitionSessionTime({ startsAt, endsAt: '2026-06-30T16:30:00Z' }).date).toBe('2026-06-29~07-01');
  });
  it('reuses formatters across a full schedule without mixing locales, zones, or DST offsets', () => {
    const zone = 'America/New_York';
    const summer = '2026-07-01T04:00:00Z';
    const winter = '2026-01-01T04:00:00Z';
    const original = Intl.DateTimeFormat;
    let constructions = 0;
    Intl.DateTimeFormat = new Proxy(original, {
      construct(target, args) { constructions++; return Reflect.construct(target, args); },
    });
    try {
      for (let i = 0; i < 100; i++) {
        expect(localParts(summer, zone)).toEqual({ dateKey: '2026-07-01', minutesOfDay: 0, hhmm: '00:00' });
        expect(localParts(winter, zone).hhmm).toBe('23:00');
        expect(simpleTimeLabel(winter, zone, true)).toBe('23:00');
        expect(simpleTimeLabel(winter, zone, false)).toBe('11:00 PM');
      }
      expect(constructions).toBe(3);
      expect(localParts(winter, 'Asia/Shanghai').hhmm).toBe('12:00');
      expect(localParts(winter, zone).dateKey).toBe('2025-12-31');
    } finally {
      Intl.DateTimeFormat = original;
    }
  });

  it('converts Beijing deadlines through midnight and applies DST on the competition date', () => {
    expect(formatCubingDeadline('2026-01-01 08:00:00', losAngeles)).toBe('2025-12-31 16:00');
    expect(formatCubingDeadline('2026-07-01 08:00:00', losAngeles)).toBe('2026-06-30 17:00');
    expect(formatCompDateTime('2026-01-01', losAngeles)).toBe('2026-01-01');
  });

  it('uses the displayed day for cancellations but the exact closing instant for registration', () => {
    const instant = '2026-07-01T05:45:30Z';
    const close = Date.parse(instant);
    expect(formatCompDateTime(instant, losAngeles).slice(0, 10)).toBe('2026-06-30');
    expect(formatCompDateTime('2026-07-01T18:00:00Z', 'Asia/Shanghai').slice(0, 10)).toBe('2026-07-02');
    expect(compDeadlinePassed(instant, losAngeles, close - 1)).toBe(false);
    expect(compDeadlinePassed(instant, losAngeles, close)).toBe(true);
    expect(compDeadlinePassed(instant, 'Asia/Shanghai', close + 1)).toBe(true);
    expect(compDeadlinePassed('2026-06-30', losAngeles, close)).toBe(false);
    expect(compDeadlinePassed('2026-06-30', 'Asia/Shanghai', close)).toBe(true);
    expect(compDeadlinePassed('', losAngeles, close)).toBe(false);
  });

  it('shows the entire round when the selected clock crosses midnight', () => {
    const schedule: ScheduleData = {
      startDate: '2026-12-31', numberOfDays: 1, venues: [], rounds: {},
      activities: [{
        id: 1, activityCode: '333-r1', name: 'Round 1', roomId: 1, roomName: '', roomColor: '',
        startTime: '2026-12-31T07:30:00Z', endTime: '2026-12-31T09:00:00Z',
      }],
    };
    expect(computeCalendarLayout(schedule, losAngeles)).toEqual({
      dayKeys: ['2026-12-30'], slotMinTime: '23:00:00', slotMaxTime: '26:00:00', overnight: true,
    });
    expect(computeCalendarLayout(schedule, 'Asia/Shanghai')).toEqual({
      dayKeys: ['2026-12-31'], slotMinTime: '15:00:00', slotMaxTime: '17:00:00', overnight: false,
    });
  });
});
