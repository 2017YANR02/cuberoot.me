import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { basin, entry, gatePosts, gatesKey, poolTerrace } from './space-shanghai-banks31-dongjiadu-bay-garden-plan';
import { bayRect } from './space-shanghai-banks31-dongjiadu-bay-survey';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { localFace, planPoint } from './space-shanghai-block';
import { reflectivePool } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, panel, top } from './space-shanghai-raffles-one-kit';

// The steel roof sits back from a freestanding marker. Approach the
// north reflecting pool from either side, below the open lattice.
// https://image.thepaper.cn/depository/image/13/890/147.jpg
// https://image.thepaper.cn/depository/image/13/890/153.jpg
function monument(k: Landscape, font: Font) {
  const { steel, light } = k;
  const brown = k.paint('Brown granite', 0x51463e, .298, .42, .117, 'porphyry');
  const bronze = k.paint('Patinated bronze', 0x2a2826, .283, .379, .119, 'aluminium');
  const silver = k.paint('Nickel', 0xe8e6d9, .608, .28, .427);
  const enamel = k.paint('Address plate', 0x106c5e, .178, .361, .289);
  const f = localFace(...k.project(entry.centre), entry.angle);
  box(brown, 0, 2.568, 9.268, 18.531, 5.706, .984, f);
  box(bronze, 0, 2.779, 9.779, 12.179, 5.317, .123, f);
  box(steel, 0, .31, 9.763, 18.378, .389, .142, f);
  box(silver, 0, 5.463, 9.233, 18.711, .074, 1.132, f);
  panel(light, 0, 5.352, 9.852, 12.148, .042, f);
  for (const s of both) {
    for (const y of [1.321, 2.579, 3.846])
      panel(silver, 7.671 * s, y, 9.787, 3.179, .027, f);
    box(bronze, 9.147 * s, 2.397, 9.071, .338, 4.877, 1.058, f);
    box(steel, 9.313 * s, 2.016, 9.076, .038, 4.172, .321, f);
    panel(steel, 6.087 * s, 2.795, 9.859, .065, 5.319, f);
    for (const x of [5.92, 2.981])
      panel(steel, x * s, 2.787, 9.851, .022, 5.251, f);
    k.shrubs(planPoint(f, s * 8.642, 10.516), planPoint(f, s * 1.483, 10.516), .638);
    k.shrubs(planPoint(f, s * 9.814, 11.417), planPoint(f, s * 1.694, 11.417), .794);
  }
  printSign(k.g, f, font, '黄浦湾公寓', [0, 3.226, 9.879], 5.557, .981, silver.material);
  printSign(k.g, f, font, 'THE BUND HOUSE', [0, 2.253, 9.881], 3.884, .347, silver.material);
  box(enamel, 8.479, 3.918, 9.804, 1.108, .39, .087, f);
  printSign(k.g, f, font, '566', [8.479, 3.919, 9.859], .712, .23, silver.material);
}

function canopy(k: Landscape) {
  const { granite, steel, bark, light } = k;
  const f = localFace(...k.project(entry.centre), entry.angle);
  box(granite, 0, -.156, -.377, 18.931, .383, 18.938, f);
  top(bark, -8.664, 8.664, -9.761, 8.654, .065, f);
  for (let i = -21; i <= 21; i++)
    top(granite, i * .404 - .009, i * .404 + .009, -9.743, 8.634, .074, f);
  for (const v of [-8.953, -.013, 8.213]) top(granite, -8.642, 8.642, v - .048, v + .048, .082, f);
  for (const { u, v } of gatePosts) {
    box(steel, u, 2.344, v, .334, 5.193, .339, f);
    box(granite, u, .28, v, .435, .654, .438, f);
    box(steel, u, 4.741, v, .561, .131, .552, f);
    box(light, u, 3.567, v, .352, .519, .357, f);
  }
  for (const u of [-8.881, -3.019, 3.019, 8.881]) {
    box(steel, u, 4.941, -.056, .195, .476, 18.867, f);
    box(steel, u, 4.714, -.056, .341, .079, 18.911, f);
    if (Math.abs(u) < 4) {
      for (let j = -2; j <= 2; j++) box(light, u, 4.661, j * 3.697, .152, .058, 1.117, f);
    }
  }
  for (let j = -5; j <= 5; j++) {
    const v = j * 1.799;
    box(steel, 0, 5.301, v, 18.257, .261, .232, f);
    for (const y of [5.191, 5.486])
      box(steel, 0, y, v, 18.351, .081, .381, f);
  }
  for (const s of both) {
    box(steel, 0, 4.924, s * 9.132, 18.452, .427, .432, f);
    box(steel, s * 8.981, 5.352, -.276, .352, .378, 18.164, f);
  }
}

function pool(k: Landscape) {
  const { granite, paving, light, steel } = k;
  const f = localFace(...k.project(basin.centre), basin.angle);
  const water = k.paint('Mirror pool', 0x354a48, .412, .106, .001);
  reflectivePool(water.material);
  const { w, d, h } = basin;
  // The pale terrace runs straight to the timber threshold. Leave an
  // open well below the water to avoid a second face at grazing angles.
  k.pad(granite, bayRect(basin, 0, 0, 22.38, 28.147).map(k.project), .044);
  k.fill(paving, bayRect(poolTerrace).map(k.project), poolTerrace.h);
  k.fill(water, bayRect(basin, 0, 0, w - .427, d - .427).map(k.project), h - .016);
  for (const s of both) {
    box(steel, s * (w / 2 - .107), h - .215, 0, .214, .43, d - .428, f);
    box(steel, 0, h - .215, s * (d / 2 - .107), w, .43, .214, f);
    box(light, s * (w / 2 + .027), .202, 0, .073, .053, d - .442, f);
    box(light, 0, .207, s * (d / 2 + .024), w - .449, .053, .071, f);
    const u0 = w / 2 + .73, v0 = d / 2 + .73;
    top(granite, s * u0 - .257, s * u0 + .257, -v0 + .257, v0 - .257, .082, f);
    top(granite, -u0 - .257, u0 + .257, s * v0 - .257, s * v0 + .257, .082, f);
    top(steel, s * u0 - .031, s * u0 + .031, -v0 + .031, v0 - .031, .097, f);
    top(steel, -u0 - .031, u0 + .031, s * v0 - .031, s * v0 + .031, .097, f);
    for (const v of [-7.577, 0, 7.621]) {
      const u = s * 11.594;
      box(granite, u, .212, v, .252, .785, .241, f);
      box(light, u, .612, v, .284, .127, .264, f);
    }
    k.shrubs(planPoint(f, s * 12.322, -9.634), planPoint(f, s * 12.322, 8.357), .942);
    k.shrubs(planPoint(f, s * 14.392, -9.831), planPoint(f, s * 14.392, 8.816), 1.148);
  }
}

export const bayGates: ShanghaiSite = {
  key: gatesKey, ways: [], requires: [501429428, 501429422],
  build(lots, material, font, roads) {
    const k = landscape('Huangpu Bay south gate', entry.centre, 0, lots, material, roads);
    monument(k, font);
    canopy(k);
    pool(k);
    return k.build();
  },
};
