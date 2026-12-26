import { describe, expect, it } from 'vitest';
import { formatContestScheduleTime } from '@/app/[lang]/contests/_helpers';
import { formatMinorCurrency } from '@/app/[lang]/competitions/workspace/_components/CompetitionHostOverview';

describe('formatContestScheduleTime', () => {
  it('formats valid timestamps in a valid IANA timezone', () => {
    expect(formatContestScheduleTime('2026-07-01T12:30:00Z', 'Asia/Shanghai')).toBe('2026-07-01 20:30');
    expect(formatContestScheduleTime('2026-07-01T12:30:00Z', 'UTC')).toBe('2026-07-01 12:30');
  });

  it('falls back safely without throwing on invalid timezone strings or invalid dates', () => {
    expect(formatContestScheduleTime('2026-07-01T12:30:00Z', 'Invalid/Timezone_Name')).toBe('2026-07-01 12:30');
    expect(formatContestScheduleTime('not-a-date', 'Asia/Shanghai')).toBe('not-a-date');
  });
});

describe('formatMinorCurrency', () => {
  const cnyZh = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' });
  const usdEn = new Intl.NumberFormat('en', { style: 'currency', currency: 'USD' });

  it('formats negative minor-unit BigInt amounts cleanly without duplicate minus signs', () => {
    expect(formatMinorCurrency('-150', cnyZh, '待计算')).toBe('-¥1.50');
    expect(formatMinorCurrency('-50', cnyZh, '待计算')).toBe('-¥0.50');
    expect(formatMinorCurrency('-5', cnyZh, '待计算')).toBe('-¥0.05');
    expect(formatMinorCurrency('-150', usdEn, 'Pending')).toBe('-$1.50');
    expect(formatMinorCurrency('-50', usdEn, 'Pending')).toBe('-$0.50');
  });

  it('formats zero, positive, large BigInt, and null pending amounts', () => {
    expect(formatMinorCurrency('0', cnyZh, '待计算')).toBe('¥0.00');
    expect(formatMinorCurrency('105', cnyZh, '待计算')).toBe('¥1.05');
    expect(formatMinorCurrency('-100000000000050', usdEn, 'Pending')).toBe('-$1,000,000,000,000.50');
    expect(formatMinorCurrency(null, cnyZh, '待计算')).toBe('待计算');
  });
});
