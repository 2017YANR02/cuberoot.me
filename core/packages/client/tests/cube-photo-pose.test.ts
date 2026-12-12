import { describe, expect, it } from 'vitest';
import { fitPose } from '@cuberoot/shared/cube-photo/pose';

const image = { width: 640, height: 640 };

// Independent isometric view, with perspective and a tightly measured box.
function detection(size: number) {
  const point = (x: number, y: number, z: number) => {
    const scale = 160 / (1 - (x - y + z) / (10 * Math.sqrt(3)));
    return { x: 320 + scale * (x + y) / Math.SQRT2, y: 320 + scale * (x - y - 2 * z) / Math.sqrt(6) };
  };
  const ends = [-1, 1];
  const corners = ends.flatMap(x => ends.flatMap(y => ends.map(z => point(x, y, z))));
  const xs = corners.map(p => p.x), ys = corners.map(p => p.y);
  const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const offsets = Array.from({ length: size }, (_, i) => (2 * i + 1) / size - 1);
  const stickers = offsets.flatMap(v => offsets.flatMap(u => [
    { ...point(1, u, -v), color: 'red', score: .99 },
    { ...point(u, v, 1), color: 'yellow', score: .99 },
    { ...point(u, -1, -v), color: 'blue', score: .99 },
  ]));
  return { box, stickers };
}

describe('photo detector grid', () => {
  for (const size of [2, 3, 4] as const) it('fits an unordered ' + size + '×' + size + ' without a size hint', () => {
    const found = detection(size);
    const pose = fitPose(found, image);
    const side = size === 2 ? 4 : size;
    expect(pose?.puzzleSize).toBe(size);
    expect(pose?.visible).toEqual([...Array(size * size).fill('yellow'), ...Array(side).fill('blue'), ...Array(side).fill('red')]);
    expect(pose?.front).toBe(size === 2 ? undefined : 'blue');
    expect(pose?.right).toBe(size === 2 ? undefined : 'red');
    expect(fitPose(found, image, size === 2 ? 4 : 2)).toBeUndefined();
  });

  it('requires distributed evidence and discards conflicting votes on a single cell', () => {
    const found = detection(2);
    const duplicate = { ...found.stickers[0], color: 'green' };
    expect(fitPose({ ...found, stickers: [...found.stickers, duplicate] }, image, 2)?.visible.filter(Boolean)).toHaveLength(11);
    expect(fitPose({ ...found, stickers: Array(12).fill(duplicate) }, image)).toBeUndefined();
  });
});
