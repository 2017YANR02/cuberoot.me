import type { Plan, Point } from './space-shanghai-block';
import { deck, elevation, floor, second, twins, type Twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Huishan West Basin No. 6, proposed facade revision of 27 April 2026.
// https://www.shhk.gov.cn/xwzx/002002/20260427/3e187967-e7f3-4051-9543-0ed59e94af18.html
// The notice specifies exposed horizontal framing and concealed verticals.
// The pressure caps, bevels and joint widths are estimated. Follow the
// existing podium glazing and align the first course with its door heads.
function transoms({ m }: Twins, a: Point, b: Point, levels: number[], start = 0) {
  const { face, span } = elevation(a, b);
  const bays = Math.round(span / 1.46);
  const pitch = span / bays;
  for (const y of levels) {
    // A shallow sloped weather face sheds water over the lower drip.
    // The rear flange passes through the existing glass plane at d = 0.
    const section: Plan = [
      [-.014, -.054], [.072, -.054], [.123, -.044], [.14, -.032],
      [.14, .031], [.129, .043], [.061, .058], [-.014, .058],
    ];
    for (let i = 0; i < bays; i++) {
      const left = Math.max(start, i * pitch + .005);
      const right = (i + 1) * pitch - .005;
      if (right <= left) continue;
      const ring = (x: number) => section.map(([d, h]) => face(x, y + h, d));
      const l = ring(left), r = ring(right);
      for (let j = 0; j < section.length; j++) {
        const next = (j + 1) % section.length;
        const batch = j === 3 ? m.champagne : j === 2 || j === 4 ? m.silver : m.zinc;
        batch.quad(l[j], r[j], r[next], l[next]);
      }
      for (let j = 1; j < section.length - 1; j++) {
        m.dark.triangle(l[0], l[j], l[j + 1]);
        m.dark.triangle(r[0], r[j + 1], r[j]);
      }
    }
  }
}

export const inlandQuay: ShanghaiSite = {
  key: 'bundMarinaSixPodiumTransoms',
  ways: [],
  build(lots, material, font) {
    const site = twins(lots, material, font);
    site.g.group.name = 'Huishan No. 6 street podium transoms';
    // North, skew west wall and short return in the local No. 6 plans.
    // Stop at the screened service shaft, leaving the south gallery open.
    const wrap = (path: Plan, levels: number[]) => {
      transoms(site, path[0], path[1], levels, 8.6);
      transoms(site, path[1], path[2], levels);
      transoms(site, path[2], path[3], levels);
    };
    wrap([[4.05, -51.6], [-19.52, -51.6], [-25.25, -18.9], [-22.56, -7.65]],
      [deck + 3.401, deck + 4.149, second - .355]);
    wrap([[4.05, -51.84], [-20.39, -51.84], [-26.94, -17.31], [-24.28, -3.65]],
      [second + 1.06, second + 3.024, floor(3) - .568]);
    return site.finishBlock();
  },
};
