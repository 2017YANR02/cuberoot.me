import { expect, it } from 'vitest';
import { reconOutputSize } from '@/lib/video-recon/export-transformed';

it('aligns subtitle canvases to even pixels without changing the selected source area', () => {
  const crop = { x: 57, y: 2, width: 321, height: 179 };
  for (const rotation of [0, 90, 180, 270] as const) {
    const transform = { rotation, flipH: true, flipV: true };
    expect(reconOutputSize(641, 359, transform, crop)).toEqual({ width: 320, height: 178 });
    expect(reconOutputSize(641, 359, transform)).toEqual(rotation % 180
      ? { width: 358, height: 640 } : { width: 640, height: 358 });
    expect(reconOutputSize(641, 359, transform, { ...crop, width: 1, height: 1 })).toEqual({ width: 2, height: 2 });
  }
  expect(crop).toEqual({ x: 57, y: 2, width: 321, height: 179 });
});
