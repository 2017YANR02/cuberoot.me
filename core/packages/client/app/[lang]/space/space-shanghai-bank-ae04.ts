import { block, front, length, offsetPoint, panel, type Face, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { Members } from './space-shanghai-tower-members';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Northern end of Gala Avenue Westside, across Jimo Road from Eastside.
// The separate exhibition hall to the north-east is way 166110060.
// https://www.openstreetmap.org/way/959022814
// Benoy site plan and section, two and three storey retail pavilions:
// https://www.archina.com/index.php?a=show&g=works&id=2316&m=index
// https://5b0988e595225.cdn.sohucs.com/images/20190216/5e4e7bb199ee4b2397d86a7fc527c832.jpeg
// The north fold and triangular light face the old shipyard. The back
// facing the shops has a dark horizontal slot and plant behind the rim.
// https://www.cp-properties.cn/uploadfile/2021/0323/20210323092605510.jpg
// https://www.cp-properties.cn/uploadfile/2021/0323/20210323100114635.jpg
// https://www.credaward.com/wp-content/uploads/2019/07/Shang_Yue_Wan_Xi_Jie_-_Fu_Tu_2.jpg
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214199/439102
// Heights, panel seams, glazing offsets, retail doors and lights estimated.
const levels = [.117, 5.79, 10.52, 15.22];
const roof = levels[3];
const counts = [11, 16, 13, 32, 6, 8, 8];
const entries = [[3, -12.16], [3, 9.47], [1, -2.291], [6, .74]] as const;

export const bankAE04: ShanghaiSite = {
  key: 'bankAE04',
  ways: [959022814],
  build(lots, material) {
    const { g, outline, finish, group } = block('Gala West north lantern', [827, 851], lots, material);
    const plan = outline(959022814);
    if (plan.length !== 7 || Math.abs(length(plan[3], plan[4]) - 50.59) > .14) {
      throw Error('Review the corner of Gala West facing Jimo Road');
    }
    const pearl = new Members(g, finish('white folded panels', 0xe5e9e8, .304, .408, .154));
    const satin = new Members(g, finish('satin returns', 0xb9c5c9, .449, .348, .112));
    const reveal = new Members(g, finish('graphite reveals', 0x3b4447, .391, .491, .046));
    const granite = new Members(g, exteriorFinish(finish('stone sill', 0x938e87, .087, .697, .068), 'ashlar'));
    const vents = new Members(g, exteriorFinish(finish('roof intakes', 0x748388, .384, .546, .037), 'louvre'));
    const clear = new Members(g, curtain(finish('retail displays', 0x436473, .331, .193, .121), 'boutique'));
    const dusk = new Members(g, curtain(finish('reflecting band', 0x243c48, .42, .169, .043), 'shop'));
    const warm = new Members(g, curtain(finish('lit galleries', 0xae9576, .214, .259, .823), 'boutique'));
    const lamp = new Members(g, finish('warm cove lights', 0xffdda9, .091, .373, 2.546));
    const closed = [plan[6], ...plan, plan[0]];
    const ring = (d: number) => plan.map((_, i) => offsetPoint(closed, i + 1, d));
    const face = (i: number) => front(plan[(i + 1) % 7], plan[i]);
    const fit = (f: Face, m: Members, at: Vec3, size: Vec3) => panel(g, f, size, at, m.material);
    const along = (i: number, t: number, y: number, d: number): Vec3 => {
      const a = offsetPoint(closed, i % 7 + 1, d), b = offsetPoint(closed, (i + 1) % 7 + 1, d);
      return [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
    };
    function slab(y: number, h: number, d: number, m: Members) {
      g.extrude({ points: ring(d) }, y, h, m.material);
    }
    function displayWalls() {
      slab(-.55, .667, .082, granite);
      slab(.076, roof - .11, -1.342, reveal);
      for (const y of levels.slice(1)) slab(y - .411, .47, y === roof ? .005 : -.018, reveal);
      for (const [i, n] of counts.entries()) {
        const at = (u: number, y: number, d = -.312) => along(i, u / n, y, d);
        const w = length(plan[i], plan[(i + 1) % 7]);
        for (let storey = 0; storey < 3; storey++) {
          const low = levels[storey], high = levels[storey + 1];
          for (let k = 0; k < n; k++) {
            const phase = (Math.floor(k / 3) * 13 + i * 29 + 7 * storey) % 17;
            const pane = phase < 3 && i !== 4 ? warm : phase < 10 || storey === 1 ? dusk : clear;
            const u = w * k / n, v = w * (k + 1) / n;
            pane.quad(at(k + 1, low), at(k + 1, high), at(k, high), at(k, low), u, low, v, high);
          }
          const y = high - .395;
          satin.quad(at(0, y, .026), at(n, y, .026), at(n, high - .288, .026), at(0, high - .288, .026));
          reveal.strut(at(0, y - .02, -.116), at(n, y - .02, -.116), .392, 4, .137);
          lamp.strut(at(0, y - .097, -.074), at(n, y - .097, -.074), .068, 4, .05);
          if (storey !== 2) {
            reveal.strut(at(0, high - 1.289, -.271), at(n, high - 1.289, -.271), .138, 4, .083);
          }
        }
        for (let k = 0; k < n; k++) {
          const strong = k % 4 === 0;
          const m = strong ? satin : reveal;
          const x = w * (k / n - .5);
          const bottom = entries.some(([edge, centre]) => i === edge && Math.abs(x - centre) < 2.346)
            ? 3.973 : .066;
          m.strut(at(k, bottom, -.229), at(k, roof, -.229), strong ? .226 : .189, 4, .234);
          if (strong && i < 4) {
            fit(face(i), satin, [x + .131, (15.021 + bottom) / 2, -.028], [.083, 15.021 - bottom, .621]);
          }
        }
      }
    }

    // A folded shell drops toward the NE tip, then lifts to reveal
    // the upper glazing. The slope continues over the north-west return.
    // Each knot describes a point along the perimeter, a soffit height
    // and a crown height. The cuts do not repeat at each shop bay.
    function hull() {
      const knots = [
        [3.21, 10.72, 15.96], [3.58, 10.72, 15.96], [3.79, 6.81, 16.446],
        [4, 2.24, 16.103], [4.52, 2.83, 16.454], [5, 5.529, 17.107],
        [5.55, 9.67, 17.89], [6, 10.523, 18.142], [6.38, 10.523, 17.608],
        [6.796, 7.193, 16.958], [7, 6.34, 16.543], [7.62, 10.62, 15.862],
      ];
      const columns = [10, 6, 6, 3, 3, 4, 3, 3, 3, 2, 7];
      for (let i = 0; i < columns.length; i++) {
        const [x, a, b] = knots[i], [z, c, d] = knots[i + 1];
        const side = Math.floor(x);
        const at = (u: number, v: number, out: number) => {
          const bottom = a + (c - a) * u, top = b + (d - b) * u;
          return along(side, x + (z - x) * u - side, bottom + (top - bottom) * v,
            out + .708 * Math.sin(v * Math.PI * .63));
        };
        for (let j = 0; j < columns[i]; j++) {
          const l = j / columns[i], joint = (j + .013) / columns[i], r = (j + 1) / columns[i];
          for (let course = 0; course < 8; course++) {
            const y = course / 8, h = (course + 1) / 8;
            satin.quad(at(l, y, .066), at(joint, y, .066), at(joint, h, .066), at(l, h, .066));
            pearl.quad(at(joint, y, .066), at(r, y, .066), at(r, h, .066), at(joint, h, .066));
            if ((j === 0 && i === 0) || (j === columns[i] - 1 && i === columns.length - 1)) {
              const u = i === 0 ? l : r;
              satin.quad(at(u, y, -.462), at(u, y, .066), at(u, h, .066), at(u, h, -.462));
            }
          }
          reveal.quad(at(l, 0, -.481), at(r, 0, -.481), at(r, 0, .066), at(l, 0, .066));
          pearl.quad(at(l, 1, .066), at(r, 1, .066), at(r, 1, -.959), at(l, 1, -.959));
          satin.quad(at(l, 1, -.959), at(r, 1, -.959), at(r, .374, -.959), at(l, .374, -.959));
          lamp.strut(at(l, 0, .047), at(r, 0, .047), .073);
          satin.strut(at(l, 1, .044), at(r, 1, .044), .118);
        }
        for (let k = 1; k < 8; k++) satin.strut(at(0, k / 8, .062), at(1, k / 8, .062), .037);
      }
    }

    function shops() {
      // Ground-floor entries facing Jimo Road and the pedestrian lane.
      for (const [i, x] of entries) {
        const wall = face(i);
        const f: Face = (u, y, d) => wall(u + x, y, d);
        fit(f, dusk, [0, 1.843, -.172], [4.268, 3.531, .323]);
        for (const u of [-2.123, -1.254, 0, 1.254, 2.123]) {
          fit(f, satin, [u, 1.886, .021], [.079, 3.617, .138]);
        }
        for (const sign of [-1, 1]) {
          fit(f, granite, [2.341 * sign, 2.037, .066], [.367, 4.109, .713]);
          fit(f, satin, [sign * .173, 1.391, .047], [.056, 1.201, .155]);
          fit(f, lamp, [sign * 2.316, 2.569, .416], [.058, 2.394, .042]);
        }
        fit(f, reveal, [0, 3.557, .112], [4.617, .134, .419]);
        fit(f, satin, [0, 4.04, .766], [5.75, .211, 2.212]);
        fit(f, lamp, [0, 3.936, 1.532], [5.176, .045, .097]);
        for (let k = 0; k < 3; k++) {
          const h = .112 - .148 * k;
          fit(f, granite, [0, (h - .51) / 2, .302 + k * .368], [4.505 + .283 * k, h + .51, .765]);
        }
      }
      // Metallic checker panels face the smaller rear lane.
      for (const [i, start, end] of [[0, .604, .999], [1, .013, .231], [2, .049, .539], [3, .018, .192]]) {
        const at = (s: number, y: number, d: number) => along(i, start + (end - start) * s, y, d);
        const num = Math.round(length(plan[i], plan[i + 1]) * (end - start) / 1.384);
        for (let j = 0; j < num; j++) {
          const l = j / num, r = (j + 1) / num;
          for (let n = 0; n < 10; n++) {
            const y = 10.503 + .512 * n;
            const m = (n + j) % 2 ? pearl : vents;
            m.quad(at(l, y, .068), at(r, y, .068), at(r, y + .512, .068), at(l, y + .512, .068));
          }
          satin.strut(at(l, 10.376, -.125), at(l, 15.625, -.125), .437, 4, .071);
        }
      }
    }

    function skylight() {
      // Triangular steel and glass lantern with a second triangular curb.
      const tri: Point[] = [[3.756, -14.79], [10.771, -1.505], [19.836, -9.925]];
      const inner = (t: number, u: number, y: number): Vec3 => {
        const [a, b, c] = tri;
        return [a[0] + t * (b[0] - a[0]) + u * (c[0] - a[0]), y,
          a[1] + t * (b[1] - a[1]) + u * (c[1] - a[1])];
      };
      const at = (u: number, v: number) => inner(.148 + .556 * u, .148 + .556 * v, roof + .888);
      const aperture = [at(0, 0), at(0, 1), at(1, 0)].map(([x, , z]): Point => [x, z]);
      g.extrude({ points: tri, holes: [aperture] }, roof - .071, 1.073, satin.material);
      for (let j = 0; j < 10; j++) {
        for (let k = 0; k < 10 - j; k++) {
          const a = at(j / 10, k / 10), b = at((j + 1) / 10, k / 10), c = at(j / 10, (k + 1) / 10);
          const m = (j + 2 * k) % 4 ? dusk : clear;
          m.triangle(a, b, c);
          if (j + k < 9) m.triangle(b, at((j + 1) / 10, (k + 1) / 10), c);
        }
      }
      for (let n = 0; n < 10; n++) {
        const u = n / 10, v = 1 - u;
        reveal.strut(at(u, 0), at(u, v), .088);
        reveal.strut(at(0, u), at(v, u), .088);
        reveal.strut(at(v, 0), at(0, v), .088);
      }
      for (let i = 0; i < 3; i++) {
        const [x, z] = tri[i], [xx, zz] = tri[(i + 1) % 3];
        pearl.strut([x, roof + 1, z], [xx, roof + 1, zz], .174);
        const [u, v] = aperture[i], [s, t] = aperture[(i + 1) % 3];
        for (let band = 1; band < 5; band++) {
          const d = band / 5, h = roof + 1.009;
          // The opening winds oppositely to the outer curb.
          const p = tri[(3 - i) % 3], q = tri[(5 - i) % 3];
          pearl.strut([p[0] + d * (u - p[0]), h, p[1] + d * (v - p[1])],
            [q[0] + d * (s - q[0]), h, q[1] + d * (t - q[1])], .052);
        }
      }
    }

    function equipment() {
      const f = face(3);
      for (const x of [-19.371, -15.93, -12.489]) {
        fit(f, granite, [x, roof + .133, -13.402], [3.198, .382, 5.139]);
        for (const sign of [-1, 1]) {
          const u = x + sign * 1.47;
          satin.strut(f(u, roof + .566, -14.72), f(u, roof + .566, -12.03), .085, 6);
          for (const z of [-14.695, -12.081]) {
            satin.strut(f(u, roof + .566, z), f(x, roof + .566, z), .085, 6);
          }
        }
        for (const d of [-14.594, -12.183]) {
          fit(f, vents, [x, roof + .942, d], [2.623, 1.363, 2.101]);
          fit(f, satin, [x, roof + 1.636, d], [2.865, .139, 2.202]);
          for (let j = -2; j <= 2; j++) {
            fit(f, reveal, [x + .462 * j, roof + 1.709, d], [.226, .069, 1.78]);
          }
        }
      }
      for (let i = 0; i < 4; i++) {
        const n = i === 3 ? .21 : 1;
        const a = along(i, 0, roof + .293, -.227), b = along(i, n, roof + .293, -.227);
        satin.strut(a, b, .323, 4, .676);
        pearl.strut([a[0], roof + .615, a[2]], [b[0], roof + .615, b[2]], .422, 4, .102);
      }
    }
    displayWalls();
    hull();
    shops();
    skylight();
    equipment();
    for (const m of [pearl, satin, reveal, granite, vents, clear, dusk, warm, lamp]) m.flush();
    return group();
  },
};
