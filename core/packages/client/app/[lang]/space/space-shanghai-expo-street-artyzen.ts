import { arc, entryZ, floor, newBundHotel, pi, setback } from './space-shanghai-qiantan-artyzen-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Neri&Hu's street entrance and Pedro Pegenaute's entrance photograph
// https://www.gooood.cn/urban-sanctuary-artyzen-new-bund-31-shanghai-by-nerihu-design-and-research-office.htm
// The cast concrete echoes the theatre arches. Fit a semicircular recess
// between the existing flat crests, estimating its radius from the clear gap.
export const expoStreetArtyzen: ShanghaiSite = {
  key: 'qiantanArtyzenPorticoFlutes',
  ways: [],
  requires: [1203106016],
  build(lots, material, font) {
    const { frame, m, group } = newBundHotel(lots, material, font, 'Artyzen New Bund 31 | Scalloped entrance');
    const west = frame(setback, floor, entryZ, pi / 2);
    // Match the 203 ribs in arrival(). Keep the entire profile behind the
    // raised bronze letters and stop at the brass lintel over the open doors.
    const pitch = .105, radius = (pitch - .051) / 2;
    const section = arc(0, .014 + .047 / 2, radius, 180, 360, 8);
    for (let i = 0; i < 202; i++) {
      const u = .07 + (i + .5) * pitch - entryZ;
      // Use the same rib centres as arrival(). The brass jamb overlaps the
      // first full-height groove on the right by just 2.5 mm.
      const aboveDoor = u + pitch / 2 >= 2.74 && u - pitch / 2 <= 11.39;
      const edge = (y: number): Vec3[] => section.map(([x, v]) => [u + x, y, v]);
      const bottom = edge(.085);
      if (aboveDoor) {
        // At the left corner the upright ends 10.5 mm below the lintel.
        for (const p of bottom) p[1] = p[0] < 7.068 - 8.717 / 2 ? 1.593 + 3.183 / 2 : 3.121 + .148 / 2;
      }
      west.strip(m.white, edge(5.1), bottom);
      // The lintel closes the upper grooves. Add returns only at the plinth.
      if (!aboveDoor) west.strip(m.white, bottom, section.map(([x]) => [u + x, .085, -.004]));
    }
    return group();
  },
};
