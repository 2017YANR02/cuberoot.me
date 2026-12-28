import { describe, expect, it } from 'vitest';
import { bestPodium } from '../src/core/best_podium.js';

describe('best podium totals', () => {
  it.each([
    { places: [1, 2, 3], values: [500, 530, 540], sum: 1570, tie: false },
    { places: [1, 2, 3, 3], values: [500, 500, 540, 540], sum: 1540, tie: true },
    { places: [1, 1, 3], values: [500, 500, 540], sum: 1540, tie: true },
    { places: [1, 2, 2], values: [500, 520, 520], sum: 1540, tie: true },
    { places: [1, 1, 1], values: [500, 500, 500], sum: 1500, tie: true },
    { places: [1, 2, 2, 2], values: [500, 520, 520, 520], sum: 1540, tie: true },
  ])('fills all seats with positions $places', ({ places, values, sum, tie }) => {
    const entries = places.map((pos, i) => ({ pos, pid: 'ABCD'[i], value: values[i] }));
    expect(bestPodium([...entries].reverse())).toEqual({
      first: entries[0], second: entries[1], third: entries[2], sumValue: sum, tie,
    });
  });

  it('omits finals without three valid results', () => {
    expect(bestPodium([{ pos: 1, value: 500, pid: 'A' }, { pos: 2, value: 510, pid: 'B' }])).toBeNull();
  });
});
