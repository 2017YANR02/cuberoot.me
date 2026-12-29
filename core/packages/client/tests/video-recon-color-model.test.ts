import { describe, expect, it } from 'vitest';
import { CANONICAL_RGB, PHOTO_FACES } from '@cuberoot/shared/cube-photo/scan';
import { balanceColorModel, createVideoColorModel } from '@/lib/video-recon/multi/color-balance';
import { createColorModel, OCCLUDED, SEAM } from '@/lib/video-recon/multi/color-model';
import { cubeGeometry } from '@/lib/video-recon/multi/cube-geometry';
import { polyGeometry } from '@/lib/video-recon/multi/poly-geometry';
import { sq1Geometry } from '@/lib/video-recon/multi/sq1-geometry';

describe('video sticker classifier', () => {
  it('tracks simulator palette indices, including the extra FTO, Megaminx and Square-1 colors', () => {
    const puzzles = [cubeGeometry(4), polyGeometry('skewb'), polyGeometry('pyram'),
      polyGeometry('fto'), polyGeometry('minx'), sq1Geometry()];
    for (const { id, palette } of puzzles) {
      const classify = createColorModel(palette);
      palette.forEach((label, i) => {
        const rgb = parseInt(label, 16);
        const result = classify(rgb >> 16, (rgb >> 8) & 255, rgb & 255);
        expect(result & 255, id + ' ' + label).toBe(i);
        expect(result >>> 8).toBeGreaterThan(0);
      });
    }
  });

  it('keeps the established photo scan colors in URFDLB order', () => {
    const classify = createColorModel(cubeGeometry(3).palette);
    PHOTO_FACES.forEach((face, i) => {
      const result = classify(...CANONICAL_RGB[face]);
      expect(result & 255, face).toBe(i);
    });
  });

  it('reserves explicit non-sticker labels and rejects a mismatched palette', () => {
    const { palette } = cubeGeometry(2);
    const classify = createColorModel(palette);
    expect(classify(184, 133, 112) & 255).toBe(OCCLUDED);
    expect(classify(22, 23, 24) & 255).toBe(SEAM);
    const sq1 = sq1Geometry();
    expect(createColorModel(sq1.palette)(0, 0, 0) & 255).toBe(sq1.palette.indexOf('141414'));
    expect(() => createColorModel(['ffffff','FFFFFF'])).toThrow(RangeError);
    expect(() => createColorModel(['123abc'])).toThrow(RangeError);
  });

  it('rejects one-frame changes, adapts to sustained casts, and resets across a seek', () => {
    // A small color chart with neutral highlights, stickers, skin and backdrop.
    const swatches = [[221,221,221], [222,222,225], [218,217,217], [208,90,77],
      [44,150,64], [230,210,66], [230,130,57], [44,80,220], [183,132,110],
      [160,103,81], [194,152,135], [204,169,156], [171,120,100], [84,40,24],
      [89,91,93], [63,69,74], [76,83,89], [86,79,72], [48,50,49]];
    function chart(gains: number[]) {
      const image = new Uint8ClampedArray(32*32*4);
      for (let i=0; i<1024; i++) {
        const patch = swatches[i % swatches.length];
        image.set([...patch.map((v,c) => (v+14)*gains[c]-14), 255], i*4);
      }
      return image;
    }
    const neutral = chart([1,1,1]);
    const cold = chart([.82,1,1.18].map(v => (v*2**-.65)**(1/2.4)));
    const original = cold.slice();
    const model = createColorModel(cubeGeometry(3).palette);
    // Keep the six sticker labels separate from skin under low exposure
    // and both directions of cast, without inventing white on a flat wall.
    for (const gains of [[.34,.34,.34], [1.3,.9,.55], [.5,.8,1.1]]) {
      const bitmap = chart(gains);
      const adjusted = balanceColorModel(model, bitmap);
      const labels = swatches.map((_, i) => adjusted(bitmap[4*i], bitmap[4*i+1], bitmap[4*i+2]) & 255);
      expect(labels.slice(0, 8)).toEqual([0,0,0,1,2,3,4,5]);
      expect(labels.slice(8, 13)).toEqual(Array(5).fill(OCCLUDED));
    }
    const wall = new Uint8ClampedArray(32*32*3).fill(63);
    expect(balanceColorModel(model, wall, 3)).toBe(model);
    const video = createVideoColorModel(model);
    const snapshot = balanceColorModel(model,cold);
    const inspect = (fn: typeof model, i: number) => fn(cold[4*i],cold[4*i+1],cold[4*i+2]) & 255;
    expect(inspect(snapshot,3)).toBe(PHOTO_FACES.indexOf('R'));
    expect(inspect(snapshot,11)).toBe(OCCLUDED);
    for (let i=0; i<7; i++) {
      const f = video(i === 4 ? cold : neutral,i/20);
      expect(inspect(f,3)).toBe(inspect(model,3));
      expect(inspect(f,11)).toBe(inspect(model,11));
    }
    for (let i=7; i<30; i++) video(cold,i/20);
    const adjusted = video(cold,1.5);
    expect(inspect(adjusted,3)).toBe(PHOTO_FACES.indexOf('R'));
    expect(inspect(adjusted,11)).toBe(OCCLUDED);
    expect(inspect(video(neutral,0),3)).toBe(inspect(model,3));
    expect(cold).toEqual(original);
  });
});
