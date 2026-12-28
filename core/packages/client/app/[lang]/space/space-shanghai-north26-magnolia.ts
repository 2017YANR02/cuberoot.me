import { block } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { both, ground, magnoliaBearing, magnoliaPortal, plate, soffit } from './space-shanghai-white-magnolia-kit';
import type { Vec3 } from './space-state';

// Sinar Mas Plaza office entrance, revolving doors and ribbed mat:
// https://www.baiyulanguangchang.cn/images/0loupantu/r1.jpg
// https://traceimage.cn/project/shanghai-white-magnolia-plaza/
// The lobby already owns the glazing and the bowed canopy. The joinery
// sections are estimates fitted to those two surfaces, in the same grid.
export const magnolia26: ShanghaiSite = {
  key: 'whiteMagnoliaEntrance26',
  ways: [],
  requires: [442978949],
  build(lots, material) {
    const { g, finish, group, outline } = block('White Magnolia entrance metalwork', [-521.54, 236.7], lots, material);
    const angle = magnoliaBearing(outline(442978949));
    const ring = plate(soffit);
    const { half, z, lintel } = magnoliaPortal(ring);
    const satin = new Members(g, finish('Pearl aluminium', 0xc9d0ce, .47, .31, .066));
    const reveal = new Members(g, finish('Shadow joints', 0x35424b, .32, .44, .048));
    const brass = new Members(g, finish('Champagne rails', 0xc6a467, .56, .29, .131));
    const lens = new Members(g, finish('Opal downlights', 0xffe5bc, .09, .39, .71));

    // A shallow folded fascia wraps the two drums. The joint sits inside
    // the front edge of the lintel, with a rolled lip and a dark underside.
    const fascia = (sheet: Members, y0: number, d0: number, y1: number, d1: number) => {
      const w = half + .081;
      sheet.quad([-w, y1, z+d1], [-w, y0, z+d0], [w, y0, z+d0], [w, y1, z+d1]);
    };
    fascia(reveal, lintel-.134, .56, lintel-.105, .608);
    fascia(satin, lintel-.105, .608, lintel-.074, .639);
    fascia(satin, lintel-.074, .639, lintel+.119, .639);
    fascia(satin, lintel+.119, .639, lintel+.146, .59);
    fascia(reveal, lintel+.146, .59, lintel+.115, .46);
    for (const x of [-5.18, -2.57, 2.57, 5.18])
      reveal.strut([x, lintel-.08, z+.641], [x, lintel+.125, z+.641], .015);

    for (const side of both) {
      // The fixed glass wings curve about the same axis as the three
      // revolving leaves. Only dress the outside of the original drum.
      const arc = (t: number, r: number, y: number): Vec3 =>
        [side*5.18 + r*Math.sin(t), y, z-.812 + r*Math.cos(t)];
      const collar = (sheet: Members, y0: number, r0: number, y1: number, r1: number) => {
        for (let i = -12; i < 12; i++) {
          const a = Math.PI*i/24, b = Math.PI*(i+1)/24;
          sheet.quad(arc(a, r1, y1), arc(a, r0, y0), arc(b, r0, y0), arc(b, r1, y1));
        }
      };
      collar(reveal, 3.461, 1.59, 3.461, 1.692);
      collar(brass, 3.461, 1.692, 3.487, 1.709);
      collar(satin, 3.487, 1.709, 3.626, 1.709);
      collar(satin, 3.626, 1.709, 3.648, 1.667);
      collar(reveal, 3.648, 1.667, 3.648, 1.28);
      for (const a of [-.81, 0, .81]) {
        const p = arc(a, 1.641, 3.451);
        const edge = (i: number): Vec3 => [
          p[0]+.037*Math.cos(Math.PI*i/4), p[1], p[2]+.037*Math.sin(Math.PI*i/4),
        ];
        for (let i = 0; i < 8; i++) lens.triangle(p, edge(i), edge(i+1));
        satin.strut(p, [p[0], 3.466, p[2]], .075, 8);
      }

      // Two recessed jambs and low kick plates. Keep the clear opening
      // between the door pivots and the full height of the signs.
      for (const dx of [1.68, 3.455, 6.88]) {
        const x = side*dx;
        satin.strut([x, ground+.017, z+.087], [x, 3.586, z+.087], .056, 4, .081);
      }
      for (const y of [ground+.124, 3.437]) {
        const x = side*2.57;
        reveal.strut([x-.88, y, z+.079], [x+.88, y, z+.079], .015, 4, .042);
        brass.strut([x-.88, y+.033, z+.081], [x+.88, y+.033, z+.081], .018, 4, .024);
      }

      // Terminate the metal base at the jambs. The OSM outline is the
      // paving boundary, so it must never be used to close this entrance.
      const returnLine = ring.slice(6, 15).map(([x,d]): Vec3 => [side * -x, ground+.079, d+.049]);
      satin.chain(returnLine, .051, 4, false, .126);
      brass.chain(returnLine.map(([x,y,d]) => [x,y+.076,d]), .031);
    }

    // The original recessed mat meets the ramp at ground + 28.5 mm.
    // Flat inserts preserve the landing instead of adding walkable ridges.
    const matY = ground+.033;
    // Concentrate the highlights at the two edges. Silver lines crossing
    // the entire mat would shimmer as they foreshorten on approach.
    for (let n = 0; n < 17; n++) {
      const d = z+.638 - n*.204;
      const w = n % 4 === 0 ? .115 : .084;
      reveal.quad([-1.54, matY, d-w], [-1.54, matY, d], [1.54, matY, d], [1.54, matY, d-w]);
    }
    for (const side of both) {
      const x = 1.55*side;
      satin.strut([x, matY, z-2.834], [x, matY, z+.71], .031, 4, .009);
    }
    for (const batch of [satin, reveal, brass, lens]) batch.flush(geo => geo.rotateY(-angle));
    return group();
  },
};
