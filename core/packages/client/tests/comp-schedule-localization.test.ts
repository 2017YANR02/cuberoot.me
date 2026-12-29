import { expect, it } from 'vitest';
import { advancementText, cutoffText, localizeActivityName, type RoundInfo } from '@/lib/comp-schedule';
import { competitionPresentation, stripCompYear } from '@/lib/comp-localize';
import { recordCompetition } from '@/app/[lang]/wca/comp/[slug]/record-news';

it.each([
  ['other-misc', '3BLD Check-in', '三盲检录'],
  ['other-checkin', '4BLD Check in', '四盲检录'],
  ['other-misc', 'Check-in for FTO', 'FTO检录'],
  ['other-checkin', 'Check-in', '签到'],
  ['other-misc', 'Opening', '开幕式'],
  ['other-lunch', 'Lunch', '午餐'],
  ['other-awards', 'Award Ceremony', '颁奖'],
])('translates %s / %s', (activityCode, name, expected) => {
  const activity = { activityCode, name, id: 1, startTime: '', endTime: '', roomId: 1, roomName: '', roomColor: '' };
  expect(localizeActivityName(activity, {}, true)).toBe(expected);
});

it('keeps the public schedule, tab and cancelled calendar localized before results arrive', () => {
  const id = 'ShanghaiSample2027';
  const info = { name: 'Shanghai A &amp; B 2027', city: 'Shanghai', country_iso2: 'CN', venue_address: 'Hall A &amp; B' };
  const meta = { nameZh: '2027WCA上海魔方公开赛', location: '上海市体育馆' };
  const early = competitionPresentation(id, undefined, info, meta, true);
  expect(early.calendar).toEqual({ title: '2027WCA上海魔方公开赛', location: '上海市体育馆' });
  const titles = recordCompetition(id, early.name, early.explicitNameZh, info.country_iso2);
  expect(titles).toEqual({ zh: '上海公开赛2027', en: 'Shanghai A & B 2027', iso2: 'cn' });
  expect(stripCompYear(titles.zh, '2027-03-01')).toBe('上海公开赛');
  expect(competitionPresentation(id, info.name, info, meta, true)).toEqual(early);
  expect(competitionPresentation(id, undefined, info, null, true).calendar.location).toMatch(/^上海.*Hall A & B$/);
  expect(competitionPresentation(id, undefined, info, meta, false).calendar)
    .toEqual({ title: 'Shanghai A & B 2027', location: 'Shanghai Hall A & B' });
});

it.each([
  ['333mbf', 890360002, 10],
  ['333mbf', 1, 1],
  ['333mbo', 1881403600, 8],
] as const)('formats %s thresholds from %i as points in both languages', (eventId, level, points) => {
  const round: RoundInfo = {
    id: eventId + '-r1', eventId, roundNumber: 1, totalRounds: 2, format: '1', timeLimit: null,
    cutoff: { numberOfAttempts: 1, attemptResult: level },
    advancementCondition: { type: 'attemptResult', level },
  };
  for (const format of [cutoffText, advancementText]) {
    expect(format(round, true)).toContain(`> ${points}分`);
    expect(format(round, false)).toContain(`> ${points} point`);
  }
});
