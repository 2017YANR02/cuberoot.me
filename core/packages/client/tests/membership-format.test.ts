import { expect, it } from 'vitest';
import { fmtDate } from '@/lib/membership-format';

it('shows both ends of a local membership day without shifting plain dates', () => {
  for (const hour of [0, 23]) {
    expect(fmtDate(new Date(2026, 0, 1, hour, 30).toISOString())).toBe('2026-01-01');
  }
  expect(fmtDate('2026-01-01')).toBe('2026-01-01');
  expect(fmtDate('invalid')).toBe('');
  expect(fmtDate(null)).toBe('');
});
