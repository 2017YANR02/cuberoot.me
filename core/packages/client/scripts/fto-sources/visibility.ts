import assert from 'node:assert/strict';
import sharp from 'sharp';
import { FTO_DRAW_ELEMENTS } from '@cuberoot/puzzle-render-core/fto-draw-elements';
import { DEFAULT_FTO_EIF_PALETTE } from '@cuberoot/puzzle-render-core/fto-eif-image';
import {
  ftoEifStickerPermutation, ftoEifStickerState, type FtoEifFaceKey as Face, type FtoEifStickerKey as Key,
} from '@cuberoot/shared/fto-notation';
import type { CatalogRow } from './catalog';
import { thumb } from './verify';

// The actual CaseThumb default in CSS pixels. Render at 1x to catch tiny or
// clipped triangles even when a higher-resolution export would look fine.
async function raster(svg: string) {
  const source = svg.replace('<svg ', '<svg width="88" height="88" ');
  const { data, info } = await sharp(Buffer.from(source)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  assert.deepEqual([info.width, info.height, info.channels], [88, 88, 4]);
  return data;
}

/** Give each path a unique colour, then locate its exposed pixels after
 * painting every overlying path. Ignore antialiased boundaries and strokes. */
async function exposed(tagged: string, keys: string[]) {
  const image = await raster(tagged);
  // A dark tag can survive fractional coverage close to an opaque stroke.
  // Require full coverage again with a white fill over the black outlines.
  const white = await raster(tagged.replace(/fill="[^"]+"/g, 'fill="#ffffff"'));
  const positions = new Map<number, number[]>();
  const result = new Map<Key, number[]>();
  keys.forEach((key, i) => {
    if (key === 'body') return;
    const offsets: number[] = [];
    positions.set(tag(i), offsets);
    result.set(key.toLowerCase() as Key, offsets);
  });
  for (let i = 0; i < image.length; i += 4) {
    if (white.readUInt32BE(i) === 0xffffffff) positions.get(image.readUIntBE(i, 3))?.push(i);
  }
  return result;
}

// Multiplication by an odd constant gives distinct, well-spaced RGB tags.
const tag = (i: number) => (i + 1) * 1234567 & 0xffffff;
const lastThree = [
  'f1', 'f2', 'f4', 'f5', 'f7', 'f9', 'd7', 'd9', 'e1', 'e2', 'i4', 'i5',
  'u5', 'u9', 'l1', 'l9', 'r1', 'r5', 'f3', 'f6', 'f8', 'u7', 'l4', 'r2',
  'u3', 'u6', 'u8', 'l3', 'l6', 'l8', 'r3', 'r6', 'r8',
];

/** Verify both visibility and real pixel colours, not just the SVG fill attributes. */
export async function verifyVisibility(rows: CatalogRow[]) {
  const templates = new Map<string, Map<Key, number[]>>();
  let diagrams = 0, stickers = 0, minPixels = Infinity;
  for (const { set, item, evidence } of rows) {
    const svg = thumb(set, item);
    const keys = set === 'l2c'
      ? Array.from(svg.matchAll(/data-sticker="(\w+)"/g), m => m[1])
      : FTO_DRAW_ELEMENTS.map(({ key }) => key);
    let index = 0;
    const tagged = svg.replace(/fill="[^"]+"/g, () =>
      'fill="#' + tag(index++).toString(16).padStart(6, '0') + '"');
    assert.equal(index, keys.length);
    let positions = templates.get(tagged);
    if (!positions) {
      positions = await exposed(tagged, keys);
      templates.set(tagged, positions);
    }
    const view = ftoEifStickerPermutation(set === 'lbt' && evidence.group !== 'colbt' ? 'Rt Ro Lo' : '');
    const state = ftoEifStickerState(evidence.setup, (evidence.colors ?? DEFAULT_FTO_EIF_PALETTE) as Record<Face, string>);
    const image = await raster(svg);
    const needed = new Set(evidence.mask ?? lastThree);
    for (const [path, offsets] of positions) {
      const slot = view[path];
      if (!needed.delete(slot)) continue;
      assert(offsets.length, evidence.id + ' hidden ' + slot);
      const expected = parseInt(state[slot].slice(1), 16);
      const count = offsets.filter(i => image[i + 3] === 255 && image.readUIntBE(i, 3) === expected).length;
      // Require a patch of solid colour even in the narrow peripheral slivers.
      assert(count >= 6 && count >= offsets.length * 0.95,
        set + '/' + evidence.id + ' ' + slot + ' at ' + path + ': ' + count + '/' + offsets.length + ' visible pixels');
      minPixels = Math.min(minPixels, count);
      stickers++;
    }
    assert.equal(needed.size, 0, 'Missing sticker paths: ' + [...needed]);
    diagrams++;
  }
  return { diagrams, stickers, minPixels };
}
