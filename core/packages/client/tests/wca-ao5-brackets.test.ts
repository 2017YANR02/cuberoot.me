import { expect, it } from 'vitest';
import { isAo5Bracketed } from '@/lib/wca-ao5-brackets';

function bracketed(attempts: number[], format?: string) {
  return attempts.flatMap((_, i) => isAo5Bracketed(attempts, i, format) ? [i] : []);
}

it('trims two distinct attempts when all five tie and keeps failures as worst', () => {
  expect(bracketed([912, 912, 912, 912, 912], 'a')).toEqual([0, 4]);
  expect(bracketed([910, 909, 910, -1, 910])).toEqual([1, 3]);
  expect(bracketed([-2, -2, -2, -2, -2])).toEqual([]);
});

it('does not trim five head-to-head games or incomplete attempts', () => {
  expect(bracketed([910, 909, 908, 907, 906], 'h')).toEqual([]);
  expect(bracketed([910, 909, 908, 0, 0])).toEqual([]);
});
