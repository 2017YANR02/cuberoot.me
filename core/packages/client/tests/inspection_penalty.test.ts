import { describe, it, expect } from 'vitest';
import { formatInspectionDisplay, inspectionPenalty } from '@/app/[lang]/timer/_shared/inspection';

const WCA = 15;

describe('inspectionPenalty', () => {
  it('does not penalise inside the limit', () => {
    expect(inspectionPenalty(0, WCA)).toBe('ok');
    expect(inspectionPenalty(1, WCA)).toBe('ok');
    expect(inspectionPenalty(8_000, WCA)).toBe('ok');
    expect(inspectionPenalty(14_999, WCA)).toBe('ok');
  });

  it.each([
    [14_999.9, 'ok', '14'],
    [15_000, '+2', '+2'],
    [15_001, '+2', '+2'],
    [16_999.9, '+2', '+2'],
    [17_000, 'DNF', 'DNF'],
    [17_001, 'DNF', 'DNF'],
  ] as const)('applies WCA A4d1+ and A4d2+ at %d ms', (ms, penalty, display) => {
    expect(inspectionPenalty(ms, WCA)).toBe(penalty);
    expect(formatInspectionDisplay(ms, WCA)).toBe(display);
  });

  it('DNFs a long overrun', () => {
    expect(inspectionPenalty(20_000, WCA)).toBe('DNF');
    expect(inspectionPenalty(120_000, WCA)).toBe('DNF');
  });

  it('never penalises when inspection is off', () => {
    // limit 0 = 不用观察。这条很重要:我们的默认设置就是 0,而智能魔方那条路
    // 现在会把「上一把结束到这一把起表」之间的时间当观察用时传进来。
    expect(inspectionPenalty(0, 0)).toBe('ok');
    expect(inspectionPenalty(60_000, 0)).toBe('ok');
    expect(inspectionPenalty(60_000, -1)).toBe('ok');
  });

  it('scales with a shorter configured inspection', () => {
    expect(inspectionPenalty(8_000, 8)).toBe('+2');
    expect(inspectionPenalty(8_001, 8)).toBe('+2');
    expect(inspectionPenalty(10_000, 8)).toBe('DNF');
    expect(inspectionPenalty(10_001, 8)).toBe('DNF');
  });

  it('refuses to read a penalty out of a nonsense number', () => {
    // 负数 / NaN 只可能来自算错的差值。宁可不罚,也不能凭垃圾数据判 DNF。
    expect(inspectionPenalty(-1, WCA)).toBe('ok');
    expect(inspectionPenalty(Number.NaN, WCA)).toBe('ok');
    expect(inspectionPenalty(Number.POSITIVE_INFINITY, WCA)).toBe('ok');
  });
});

describe('formatInspectionDisplay', () => {
  it('counts up from zero in whole elapsed seconds', () => {
    expect(formatInspectionDisplay(0, WCA)).toBe('0');
    expect(formatInspectionDisplay(999, WCA)).toBe('0');
    expect(formatInspectionDisplay(1_000, WCA)).toBe('1');
    expect(formatInspectionDisplay(14_999, WCA)).toBe('14');
  });

  it('normalizes invalid and disabled inspection input', () => {
    expect(formatInspectionDisplay(-1, WCA)).toBe('0');
    expect(formatInspectionDisplay(Number.NaN, WCA)).toBe('0');
    expect(formatInspectionDisplay(Number.POSITIVE_INFINITY, WCA)).toBe('0');
    expect(formatInspectionDisplay(60_000, 0)).toBe('0');
    expect(formatInspectionDisplay(60_000, Number.NaN)).toBe('0');
  });
});
