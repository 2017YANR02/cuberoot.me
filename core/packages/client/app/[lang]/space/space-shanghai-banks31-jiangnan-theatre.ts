import type { Face, Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { curvedSign, footing, ground, lattice, signs, yard } from './space-shanghai-banks31-jiangnan-kit';

// The former SAIC-GM Pavilion now houses Shanghai Children's Art Theatre.
// Dimensions and the post-conversion entrance are documented separately.
// https://epaper.shautonews.com/content/2009-10/25/049456.html
// https://www.shcat.com.cn/zh/about
export const childrenTheatre: ShanghaiSite = {
  key: 'jiangnanChildrenTheatre', ways: [441870147],
  build(lots, material, font) {
    const { g, axes, box, post, paint } = yard('Shanghai Childrens Art Theatre', [-849, 6138], lots, material);
    const { build, plan } = axes([0, 0], [-.921, -.389]);
    const metal = paint('Aluminium shell', 0xc0c8d1, .488, .411, .147);
    const facet = paint('Cool facets', 0xadb6c3, .459, .384, .143);
    const dark = paint('Panel joints', 0x76818c, .451, .418, .096);
    const glass = paint('Foyer glass', 0x364e5d, .323, .234, .071, 'glass');
    const frames = paint('Dark steel', 0x282f32, .391, .493, .043);
    const concrete = paint('Forecourt stone', 0xb9b3ab, .082, .716, .089, 'terrace');
    const gold = paint('Entrance canopy', 0xd49834, .439, .415, .193);
    const trim = paint('Bronze seams', 0x94632b, .54, .45, .092);
    const roof = paint('Standing seams', 0x909ca2, .341, .519, .096, 'aluminium');
    const lights = paint('White lettering', 0xfff3d7, .14, .281, 1.41);
    const led = paint('Pink display', 0xd92f83, .16, .285, 1.361);
    const cyan = paint('Blue display', 0x18b5c6, .19, .265, .952);

    // The OSM perimeter is the apron, including the east arrival court.
    // The round upper volume is 65 m across. One full turn climbs to 27 m.
    // Service way 776439576 ends at the middle vertex of the apron.
    // Leave the full 4 m lane exposed and ramp the stone back to the
    // foyer, rather than a vertical edge through the drop-off.
    const apron = plan(441870147), upper = apron.slice();
    const curb = -.031, foyer = .245;
    const outer = apron.slice(0, 5);
    for (let i = 1; i < 4; i++) {
      const x = apron[i][0];
      outer[i] = [x, 42.738 - x * .042];
      upper[i] = [x, outer[i][1] - 3.286];
    }
    const shoulderStrip = [...apron.slice(0, 5), ...outer.slice(1, 4).reverse()];
    g.extrude({ points: shoulderStrip }, footing, curb - footing, concrete.material);
    g.extrude({ points: upper }, footing, foyer - footing, concrete.material);
    const at = ([x, z]: Point, h: number): Vec3 => [x, h, z];
    for (let i = 0; i < 4; i++) {
      const a = at(outer[i], i ? curb : foyer), b = at(outer[i + 1], i < 3 ? curb : foyer);
      if (i === 0) concrete.triangle(a, b, at(upper[1], foyer));
      else if (i === 3) concrete.triangle(a, b, at(upper[3], foyer));
      else concrete.quad(a, b, at(upper[i + 1], foyer), at(upper[i], foyer));
    }
    concrete.triangle(at(outer[0], curb), at(outer[1], curb), at(outer[0], foyer));
    concrete.triangle(at(outer[3], curb), at(outer[4], curb), at(outer[4], foyer));
    const start = -51, end = 41, step = Math.PI * 2 / (end - start);
    const xy = (n: number, y: number, r: number): Vec3 => [Math.sin(n * step) * r, y, Math.cos(n * step) * r];
    const lip = (n: number) => ground + 20.17 + 6.83 * (n - start) / (end - start);
    const sill = (n: number) => 9.126 - Math.max(0, -n - 10) * .123 - Math.max(0, n - 13) * .111;
    const rise = [0, 4.29, 6.06, 6.81, 7.54, 8.23, 8.98, 9.74, 10.43, 10.98, 11.22,
      10.97, 10.09, 8.71, 6.17, 3.24, 0];
    const shoulder = (n: number) => rise[n + 8] ?? 0;
    function shell(n: number, t: number, out = 0) {
      const low = sill(n) + shoulder(n);
      return xy(n + 2.26 * t, low + (lip(n) - low) * t, 29.79 + 2.71 * t + out);
    }
    const plinth = (n: number, t: number, out = 0) => {
      const bulge = Math.max(0, 1 - Math.pow((n + 3) / 26, 2));
      return xy(n, -.12 + (sill(n) + .12) * t, 29.19 + 4.78 * bulge + .536 * t + out);
    };
    const inner = (n: number): Vec3 => xy(n + 2.26, 20.28, 17.63);
    const stop = (n: number): Vec3 => xy(n + 2.26, lip(n) - .45, 32.16);
    const panelRows = 9;
    for (let n = start; n < end; n++) {
      // The skewed panel grid follows the rotating perimeter. Shorten
      // each lower strip at the eye-shaped opening instead of sticking
      // a rectangular billboard onto the round facade.
      for (let j = 0; j < panelRows; j++) {
        const a = j / panelRows, b = (j + 1) / panelRows;
        const panel = (j * 7 + n * 17 + 1000) % 13 < 2 ? facet : metal;
        panel.quad(shell(n, a), shell(n + 1, a), shell(n + 1, b), shell(n, b));
        const normal = xy(n + a * 2.26 + .46, 0, 1);
        lattice(dark, shell(n, a, .024), shell(n, b, .024), .04, normal);
        if (j > 0 && (j % 2 || Math.abs(n) > 8))
          lattice(dark, shell(n, a, .049), shell(n + 1, a, .049), .04, normal);
      }
      const a = shell(n, 1), b = shell(n + 1, 1);
      const c = stop(n), d = stop(n + 1);
      metal.quad(a, b, d, c);
      roof.quad(c, d, inner(n + 1), inner(n), n, 0, n + 1, 14);
      if (n % 2 === 0) dark.strut(c, inner(n), .104, 4, .094);
      dark.strut(a, b, .147);
      glass.quad(plinth(n, 0), plinth(n + 1, 0), plinth(n + 1, 1), plinth(n, 1), n, 0, n + 1, 3);
      dark.strut(plinth(n, .004, .038), plinth(n, 1, .038), .117);
      dark.strut(plinth(n, 1, .039), plinth(n + 1, 1, .039), .183);
      for (let j = 1; j < 3; j++) {
        const t = j / 3;
        lattice(frames, plinth(n, t, .056), plinth(n + 1, t, .056), .119, xy(n + .5, 0, 1));
      }
      if (n < -8 || n >= 8) metal.quad(plinth(n, 1), plinth(n + 1, 1), shell(n + 1, 0), shell(n, 0));
    }
    // Close the vertical return at the single step in the helix.
    const low = shell(start, 0), high = shell(end, 0);
    for (let j = 0; j < panelRows; j++) {
      const t = j / panelRows, v = (j + 1) / panelRows;
      dark.quad(shell(start, t), shell(start, v), shell(end, v), shell(end, t));
    }
    // Under the return the shorter curtain meets the same glass base.
    facet.quad(plinth(start, 1), plinth(end, 1), high, low);
    dark.triangle(inner(end), stop(end), stop(start));
    metal.quad(stop(end), shell(end, 1), shell(start, 1), stop(start));

    // Recessed "Angel Eye". Its tapered top and splayed silver reveals
    // frame the pink theatre screen, following the 2013 conversion.
    const display = (n: number, t: number): Vec3 =>
      xy(n * .896, 9.16 + 8.72 * t * shoulder(n) / 11.22, 28.7);
    for (let n = -8; n < 8; n++) {
      const a = display(n, 0), b = display(n + 1, 0), c = display(n + 1, 1), d = display(n, 1);
      if (n !== 7) led.triangle(a, b, c);
      if (n !== -8) led.triangle(a, c, d);
      facet.quad(d, c, shell(n + 1, 0), shell(n, 0));
      dark.quad(plinth(n, 1), plinth(n + 1, 1), b, a);
      dark.strut(shell(n, 0), shell(n + 1, 0), .109);
    }
    for (const n of [-8, 8]) metal.triangle(plinth(n, 1), shell(n, 0), display(n, 0));
    const name: Face = (x, y, out = 0) => xy((x + 2.33) / 1.965, y, 28.83 + out);
    curvedSign(lights, name, font, 'SHCAT', 0, 11.78, 7.76, 1.603);
    // Two coloured arcs echo the permanent screen design. No copied
    // mascot, show artwork or embedded video.
    for (let i = 0; i < 20; i++) {
      const mark = (t: number, r: number) => name(r * Math.cos(t * Math.PI / 20), 12.98 + r * .66 * Math.sin(t * Math.PI / 20), .08);
      cyan.quad(mark(i, 3.7), mark(i + 1, 3.7), mark(i + 1, 2.13), mark(i, 2.13));
      lights.quad(mark(i, 2.09), mark(i + 1, 2.09), mark(i + 1, 1.57), mark(i, 1.57));
    }

    // Raised circular roof light and annular shoulder beneath the spiral.
    post(facet, 0, 0, 17.65, 20.446, 17.7, 17.7, 52);
    post(roof, 0, 0, 20.416, 20.957, 17.792, 16.82, 52);
    post(metal, 0, 0, 20.927, 21.616, 16.847, 15.95, 52);
    post(dark, 0, 0, 21.541, 22.173, 6.12, 5.79, 28);
    post(metal, 0, 0, 22.101, 22.544, 5.791, 5.36, 28);
    post(glass, 0, 0, 22.496, 22.735, 1.973, 1.88, 20);

    // The gold brow narrows at the right end and cantilevers beyond a
    // curved, glazed entry. The two leaning piers land inside the apron.
    const edge = (n: number, t: number, outside: boolean) => {
      const depth = 5.47 + 2.374 * Math.cos((n + 3) * .287) - .251 * n;
      const h = 4.95 + .314 * Math.cos((n + 1) * .173) - .059 * n;
      const [x, , z] = plinth(n, 0, (outside ? depth : -.77) + .37 * t);
      return [x, h + t * 1.127, z] as Vec3;
    };
    for (let n = -12; n < 9; n++) {
      const b = edge(n, 0, true), c = edge(n + 1, 0, true);
      const a = edge(n, 1, true), d = edge(n + 1, 1, true);
      gold.quad(b, c, d, a);
      gold.quad(a, d, edge(n + 1, 1, false), edge(n, 1, false));
      trim.quad(c, b, edge(n, 0, false), edge(n + 1, 0, false));
      trim.strut(a, b, .06);
      lights.strut(a, d, .075);
      const p = edge(n, 0, true), q = edge(n, 0, false);
      if (n % 3 === 0) box(lights, .33 * p[0] + .67 * q[0], b[1] - .05, .33 * p[2] + .67 * q[2], .301, .114, .313);
    }
    for (const n of [-12, 9]) {
      const [a, b] = n > 0 ? [true, false] : [false, true];
      gold.quad(edge(n, 0, a), edge(n, 0, b), edge(n, 1, b), edge(n, 1, a));
    }
    for (const n of [-7, 1]) {
      const a = plinth(n, .021, 3.28), b = plinth(n + .49, .56, 3.027);
      b[1] = edge(n + .49, .38, true)[1];
      const at = (t: number): Vec3 => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])];
      metal.strut(a, b, 1.682, 4, 2.163);
      dark.strut(at(.484), at(.516), 1.716, 4, 2.198);
    }
    for (let n = -4; n < 0; n++) {
      const a = plinth(n, .035, .191), b = plinth(n + 1, .035, .191);
      const c = plinth(n + 1, .421, .191), d = plinth(n, .421, .191);
      glass.quad(a, b, c, d);
      frames.strut(a, d, .208);
      frames.strut(c, d, .237);
      for (const s of signs) {
        const u = n + .5 + .076 * s;
        metal.strut(plinth(u, .13, .327), plinth(u, .241, .327), .066);
      }
    }
    const sign: Face = (x, y) => {
      const n = (x - 3.93) / 2.354;
      const a = plinth(n, .863, .186);
      return [a[0], y, a[2]];
    };
    // The two missing glyphs in the city font are drawn in the same
    // cylindrical sign plane as the six available glyphs.
    for (const [index, character] of [...'上海儿童艺术剧场'].entries()) {
      const x = 2.213 * (index - 3.5), y = 7.676;
      if (character !== '儿' && character !== '童') {
        curvedSign(lights, sign, font, character, x, y, 1.637, 1.651);
        continue;
      }
      const paths = character === '儿' ? ['30 35 27 09', '60 68 79 89 98 97']
        : ['50 51', '11 91', '21 32', '71 62', '03 93', '24 74 77 27 24', '25 75', '54 59', '18 88', '09 99'];
      for (const path of paths) {
        const pts = path.split(' ').map(k => sign(x + (+k[0] - 4.5) * .179, y + (4.5 - +k[1]) * .179));
        for (let j = 1; j < pts.length; j++)
          lattice(lights, pts[j - 1], pts[j], .108, xy((x - 3.93) / 2.354, 0, 1));
      }
    }
    return build();
  },
};
