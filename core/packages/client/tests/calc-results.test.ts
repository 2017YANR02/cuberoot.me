import { describe, expect, it } from 'vitest';
import {
  CalcEngine, compareResults, DNF_VALUE as dnf, getAverage, getSortedIndices, UNFINISHED_VALUE as empty,
} from '@/app/[lang]/calc/_components/engine/calc_engine';

describe('calculator results', () => {
  it('ranks valid multi-blind scores first, including when breaking ties', () => {
    expect(getSortedIndices([empty, dnf, 3200, 4100, 4100], [6000, 4500, 3500, dnf, 4900], true))
      .toEqual([4, 3, 2, 1, 0]);
    expect(compareResults(dnf, 3100, true)).toBeGreaterThan(0);
    expect(compareResults(3100, 0, true)).toBeLessThan(0);
    expect(compareResults(3100, 4100, false)).toBeLessThan(0);
    expect(CalcEngine.compute([3100, 4500, 4100], true, true))
      .toMatchObject({ best: 4500, worst: 3100, mo2: 4300 });
    expect(CalcEngine.compute([dnf, 4500, 4100], true, true))
      .toMatchObject({ best: 4500, worst: dnf, mo2: 4300, avg: dnf });
  });

  it('excludes only consecutive windows containing DNF', () => {
    expect(CalcEngine.compute([dnf, 500, 600, 700, 800], false))
      .toMatchObject({ mo2: 550, mo3: 600, mo4: 650, mo5: dnf, avg: 700 });
    expect(CalcEngine.compute([500, 600, dnf, 300, 400], false))
      .toMatchObject({ mo2: 350, mo3: dnf, mo4: dnf });
  });

  it('counts DNF as an attempt and uses the first empty slot for the next score', () => {
    expect(CalcEngine.getGhostBar([dnf, 500, 600, 0, 0], 600))
      .toEqual({ slotIndex: 3, type: 'conditional', value: 701 });
    const row = [500, dnf, 0, 600, 700];
    expect(CalcEngine.getGhostBar(row, 650)).toEqual({ slotIndex: 2, type: 'safe', value: 651 });
    expect(getAverage([500, dnf, 651, 600, 700], false)).toBe(650);
    expect(getAverage([500, dnf, 652, 600, 700], false)).toBe(651);
    expect(CalcEngine.getGhostBar([500, dnf, 651, 600, 700], 650)).toBeNull();
  });

  it('distinguishes an impossible target from a guaranteed target', () => {
    expect(CalcEngine.computeThresholds([dnf, 500, dnf, 600, 0], 800))
      .toEqual({ t4bpa: null, t4wpa: null, t5: null });
    expect(CalcEngine.getGhostBar([dnf, dnf, 500, 0, 0], 800)?.type).toBe('impossible');
    expect(CalcEngine.getGhostBar([500, 500, 500, 500, 0], 500)?.type).toBe('any');
  });
});

it('shows fifth-attempt bounds before completion even with a missing middle attempt or a DNF', () => {
  expect(CalcEngine.compute([500, 600, 700, 800, 0], false))
    .toMatchObject({ complete: false, bpa: 600, wpa: 700 });
  expect(CalcEngine.compute([dnf, 500, 600, 0, 700], false))
    .toMatchObject({ complete: false, bpa: 600, wpa: dnf });
  expect(CalcEngine.compute([dnf, dnf, 500, 600, 0], false))
    .toMatchObject({ bpa: dnf, wpa: dnf });
  expect(CalcEngine.compute([500, 600, 700, 800, 900], false))
    .toMatchObject({ complete: true, avg: 700, bpa: 600, wpa: 700 });
  expect(CalcEngine.compute([500, 600, 700, 0, 0], false)?.bpa).toBeUndefined();
});
