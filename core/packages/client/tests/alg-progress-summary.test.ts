import { describe, expect, it } from 'vitest';
import { buildRows, progressTotals } from '@/lib/alg-progress-summary';
import { emptySrsStat } from '@/lib/alg-srs';

describe('algorithm progress totals', () => {
  const lsll = { '3x3/lsll': { mastered: 1000, learning: 11 } };
  const lsllMemory = { '3x3/lsll': { ...emptySrsStat(), tracked: 1000, mature: 1000, due: 5 } };

  it('keeps virtual combinations on their own row without consuming ordinary unstudied cases', () => {
    const rows = buildRows(
      { ...lsll, '3x3/pll': { mastered: 3, learning: 2 } },
      { ...lsllMemory, '3x3/pll': { ...emptySrsStat(), tracked: 4, young: 3, mature: 1 } },
      { '3x3/pll': 21 },
      { '3x3/lsll': 2 },
    );
    expect(rows.get('3x3')?.find(row => row.slug === 'lsll')).toMatchObject({
      marks: { mastered: 1000 }, rounds: { done: 2 }, srs: { tracked: 1000 },
    });
    const totals = progressTotals(rows);
    expect(totals).toMatchObject({
      sets: 2, known: 21, complete: true, mastered: 3, learning: 2, tracked: 4, young: 3, mature: 1, due: 5,
    });
    expect(totals.known - totals.knownTracked).toBe(17);
    expect(totals.known - totals.knownMarked).toBe(16);
  });

  it('still exposes active sets and review reminders for a virtual-only profile', () => {
    expect(progressTotals(buildRows(lsll, lsllMemory, {}, {}))).toMatchObject({
      sets: 1, known: 0, mastered: 0, tracked: 0, due: 5,
    });
  });

  it('does not subtract offline records from another set with a known size', () => {
    const totals = progressTotals(buildRows(
      { '3x3/pll': { mastered: 1, learning: 0 } },
      { '3x3/oll': { ...emptySrsStat(), tracked: 40 } },
      { '3x3/pll': 21 }, {},
    ));
    expect(totals).toMatchObject({ complete: false, known: 21, knownTracked: 0, tracked: 40 });
  });

  it('keeps unmatched history out of the denominator for another set when details are unavailable', () => {
    const rows = buildRows({
      '3x3/pll': { mastered: 24, learning: 1 },
      '3x3/oll': { mastered: 41, learning: 5 },
    }, {}, { '3x3/pll': 21, '3x3/oll': 57 }, {});
    expect(rows.get('3x3')?.find(row => row.slug === 'pll')?.total).toBeNull();
    expect(progressTotals(rows)).toMatchObject({ complete: false, known: 57, knownMarked: 46, mastered: 65 });
  });
});
