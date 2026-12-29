import { expect, it } from 'vitest';
import { barColors } from '@/lib/bar-race-colors';

function luminance(hex: string) {
  return [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const channel = parseInt(hex.slice(1 + 2 * index, 3 + 2 * index), 16) / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
}

it.each(['China', 'France', 'Egypt', 'USA', 'Argentina', 'Australia', null])(
  'keeps names readable across the full range of %s bar tints', country => {
    // A single character hashes to its code unit. Sweep all 16 lightness and 20 saturation steps.
    for (let seed = 0; seed < 320; seed++) {
      const { background, color } = barColors(String.fromCharCode(seed), country);
      const a = luminance(background), b = luminance(color);
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  },
);

it('uses dark text inside the gold bar in exported history charts', () => {
  expect(luminance(barColors('winner', 'France', true).color)).toBe(0);
});
