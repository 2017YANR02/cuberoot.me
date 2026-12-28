import { afterEach, expect, it } from 'vitest';
import {
  formatTime, setCurrentEvent, setMbfMode, setMoveCntMode, textToMbfScore, textToTime,
} from '@/app/[lang]/calc/_components/engine/calc_engine';
import { shouldAutoAdvance } from '@/app/[lang]/calc/_components/engine/auto_advance';

afterEach(() => {
  setCurrentEvent('333');
  setMbfMode(false);
  setMoveCntMode(false);
});

it.each([
  ['333', '25.00', 2500], ['222', '1200', 1200], ['333fm', '52', 5200],
  ['555bf', '2:23:45.67', 862567],
] as const)('keeps manually entered %s results outside elite ranges', (event, input, expected) => {
  setCurrentEvent(event);
  setMoveCntMode(event === '333fm');
  expect(textToTime(input)).toBe(expected);
});

it('keeps typing hints independent of manual results', () => {
  expect(shouldAutoAdvance('551', '666')).toBe(false);
  expect(shouldAutoAdvance('5512', '666')).toBe(true);
  expect(shouldAutoAdvance('2500', '333')).toBe(true);
});

it.each(['333mbf', '333mbo'])('round-trips %s target points without treating them as centiseconds', event => {
  setCurrentEvent(event);
  setMbfMode(true);
  expect(textToMbfScore('40')).toBe(4000);
  expect(textToMbfScore('40.00')).toBe(4000);
  expect(textToMbfScore(formatTime(4025))).toBe(4025);
  expect(formatTime(4000, true)).toBe('40');
});
