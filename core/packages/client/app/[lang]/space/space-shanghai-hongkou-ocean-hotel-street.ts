import { hands, joint, lobby, oceanStudio } from './space-shanghai-bund-ocean-hotel-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// 1171 East Daming Road, street elevation in the hotel's photo gallery:
// https://ak-d.tripcdn.com/images/0203l12000837suqz1CB5_R_1500_1000_R5.webp
// The sign face spans eleven panels (~59 px each). The front piers have
// joints at y = 650, 735 and 820 px between the soffit and the base band.
// Use the existing portico's dimensions. Edge bevels and depths are estimated.
function join(batch: Members, a: Vec3[], b: Vec3[]) {
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length;
    batch.quad(a[i], b[i], b[j], a[j]);
  }
}

export const oceanHotelStreet: ShanghaiSite = {
  key: 'oceanHotelPortico',
  ways: [],
  requires: [310766269],
  build(lots, material, font) {
    const { parts, complete, m } = oceanStudio(lots, material, font);
    // Use unpatterned stone so the physical joints remain the only grid.
    const facing = material(0xe5ded2, .066, .52, .247);
    facing.name = 'Ocean Hotel portico pale stone';
    m.dark.name = 'Ocean Hotel portico recessed joints';
    const stone = parts(facing), reveal = parts(m.dark);
    const depth = 13.66, front = joint + depth;
    const width = 10.64, bay = width / 11;

    // Keep both existing light bands exposed. The top surface meets the
    // backs of the raised lettering, including the hand-drawn first glyph.
    const low = 7.024, high = 8.9525, split = 7.686;
    const l = -width / 2, r = width / 2, bed = front + .009;
    reveal.quad([l, low, bed], [r, low, bed], [r, high, bed], [l, high, bed]);
    for (let i = 0; i < 11; i++) {
      const left = l + i * bay, right = left + bay;
      for (const [bottom, top] of [[low, split], [split, high]]) {
        const rim = (z: number, inset: number): Vec3[] => [
          [left + inset, bottom + inset, z], [left + inset, top - inset, z],
          [right - inset, top - inset, z], [right - inset, bottom + inset, z],
        ];
        const shoulder = rim(front + .059, .008), face = rim(front + .065, .014);
        join(stone, rim(front - .003, .008), shoulder);
        join(stone, shoulder, face);
        stone.quad(face[0], face[3], face[2], face[1]);
      }
    }

    // Wrap only the street pair. The four courses fit inside the bronze
    // base caps and end in the existing beam above the clear entrance.
    const base = lobby + .938, soffit = 6.617;
    const rise = (soffit - base) * 85 / (905 - 578);
    for (const side of hands) {
      const section = (y: number, out: number): Vec3[] => {
        const x = .569 + out, z = .6105 + out, cut = .015;
        return [
          [-x + cut, -z], [x - cut, -z], [x, -z + cut], [x, z - cut],
          [x - cut, z], [-x + cut, z], [-x, z - cut], [-x, -z + cut],
        ].map(([u, v]) => [side * 4.695 + u, y, front - .778 + v]);
      };
      let start = section(base, .023);
      for (let i = 1; i <= 3; i++) {
        const y = base + i * rise;
        const lower = section(y - .015, .023), upper = section(y + .015, .023);
        const a = section(y - .008, .009), b = section(y + .008, .009);
        join(stone, start, lower);
        join(stone, lower, a);
        join(reveal, a, b);
        join(stone, b, upper);
        start = upper;
      }
      join(stone, start, section(soffit, .023));
    }
    const group = complete();
    group.name = 'Ocean Hotel Shanghai street portico stonework';
    return group;
  },
};
