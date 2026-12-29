import { ExtrudeGeometry, type Material } from 'three';
import {
  between, block, front, length, offsetPoint, onFace, panel, removeCollinearCaps, scaled,
  type Face, type Point,
} from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Guohua Financial Center T1, the western pentagon facing Xinjian Road.
// https://www.openstreetmap.org/way/1330539160
// https://www.thepaper.cn/newsDetail_forward_29833325
// https://www.shhk.gov.cn/xwzx/002003/20231030/e886c593-c29d-4869-8c93-3662345e399b.html
// The architect gives 32 floors, 150 m, a 14 m lobby and 4.5 m office
// pitch. The district gives 158 m. Use the latter for the tallest point
// of the folded screen, with the deck below at 150 m. Intermediate roof
// levels, soffit slopes, grid depth and occupied rooms are estimates.
// Counted the changing frame rhythm on the west and river elevations:
// https://imagepphcloud.thepaper.cn/pph/image/335/894/544.jpg
// https://imagepphcloud.thepaper.cn/pph/image/335/894/594.jpg
export const bankL09: ShanghaiSite = {
  key: 'bankL09', ways: [1330539160],
  build(lots, material, font) {
    const { g, outline, finish, group } = block('Guohua Financial Center T1', [-543, -360], lots, material);
    const p = outline(1330539160);
    if (p.length !== 5 || length(p[2], p[3]) < 55 || p[4][1] <= p[3][1]) {
      throw new Error('Check Guohua T1 five-sided curtain wall orientation');
    }
    const porcelain = finish('ivory aluminium ribs', 0xe1d9cd, .26, .42, .285);
    const copper = finish('terracotta window returns', 0xa45d48, .3, .42, .115);
    const umber = finish('bronze soffits', 0x653d32, .24, .44, .085);
    const dark = finish('shadow boxes', 0x222a30, .27, .46, .033);
    const glass = finish('smoked blue glass', 0x344956, .47, .18, .052);
    const sky = finish('high floor reflections', 0x58727e, .47, .19, .071);
    const warm = finish('lit garden rooms', 0xf3ce96, .105, .32, 1.35);
    const cool = finish('office lighting', 0xb7cdd6, .123, .25, .94);
    const white = finish('crown lights', 0xfff2d9, .129, .29, 2.65);
    const red = finish('vermillion emblem', 0xc93235, .138, .31, 1.69);

    // Keep long strips in one buffer per finish, including the splayed
    // copper jambs. Both active faces of a fold have their own normal.
    const sheets = new Map<Material, Members>();
    function quad(m: Material, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
      let sheet = sheets.get(m);
      if (!sheet) {
        sheet = new Members(g, m);
        sheets.set(m, sheet);
      }
      sheet.quad(a, b, c, d);
    }
    const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    // The surveyed vertex order starts at the clipped west corner and
    // proceeds northeast. Index 3 looks southeast, index 4 southwest.
    const bays = [13, 11, 25, 18, 16];
    const peaks = [158, 153.8, 157.2, 158, 154.2];
    const underside = [13.47, 9.04, 11.36, 14.32, 8.74];
    const loop = [p[4], ...p, p[0]];
    const offset = (i: number, d: number) => offsetPoint(loop, i + 1, -d);
    const vestibule = scaled(p, .796);
    const level = (k: number) => 14.76 + k * 4.5;

    // The real evening view has broad occupied bands broken by individual
    // tenants. A shared floor sequence keeps bands aligned around corners.
    const occupancy = [
      .17, .09, .13, .64, .36, .09, .13, .42, .79, .85,
      .44, .51, .12, .53, .67, .71, .12, .75, .89, .79,
      .19, .08, .05, .14, .41, .27, .09, .56, .32, .71,
    ];
    const garden = (i: number, n: number) => (i === 3 && n >= bays[i] - 4) || (i === 2 && n < 3);
    function pane(i: number, k: number, n: number) {
      if (garden(i, n) && k >= 18 && k < 27) return k < 21 ? warm : k < 24 ? glass : sky;
      const suite = Math.floor((n + (k % 3)) / (k % 4 === 0 ? 4 : 3));
      const t = Math.abs(Math.sin(38.15 * suite + 19.41 * k + i * 72.84) * 37819.175) % 1;
      if (t < occupancy[k] * (i === 3 ? 1 : .774)) return (k + suite * 3) % 7 === 1 ? warm : cool;
      return (n * 3 + Math.floor(k / 4) + i) % 13 < 3 + k / 11 ? sky : glass;
    }

    function skin(i: number) {
      const j = (i + 1) % 5, count = bays[i], span = length(p[i], p[j]);
      const f = front(p[i], p[j]), step = span / count;
      const x = (n: number) => (n - count / 2) * step;
      const peak = (n: number) => mix(peaks[j], peaks[i], n / count);
      const sill = (n: number) => mix(underside[j], underside[i], n / count);
      const left = x(0), right = x(count);
      // Angled cut under the first office, continuous spandrel behind the
      // windows and the taller-than-standard final glazed screen.
      quad(porcelain, f(left, sill(0)), f(right, sill(count)), f(right, level(0)), f(left, level(0)));
      quad(dark, f(left, level(0)), f(right, level(0)), f(right, peak(count)), f(left, peak(0)));
      for (let n = 0; n < count; n++) {
        const a = x(n), b = x(n + 1);
        // Stepped window sills above the sloping underside leave a clear
        // border around the V-shaped supporting columns.
        const cut = Math.max(sill(n), sill(n + 1)) + .693;
        if (cut < level(0) - 1.274) {
          const top = level(0) - .29;
          quad(n % 4 === 2 ? sky : glass, f(a, cut, .045), f(b, cut, .045),
            f(b, top, .045), f(a, top, .045));
          quad(copper, f(a, cut - .095, .31), f(b, cut - .095, .31),
            f(b, cut, .31), f(a, cut, .31));
        }
        for (let k = 0; k < 30; k++) {
          const court = garden(i, n) && k >= 18 && k < 27;
          const bottom = level(k) + (court ? .063 : .274);
          const top = level(k + 1) - (court ? .057 : .683);
          const m = pane(i, k, n);
          quad(m, f(a, bottom, .042), f(b, bottom, .042), f(b, top, .042), f(a, top, .042));
          if (m === cool || m === warm) {
            quad(white, f(a, top - .228, .071), f(b, top - .228, .071),
              f(b, top - .081, .071), f(a, top - .081, .071));
          }
        }
        const y = level(30) + .06;
        quad(n % 4 === 1 ? sky : glass, f(a, y, .038), f(b, y, .038),
          f(b, peak(n + 1) - .082, .038), f(a, peak(n) - .082, .038));
      }

      // Change from broad lower piers to narrow upper fins without a
      // break at the two changes of pitch. A mitred half-fin at either
      // end of every facade meets its neighbour along the same arris.
      for (let n = 0; n <= count; n++) {
        const u = x(n);
        const y = [sill(n), level(9), level(18), peak(n) - .082];
        const widths = [.475, .324, .194, .122];
        const strip = (r: number, side: number, d: number) => {
          if (n === 0 && side < 0) return at(offset(j, d), y[r]);
          if (n === count && side > 0) return at(offset(i, d), y[r]);
          return f(u + side * widths[r], y[r], d);
        };
        for (let r = 0; r < 3; r++) {
          const l = strip(r, -1, .442), h = strip(r, 1, .442);
          const l1 = strip(r + 1, -1, .442), h1 = strip(r + 1, 1, .442);
          quad(porcelain, l, h, h1, l1);
          if (n) quad(i === 4 ? umber : copper, strip(r, -1, -.012), l, l1, strip(r + 1, -1, -.012));
          if (n < count) quad(i === 2 ? umber : copper, h, strip(r, 1, -.012), strip(r + 1, 1, -.012), h1);
        }
      }

      // The upper office frames span three storeys. The dark, recessed
      // strip still reads at each slab behind these double and triple bays.
      for (let k = 0; k <= 30; k++) {
        const stride = k < 12 ? 1 : k < 18 ? 2 : 3;
        if (k % stride) continue;
        const y = level(k), h = k < 12 ? .304 : .219;
        panel(g, f, [span, h, .43], [0, y, .209], porcelain);
        quad(copper, f(left, y + h / 2, .425), f(right, y + h / 2, .425),
          f(right, y + h / 2 + .113, .425), f(left, y + h / 2 + .113, .425));
      }
      const aa = offset(j, .46), bb = offset(i, .46);
      quad(white, at(aa, peaks[j] - .263), at(bb, peaks[i] - .263), at(bb, peaks[i]), at(aa, peaks[j]));
      quad(porcelain, at(aa, peaks[j]), at(bb, peaks[i]), at(offset(i, -.73), peaks[i]), at(offset(j, -.73), peaks[j]));
      quad(umber, at(offset(j, -.73), 149.88), at(offset(j, -.73), peaks[j]),
        at(offset(i, -.73), peaks[i]), at(offset(i, -.73), 149.88));
      if (i === 3 || i === 4) sign(f, span, i === 3 ? 1 : -1);
    }

    function sign(f: Face, span: number, side: number) {
      const x = side * (span / 2 - 10.913), y = 153.07;
      for (const u of [-.706, .706]) panel(g, f, [18.07, .108, .188], [x, y + u, .493], dark);
      panel(g, f, [3.184, 3.113, .169], [x - 7.35, y, .628], red);
      for (let n = 0; n < 3; n++) {
        const h = y - .321 + .363 * n;
        g.beam(f(x - 8.676, h - .234, .734), f(x - 6.019, h + .234, .734), .116, white);
      }
      [...'国华人寿'].forEach((letter, n) => {
        const geo = new ExtrudeGeometry(font.generateShapes(letter, 1), {
          depth: .144, bevelEnabled: false, curveSegments: 2,
        });
        geo.computeBoundingBox();
        const { min, max } = geo.boundingBox!;
        geo.translate(-(min.x + max.x) * .5, -(min.y + max.y) * .5, 0);
        geo.scale(2.821 / (max.x - min.x), 2.837 / (max.y - min.y), 1);
        removeCollinearCaps(geo);
        onFace(g, f, geo.translate(x - 3.914 + 3.611 * n, y, .568), white);
      });
    }

    // A recessed, full-height glazed lobby supports the folded copper
    // soffit. The two boomerang-shaped corner columns sit outside it.
    function lobby(i: number) {
      const j = (i + 1) % 5;
      const a = vestibule[i], b = vestibule[j], span = length(a, b);
      const f = front(a, b), count = bays[i];
      const x = (n: number) => (n / count - .5) * span;
      const h = (n: number) => mix(underside[j], underside[i], n / count);
      quad(umber, at(offset(j, .442), underside[j]), at(b, underside[j]),
        at(a, underside[i]), at(offset(i, .442), underside[i]));
      for (let n = 0; n < count; n++) {
        const l = x(n), r = x(n + 1);
        const core = Math.abs(n + .5 - count / 2) < count * .24;
        const paneMat = core ? (n % 3 ? warm : cool) : n % 3 === 1 ? sky : glass;
        quad(paneMat, f(l, 0), f(r, 0), f(r, h(n + 1)), f(l, h(n)));
        panel(g, f, [.113, h(n), .155], [l, h(n) / 2, .024], porcelain);
        const t = (n + .5) / count;
        g.beam(at(between(offset(j, .411), offset(i, .411), t), h(n + .5)),
          f(x(n + .5), h(n + .5)), .134, copper);
      }
      for (const y of [3.571, 7.451]) panel(g, f, [span, .094, .13], [0, y, .021], dark);
      if (i !== 4) return;
      panel(g, f, [18.242, .32, 4.211], [0, 5.721, 2.053], porcelain);
      panel(g, f, [18.361, .117, 4.326], [0, 5.871, 2.077], copper);
      panel(g, f, [11.296, .297, 1.775], [0, 3.283, .846], porcelain);
      for (const s of [-1, 1]) {
        panel(g, f, [.318, 3.152, 1.769], [5.43 * s, 1.576, .841], copper);
        for (const u of [1.466, 3.916]) {
          panel(g, f, [2.384, 3.194, .167], [s * u, 1.597, .145], glass);
          panel(g, f, [.083, 3.18, .173], [s * u, 1.59, .234], porcelain);
        }
      }
    }

    g.extrude({ points: vestibule }, 0, .188, dark);
    for (let i = 0; i < 5; i++) {
      skin(i);
      lobby(i);
    }
    for (const i of [0, 3]) {
      const foot = offset(i, -2.848);
      for (const j of [(i + 4) % 5, (i + 1) % 5]) {
        const t = 4.427 / length(p[i], p[j]);
        const top = between(offset(i, -.865), offset(j, -.865), t);
        g.beam(at(foot, .429), at(top, mix(underside[i], underside[j], t) + .129), 1.253, porcelain, 1.293);
      }
      g.box([1.976, .795, 1.934], at(foot, .3975), porcelain);
    }

    // Folded screen above the flat service deck. The diagonal ridges
    // meet at the clipped corner, leaving the roof plant open to the sky.
    g.extrude({ points: scaled(p, .982) }, 149.613, .387, dark);
    for (const j of [2, 3]) {
      const a = at(offset(0, -.442), peaks[0] - .784);
      const b = at(offset(j, -.442), peaks[j] - .784);
      g.beam(a, b, .688, porcelain, .847);
      // The two triangular slopes return down to the opposite pair of
      // eaves. On the aerial these read as a dark roof with ivory battens.
      const corner = j === 2 ? 1 : 4;
      const fan = (u: number, t: number): Vec3 => {
        const edge = between(offset(0, -.51), offset(j, -.51), u);
        const h = mix(peaks[0], peaks[j], u);
        return at(between(edge, offset(corner, -.51), t), mix(h, peaks[corner], t) - .739);
      };
      for (let k = 0; k < 11; k++) {
        const u = k / 11, v = (k + 1) / 11;
        const a0 = fan(u, 0), a1 = fan(u, .92);
        const b0 = fan(v, 0), b1 = fan(v, .92);
        if (j === 2) quad(glass, a0, b0, b1, a1);
        else quad(glass, b0, a0, a1, b1);
        g.beam(a0, a1, .184, porcelain, .194);
      }
      g.beam(fan(0, .92), fan(1, .92), .17, porcelain);
    }
    for (let n = 0; n < 3; n++) {
      const x = -8.49 + n * 7.712;
      g.box([6.793, 2.195, 11.845], [x, 151.043, .741], glass);
      g.box([6.944, .231, 12.072], [x, 152.217, .741], porcelain);
      for (let s = -4; s <= 4; s++) g.box([5.884, .133, .697], [x, 152.352, s * 1.238 + .741], dark);
    }
    for (const sheet of sheets.values()) sheet.flush();
    return group();
  },
};
