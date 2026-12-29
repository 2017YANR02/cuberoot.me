'use client';

// FullCalendar timeGrid calendar for the comp schedule — same engine the WCA
// site uses (thewca next-frontend Schedule/CalendarView.tsx), so concurrent
// activities split into side-by-side columns and short blocks size their text
// instead of occluding neighbours. We only feed it our trimmed ScheduleData.
import { useMemo } from 'react';
import { ArrowUpCircle, CalendarDays, ClipboardCheck, Clock, Coffee, Gift, Megaphone, Scissors, Trophy, Utensils } from '@app-foundation/icons/lucide';
import FullCalendar from '@fullcalendar/react';
import timeGridPlugin from '@fullcalendar/timegrid';
import luxonPlugin from '@fullcalendar/luxon3';
import { eventDisplayName } from '@/lib/wca-events';
import { isMbldEvent } from '@/lib/mbf-average';
import { tr } from '@/i18n/tr';
import { colorHex } from '@/lib/calendar-colors';
import { EventIcon } from '@/components/EventIcon';
import {
  localizeActivityName, eventOfActivity, dayHeaderLabel,
  addDaysToKey, isH2hActivity,
  advancementText, centisecondsToClock, cutoffText, roundIdOf, timeLimitText,
  type RoundInfo, type ScheduleData,
} from '@/lib/comp-schedule';
import H2hMarker from './H2hMarker';

// Keep each discipline recognizable across rounds, rooms and days.
const EVENT_COLORS: Record<string, string> = {
  '222': 'flamingo', '333': 'google:#4285f4', '444': 'sage', '555': 'tangerine',
  '666': 'lavender', '777': 'basil', '333oh': 'grape', '333fm': 'google:#795548',
  '333bf': 'google:#d81b60', '444bf': 'blueberry', '555bf': 'google:#ad1457',
  '333mbf': 'google:#7cb342', clock: 'peacock', minx: 'google:#009688',
  pyram: 'banana', skewb: 'tomato', sq1: 'google:#f09300',
};

const TIMED_ACTIVITIES = {
  checkin: { color: 'google:#009688', icon: ClipboardCheck },
  lunch: { color: 'blueberry', icon: Utensils },
  awards: { color: 'peacock', icon: Trophy },
  break: { color: 'google:#795548', icon: Coffee },
  opening: { color: 'google:#9e69af', icon: Megaphone },
  draw: { color: 'google:#ef6c00', icon: Gift },
  other: { color: 'graphite', icon: CalendarDays },
};

function timedActivity(a: ScheduleData['activities'][number]) {
  const key = a.activityCode.split('-')[1];
  if (key === 'checkin' || key === 'lunch' || key === 'awards' || key === 'break') return key;
  // WCIF also allows free-form names under other-misc.
  const name = a.name.trim();
  if (/签到|检录|check[ -]?in/i.test(name)) return 'checkin';
  if (/午餐|lunch|breakfast|dinner/i.test(name)) return 'lunch';
  if (/颁奖|awards?|prize ceremony/i.test(name)) return 'awards';
  if (/休息|break|intermission/i.test(name)) return 'break';
  if (/开幕|开场|opening|briefing/i.test(name)) return 'opening';
  if (/抽奖|lucky draw/i.test(name)) return 'draw';
  return 'other';
}

function clock(cs: number) {
  const value = centisecondsToClock(cs).replace(/\.00$/, '');
  return cs < 6000 ? '0:' + value.padStart(cs % 100 ? 5 : 2, '0') : value;
}

function roundDetails(round: RoundInfo, rounds: ScheduleData['rounds'], isZh: boolean) {
  const lang = isZh ? 'zh' : 'en';
  const { cutoff, timeLimit, advancementCondition: advance } = round;
  const timed = round.eventId !== '333fm' && !isMbldEvent(round.eventId);
  const details = [];
  if (cutoff) {
    const full = cutoffText(round, isZh);
    details.push({ label: tr({ zh: '及格线', en: 'Cutoff' }, lang), full,
      value: timed ? '<' + clock(cutoff.attemptResult) : full, icon: Scissors });
  }
  const limit = timeLimitText(round, rounds, isZh);
  if (limit && (!timeLimit || timeLimit.centiseconds > 0)) {
    const cumulative = timeLimit?.cumulativeRoundIds.length
      ? tr({ zh: '累计', en: ' total' }, lang) : '';
    details.push({ label: tr({ zh: '时限', en: 'Time limit' }, lang), full: limit,
      value: timeLimit ? '<' + clock(timeLimit.centiseconds) + cumulative : limit, icon: Clock });
  }
  if (advance) {
    const full = advancementText(round, isZh);
    const n = advance.level + (advance.type === 'percent' ? '%' : '');
    const rank = tr({ zh: advance.type === 'ranking' ? `前${n}名` : `前${n}`, en: `Top ${n}` }, lang);
    details.push({ label: tr({ zh: '晋级', en: 'Advance' }, lang), full,
      value: advance.type === 'attemptResult' ? full : rank,
      icon: ArrowUpCircle });
  }
  return details;
}

