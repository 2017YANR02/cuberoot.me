import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { grade, origin } from './space-shanghai-west-grove-tower-plan';
import type { Vec3 } from './space-state';

// The 1980s maritime lookout on the south bank of Longhua Creek.
// West Bund records a 41.2 m tower, later wrapped in a stainless steel
// lattice and fitted with over 20,000 lamps.
// https://www.westbund.com/cn/index/NEWS-CENTER/1-5.html
// https://www.thepaper.cn/newsDetail_forward_25544852  (night photographs)
// Take one cool phase of the light show. The 44 mm lenses and the pitch
// are estimates, using the existing paired ribs and the tower-wide count.
const stations = [[.094, 3.004], [2.887, 2.994], [5.88, 2.971]] as const;
const pairs = 36, pitch = 2 * 41.2 * pairs / 20000;

// Only the two straight courses at the foot. Each channel spans the joint
// between the paired blades, whose existing outer edges are at r + 71 mm.
function channel(casework: Members, lenses: Members, angle: number, course: 0 | 1) {
  const [y0, r0] = stations[course], [y1, r1] = stations[course + 1];
  const sin = Math.sin(angle), cos = Math.cos(angle);
  const point = (y: number, u: number, depth: number): Vec3 => {
    const r = r0 + (r1 - r0) * (y - y0) / (y1 - y0) + depth;
    return [r * sin + u * cos, grade + y, r * cos - u * sin];
  };
  const section = (y: number) => [
    point(y, -.032, .064), point(y, .032, .064),
    point(y, .022, .092), point(y, -.022, .092),
  ];
  const low = y0 + (course === 0 ? .21 : .084), high = y1 - .084;
  const a = section(low), b = section(high);
  casework.quad(a[0], a[1], a[2], a[3]);
  casework.quad(b[3], b[2], b[1], b[0]);
  casework.quad(a[1], a[0], b[0], b[1]);
  casework.quad(a[0], a[3], b[3], b[0]);
  casework.quad(a[2], a[1], b[1], b[2]);

  // Solid infill and lenses alternate on the same face. No duplicate
  // backing plane under the lenses and no individual runtime lights.
  const face = (batch: Members, from: number, to: number) =>
    batch.quad(point(from, -.022, .092), point(from, .022, .092),
      point(to, .022, .092), point(to, -.022, .092));
  const cells = Math.round((high - low) / pitch);
  let previous = low;
  for (let j = 0; j < cells; j++) {
    const center = low + (j + .5) * (high - low) / cells;
    face(casework, previous, center - .022);
    face(lenses, center - .022, center + .022);
    previous = center + .022;
  }
  face(casework, previous, high);
}

export const westShoreLookout: ShanghaiSite = {
  key: 'westGroveTowerLightChannels',
  ways: [],
  requires: [299035402],
  build(lots, material) {
    const { g, finish, group } = block('West Bund maritime tower lower lighting', origin, lots, material);
    const casing = new Members(g, finish('Brushed steel channels', 0x98a5aa, .63, .35, .115));
    const lenses = new Members(g, finish('Sea glass lenses', 0x83d3ca, .09, .32, 2.46));
    // Match the exact lattice phase and leave its four missing door ribs open.
    const door = -1.618 + Math.PI / 6;
    for (let i = 0; i < pairs; i++) {
      const angle = .046 + i * 2 * Math.PI / pairs;
      if (Math.cos(angle - door) < Math.cos(.348)) channel(casing, lenses, angle, 0);
      channel(casing, lenses, angle, 1);
    }
    casing.flush();
    lenses.flush();
    return group();
  },
};
