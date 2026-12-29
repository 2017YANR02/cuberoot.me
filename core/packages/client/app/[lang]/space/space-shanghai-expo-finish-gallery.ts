import type { Point } from './space-shanghai-block';
import { franceKit, type France } from './space-shanghai-expo-france-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The lighting supplier identifies XGL-CT01 fixtures washing the diamonds.
// https://www.xglopto.com/index/anliheji/31.html
// Model the first full course above the south entrance. The length and
// bevel are estimates within the 310 mm returns, not fixture specifications.
function grazer({ m }: France, [x, y]: Point, [u, v]: Point) {
  const length = Math.hypot(u - x, v - y);
  const dx = (u - x) / length, dy = (v - y) / length;
  // The opening runs clockwise. Positive offsets face into the aperture.
  // Seat the channel 6 mm into the aluminium and recess its lip by 32 mm.
  const section: Point[] = [[-.006, .108], [.05, .108], [.05, .06], [.029, .032], [-.006, .032]];
  const at = (distance: number, [n, depth]: Point): Vec3 =>
    [x + distance * dx + n * dy, y + distance * dy - n * dx, 32.2 - depth];
  const start = (length - 1.92) / 2, end = length - start;
  const a = section.map(p => at(start, p)), b = section.map(p => at(end, p));
  for (let i = 1; i < section.length - 1; i++) {
    m.frame.triangle(a[0], a[i], a[i + 1]);
    m.frame.triangle(b[0], b[i + 1], b[i]);
  }
  for (let i = 0; i < section.length; i++) {
    const j = (i + 1) % section.length;
    if (i === 2) {
      // Split the angled face into two end stops and a flush diffuser.
      const l = at(start + .06, section[i]), r = at(end - .06, section[i]);
      const p = at(start + .06, section[j]), q = at(end - .06, section[j]);
      m.frame.quad(a[i], l, p, a[j]);
      m.lamp.quad(l, r, q, p);
      m.frame.quad(r, b[i], b[j], q);
    } else {
      m.frame.quad(a[i], b[i], b[j], a[j]);
    }
  }
}

export const expoFinishGallery: ShanghaiSite = {
  key: 'expoFranceLatticeGrazers',
  ways: [],
  requires: ['relation/19063615'],
  build(lots, material, font) {
    const site = franceKit(lots, material, font);
    site.g.group.name = 'Rodin south lattice lighting';
    site.m.frame.material.name = 'Rodin south lattice channels';
    site.m.lamp.material.name = 'Rodin south lattice diffusers';
    // Match mantle() row 3 between the two rounded corners. The upper
    // and lower diagonals differ slightly in height on this course.
    const half = 1.505 * .887, y = 6.71;
    for (let bay = -9; bay <= 9; bay++) {
      const x = bay * 3.01;
      const rim: Point[] = [[x - half, y], [x, y + (8.76 - y) * .887],
        [x + half, y], [x, y - (y - 4.65) * .887]];
      rim.forEach((p, i) => grazer(site, p, rim[(i + 1) % rim.length]));
    }
    return site.group();
  },
};
