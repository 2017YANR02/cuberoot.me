import { between, block, corners, length, localFace, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Shanghai Unicom southern campus, detached four-storey annex at 465 Jingxing Road.
// OSM gives the footprint but no height. The builder distinguishes the separate
// commercial wing from the 23-storey tower and its podium.
// https://www.openstreetmap.org/way/1352905202
// https://www.sohu.com/a/191271167_99909300
// https://www.shhk.gov.cn/xwzx/002008/002008040/20230409/682b064c-53cd-40be-a101-6c8ed8cc0089.html
// Photos 2 and 5 show the fan of entry bays, stepped lintels, tall window
// groups and the short ribbon openings on the courtyard return.
// https://www.001zf.com/listing/show.php?itemid=1338
// https://www.001zf.com/images/data/1338/16183653792415_2.jpg
// https://www.001zf.com/images/data/1338/16183653792415_5.jpg
// Stone joints, planter and caged wall lights in the opening photograph:
// https://finance.sina.com.cn/wm/2023-04-08/doc-imyprwip5313190.shtml
// The 20 m parapet, level spacing, rear openings, glazing colours, lighting
// and screened roof equipment are estimates scaled to the shopfronts.
export const bankD04: ShanghaiSite = {
  key: 'bankD04',
  ways: [1352905202],
  build(lots, material) {
    const { g, finish, group, outline } = block('Jingxing Road Unicom annex', [1353, -462], lots, material);
    const stone = new Members(g, finish('honey limestone', 0xd9c8aa, .042, .68, .036));
    const shade = new Members(g, finish('rebated stone', 0xb3a38c, .082, .58, .019));
    const granite = new Members(g, finish('grey granite', 0x8c8981, .08, .69, .023));
    const glass = new Members(g, finish('blue grey glazing', 0x40586c, .37, .205, .034));
    const sky = new Members(g, finish('reflected light', 0x718899, .38, .24, .064));
    const metal = new Members(g, finish('charcoal profiles', 0x242f39, .52, .29, .013));
    const room = new Members(g, finish('lit rooms', 0xe5cba0, .19, .42, .66));
    const light = new Members(g, finish('sconce glass', 0xffdf9e, .074, .29, 2.39));
    const hedge = new Members(g, finish('clipped hedge', 0x53643a, .009, .9, .014));

    // Follow the survey clockwise. Split the two long tangents around the
    // Huimin Road bend so the five portal bays follow its changing normals.
    const raw = outline(1352905202);
    const run: Plan = [...raw.slice(0, 7), between(raw[7], raw[6], 5.04 / length(raw[6], raw[7])),
      ...raw.slice(7), between(raw[9], raw[0], .5)];
    const closed = [run[run.length - 1], ...run, run[0]];
    const loop = (d: number) => run.map((_, i) => offsetPoint(closed, i + 1, d));
    const corner = (i: number) => {
      const a = run[i], b = run[(i + 1) % run.length];
      return { f: localFace(...a, Math.atan2(b[1] - a[1], b[0] - a[0])), span: length(a, b) };
    };
    const slab = (m: Members, points: Plan, y: number, h: number) =>
      g.extrude({ points: corners(points) }, y, h, m.material);
    const glazing = loop(-.36), entrance = loop(-1.89);
    const podium = [...glazing.slice(0, 8), ...entrance.slice(7), entrance[0]];
    // cityGround is -1 m in world coordinates. Hold the finished floor
    // fixed while the plinth, steps and planters all bear below grade.
    const grade = -1 - g.group.position.y, footing = grade - .108, threshold = .589;
    slab(granite, loop(.094), footing, threshold - footing);
    slab(glass, podium, .553, 8.861);
    slab(glass, loop(-.357), 9.396, 9.74);
    slab(stone, loop(.064), 18.991, .838);
    slab(shade, loop(.136), 19.813, .124);
    slab(granite, loop(-.236), 19.928, .053);
    const wallRing = (outer: number, inner: number, low: number, high: number, m: Members) =>
      g.extrude({ points: corners(loop(outer)), holes: [corners(loop(inner)).reverse()] }, low, high - low, m.material);
    wallRing(.052, -.31, 19.913, 20.376, stone);
    wallRing(.116, -.372, 20.357, 20.446, shade);

    const box = (m: Members, f: Face, x: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [x, y, d], m.material);
    const pane = (m: Members, f: Face, l: number, r: number, b: number, t: number, d: number) =>
      m.quad(f(l, b, d), f(r, b, d), f(r, t, d), f(l, t, d));

    // Fold the cap back into each recess. Suppress hidden backs and ends.
    function cap(m: Members, f: Face, l: number, r: number, b: number, t: number, d: number, back: number) {
      pane(m, f, l, r, b, t, d);
      if (t - b > r - l) {
        m.quad(f(l, b, back), f(l, b, d), f(l, t, d), f(l, t, back));
        m.quad(f(r, b, d), f(r, b, back), f(r, t, back), f(r, t, d));
      } else {
        m.quad(f(l, b, back), f(r, b, back), f(r, b, d), f(l, b, d));
        m.quad(f(l, t, d), f(r, t, d), f(r, t, back), f(l, t, back));
      }
    }

    // A narrow bevel returns each mortar joint into the pier face.
    function joint(f: Face, l: number, r: number, y: number, d: number) {
      shade.quad(f(l, y, d - .003), f(r, y, d - .003), f(r, y + .016, d + .009), f(l, y + .016, d + .009));
      shade.quad(f(l, y + .016, d + .009), f(r, y + .016, d + .009), f(r, y + .022, d - .003), f(l, y + .022, d - .003));
    }

    // Dark horizontal ventilation bands sit behind the narrow projecting
    // stops. The taller street lights span three floors without masonry bands.
    function window(f: Face, l: number, r: number, floors: number[], key: number) {
      const sill = floors[0], head = floors[floors.length - 1];
      const n = Math.max(3, Math.round((r - l) / 1.37));
      const pitch = (r - l) / n;
      for (let i = 0; i < floors.length - 1; i++) {
        const b = floors[i], t = floors[i + 1];
        for (let j = 0; j < n; j++) {
          const x = l + j * pitch, v = (13 * key + 3 * i + 7 * Math.floor(j / 2)) % 19;
          if (v < 9) pane(v < 3 ? room : sky, f, x, x + pitch, b + .702, t - .387, -.335);
          if (v < 3) pane(light, f, x + .133, x + pitch - .147, t - .472, t - .398, -.321);
        }
        pane(metal, f, l, r, b + .064, b + .679, -.318);
        for (const y of [b + .697, t - .38])
          cap(metal, f, l, r, y - .029, y + .029, -.252, -.363);
      }
      for (let j = 0; j <= n; j++) {
        const x = l + j * pitch;
        cap(metal, f, x - .035, x + .035, sill - .033, head + .041, -.216, -.371);
      }
      for (const y of [sill, head])
        cap(shade, f, l - .052, r + .052, y - .084, y + .084, .067, -.372);
    }

    for (let i = 0; i < 7; i++) {
      const { f, span } = corner(i);
      const service = i === 0;
      const count = Math.max(1, Math.round(span / (service ? 8.92 : 8.32)));
      const bay = span / count;
      const half = count > 1 ? .632 : .439;
      for (let j = 0; j <= count; j++) {
        const x = j * bay, start = j === 0, end = j === count;
        const l = start ? -.025 : x - half, r = end ? span + .028 : x + half;
        cap(stone, f, l, r, .568, 19.024, .009 * i, -.416);
        for (let k = 1; k < 12; k++) {
          const y = .604 + 1.53 * k;
          joint(f, l, r, y, .009 * i);
        }
        if (end) break;
        const a = x + half, b = x + bay - half;
        if (service) {
          // Narrow punched ribbons on the courtyard side. Keep the shared
          // circulation aisle facing the office tower free of protrusions.
          let lo = .57;
          for (const [k, y] of [1.59, 6.15, 10.61, 15.07].entries()) {
            const hi = y + ((j + 2 * k) % 4 === 0 ? 1.58 : 2.53);
            cap(stone, f, a, b, lo, y, .013, -.392);
            window(f, a, b, [y, hi], 31 * j + k);
            lo = hi;
          }
          cap(stone, f, a, b, lo, 19.04, .019, -.398);
        } else {
          cap(stone, f, a, b, 4.925, 5.963, .064, -.393);
          window(f, a, b, [.661, 4.935], 53 * i + j);
          window(f, a, b, [5.941, 10.311, 14.717, 19.023], 73 * i + j);
          if (count > 1 && j % 3 === 0) {
            box(shade, f, a + .108, 11.82, .093, .168, 11.74, .196);
            box(stone, f, a + .128, 11.826, .181, .14, 11.789, .11);
          }
        }
      }
    }

    // A half-storey stone fascia above the recessed portico follows the
    // changing angles of the upper glass. Use a single continuous mitre.
    const strip = (outer: number, inner: number) => {
      const section = (d: number) => {
        const ring = loop(d), arc = [...ring.slice(7), ring[0]];
        const last = arc.length - 1, reveal = .011 + (.15 - outer) * .025;
        arc[0] = between(arc[0], arc[1], reveal);
        arc[last] = between(arc[last], arc[last - 1], reveal);
        return arc;
      };
      return [...section(outer), ...section(inner).reverse()];
    };
    slab(stone, strip(.117, -1.959), 9.21, 1.634);
    slab(shade, strip(-.17, -1.974), 8.828, .405);
    slab(stone, strip(-.525, -1.981), 8.512, .34);

    for (let i = 7; i < run.length; i++) {
      const { f, span } = corner(i);
      const outer = i === 7 || i === 11;
      window(f, .501, span - .501, [10.782, 14.875, 19.015], i * 29);
      for (const x of [0, span]) {
        const a = x === 0 ? -.029 : x - .501;
        cap(stone, f, a, a + .53, 10.746, 19.1, .018 + i * .003, -.41);
      }
      // One column per joint, its light facing the bisector of the two bays.
      for (const j of i === 11 ? [i, 0] : [i]) {
        const at = loop(-.631)[j], tip = loop(.375)[j];
        const face = localFace(...at, Math.atan2(at[0] - tip[0], tip[1] - at[1]));
        box(stone, face, 0, 4.917, -.053, 1.103, 8.732, 1.574);
        for (let k = 1; k <= 9; k++) {
          const y = .636 + .917 * k;
          joint(face, -.551, .551, y, .734);
        }
        cap(shade, face, -.011, .011, .611, 9.172, .746, .728);
        box(metal, face, 0, 4.219, .782, .186, .804, .141);
        box(light, face, 0, 4.219, .862, .148, .551, .045);
        for (const dx of [-.066, 0, .066]) box(metal, face, dx, 4.219, .889, .015, .604, .028);
      }
      // The pivots and illuminated header are inside the two side bays.
      // The centre bay retains the low planter seen in the opening photo.
      const reveal = (index: number) => Math.sqrt(Math.max(0,
        length(entrance[index], run[index]) ** 2 - 1.89 ** 2));
      const left = reveal(i), right = span - reveal((i + 1) % run.length);
      const mid = (left + right) / 2;
      const back = (x: number, y: number, d = 0) => f(x, y, d - 1.89);
      for (let k = 1; k < 4; k++) {
        const x = left + (right - left) * k / 4;
        cap(metal, back, x - .044, x + .044, .575, 8.57, .127, -.054);
      }
      cap(metal, back, left + .084, right - .084, 3.557, 3.795, .16, -.041);
      cap(light, back, left + .258, right - .258, 3.622, 3.686, .181, .143);
      if (i === 8 || i === 10) {
        for (const sign of [-1, 1]) {
          const x = mid + sign * 1.155;
          box(metal, back, x, 2.051, .176, .082, 2.95, .399);
          pane(sky, back, mid + Math.min(0, sign * 1.144), mid + Math.max(0, sign * 1.144), .624, 3.575, .215);
          box(metal, back, mid + sign * .027, 2.108, .236, .048, 3.037, .102);
          const pull = mid + sign * .18;
          g.beam(back(pull, 1.282, .368), back(pull, 2.574, .368), .058, granite.material, .058, true);
          for (const y of [1.369, 2.49]) box(metal, back, pull, y, .297, .041, .049, .187);
        }
        const landing = threshold - .007, risers = 6;
        for (let k = 0; k < risers; k++) {
          const y = landing - (landing - grade) * k / risers, bed = footing + .004 * (k + 1);
          box(granite, f, mid, (y + bed) / 2, .239 + k * .326, span - 1.161 + .026 * k, y - bed, .378);
          box(shade, f, mid, y - .046, .43 + k * .326, span - 1.197, .026, .032);
        }
      } else {
        const w = span - (outer ? 1.466 : 1.152);
        const base = footing + .024;
        box(granite, f, span / 2, (.849 + base) / 2, .686, w, .849 - base, 1.227);
        box(shade, f, span / 2, .851, .673, w + .093, .086, 1.318);
        box(hedge, f, span / 2, 1.041, .662, w - .091, .369, 1.027);
      }
    }

    // Low plant is set back on the broad end of the roof. Side louvres
    // and paired fan cowls are visible from the river's elevated viewpoints.
    const roof = corner(6).f;
    for (const [u, v, w] of [[25, -17, 17.1], [62, -12, 11.7]]) {
      box(granite, roof, u, 20.116, v, w + .37, .343, 7.727);
      box(shade, roof, u, 21.076, v, w, 1.79, 7.327);
      for (const sign of [-1, 1]) {
        const f: Face = (x, y, d = 0) => roof(u + sign * x, y, v + sign * (3.663 + d));
        box(metal, f, 0, 21.099, .015, w - .49, 1.403, .145);
        for (let k = 0; k < 8; k++)
          cap(granite, f, .314 - w / 2, w / 2 - .314, 20.423 + k * .176, 20.476 + k * .176, .151, .07);
        for (const dv of [-1.66, 1.66]) {
          const x = u + sign * w * .223;
          g.beam(roof(x, 21.922, v + dv), roof(x, 22.224, v + dv), 2.369, granite.material, 2.369, true);
          g.beam(roof(x, 22.194, v + dv), roof(x, 22.247, v + dv), 2.139, metal.material, 2.139, true);
          for (let k = -2; k <= 2; k++) {
            const span = Math.sqrt(1.166 - .131 * k * k);
            box(granite, roof, x + .362 * k, 22.265, v + dv, .052, .063, 2 * span);
          }
        }
      }
    }
    for (const m of [stone, shade, granite, glass, sky, metal, room, light, hedge]) m.flush();
    return group();
  },
};