export default function ScheduleCalendar({
  data, tz, isZh, slotMinTime, slotMaxTime, dayKeys, mobileDayKey,
}: {
  data: ScheduleData;
  tz: string;
  isZh: boolean;
  slotMinTime: string;
  slotMaxTime: string;
  dayKeys: string[];
  mobileDayKey?: string;
}) {
  const events = useMemo(
    () => data.activities.map((a) => {
      const evId = eventOfActivity(a);
      const kind = evId ? undefined : timedActivity(a);
      const key = kind ? TIMED_ACTIVITIES[kind].color : EVENT_COLORS[evId];
      const color = `color-mix(in srgb, ${key ? colorHex(key) : a.roomColor} 42%, var(--background))`;
      const round = data.rounds[roundIdOf(a.activityCode)];
      const details = round ? roundDetails(round, data.rounds, isZh) : [];
      return {
        title: localizeActivityName(a, data.rounds, isZh, eventDisplayName),
        start: a.startTime,
        end: a.endTime,
        backgroundColor: color,
        borderColor: color,
        textColor: 'var(--foreground)',
        extendedProps: {
          room: a.roomName,
          kind,
          eventId: evId,
          h2h: isH2hActivity(a, data.rounds),
          details,
        },
      };
    }),
    [data, isZh],
  );

  // visibleRange as plain "YYYY-MM-DD" strings so FullCalendar reads them as
  // timezone-agnostic markers — passing JS Dates makes it take the UTC fields,
  // which shifts the column (and its header) a day off for east-of-UTC venues.
  const range = useMemo(() => {
    const keys = mobileDayKey ? [mobileDayKey] : dayKeys;
    return { start: keys[0], end: addDaysToKey(keys[keys.length - 1], 1) };
  }, [dayKeys, mobileDayKey]);
  const headerDate = useMemo(() => new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
  }), [tz]);

  return (
    <div className="sched-fc">
      <FullCalendar
        plugins={[timeGridPlugin, luxonPlugin]}
        initialView="tg"
        views={{ tg: { type: 'timeGrid', visibleRange: range } }}
        allDaySlot={false}
        headerToolbar={false}
        nowIndicator={false}
        slotMinTime={slotMinTime}
        slotMaxTime={slotMaxTime}
        slotDuration="00:15:00"
        slotLabelInterval="01:00:00"
        slotEventOverlap={false}
        expandRows={false}
        eventMinHeight={17}
        eventShortHeight={0}
        defaultRangeSeparator="–"
        height="auto"
        slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }}
        eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }}
        timeZone={tz}
        events={events}
        dayHeaderContent={(arg) => {
          // arg.date is the real instant of this column's local midnight, so
          // resolve the calendar day back in the venue timezone (not UTC).
          return dayHeaderLabel(headerDate.format(arg.date), tz, isZh);
        }}
        eventContent={(arg) => {
          const evId = arg.event.extendedProps.eventId as string;
          const kind = arg.event.extendedProps.kind as keyof typeof TIMED_ACTIVITIES | undefined;
          const Icon = kind && TIMED_ACTIVITIES[kind].icon;
          const details = arg.event.extendedProps.details as ReturnType<typeof roundDetails>;
          return (
            <div className="sched-content">
              <div className="sched-summary">
                <span className="sched-time">{arg.timeText}</span>
                <span className="sched-title">
                  {Icon
                    ? <Icon className="sched-block-icon" aria-hidden="true" />
                    : <EventIcon event={evId} className="sched-block-icon" />}
                  {arg.event.title}
                  {arg.event.extendedProps.h2h && <H2hMarker />}
                </span>
              </div>
              {details.length > 0 && (
                <div className="sched-rules">
                  {details.map(({ label, value, full, icon: RuleIcon }) => (
                    <span key={label} aria-label={label + ' ' + full}>
                      <RuleIcon aria-hidden="true" />
                      <span className="sched-rule-label">{label}</span>
                      {value}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        }}
        eventDidMount={(info) => {
          const { room, details } = info.event.extendedProps;
          info.el.title = [info.timeText, info.event.title, room,
            ...details.map(({ label, full }: { label: string; full: string }) => label + ' ' + full),
          ].filter(Boolean).join(' ');
        }}
      />
    </div>
  );
}
