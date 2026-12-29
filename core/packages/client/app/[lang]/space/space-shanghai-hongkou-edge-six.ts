import type { Vec3 } from './space-state';
import type { Point } from './space-shanghai-block';
import { deck, twins, type Twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// The southwest perspective on the 27 April 2026 Hongkou proposal shows
// individual clusters of foliage at the foot of the open colonnade.
// https://www.shhk.gov.cn/xwzx/002002/20260427/3e187967-e7f3-4051-9543-0ed59e94af18.html
// Approximate the pots and foliage against the 1.15 m and 1.24 m jackets.
// These stand on the raised B13 deck, not the lower city ground plane.
function planter({ m }: Twins, x: number, z: number, seed: number) {
  const profile: Point[] = [
    [.32, -.035], [.32, .058], [.368, .066], [.391, .112], [.429, .445],
    [.443, .458], [.443, .492], [.427, .505], [.39, .505], [.38, .487], [.38, .418],
  ];
  const soil: Vec3 = [x, deck + .424, z];
  const ring = (angle: number) => profile.map(([r, h]): Vec3 =>
    [x + r * Math.cos(angle), deck + h, z + r * Math.sin(angle)]);
  let previous = ring(0);
  for (let i = 1; i <= 24; i++) {
    const current = ring(i * Math.PI / 12);
    for (let j = 1; j < profile.length; j++) {
      const batch = j < 3 ? m.zinc : j === 6 ? m.trim : m.marble;
      batch.quad(previous[j - 1], previous[j], current[j], current[j - 1]);
    }
    m.chestnut.triangle(soil, current[10], previous[10]);
    previous = current;
  }

  // Folded leaves have a raised midrib, fine edges and a shaded underside.
  // Each blade starts below the soil and bends out over the rolled rim.
  for (let tuft = 0; tuft < 3; tuft++) {
    const azimuth = seed + tuft * Math.PI;
    const offset = tuft ? .204 : 0;
    const u = x + offset * Math.cos(azimuth), v = z + offset * Math.sin(azimuth);
    for (let j = 0; j < 13; j++) {
      const angle = azimuth + j * 2.4 + tuft * .71;
      const c = Math.cos(angle), s = Math.sin(angle), spread = j / 12;
      const length = (tuft ? .56 : 1.23) * (1 - .39 * spread + .074 * s);
      const reach = (tuft ? .13 : .204) * (1 + 1.44 * spread);
      const blade = j % 3 ? m.hedge : m.leaf;
      const section = (t: number) => {
        const r = .043 + reach * t ** 1.56;
        const y = deck + .377 + length * t * (1 + spread * (1 - t) * 1.67);
        const width = (tuft ? .054 : .081) * (.083 + Math.sin(Math.PI * t) ** .8);
        const p = (edge: number, ridge: number): Vec3 => [
          u + c * r - s * edge * width, y + ridge * width, v + s * r + c * edge * width,
        ];
        return [p(0, .32), p(1, 0), p(0, -.095), p(-1, 0)];
      };
      let a = section(0);
      for (let step = 1; step <= 6; step++) {
        const b = section(step / 6);
        for (let k = 0; k < 4; k++) {
          const next = (k + 1) % 4;
          const batch = k === 1 || k === 2 ? m.hedge : blade;
          batch.quad(a[k], a[next], b[next], b[k]);
        }
        a = b;
      }
      blade.quad(a[0], a[1], a[2], a[3]);
    }
  }
}

export const sixEdge: ShanghaiSite = {
  key: 'bundMarinaSixColonnadePlanting',
  ways: [],
  build(lots, material, font) {
    const site = twins(lots, material, font);
    site.g.group.name = 'Huishan No. 6 west and south colonnade planting';
    for (const z of [-8.4, -14.1]) planter(site, -27.431 - 1.19, z, z * .61);
    for (const x of [-26.16, -17.76, -9.36]) planter(site, x, -2.195 + 1.23, x * .37);
    return site.finishBlock();
  },
};
