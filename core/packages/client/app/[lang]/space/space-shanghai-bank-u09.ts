import type { Mesh } from 'three';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, length, localFace, panel, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// East of Lane 125, across Huoshan Road from the park. The west wall
// borders the school approach. The mansard-roofed JDC is across that lane.
// Shanghai housing bureau, entry 4F027:
// https://fgj.sh.gov.cn/yxlsjz1/20200414/b9946bf8508e4b9689671fcd4146bb86.html
// The municipal plaque and photos looking into and across the lane identify
// the 127–137 row by three storeys, a round-arched veranda and a hipped roof.
// https://ameblo.jp/longlai/entry-12864131324.html
// Six bays, wall heights, rear openings and evening occupancy are inferred.
// The survey supplies a rectangular lot but no measured height.
const way = 496407716;
const hands = [-1, 1] as const;
const grade = .278, rise = 3.721, eave = grade + 3 * rise;
const segments = 14;

export const bankU09: ShanghaiSite = {
  key: 'bankU09', ways: [way],
  build(lots, material) {
    // Orient the long wall toward Huoshan Road, independent of ring order.
    const points = lots.get('way/' + way)!.points;
    const south = points.reduce((a, b) => a[1] > b[1] ? a : b);
    const east = points.reduce((a, b) => a[0] > b[0] ? a : b);
    const north = points.reduce((a, b) => a[1] < b[1] ? a : b);
    const west = points.reduce((a, b) => a[0] < b[0] ? a : b);
    const center = between(between(south, east, .5), between(north, west, .5), .5);
    const angle = Math.atan2(east[1] - south[1], east[0] - south[0]);
    const half = (length(south, east) + length(north, west)) / 4;
    const depth = (length(south, west) + length(north, east)) / 4;
    const { g, finish, group } = block('Huoshan Road east arcade', center, lots, material);
    g.group.position.y = -1;
    const grey = new Members(g, exteriorFinish(finish('Fired blue brick', 0x827970, .018, .83, .038), 'brick'));
    const red = new Members(g, exteriorFinish(finish('Red voussoirs', 0x9f4c37, .028, .81, .073), 'brick'));
    const roof = new Members(g, exteriorFinish(finish('Clay hips', 0x9a4b33, .026, .72, .034), 'tile'));
    const lime = new Members(g, exteriorFinish(finish('Lime render', 0xdbcbb5, .013, .73, .096), 'dash'));
    const wood = new Members(g, finish('Oxide casements', 0x572b24, .09, .56, .035));
    const iron = new Members(g, finish('Dark iron', 0x2b3032, .35, .48, .018));
    const glass = new Members(g, heritageFinish(finish('Blue panes', 0x42616b, .22, .26, .037), 'window'));
    const room = new Members(g, heritageFinish(finish('Gold drapes', 0x897564, .14, .36, .69), 'window'));
    const lamp = new Members(g, finish('Entry lights', 0xffd698, .061, .44, 1.043));
    const xWall = half - .412, rear = -depth + .471, front = depth - 1.118;
    const recess = front - 1.487, inner = front - .397;
    const pitch = (xWall - .263) / 3;
    const zMid = (rear + front) / 2;
    const radius = 1.154, rim = 1.384;
    const box = (m: Members, w: number, h: number, d: number, x: number, y: number, z: number) =>
      g.box([w, h, d], [x, y, z], m.material);
    const flush = (m: Members, face: Face, a: number, b: number, lo: number, hi: number, d: number) =>
      m.quad(face(b, lo, d), face(b, hi, d), face(a, hi, d), face(a, lo, d));
    const entry = localFace(0, front, 0), back = localFace(0, rear, Math.PI);
    const shade = (n: number) => (131 * n + 37 * n * n + 17) % 101 < 21 ? room : glass;

    // Deep continuous gallery, with side returns against the party walls.
    box(lime, 2 * xWall + .115, .406, front - rear + .207, 0, .078, zMid);
    box(grey, 2 * xWall, eave - .186, recess - rear, 0, (eave + .166) / 2, (rear + recess) / 2);
    for (const s of hands) {
      box(grey, .419, eave - .217, front - recess + .129,
        s * (xWall - .217), (eave + .15) / 2, (recess + front) / 2 - .061);
    }
    for (let k = 1; k <= 3; k++) {
      const y = grade + k * rise;
      box(red, 2 * xWall + .127, .196, front - rear + .169, 0, y - .092, zMid);
      box(k === 3 ? lime : grey, 2 * xWall + .306, .084, front - rear + .344, 0, y + .021, zMid);
      box(red, 2 * xWall + .214, .086, front - rear + .26, 0, y - .224, zMid);
    }

    // The frame returns into the masonry on all four sides. UVs stay local
    // to a single pane so that the curtains follow each individual opening.
    function joinery(f: Face, x: number, lo: number, hi: number, w: number, d: number,
      count: number, light: Members, base = -.028) {
      const a = x - w / 2, b = x + w / 2;
      const corners = (r: number, dist: number) => [
        f(a - r, lo - r, dist), f(b + r, lo - r, dist),
        f(b + r, hi + r, dist), f(a - r, hi + r, dist),
      ];
      const wall = corners(.089, base), edge = corners(0, d);
      for (let j = 0; j < 4; j++) {
        const k = (j + 1) % 4;
        wood.quad(wall[j], wall[k], edge[k], edge[j]);
      }
      const step = (w + .054) / count;
      for (let i = 0; i < count; i++) {
        const l = a + step * i, r = l + step - .054;
        flush(light, f, l, r, lo, hi, d);
        if (i) flush(wood, f, l - .054, l, lo, hi, d);
      }
      if (hi - lo < .72) return;
      const transom = hi - .397;
      panel(g, f, [w + .081, .065, .083], [x, transom, d + .014], wood.material);
    }

    function arch(x: number, spring: number, top: number, isGround: boolean) {
      const z = front + .094, height = isGround ? .516 : radius;
      const point = (i: number, w: number, h: number, distance: number): Vec3 => {
        const a = i * Math.PI / segments;
        return [x + Math.cos(a) * w, spring + Math.sin(a) * h, distance];
      };
      const arc = (i: number, d: number) => point(i, radius, height, d);
      const band = (i: number, d: number) => point(i, rim, height + rim - radius, d);
      const cap = (i: number, d: number): Vec3 => [band(i, d)[0], top, d];

      const mould = (k: number) => point(k, rim + .036, height + rim - radius + .036, front - .017);
      const key = segments / 2;
      for (let i = 0; i < segments; i++) {
        const j = i + 1, keystone = i === key - 1 || i === key;
        const stone = keystone ? lime : i % 4 === 0 ? grey : red;
        const face = keystone ? z + .032 : z;
        stone.quad(arc(i, face), band(i, face), band(j, face), arc(j, face));
        stone.quad(arc(i, face), arc(j, face), arc(j, inner), arc(i, inner));
        // The sloped outer arris meets the brick behind each voussoir.
        stone.quad(mould(i), mould(j), band(j, face), band(i, face));
        grey.quad(band(i, front), cap(i, front), cap(j, front), band(j, front));
        grey.quad(arc(i, inner), arc(j, inner), cap(j, inner), cap(i, inner));
      }
      for (const i of [key - 1, key + 1]) {
        const a = i < key ? z : z + .032, b = i < key ? z + .032 : z;
        lime.quad(arc(i, a), band(i, a), band(i, b), arc(i, b));
      }
    }

    // Fanlights at the third-floor gallery line. The middle gallery remains
    // open, with the glazed doors further back and a low iron balustrade.
    function fanlight(x: number, spring: number, tone: Members) {
      const z = front - .115, r = radius + .027;
      const centre: Vec3 = [x, spring - .015, z];
      const point = (i: number, d: number): Vec3 =>
        [x + r * Math.cos(i * Math.PI / segments), spring + r * Math.sin(i * Math.PI / segments), d];
      for (let j = 0; j < segments; j++) {
        const a = point(j, z), b = point(j + 1, z);
        tone.triangle(centre, a, b, .5, 0,
          .5 + (a[0] - x) / (2 * r), (a[1] - spring) / r,
          .5 + (b[0] - x) / (2 * r), (b[1] - spring) / r);
      }
      for (let j = 2; j < segments; j += 2) {
        const theta = j * Math.PI / segments;
        const p = (r: number, h: number): Vec3 => [
          x + r * Math.cos(theta) - h * Math.sin(theta),
          spring + r * Math.sin(theta) + h * Math.cos(theta), z + .017,
        ];
        wood.quad(p(.104, -.021), p(r, -.021), p(r, .021), p(.104, .021));
      }
      g.beam([x, spring, z - .014], [x, spring, z + .067], .285, wood.material, .285, true);
      box(wood, 2 * radius + .094, .105, .142, x, spring - .024, z + .021);
    }

    for (let floor = 0; floor < 3; floor++) {
      const lo = grade + rise * floor, top = lo + rise - .192;
      const spring = lo + (floor ? 2.113 : 2.593);
      for (let j = 0; j <= 6; j++) {
        const x = (j - 3) * pitch;
        const wide = pitch - 2 * radius, neck = pitch - 2 * rim;
        box(grey, wide, spring - lo + .071, front - inner, x, (lo + spring) / 2 - .0355, (front + inner) / 2);
        box(grey, neck, top - spring + .031, front - inner, x, (spring + top) / 2 + .0155, (front + inner) / 2);
        box(red, wide + .112, .127, .531, x, spring - .062, front - .154);
        box(lime, wide + .157, .067, .565, x, spring - .148, front - .153);
        box(red, wide + .062, .176, .511, x, lo + .184, front - .184);
        if (floor === 2) {
          for (const s of hands) {
            box(red, .143, .189, .188, x + s * .135, top - .139, front + .042);
          }
          box(lime, .584, .074, .249, x, top - .043, front + .028);
        }
        if (!floor) {
          box(red, wide - .06, 2.319, .119, x, lo + 1.379, front - .011);
        } else {
          g.beam([x, lo + .208, front + .023], [x, spring - .137, front + .023],
            .292, (j % 2 ? lime : red).material, .292, true);
          box(red, .412, .132, .295, x, spring - .224, front + .062);
          box(lime, .397, .117, .314, x, lo + .313, front + .064);
        }
      }

      for (let j = 0; j < 6; j++) {
        const x = (j - 2.5) * pitch;
        arch(x, spring, top, floor === 0);
        const roomFace = localFace(x, recess, 0), tint = shade(5 + floor * 47 + j * 3);
        if (floor === 2) {
          const sill = lo + .704;
          box(lime, 2 * radius + .091, .712, .29, x, lo + .36, front - .206);
          box(red, 2 * radius + .138, .103, .474, x, sill + .021, front - .144);
          joinery(entry, x, sill + .083, spring - .048, 2 * radius - .106, -.119, 4, tint, -.246);
          fanlight(x, spring, tint);
        } else if (floor === 1) {
          joinery(roomFace, 0, lo + .222, lo + 2.621, 1.904, .071, 3, tint);
          box(lime, 2 * radius + .082, .281, .218, x, lo + .184, front - .144);
          for (const h of [.364, .912, 1.058]) {
            box(iron, 2 * radius + .069, .05, .069, x, lo + h, front - .139);
          }
          for (let i = 1; i <= 11; i++) {
            const u = x + (i - 6) * .189;
            iron.strut([u, lo + .308, front - .14], [u, lo + 1.063, front - .14], .033);
          }
        } else if (j % 2 === 0) {
          box(wood, 1.762, 2.736, .163, x, lo + 1.346, recess + .043);
          // Recessed entrance with a shaded lamp above the timber lintel.
          box(iron, .434, .134, .318, x, lo + 2.925, recess + .128);
          box(lamp, .317, .087, .162, x, lo + 2.829, recess + .168);
          box(wood, 1.981, .128, .153, x, lo + 2.724, recess + .085);
          joinery(roomFace, 0, lo + 2.087, lo + 2.574, 1.516, .203, 3, room, .087);
          for (const s of hands) {
            const u = x + s * .416;
            box(iron, .691, .658, .105, u, lo + .494, recess + .138);
            box(wood, .586, .551, .079, u, lo + .494, recess + .194);
            joinery(roomFace, s * .422, lo + .972, lo + 1.872, .55, .207, 2, glass, .084);
            box(lime, .048, .307, .138, x + s * .073, lo + .957, recess + .159);
          }
          box(iron, .036, 2.013, .079, x, lo + .99, recess + .148);
          for (const s of hands) {
            box(red, .183, 2.855, .173, x + s * .994, lo + 1.419, recess + .053);
            box(lime, .282, .355, .254, x + s * .994, lo + .166, recess + .078);
          }
          box(lime, pitch - .566, .329, .622, x, .108, front + .245);
          box(grey, pitch - .402, .196, .452, x, .031, front + .738);
        } else {
          joinery(roomFace, 0, lo + .697, lo + 2.596, 1.959, .077, 3, tint);
          box(grey, 2 * radius + .053, .588, .314, x, lo + .324, front - .16);
          box(lime, 2 * radius + .107, .089, .392, x, lo + .645, front - .145);
          for (let i = -4; i <= 4; i++) {
            const u = x + i * .244;
            iron.strut([u, lo + .676, front - .139], [u, lo + 1.139, front - .139], .037);
          }
          box(iron, 2 * radius + .053, .072, .077, x, lo + 1.131, front - .143);
        }
      }
    }

    // Red string courses and the white plinth turn down the school lane.
    for (const s of hands) {
      const side = localFace(s * xWall, zMid, -s * Math.PI / 2);
      const sideLength = front - rear;
      panel(g, side, [sideLength - .043, .607, .089], [0, .519, .016], lime.material);
      for (let k = 0; k < 3; k++) {
        const y = grade + k * rise;
        for (const h of [.754, 2.807]) {
          panel(g, side, [sideLength - .102, .122, .071], [0, y + h, .022], red.material);
        }
        for (const [i, at] of [-4.674, -.91, 3.384].entries()) {
          const x = at * s, w = i === 1 ? 1.414 : 1.076;
          joinery(side, x, y + .881, y + 2.625, w, .065, 2, shade(374 + 59 * i + 23 * k + 41 * s));
          panel(g, side, [w + .34, .13, .219], [x, y + .791, .074], lime.material);
          panel(g, side, [w + .41, .166, .142], [x, y + 2.741, .059], red.material);
        }
        for (let j = 0; j < 6; j++) {
          if ((s < 0) !== (j < 3)) continue;
          const x = (j - 2.5) * pitch, lo = y + .846;
          joinery(back, x, lo, y + 2.584, 1.522, .064, 2, shade(921 + 7 * k + 19 * j));
          panel(g, back, [1.843, .158, .207], [x, lo - .104, .074], red.material);
        }
      }
      for (const u of [-2.894, 1.474]) {
        panel(g, side, [.153, eave - .369, .14], [s * u, eave / 2 + .149, .028], iron.material);
      }
      const post = s * (xWall - .417);
      box(iron, .098, eave - .158, .147, post, eave / 2 + .045, front + .085);
      for (const y of [1.098, 4.647, 8.214]) box(red, .182, .075, .191, post, y, front + .085);
      // Small awning light fixed to a projecting arm on the side wall.
      const u = -s * 3.201;
      panel(g, side, [.152, .304, .103], [u, 3.184, .031], iron.material);
      const reach = half - xWall - .207;
      panel(g, side, [.078, .061, reach], [u, 3.246, reach / 2 + .045], iron.material);
      panel(g, side, [.241, .094, .191], [u, 3.211, reach], iron.material);
      panel(g, side, [.188, .085, .133], [u, 3.142, reach + .004], lamp.material);
    }

    // A low stepped parapet on the street side, with three recessed panels.
    box(grey, 17.274, .55, .453, 0, eave + .251, front - .203);
    box(lime, 17.432, .106, .517, 0, eave + .542, front - .197);
    for (let i = -1; i <= 1; i++) {
      const x = 2 * pitch * i;
      box(lime, 3.386, .855, .327, x, eave + .464, front - .059);
      box(grey, 2.961, .482, .117, x, eave + .504, front + .137);
      box(lime, 3.064, .082, .186, x, eave + .779, front + .161);
      box(red, 2.725, .118, .107, x, eave + .331, front + .169);
      box(red, 3.574, .098, .421, x, eave + .918, front - .038);
      for (const s of hands) box(lime, .181, .508, .243, x + s * 1.368, eave + .494, front + .128);
    }

    // All four pitches meet at real hips. Keep the ridge and drip line
    // behind the street wall, leaving the end walls free of gables.
    const span = half - .177, ridge = 3.961;
    const northEdge = rear - .277, southEdge = front - .25;
    const baseY = eave + .053, crest = eave + 2.797;
    const high = (s: number): Vec3 => [s * ridge, crest, zMid];
    const corner = (s: number, z: number): Vec3 => [s * span, baseY, z];
    box(wood, span * 2, .069, southEdge - northEdge, 0, baseY - .031, (northEdge + southEdge) / 2);
    roof.quad(corner(-1, southEdge), corner(1, southEdge), high(1), high(-1));
    roof.quad(corner(1, northEdge), corner(-1, northEdge), high(-1), high(1));
    for (const s of hands) {
      const a = corner(s, northEdge), b = corner(s, southEdge);
      roof.triangle(s > 0 ? b : a, s > 0 ? a : b, high(s));
      for (const p of [a, b]) g.beam(p, high(s), .143, roof.material, .143, true);
    }
    g.beam(high(-1), high(1), .204, roof.material, .204, true);
    for (let i = -7; i <= 7; i++) {
      const x = i * ridge / 7;
      g.beam([x - .041, crest, zMid], [x + .041, crest, zMid], .226, roof.material, .226, true);
    }
    for (const batch of [grey, red, roof, lime, wood, iron, glass, room, lamp]) batch.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(-angle);
    return result;
  },
};
