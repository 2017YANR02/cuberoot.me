import { IcosahedronGeometry, type Material } from 'three';
import { between, block, counterclockwise, front, offsetPoint, panel, planPoint, ribbon, sides, wall,
  type Face, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// Pingjiaqiao Road at West Gaoqing Road. No tenant or building name on the way.
// https://www.openstreetmap.org/way/862246954
// The return at the SW end, white margins and two-tone roof follow the aerial.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107180/219525
// The park photograph shows wood boarding, dark eaves and green-grey glazing.
// https://sghexport.shobserver.com/html/baijiahao/2024/12/08/1475197.html
// Heights, elevations outside the photo, glazing, roof fittings and lighting are estimates.
const way = 862246954;
export const bankF10: ShanghaiSite = {
  key: 'bankF10', ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Qiantan Central Park southeast corner', [-2518, 11363], lots, material);
    const shell = exteriorFinish(finish('Ivory folded fascia', 0xe9e7df, .19, .43, .075), 'aluminium');
    const zinc = exteriorFinish(finish('Weathered zinc', 0x878984, .45, .49, .026), 'aluminium');
    const frame = finish('Blackened bronze', 0x303938, .46, .37, .018);
    const wood = exteriorFinish(finish('Oiled vertical boards', 0x714a36, .02, .71, .084), 'timber');
    const copper = finish('Oxidised roof pans', 0x9c7359, .35, .51, .018);
    const paving = exteriorFinish(finish('Bush hammered stone', 0xb0ada4, .05, .79, .026), 'promenade');
    const glazing = architecturalGlass(finish('Garden glass', 0x809d97, .17, .21, .012));
    const lamp = finish('Recessed amber diffusers', 0xffdda8, .04, .39, 1.21);
    const foliage = bedding(finish('Clipped shrubs', 0x49613c, .03, .92, .024));

    const plan = counterclockwise(outline(way));
    const wrap = [plan[plan.length - 1], ...plan, plan[0]];
    const inset = (distance: number) => plan.map((_, i) => offsetPoint(wrap, i + 1, distance));
    const plate = (points: Plan, base: number, top: number, m: Material) => g.extrude({ points }, base, top - base, m);
    const edge = (points: Plan, h: number | number[]): Vec3[] =>
      [...points, points[0]].map(([x, z], i) => [x, typeof h === 'number' ? h : h[i % points.length], z]);
    const bar = (f: Face, m: Material, u: number, y: number, z: number, w: number, h: number, depth: number) =>
      panel(g, f, [w, h, depth], [u, y, z], m);

    // Keep the tiny chamfer at the southern tip. A deep constant offset would
    // cross itself here, so the metal capping has its own tapered returns.
    const skin = inset(.86);
    const lip: Plan = [[-15.6, 14.2], [-4.28, 4.76], [8.79, -29.75], [21.71, -26.47],
      [6.02, 11.06], [-6.88, 24.37], [-17.27, 26.82], [-18.63, 26.08]];
    const core: Plan = [[-14.87, 14.85], [-3.68, 4.93], [9.16, -29.13], [21.9, -26.02],
      [6.86, 12.04], [-6.52, 25.66], [-18.56, 28.4], [-18.91, 28.2]];
    const crest = [6.02, 6.38, 6.92, 7.24, 6.65, 6.27, 5.97, 5.96];
    const sill = .22, ceiling = 4.64, roof = 5.72;
    plate(inset(-2.65), -.46, .11, paving);
    plate(inset(-.36), .11, sill, zinc);
    plate(core, sill, ceiling, frame);
    plate(plan, ceiling, ceiling + .24, wood);
    wall(g, plan, ceiling + .24, 5.03, frame);
    ribbon(g, edge(plan, 5.03), edge(lip, crest), shell);
    ribbon(g, edge(lip, crest), edge(lip, roof), zinc);
    plate(lip, roof - .18, roof, paving);

    // A broad folded band wraps a shallow roof tray. The west half is pale
    // zinc, with weathered russet standing seams on the long eastern half.
    const ridge = (i: number, j: number, t: number) => between(lip[i], lip[j], t);
    const roofBay = (u: number, v: number, m: Material) =>
      plate([ridge(2, 3, u), ridge(2, 3, v), ridge(1, 4, v), ridge(1, 4, u)], roof, roof + .055, m);
    roofBay(.02, .465, zinc);
    roofBay(.465, .98, copper);
    const cap = (p: Point, q: Point, y: number, thickness: number, m: Material) =>
      g.beam([p[0], y, p[1]], [q[0], y, q[1]], thickness, m);
    for (let j = 0; j <= 26; j++) {
      const t = .02 + j * .96 / 26;
      cap(ridge(2, 3, t), ridge(1, 4, t), roof + .082, .06, t < .466 ? zinc : copper);
    }
    for (let j = 0; j <= 6; j++) {
      const cross = (t: number) => between(ridge(2, 3, t), ridge(1, 4, t), j / 6);
      cap(cross(.02), cross(.98), roof + .064, .035, frame);
    }
    // The low south roof has a trapezoidal opening on a splayed curb.
    const hatch: Plan = [[-15.4, 17.4], [-7.7, 12.9], [-3.8, 17.2], [-10.6, 23.6], [-16.38, 22.64]];
    const reveal = hatch.map(p => between(p, [-10.8, 18.6], .14));
    wall(g, hatch, roof, roof + .5, shell, reveal);
    plate(reveal, roof + .31, roof + .49, frame);
    plate(reveal, roof + .5, roof + .54, glazing);
    for (const t of [.2, .4, .6, .8]) {
      cap(between(reveal[0], reveal[1], t), between(reveal[3], reveal[2], t), roof + .56, .06, zinc);
    }
    sides(reveal, (a, b) => cap(a, b, roof + .56, .095, zinc));
    sides(lip, (a, b, i) => {
      g.beam([a[0], crest[i], a[1]], [b[0], crest[(i + 1) % lip.length], b[1]], .086, zinc);
      cap(a, b, roof + .061, .112, frame);
    });
    // Keep the small extract grilles down in the pale part of the roof,
    // below the lip seen from the path.
    const service = front(lip[1], lip[2]);
    for (const u of [-15, -11.56]) {
      bar(service, zinc, u, roof + .152, -1.72, 2.92, .16, 1.6);
      bar(service, frame, u, roof + .31, -1.72, 2.71, .21, 1.4);
      for (let i = -7; i <= 7; i++) {
        bar(service, zinc, u + i * .178, roof + .438, -1.72, .097, .061, 1.46);
      }
    }

    const doubleDoor = (f: Face, u: number, width: number) => {
      const back = -.54;
      for (const s of [-1, 1]) {
        bar(f, wood, u + s * width / 2, 2.43, -.24, .115, 4.42, .6);
        bar(f, frame, u + s * .034, 1.57, back, .064, 2.7, .09);
        for (const y of [.27, 2.88]) bar(f, frame, u + s * width / 4, y, back, width / 2, .084, .095);
        bar(f, zinc, u + s * .183, 1.37, back + .14, .043, .9, .048);
        for (const y of [1.02, 1.72]) bar(f, zinc, u + s * .183, y, back + .075, .041, .041, .13);
      }
      bar(f, frame, u, 3.04, -.24, width, .2, .67);
      bar(f, lamp, u, 2.924, -.077, width * .76, .034, .065);
      bar(f, paving, u, .165, 1.15, width + .65, .11, 2.26);
    };

    // Group the bays by façade so the timber screens gather around corners
    // and the tree-facing windows read as contiguous stretches of real glass.
    const runs = ['ttDgg', 'ggggttggggggt', 'tttDgg', 'ttggggtttggggtt', 'tgggggt', 'ttggt', 't', 'ggtttg'];
    sides(skin, (a, b, side, span) => {
      const f = front(a, b), pattern = runs[side], pitch = span / pattern.length;
      for (const y of [.29, 3.25, 4.53]) bar(f, frame, 0, y, 0, span, .136, .19);
      for (let i = 0; i < pattern.length; i++) {
        const kind = pattern[i], u = -span / 2 + (i + .5) * pitch;
        const joint = u - pitch / 2;
        bar(f, frame, joint, 2.43, .012, .118, 4.42, .19);
        if (kind === 't') {
          bar(f, wood, u, 2.43, -.071, pitch - .07, 4.42, .122);
          const slats = Math.ceil(pitch / .245);
          for (let k = 0; k < slats; k++) {
            const t = u + ((k + .5) / slats - .5) * pitch;
            bar(f, wood, t, 2.43, .037, .054, 4.42, .113);
          }
          continue;
        }
        const door = kind === 'D', z = door ? -.54 : -.02;
        const p = planPoint(f, u + pitch / 2, z), q = planPoint(f, joint, z);
        wall(g, [p, q], sill, ceiling, glazing, [p, q], false);
        if (door) doubleDoor(f, u, pitch);
        else {
          bar(f, frame, u, 2.43, .01, .063, 4.42, .136);
          bar(f, frame, u, 1.21, .012, pitch, .074, .14);
          bar(f, zinc, u, .385, .062, pitch, .072, .24);
        }
        // Shallow wall returns, benches, shades and recessed lamps sit
        // behind the glazing. Only some of the rooms are occupied at night.
        const seed = (side * 23 + i * 17) % 11;
        bar(f, seed < 6 ? wood : zinc, u, 2.415, -1.36, pitch, 4.39, .125);
        if (door || seed < 5) {
          bar(f, lamp, u, 4.49, -.86, pitch * .68, .075, .28);
          bar(f, lamp, u, 3.87, -1.28, pitch * .85, .42, .05);
          bar(f, lamp, u + pitch * .34, 1.89, -1.265, .089, 1.75, .062);
        }
        if (!door) {
          bar(f, wood, u, .715, -.925, pitch * .86, .14, .6);
          for (const sign of [-1, 1]) {
            bar(f, frame, u + sign * pitch * .33, .434, -.925, .083, .43, .47);
          }
          if (seed > 6) bar(f, paving, u, 3.98 - seed * .065, -.24, pitch - .12, 1.07 + seed * .13, .061);
        }
      }
    });

    // Two overlaid timber roofs above the north entrance, with exposed
    // rafters, a metal drip and a seam shadow under each folded leading edge.
    const north = front(skin[2], skin[3]);
    for (const [x, w, y, rise, left, right] of [[-2.83, 9.24, 3.56, -.75, -7.04, -.32], [4.25, 5.98, 3.98, .53, 3.18, 6.86]]) {
      const shade = (u: number, v: number) => north(x + u, y + u * rise / w + v * .071, v);
      const strip = (u: number, v: number, h: number): Vec3 => {
        const [a, b, c] = shade(u, v);
        return [a, b + h, c];
      };
      const panelEdge = (z: number, h: number) => [strip(w / 2, z, h), strip(-w / 2, z, h)];
      ribbon(g, panelEdge(2.66, .1), panelEdge(.02, .1), frame);
      ribbon(g, panelEdge(.02, -.065), panelEdge(2.66, -.065), wood);
      ribbon(g, panelEdge(2.66, -.065), panelEdge(2.66, .1), frame);
      for (const z of [.12, 1.92]) g.beam(shade(-w / 2, z), shade(w / 2, z), .19, wood);
      const count = Math.ceil(w / .53);
      for (let j = 0; j <= count; j++) {
        const u = (j / count - .5) * w;
        g.beam(strip(u, .03, -.141), strip(u, 2.57, -.141), .134, wood, .184);
        g.beam(strip(u, .03, .116), strip(u, 2.65, .116), .046, zinc);
      }
      for (const u of [left, right]) {
        const top = shade(u - x, 1.92);
        g.beam(north(u, .11, 1.92), top, .183, frame);
        bar(north, zinc, u, .21, 1.92, .29, .2, .29);
        bar(north, wood, u, top[1] - .21, 1.92, .245, .23, .78);
      }
    }

    // Low planted edges leave a clear approach to the doors on both sides.
    const planter = (side: number, u: number, w: number) => {
      const f = front(skin[side], skin[(side + 1) % skin.length]);
      bar(f, paving, u, .34, 2.04, w, .46, 1.52);
      bar(f, frame, u, .573, 2.04, w - .21, .05, 1.31);
      const count = Math.floor(w / 1.08);
      for (let i = 0; i < count; i++) {
        const t = u + w * ((i + .5) / count - .5);
        const h = .48 + .25 * Math.sin(1.61 * i + side);
        const crown = new IcosahedronGeometry(1, 1).scale(.626, h, .56);
        g.add(crown, foliage, f(t, .55 + h * .59, 2.04 + .086 * Math.sin(4 * i)));
      }
      for (let j = 0; j < 3; j++) bar(f, wood, u, .624, 1.18 - j * .141, w - .1, .094, .128);
      for (let j = 0; j < w - .4; j += 1.2) {
        bar(f, frame, u - w / 2 + j + .31, .523, 1.14, .101, .11, .566);
      }
    };
    planter(0, -4.9, 3.24);
    planter(1, 8.1, 7.3);
    planter(2, -3.92, 5.38);
    for (const u of [-5.76, -3.68]) {
      const crown = new IcosahedronGeometry(1, 1).scale(.84, 1.25, .88);
      g.add(crown, foliage, north(u, 1.45, 2.08));
    }
    planter(3, -12.7, 10.4);
    planter(4, 2.1, 8.6);
    planter(7, 1.7, 4.4);
    return group();
  },
};
