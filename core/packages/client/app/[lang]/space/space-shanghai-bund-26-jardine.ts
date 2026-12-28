import { heritageFinish } from './space-bund-heritage-finish';
import { jardineKit, seq, shifted, signs, type Kit, type Mat } from './space-bund-jardine-kit';
import { front, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// The two wall lanterns and bronze overdoor at Bund 27. Retain the glass,
// lettering and lamp positions of mainPortal. The August 2024 photograph
// shows the small cap finial and both of the large cast leaf ornaments.
// https://cdn-ak.f.st-hatena.com/images/fotolife/t/t49takachan/20240809/20240809104819.jpg
// https://www.jfdaily.com/wx/detail.do?id=701743

// A narrow flat on the crest catches light between the sloping shoulders.
// Sink both cut ends into the bracket or recessed panel. In a fan the
// spacing of the rays also limits the width close to the stem.
function ridge({ quad }: Kit, f: Face, path: Plan, z: number, lift: number, width: number,
  mat: Mat, fan = false) {
  const sections = path.map(([x, y], i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const scale = Math.sin(i * Math.PI / (path.length - 1));
    const limit = fan ? .009 + .29 * Math.hypot(x - path[0][0], y - path[0][1]) : width;
    const t = Math.min(limit, width * (.29 + .71 * scale)) / (2 * Math.hypot(dx, dy));
    const rise = lift * Math.min(1, scale * 3.2);
    const edge = (s: number, h = 0): Vec3 => [x - s * dy * t, y + s * dx * t, z + h * rise];
    return [edge(-1), edge(-.31, .94), edge(.31, 1), edge(1)];
  });
  for (let i = 1; i < sections.length; ++i) {
    const a = sections[i - 1], b = sections[i];
    for (const j of [0, 1, 2]) quad(f, mat, a[j], b[j], b[j + 1], a[j + 1]);
  }
}

function lantern(k: Kit, f: Face, rubbed: Mat) {
  const { box, turn, cyl, m } = k;
  for (const s of signs) {
    const cheek = shifted(f, 0, 0, -s * Math.PI / 2);
    // Tighten each coil towards its centre. The smaller eye turns back
    // under the bowl, while the large one follows the original iron ring.
    const scroll: Plan = seq(15).map(i => {
      const r = .033 + .104 * i / 14, a = -.791 + (i - 14) * .394;
      return [-s * (.473 + r * Math.cos(a)), 3.437 + r * Math.sin(a)];
    });
    scroll.push([-s * .638, 3.416], [-s * .704, 3.516]);
    for (const i of seq(12)) {
      const r = .072 - i * .0046, a = 2.378 - i * .466;
      scroll.push([-s * (.81 + r * Math.cos(a)), 3.56 + r * Math.sin(a)]);
    }
    ridge(k, cheek, scroll, .088, .088, .064, rubbed);
  }
  box(f, 0, 3.646, .636, .31, .056, .728, m.bronze);
  box(f, 0, 3.685, .634, .352, .039, .75, rubbed);
  // Match the eight facets of the existing glass. Leave the lit surface
  // unobstructed between the stepped lower rim and the upper drip edge.
  cyl(f, 0, 3.296, .808, .031, .064, rubbed, .064, 8);
  turn(f, 0, .808, [[.076,3.346],[.102,3.356],[.103,3.379],[.076,3.394]], rubbed, 8);
  turn(f, 0, .808, [[.296,3.705],[.334,3.717],[.336,3.744],[.306,3.759]], rubbed, 8);
  turn(f, 0, .808, [[.354,4.349],[.384,4.365],[.387,4.389],[.365,4.402]], rubbed, 8);
  turn(f, 0, .808, [[.412,4.456],[.424,4.474],[.398,4.491],[.339,4.487]], m.bronze, 8);
  turn(f, 0, .808, [[.024,4.658],[.069,4.683],[.058,4.735]], rubbed, 8);
  cyl(f, 0, 4.758, .808, .058, .046, rubbed, .012, 8);
}

function overdoor(k: Kit, f: Face, rubbed: Mat) {
  const { lip, m } = k;
  // Keep the existing central number and the eight short slots to either
  // side of it. The leaves turn outwards from the ends of the fluted band.
  for (const s of signs) {
    for (const y of [3.985, 4.302]) lip(f, s * .547, y, -1.373, .675, .036, .083, rubbed);
    lip(f, s * .874, 4.143, -1.369, .037, .297, .091, rubbed);
    for (const i of seq(7)) {
      const a = (i - 3) * .359, size = .264 - .035 * Math.abs(i - 3);
      const path: Plan = seq(5).map(j => {
        const r = .036 + j * (size - .036) / 4;
        return [s * (.856 + r * Math.cos(a)), 4.143 + r * Math.sin(a)];
      });
      ridge(k, f, path, -1.444, .091, .056, rubbed, true);
    }
    const curl: Plan = [[s * .156, 6.457], [s * .229, 6.534], [s * .292, 6.563]];
    for (const i of seq(13)) {
      const a = 1.972 - i * .431, r = .074 - .0046 * i;
      curl.push([s * (.383 + r * Math.cos(a)), 6.468 + r * Math.sin(a)]);
    }
    ridge(k, f, curl, -1.34, .079, .047, rubbed);
    lip(f, s * .839, 6.245, -1.291, .126, .087, .032, m.bronze);
    lip(f, s * .839, 6.245, -1.279, .059, .057, .018, rubbed);
  }
  // Fan in the tympanum, between its raised horizontal and raking cornices.
  for (const i of seq(9)) {
    const a = (i - 4) * .317, h = .242 - .017 * Math.abs(i - 4);
    const path: Plan = seq(5).map(j => {
      const r = .034 + j * (h - .034) / 4;
      return [r * Math.sin(a), 6.422 + r * Math.cos(a)];
    });
    ridge(k, f, path, -1.339, .092, .052, rubbed, true);
  }
}

export const jardine26: ShanghaiSite = {
  key: 'jardine26', ways: [], requires: [177930855],
  build(lots, material, font) {
    const k = jardineKit(lots, material, font);
    const points = k.outline(177930855);
    const f = front(points[11], points[10]);
    const rubbed = heritageFinish(k.finish('rubbed cast bronze', 0x78624d, .414, .461, .098), 'bronze');
    for (const s of signs) lantern(k, shifted(f, 2.54 * s), rubbed);
    overdoor(k, f, rubbed);
    const group = k.finishHouse();
    const host = group.name;
    group.name = host + ' portal bronze relief';
    for (const mesh of group.children) mesh.name = mesh.name.replace(host, group.name);
    return group;
  },
};
