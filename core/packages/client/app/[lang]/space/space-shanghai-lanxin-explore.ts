import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Lot } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { ceiling, displays, ground, shopKit, signs, upper, type Shop } from './space-shanghai-lanxin-explore-kit';
import { stair, stairTop, stairFace } from './space-shanghai-lanxin-explore-stair';
import { coffeeBar } from './space-shanghai-lanxin-explore-cafe';
import { wardrobe } from './space-shanghai-lanxin-explore-clothes';
import { lounge } from './space-shanghai-lanxin-explore-salon';

// UNiTN., 185 Yuanmingyuan Road. Preserve the original host's three shop
// windows, open doorway, tiled identity wall, front coffers and rail system.
// The reversible furnishing plan follows the opening photos and interviews.
export function lanxinExplore(lots: Lot, material: MaterialFactory, _font: Font) {
  const shop = shopKit(lots, material);
  shopFloor(shop);
  gallery(shop);
  stair(shop);
  coffeeBar(shop);
  wardrobe(shop);
  lounge(shop);
  return shop.build();
}

function shopFloor(k: Shop) {
  const { box, slab, courses, m } = k;
  // The host's forecourt ends at three slightly different section cuts.
  // No second layer lies over its mint terrazzo or any of the front glazing.
  slab(9.047, 28.517, stairFace, -6.6305, ground, .119, m.mint);
  slab(stairTop, 28.517, -12.548, stairFace, ground, .119, m.mint);
  for (const x of [9.0175, 28.5385]) box(x, 1.843, -9.555, .15, 3.5, 5.844, m.biscuit);
  box(18.778, 1.831, -12.487, 19.522, 3.485, .168, m.biscuit);
  courses(9.12, 28.44, ground, 3.46, -12.403, 193, 8);
  box(18.784, .216, -12.385, 19.346, .172, .046, m.green);
  // Behind the original UNiTN. inset retain the reverse of the tiled panel.
  courses(23.59, 28.43, ground, 3.441, -6.525, 49, 7, true);
  box(23.579, 1.806, -6.413, .045, 3.371, .255, m.green);

  // Interior returns between the existing display lights. The glazed leaves
  // of the narrow entrance turn outwards and need the full width clear.
  let left = 9.079;
  for (const [start, end] of [...displays.map(x => [x - 2.0305, x + 2.0305]), [25.21, 27.03], [28.485, 0]]) {
    box((left + start) / 2, 1.81, -.441, start - left, 3.371, .237, m.chalk);
    box((left + start) / 2, .239, -.565, start - left, .223, .028, m.green);
    left = end;
  }
  box(18.775, 3.384, -.437, 19.38, .199, .185, m.chalk);
  for (const x of displays) {
    box(x, .502, -.547, 4.084, .095, .389, m.walnut);
    box(x, .325, -.676, 4.015, .247, .032, m.biscuit);
    courses(x - 2, x + 2, .218, .448, -.692, 39, 1, true);
  }

  // A green inlay continues the dividers of the street-facing displays.
  for (const x of [14.205, 19.221, 24.238]) {
    const end = x > 24 ? -6.287 : -7.091;
    slab(x - .064, x + .064, end, -5.919, ground + .003, .007, m.green);
  }
  const t = 3.6795;
  slab(9.0175, 28.531, stairFace, -6.526, t, .217, m.oak);
  slab(stairTop, 28.531, -12.49, stairFace, t, .217, m.oak);
  for (const x of [9.297, 14.708, 19.759, 24.631, 28.267]) {
    const end = x < 14 ? stairFace : -12.405;
    box(x, 3.371, (end - 6.501) / 2, .31, .302, -end - 6.501, m.oak);
    // Low-set opal strip in a black recessed channel.
    const d = -end - 6.855;
    box(x, 3.195, (end - 6.477) / 2, .115, .064, d, m.black);
    box(x, 3.156, (end - 6.477) / 2, .079, .028, d - .046, m.vellum);
  }
  for (const z of [-6.495, -8.576, -10.618]) {
    const a = z < -9 ? stairTop : 9.086;
    box((a + 28.5) / 2, 3.44, z, 28.5 - a, .12, .13, m.oak);
  }
  // The interior roof centres and panel seams are intentionally subordinate
  // to the large luminous street panels. No extra real-time light is made.
  for (let i = 0; i < 10; i++) {
    const x = 9.97 + i * 1.932;
    for (const z of [-7.528, -9.584, -11.523]) {
      if (z < -9 && x < 15) continue;
      slab(x - .848, x + .848, z - .809, z + .809, 3.474, .039, m.chalk);
    }
  }
}

