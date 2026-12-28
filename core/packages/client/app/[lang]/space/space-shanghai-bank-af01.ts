import { block, front, length, localFace, panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Qunxing's own profile locates the residential campus on Lane 550.
// https://paper.xinmin.cn/html/home/2025-04-23/04-05/24981.html
// The No. 35 survey labels four storeys on both stepped arms and the
// main hall, three on the east annex, and shows the oval south of them.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356.html
// The view north across the playing field shows burgundy tile, continuous
// white fascias on the west wing and short alternating bays at the east.
// https://i.ifeng.com/c/8WMU9AtDG52
const way = 862247059;
const level = .317, pitch = 3.454;
const sheet = (m: Members, f: Face, l: number, r: number, b: number, t: number, d: number) =>
  m.quad(f(l, b, d), f(r, b, d), f(r, t, d), f(l, t, d), 0, 0, t - b, r - l);

export const bankAF01: ShanghaiSite = {
  key: 'bankAF01', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Qunxing Yaohua residence', [-2180, 9195], lots, material);
    const wine = new Members(g, exteriorFinish(finish('Claret tile', 0x85353e, .04, .66, .042), 'tile'));
    const snow = new Members(g, exteriorFinish(finish('White fascia', 0xeeeae3, .042, .72, .057), 'dash'));
    const shadow = new Members(g, finish('Roof membrane', 0x3b3d44, .107, .77, .024));
    const trim = new Members(g, finish('Sash and coping', 0x9eaaac, .44, .397, .079));
    const pavement = exteriorFinish(finish('Campus apron', 0x918b83, .055, .835, .035), 'promenade');
    const glass = new Members(g, curtain(finish('Dormitory glazing', 0x485c6d, .359, .225, .001), 'apartment'));
    const light = new Members(g, finish('Residence shades', 0xffdead, .06, .47, .875));
    const track = exteriorFinish(finish('Rubber track', 0xab5848, .03, .831, .035), 'tarmac');
    const turf = finish('Futsal pitch', 0x35856a, .015, .91, .038);
    const ring = outline(way);

    // A single continuous plinth follows every setback. Only the three-
    // storey annex is split off at its roof, between survey points 2 and 6.
    const annex = ring.slice(2, 7), main = [...ring.slice(0, 3), ...ring.slice(6)];
    g.extrude({ points: ring }, -.438, level + .438, shadow.material);
    for (const [plan, floors] of [[main, 4], [annex, 3]] as const) {
      const y = level + pitch * floors;
      g.extrude({ points: plan }, y - .142, .166, shadow.material);
      const coping = plan.map(([x, z]): Vec3 => [x, y + .42, z]);
      trim.chain(coping, .154, 4, true, .08);
      for (let j = 0; j < plan.length; j++) {
        const a = plan[j], b = plan[(j + 1) % plan.length];
        if (plan === annex && j === plan.length - 1) continue;
        const f = front(a, b), r = length(a, b) / 2;
        sheet(wine, f, -r, r, y - .035, y + .413, .012);
        sheet(shadow, f, r, -r, y - .035, y + .413, -.013);
      }
    }
    const divider = front(ring[2], ring[6]), half = length(ring[2], ring[6]) / 2;
    sheet(wine, divider, -half, half, level + pitch * 3, level + pitch * 4, 0);

    // Keep the stair walls solid between the staggered external galleries.
    // The top window is shorter and has a continuous pale band overhead.
    function elevation(i: number) {
      const a = ring[i], b = ring[(i + 1) % ring.length], f = front(a, b);
      const span = length(a, b), r = span / 2;
      const levels = i >= 2 && i <= 5 ? 3 : 4;
      const edge = i === 14 || i === 27 || span < 4;
      const west = i === 9 || i === 11 || i === 13;
      const arcade = i === 7 || i === 5;
      const entry = i === 7 || i === 9 || i === 20;
      const bays = Math.max(1, Math.round((span - 1.26) / (west ? 3.62 : arcade ? 3.27 : 4.07)));
      const margin = edge ? .23 : west ? 1.02 : .623;
      const width = (span - margin * 2) / bays;
      const roof = level + levels * pitch;
      if (edge) {
        sheet(wine, f, -r, r, level, roof, 0);
        if (i === 14 || i === 27) {
          for (const s of [-1, 1]) {
            trim.strut(f(s * (r - .452), level, .175), f(s * (r - .452), roof, .175), .141, 7);
            sheet(snow, f, s * (r - .48) - .086, s * (r - .48) + .086, level, roof, .03);
          }
        }
        return;
      }
      sheet(wine, f, -r, -r + margin, level, roof, 0);
      sheet(wine, f, r - margin, r, level, roof, 0);
      for (let j = 0; j < levels; j++) {
        const y = level + j * pitch, top = y + pitch;
        const lintel = top - (j === levels - 1 ? .638 : .482);
        const sill = y + (j === 0 ? .732 : 1.031);
        const band = j === 2 || (arcade && j > 0) ? snow : wine;
        const cap = j === levels - 1 || j === 1 ? snow : wine;
        const l = -r + margin, h = r - margin;
        sheet(cap, f, l, h, lintel, top, .002);
        shadow.quad(f(l, lintel, -.185), f(h, lintel, -.185), f(h, lintel), f(l, lintel));
        if (west || arcade) {
          trim.strut(f(l, top - .069, .064), f(h, top - .069, .064), .171, 4, .107);
        }
        for (let k = 0; k < bays; k++) {
          const x = l + width * k, end = x + width, c = (x + end) / 2;
          const door = entry && j === 0 && k === Math.floor(bays / 2);
          const base = door ? level : sill;
          const inset = arcade && k % 2 ? .575 : west ? .173 : .346;
          const start = x + inset, stop = end - inset;
          const frame = arcade && k % 2 === 0 ? snow : wine;
          if (!door) {
            sheet(band, f, x, end, y, sill, 0);
            trim.quad(f(start, sill), f(stop, sill), f(stop, sill, -.164), f(start, sill, -.164));
          }
          sheet(frame, f, x, start, base, lintel, 0);
          sheet(frame, f, stop, end, base, lintel, 0);
          shadow.quad(f(start, base, -.164), f(start, lintel, -.164), f(start, lintel), f(start, base));
          shadow.quad(f(stop, base), f(stop, lintel), f(stop, lintel, -.164), f(stop, base, -.164));
          const seed = i * 271 + k * 41 + j * 17;
          const panes = door ? 2 : west ? 4 : 3;
          glass.quad(f(stop, base, -.16), f(stop, lintel, -.16), f(start, lintel, -.16), f(start, base, -.16),
            seed + panes, j, seed, j + 1);
          const size = (stop - start) / panes;
          for (let p = 1; p < panes; p++) {
            const u = start + p * size;
            sheet(trim, f, u - .033, u + .033, base, lintel, -.086);
          }
          sheet(trim, f, start, stop, lintel - .469, lintel - .409, -.079);
          if (door || (seed * 31 + j * 13) % 19 < 6) {
            const u = start + (seed % panes) * size;
            sheet(light, f, u + .046, u + size - .051, base + .073, lintel - .148 - (seed % 4) * .202, -.129);
          }
          if (door) {
            panel(g, f, [width + .23, .178, 1.462], [c, lintel + .149, .637], snow.material);
            panel(g, f, [width + .57, .746, 1.638], [c, -.047, .647], pavement);
            panel(g, f, [width + .74, .594, .467], [c, -.115, 1.652], pavement);
            light.strut(f(start, lintel + .06, 1.13), f(stop, lintel + .06, 1.13), .071);
            for (const s of [-1, 1]) {
              const u = c + s * .12;
              trim.strut(f(u, base + .707, -.074), f(u, base + 1.573, -.074), .048);
              for (const y of [.719, 1.561])
                trim.strut(f(u, base + y, -.173), f(u, base + y, -.074), .04);
            }
          } else if (arcade || west) {
            trim.strut(f(x, sill + .025, .043), f(end, sill + .025, .043), .146, 4, .078);
            if (arcade && j > 0 && k % 2 === 0) {
              panel(g, f, [width - .164, .294, .49], [c, y + .206, .147], wine.material);
              panel(g, f, [width - .205, .57, .381], [c, y + .618, .188], snow.material);
            }
          }
        }
      }
      if (west || arcade || i === 20 || i === 23 || i === 32) {
        const u = -r + margin * .48;
        trim.strut(f(u, level, .083), f(u, roof + .165, .083), .111, 6);
        for (let j = 0; j < levels; j++) {
          const y = level + j * pitch + .81;
          trim.strut(f(u - .12, y, .083), f(u + .12, y, .083), .114);
        }
      }
    }
    ring.forEach((_, i) => elevation(i));
    const flat = localFace(0, 0, -.044);
    for (const [x, z, floors] of [[-25, 14, 4], [-15, -11, 4], [13, -3, 4], [29, -6, 3]]) {
      const y = level + floors * pitch;
      panel(g, flat, [2.76, .583, 1.27], [x, y + .3, z], trim.material);
      panel(g, flat, [2.59, .063, 1.129], [x, y + .611, z], shadow.material);
      for (let j = -4; j <= 4; j++) trim.strut(flat(x + j * .274, y + .65, z - .566), flat(x + j * .274, y + .65, z + .566), .064);
    }

    // The small green field and red running lanes are visible from the
    // south. Model the curved ends separately from the rectangular pitch.
    const field = localFace(-1.84, 39.28, -.113);
    const oval = (radius: number): Plan => {
      const path: Plan = [];
      for (const sign of [1, -1]) for (let j = 0; j <= 16; j++) {
        const a = Math.PI * (j / 16 - .5);
        const [x, , z] = field(sign * (12.43 + radius * Math.cos(a)), 0, sign * radius * Math.sin(a));
        path.push([x, z]);
      }
      return path;
    };
    const apron: Plan = [[-33.7, 11.3], [-31.14, 29.81], [19.74, 26.98], [23.51, 4.98], [1.83, 3.81], [-17.35, 9.54]];
    g.extrude({ points: apron }, -.421, .471, pavement);
    g.extrude({ points: [[-32.82, -6.2], [-32.49, 13.14], [-1.42, 5.63], [-2.98, -7.69]] },
      -.412, .445, pavement);
    g.extrude({ points: oval(14.94) }, -.424, .493, track);
    g.extrude({ points: oval(11.48) }, .024, .066, turf);
    for (const radius of [11.62, 12.641, 13.682, 14.727]) {
      const lane = (r: number): Vec3[] => oval(r).map(([x, z]) => [x, .075, z]);
      const inner = lane(radius - .04), outer = lane(radius + .04);
      inner.forEach((a, i) => {
        const j = (i + 1) % inner.length;
        snow.quad(a, inner[j], outer[j], outer[i]);
      });
    }
    const line = (u: number, d: number, s: number, t: number) =>
      snow.strut(field(u, .095, d), field(s, .095, t), .097, 4, .016);
    line(0, -9.84, 0, 9.84);
    for (let j = 0; j < 20; j++) {
      const a = Math.PI * j / 10, b = a + Math.PI / 10;
      line(2.81 * Math.cos(a), 2.81 * Math.sin(a), 2.81 * Math.cos(b), 2.81 * Math.sin(b));
    }
    for (const sign of [-1, 1]) {
      const end = sign * 17.66, box = sign * 12.67;
      line(end, -9.84, end, 9.84);
      line(-17.66, sign * 9.84, 17.66, sign * 9.84);
      line(box, -4.73, box, 4.73);
      for (const side of [-1, 1]) {
        line(box, side * 4.73, end, side * 4.73);
        const d = side * 1.48;
        snow.chain([field(end, .089, d), field(end, 2.021, d), field(end + sign * .683, 2.021, d),
          field(end + sign * 1.061, .088, d), field(end, .088, d)], .082);
      }
      snow.strut(field(end, 2.021, -1.48), field(end, 2.021, 1.48), .096);
    }
    for (const m of [wine, snow, shadow, trim, glass, light]) m.flush();
    return group();
  },
};
