import { expect, it } from 'vitest';
import { localizeActivityName } from '@/lib/comp-schedule';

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
