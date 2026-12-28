import { block, localFace, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fill } from './space-shanghai-west-art-centre-kit';
import { bearing, plaza } from './space-xuhui-survey';

// West Bund's Hall A fair photograph, looking down the central aisle.
// https://www.westbund.com/cn/index/NEWS-CENTER/2023-0501.html
// https://www.westbund.com/upload/photo_db/2023/05/09/202305091032186894/202305091032186894_640_0.jpg
// Follow the four ground-floor tracks in art-centre-fitout. Truss depth,
// bracing pitch and hood profiles are estimated from the existing lanterns.
// This rig belongs to the temporary fair layout inside the old press shop.
const rail = 4.691;

function hood(at: Face, x: number, dark: Members, alloy: Members) {
  // Return both edges into the existing octagonal casing. The centre
  // remains open to the original luminous disc 360 mm below the track.
  const section = (i: number) => {
    const theta = i * Math.PI / 4;
    return [[.098, .266], [.118, .278], [.118, .352], [.107, .399],
      [.092, .399], [.092, .351]].map(([r, h]) =>
      at(x + r * Math.cos(theta), rail - h, r * Math.sin(theta)));
  };
  let a = section(0);
  for (let i = 1; i <= 8; i++) {
    const b = section(i);
    for (let j = 1; j < a.length; j++) {
      (j === 4 ? alloy : dark).quad(a[j - 1], b[j - 1], b[j], a[j]);
    }
    a = b;
  }
}

export const westRoomsArt: ShanghaiSite = {
  key: 'westBundArtHallFairTrusses', ways: [], requires: [307455604],
  build(lots, material) {
    const site = block('West Bund Art Center A fair lighting trusses', [-4005.95, 9359.825], lots, material);
    const alloy = new Members(site.g, site.finish('extruded aluminium', 0xbfc6c8, .52, .36, .026));
    const joint = new Members(site.g, site.finish('suspension hardware', 0x687279, .5, .48, .018));
    const dark = new Members(site.g, site.finish('glare shields', 0x333c43, .32, .49, .009));

    for (const [x, z, face, half] of [[32, 3, 0, 3.547], [22, 21, Math.PI, 3.547],
      [1.7, 21, Math.PI, 4.137], [-23, 21, Math.PI, 3.547]]) {
      const at = localFace(x, z, face);
      const width = 2 * half - .322, end = width / 2 - .054;
      const lo = rail + .138, hi = rail + .545, span = half > 4 ? 14 : 12;
      for (const side of [-1, 1]) {
        const d = side * .159;
        for (const h of [lo, hi]) alloy.strut(at(-end, h, d), at(end, h, d), .058, 8);
        const node = (i: number) => at(end * (2 * i / span - 1), i % 2 ? hi : lo, d);
        for (let i = 0; i < span; i++) alloy.strut(node(i), node(i + 1), .031, 6);
        const stop = end * side;
        fill(joint, stop - .023, stop + .023, lo - .037, hi + .037, -.197, .197, at);
        // Seat each crosshead on the pair of original track hangers.
        const axis = width * .422 * side;
        fill(joint, axis - .044, axis + .044, hi - .042, hi + .045, -.189, .189, at);
        fill(alloy, axis - .027, axis + .027, hi + .039, hi + .119, -.032, .032, at);
      }
      for (const u of [-width * .374, 0, width * .374]) {
        fill(joint, u - .059, u + .059, rail + .034, lo + .012, -.182, .182, at);
        alloy.strut(at(u, hi, -.159), at(u, hi, .159), .036, 6);
        hood(at, u, dark, alloy);
      }
    }
    for (const batch of [alloy, joint, dark]) {
      batch.flush(g => g.translate(-3.35, plaza - site.g.group.position.y, 0).rotateY(-bearing));
    }
    return site.group();
  },
};