function gallery(k: Shop) {
  const { m, box, slab, post, rod } = k;
  // One L-shaped second floor, fitted to the shared stair void. The bottom
  // of the plate stays above the existing timber ceiling.
  slab(9.016, 29.686, stairFace, -.316, upper, .436, m.mint);
  slab(stairTop, 29.686, -12.541, stairFace, upper, .436, m.mint);
  slab(9.016, 29.686, -12.541, -.304, ceiling + .19, .19, m.chalk);
  for (const x of [9.016, 29.686]) {
    box(x, 5.775, -6.433, .157, 3.715, 12.203, m.chalk);
    box(x + (x < 10 ? .087 : -.087), upper + .083, -6.433, .047, .189, 12.123, m.walnut);
  }
  box(19.306, 5.78, -12.48, 20.675, 3.693, .151, m.chalk);
  box(19.31, upper + .067, -12.392, 20.682, .149, .036, m.walnut);

  // The original sill, iron transoms, leaves and mullions remain on the
  // street side. Line only the previously hollow inside of each opening.
  const frames = [...displays, 27.28];
  const bottom = 5.06, top = 6.91, centre = (bottom + top) / 2;
  const panel = (x: number, y: number, w: number, h: number) => box(x, y, -.432, w, h, .256, m.chalk);
  panel(19.35, (bottom + upper - .1) / 2, 20.666, bottom - upper + .1);
  panel(19.35, (top + ceiling + .04) / 2, 20.666, ceiling + .04 - top);
  let edge = 9.016;
  for (const x of frames) {
    for (const offset of [-1.425, 0, 1.425]) {
      const w = offset ? .842 : 1.54, left = x + offset - w / 2;
      panel((left + edge) / 2, centre, left - edge, top - bottom);
      box(x + offset, bottom + .028, -.521, w, .056, .384, m.oak);
      box(x + offset, top - .022, -.444, w, .046, .235, m.walnut);
      for (const s of signs) box(x + offset + s * (w / 2 - .015), centre, -.525, .033, 1.793, .123, m.walnut);
      edge = left + w;
    }
    // Thumb latches are kept behind the original iron sash bars.
    for (const s of signs) {
      box(x + s * .056, 5.86, -.352, .046, .142, .097, m.black);
      rod([x + s * .056, 5.888, -.394], [x + s * .144, 5.901, -.411], .023, m.brass);
    }
    box(x, bottom - .071, -.583, 3.84, .135, .083, m.biscuit);
  }
  panel((edge + 29.682) / 2, centre, 29.682 - edge, top - bottom);
  box(19.32, upper + .074, -.581, 20.616, .17, .056, m.walnut);

  for (const x of [9.308, 14.708, 19.759, 24.631, 29.432]) {
    const end = x < 10 ? -9.035 : -12.408;
    box(x, ceiling - .121, (end - .566) / 2, .256, .263, -end - .566, m.chalk);
    if (x < 10 || x > 29) continue;
    box(x, 5.8, -4.066, .436, 3.404, .427, m.chalk);
    box(x, 4.234, -4.066, .456, .198, .452, m.green);
    box(x, 7.324, -4.066, .545, .178, .55, m.biscuit);
  }
  for (const x of [11.86, 16.922, 21.997, 26.79]) {
    const end = x < 12 ? -8.58 : -11.48;
    box(x, 7.51, (end - 1.18) / 2, .093, .083, -end - 1.18, m.black);
    for (const z of [-1.752, -4.229, -7.072, -10.54]) {
      if (z < end) continue;
      box(x, 7.442, z, .098, .061, .126, m.steel);
      post(x, 7.349, z, .071, .159, m.chalk, .061, 12);
      post(x, 7.268, z, .054, .013, m.lamp, .054, 12);
    }
  }
}
