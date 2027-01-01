import { front, length, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { footing, signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Shanghai Water Authority's 2022 public panorama shows a group of low,
// pale terraces, including a higher cross-shaped gallery and planted roofs.
// Retain this silhouette in place of three uniform, twelve-metre boxes.
// https://m.thepaper.cn/baijiahao_20747544
export const waterworks: ShanghaiSite = {
  key: 'bansongWorks', ways: [1287057553, 1287057562, 1287057563],
  build(lots, material, _font, roads) {
    const k = landscape('Nanshi Waterworks South Roofs', [-508.8, 5333.8],
      Math.atan2(5375.8 - 5333.8, -451.4 + 508.8), lots, material, roads);
    const { box, paint, steel, granite, paving, lawn, light, strip, pad, fill, alley, shrubs } = k;
    const wall = paint('White granite walls', 0xd5dad8, .063, .654, .132, 'cladding');
    const glass = paint('Clerestory', 0x42626f, .334, .185, .043, 'glass');
    const teal = paint('Inset dark teal', 0x296466, .238, .221, .077);

    function court(id: number) {
      const p = k.plan(id);
      // The middle roof's northeast corner clips the rendered edge of
      // service way 775160466. Retract only the side facing that lane.
      const setback = id === 1287057563 ? .979 : 0;
      const w = Math.min(length(p[0], p[1]), length(p[2], p[3])) - .328 - setback;
      const d = Math.min(length(p[0], p[3]), length(p[1], p[2])) - .34;
      const face = front(p[2], p[3]);
      const f: Face = (x, y, z = 0) => face(x - (w + setback) / 2, y, z - d - .152);
      const block = (m: Members, x0: number, x1: number, z0: number, z1: number, bottom: number, top: number) =>
        box(m, (x0 + x1) / 2, (bottom + top) / 2, (z0 + z1) / 2,
          x1 - x0, top - bottom, z1 - z0, f);
      function parapet(x0: number, x1: number, z0: number, z1: number, y: number, h: number) {
        for (const s of signs) {
          const x = s < 0 ? x0 : x1, z = s < 0 ? z0 : z1;
          block(wall, x0, x1, z - .143, z + .143, y, y + h);
          block(wall, x - .143, x + .143, z0 + .149, z1 - .149, y, y + h);
          block(granite, x0 - .123, x1 + .123, z - .19, z + .19, y + h, y + h + .092);
          block(granite, x - .19, x + .19, z0 + .208, z1 - .208, y + h, y + h + .092);
        }
      }
      // Local normals follow each side of the surveyed rectangle. The
      // long horizontal windows are split into two narrow rows.
      function band(x: number, z: number, pitch: number, end: number, y: number,
        alongX: boolean, sign: number, rows = 2) {
        const out: Face = alongX ? (u, h, v = 0) => f(x + sign * u, h, z + sign * v)
          : (u, h, v = 0) => f(x + sign * v, h, z - sign * u);
        for (let row = 0; row < rows; row++) {
          const h = y - row * .874;
          for (let j = 0; j < end; j++) {
            const a = (j - end / 2) * pitch + .138, b = a + pitch - .275;
            sheet(glass, out, h, h + .622, a, b, .093);
            if (row === rows - 1) box(granite, (a + b) / 2, h - .036, .102, b - a + .097, .107, .212, out);
          }
        }
      }
      const low = id === 1287057553 ? 6.317 : 5.417;
      block(wall, 0, w, 0, d, footing, low);
      block(granite, -.042, w + .039, -.047, d + .043, -.192, .674);
      parapet(.128, w - .128, .132, d - .137, low - .063, .612);
      block(paving, .461, w - .461, .483, d - .488, low - .261, low + .063);
      for (const s of signs) {
        const z = s < 0 ? 0 : d, x = s < 0 ? 0 : w;
        band(w * .325, z, 2.447, 6, low - 1.661, true, s);
        band(w * .773, z, 2.449, 5, low - 1.661, true, s);
        for (const v of [.176, .5, .822]) band(x, v * d, 2.581, 7, low - 1.624, false, s, 1);
        for (const u of [w * .092, w * .588]) {
          box(steel, u, 1.612, z + s * .086, 2.439, 3.201, .073, f);
          box(wall, u, 3.437, z + s * .526, 3.42, .174, 1.29, f);
          box(light, u, 3.32, z + s * .728, 1.46, .093, .172, f);
        }
      }
      const roof = low + .075;
      if (id === 1287057553) {
        const mid = w / 2, spine = d * .48, high = 12.218;
        for (const s of signs) {
          // The paired planted roofs extend only to the higher T-shaped
          // hall. Small pale skylights break up the green rectangles.
          const z0 = s < 0 ? 3.19 : spine + 9.183, z1 = s < 0 ? spine - 8.171 : d - 2.951;
          for (const q of signs) {
            const x0 = q < 0 ? 2.514 : mid + 10.37, x1 = q < 0 ? mid - 10.38 : w - 2.566;
            block(lawn, x0, x1, z0, z1, roof - .063, roof + .279);
            for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
              const x = x0 + (j + .5) * (x1 - x0) / 3, z = z0 + (i + .5) * (z1 - z0) / 4;
              box(wall, x, roof + .457, z, 1.741, .476, 1.659, f);
              box(granite, x, roof + .741, z, 1.414, .137, 1.223, f);
            }
          }
        }
        // Side roofs abut the spine. Three independent tops avoid
        // coincident triangles at the crossing.
        const x0 = mid - 8.85, x1 = mid + 8.85, z0 = spine - 6.97, z1 = spine + 7.21;
        block(wall, x0, x1, .647, d - .649, roof, high);
        block(granite, x0 + .28, x1 - .28, 1.067, d - 1.067, high, high + .118);
        parapet(x0 + .15, x1 - .15, .825, d - .83, high - .13, .514);
        for (const s of signs) {
          const a = s < 0 ? .714 : x1 + .014, b = s < 0 ? x0 - .014 : w - .717;
          block(wall, a, b, z0, z1, roof, high - .756);
          block(steel, a + .323, b - .332, z0 + .367, z1 - .366, high - .757, high - .689);
          for (const q of signs) {
            band((a + b) / 2, q < 0 ? z0 : z1, 2.782, 7, high - 2.923, true, q);
            band(s < 0 ? x0 : x1, q < 0 ? 18.346 : d - 19.627, 3.3, 8, high - 2.149, false, s);
          }
          band(mid, s < 0 ? .647 : d - .649, 2.785, 5, high - 2.184, true, s);
        }
      } else {
        // Recessed teal planes and coarse roof partitions represent only
        // the public skyline seen across the river, with no interior.
        const east = id === 1287057562;
        const gallery = east ? w - 14.023 : w / 2 - 4.97;
        const top = east ? 9.316 : 8.461;
        const z0 = 4.337, z1 = d - 4.719, span = z1 - z0;
        block(wall, gallery, gallery + 9.921, z0, z1, roof, top);
        block(granite, gallery + .335, gallery + 9.584, z0 + .401, z1 - .415, top, top + .092);
        for (const s of signs)
          band(gallery + (s > 0 ? 9.921 : 0), d / 2, 3.787, 20, top - 1.228, false, s, 1);
        for (const [x0, x1] of east ? [[2.43, gallery - 1.613]] :
          [[2.195, gallery - 1.621], [gallery + 11.59, w - 2.12]]) {
          const width = x1 - x0;
          block(teal, x0, x1, z0, z1, roof, roof + .281);
          for (let i = 0; i <= 8; i++) {
            const z = z0 + i * span / 8;
            box(wall, (x0 + x1) / 2, roof + .415, z, width + .568, .813, .721, f);
            box(granite, (x0 + x1) / 2, roof + .877, z, width + .612, .185, .939, f);
          }
          for (const s of signs) {
            const x = s < 0 ? x0 : x1;
            box(wall, x, roof + .471, (z0 + z1) / 2, .531, .918, span, f);
            box(steel, x, roof + 1.537, (z0 + z1) / 2, .092, .099, span, f);
            for (let i = 0; i < 25; i++) {
              const z = z0 + i * span / 24;
              steel.strut(f(x, roof + .816, z), f(x, roof + 1.573, z), .079);
            }
          }
          if (east) {
            block(wall, x0 + width * .451, x0 + width * .568, z0, z1, roof + .241, roof + .983);
            for (let i = 0; i < 8; i++) {
              const z = z0 + (i + .482) * span / 8;
              box(granite, x0 + width * .511, roof + 1.303, z, 2.78, .733, 4.762, f);
              box(glass, x0 + width * .511, roof + 1.699, z, 2.421, .118, 4.435, f);
            }
          }
        }
      }
    }

    // The three service lanes are still supplied by the city layer. The
    // lower stone bed follows the south boundary at the power-station end.
    const lower: Plan = [[-1.7, -15.96], [77.83, -18.03], [144.11, -19.61],
      [230.94, -15.17], [247.24, 118.16], [146.94, 129.34], [5.51, 143.72], [-2.08, 102.93]];
    pad(granite, lower, -.054);
    fill(lawn, [[2.58, 107.61], [75.41, 106.91], [136.63, 110.71], [139.28, 129.24],
      [27.19, 140.49], [4.35, 135.31]], .026);
    alley([5.41, 115.62], [136.23, 117.04], 15, 8.782, 3.776);
    alley([9.45, 135.58], [137.31, 123.37], 18, 9.456, .681);
    shrubs([39.86, 126.29], [134.73, 118.32], 2.396);
    fill(lawn, [[152.93, 109.42], [212.31, 107.19], [238.55, 96.16], [245.87, 116.47],
      [153.25, 126.94]], .027);
    alley([153.62, 119.4], [245.97, 110.47], 13, 8.493, 2.283);
    fill(lawn, [[206.47, -9.57], [230.62, -12.94], [244.57, 100.18], [203.88, 102.83]], .023);
    alley([228.14, -11.57], [241.42, 105.47], 16, 8.626, 1.641);
    alley([207.76, 4.44], [208.26, 102.74], 13, 7.942);
    strip(paving, [[212.71, -6.331], [220.67, 55.21], [222.98, 100.41], [217.44, 106.12]], 4.926, .063);
    strip(paving, [[150.93, 127.25], [247.12, 117.41]], 2.811, .045);
    strip(paving, [[7.48, 141.38], [143.48, 127.62]], 2.974, .043);
    for (const x of [12, 35, 58, 81, 103, 125, 156, 179, 202, 225]) k.lamp([x, 142.47 - x * .103], 5.77);
    for (let z = -9.71; z < 103; z += 21.41) k.lamp([230.93 + z * .115, z], 5.741);
    for (const id of [1287057553, 1287057563, 1287057562]) court(id);
    return k.build();
  },
};
