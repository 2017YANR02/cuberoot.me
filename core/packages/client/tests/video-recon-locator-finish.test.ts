import { expect, it } from 'vitest';
import { locateFinishedCubes } from '@/lib/video-recon/multi/locator-finish';

// Orthographic 4x4 tilted by 30 degrees. A sign on the left has exactly
// the same silhouette and face colours, without the dark plastic seams.
function scene(top: number, grid = true, twin = false) {
  const width = 297, height = 124;
  const ink = new Uint8Array(width * height).fill(15), light = new Uint8Array(width * height).fill(65);
  for (const cx of [68, 228]) {
    for (let x = 0; x < 64; x++) for (let y = 0; y < 88; y++) {
      const i = (y + 18) * width + cx - 32 + x;
      const seam = x % 16 === 0 || (y < 32 ? y % 8 === 0 : (y - 32) % 14 === 0);
      const joint = seam && (cx === 228 ? grid : twin);
      ink[i] = joint ? 0xfe : 0xf0 | (y < 32 ? top : 2);
      light[i] = joint ? 17 : y < 32 ? 230 : 144;
    }
  }
  return { ink, light, width, height };
}

it('uses adjacent solved colours and periodic seams to separate a cube from a sign', () => {
  for (const hint of [undefined, 70]) {
    const matches = locateFinishedCubes(scene(0), 4, hint);
    expect(matches).toHaveLength(1);
    const { pose } = matches[0];
    expect(Math.hypot(pose.x - 228, pose.y - 62)).toBeLessThan(2);
    expect(Math.abs(3 * pose.scale - 64)).toBeLessThan(3);
    expect(pose.toward[1]).toBeCloseTo(.5, 1);
    expect(pose.toward[2]).toBeCloseTo(Math.sqrt(.75), 1);
  }
  expect(locateFinishedCubes(scene(0, false), 4)).toEqual([]);
  // Blue and green are opposite. The same outline alone is insufficient.
  expect(locateFinishedCubes(scene(5), 4)).toEqual([]);
});

it('keeps separate solved objects as independent proposals for temporal selection', () => {
  const choices = locateFinishedCubes(scene(0, true, true), 4);
  expect(choices).toHaveLength(2);
  for (const x of [68, 228]) expect(choices.some(p => Math.abs(p.x - x) < 2)).toBe(true);
});
