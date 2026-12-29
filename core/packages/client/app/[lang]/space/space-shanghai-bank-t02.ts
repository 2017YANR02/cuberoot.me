import { ShapeGeometry } from 'three';
import { block, front, length, offsetPoint, panel, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yunfang, Lane 20 Baoding Road. Second from the west, nearest Huimin Rd.
// https://www.openstreetmap.org/way/1352904842  footprint only
// https://m.fang.com/xiaoqu/sh/1210526444.html  four blocks, 18 floors
// https://www.fang.com/xiaoqu/sh-1210526444/  courtyard and south elevations
// https://sh.5i5j.com/leased/825820069.html  newer paint, screens and drying racks
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439105  roof
// The 2.8 m pitch, opening sizes, rooftop plant, entry and lit rooms are
// estimates. This is the apricot block with pale enclosed balconies.
const way = 1352904842;
const floors = 18, pitch = 2.8, roof = floors * pitch;
type Opening = [centre: number, width: number, panes: number, balcony?: boolean];

export const bankT02: ShanghaiSite = {
  key: 'bankT02',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yunfang Huimin bend', [1001, -378], lots, material);
    const plan = outline(way);
    const next = (i: number) => plan[(i + 1) % plan.length];
    const side = (i: number) => front(next(i), plan[i]);
    const span = (i: number) => length(plan[i], next(i));
    if (plan.length !== 26 || Math.abs(span(9) - 8.601) > .01 || Math.abs(span(25) - 19.801) > .01) {
      throw new Error('Review the stepped bays of Yunfang at Huimin Road');
    }

    const tile = exteriorFinish(finish('apricot stucco', 0xdac49f, .035, .835, .034), 'dash');
    const ivory = finish('sunroom panels', 0xe3e1d1, .045, .772, .039);
    const ochre = exteriorFinish(finish('buff screens', 0xcdb87d, .12, .67, .025), 'louvre');
    const metal = finish('pale aluminium', 0xbabebb, .39, .47, .026);
    const deep = finish('lintel shadows', 0x46484a, .045, .7, .017);
    const blue = curtain(finish('sliding glass', 0x374854, .31, .285, .012), 'apartment');
    const sky = curtain(finish('open blinds', 0x778c96, .31, .314, .025), 'apartment');
    const lamp = curtain(finish('warm kitchens', 0xb8986b, .15, .445, 1.135), 'apartment');
    const white = curtain(finish('cool rooms', 0x9ab1b8, .155, .421, .729), 'apartment');
    type Finish = typeof tile;
    const batches = new Map<Finish, Members>();
    function surface(m: Finish) {
      let members = batches.get(m);
      if (!members) {
        members = new Members(g, m);
        batches.set(m, members);
      }
      return members;
    }
    function face(f: Face, a: number, b: number, y: number, top: number, d: number, m: Finish) {
      surface(m).quad(f(a, y, d), f(b, y, d), f(b, top, d), f(a, top, d));
    }
    function shelf(f: Face, a: number, b: number, y: number, inner: number, outer: number, m: Finish) {
      surface(m).quad(f(a, y, inner), f(a, y, outer), f(b, y, outer), f(b, y, inner));
    }
    function sides(f: Face, a: number, b: number, y: number, top: number, d: number, m: Finish, start = 0) {
      surface(m).quad(f(a, y, start), f(a, y, d), f(a, top, d), f(a, top, start));
      surface(m).quad(f(b, y, d), f(b, y, start), f(b, top, start), f(b, top, d));
    }
    const box = (f: Face, x: number, y: number, d: number, w: number, h: number, depth: number, m: Finish) =>
      panel(g, f, [w, h, depth], [x, y, d], m);

    function panes(f: Face, a: number, b: number, sill: number, head: number, depth: number,
      count: number, storey: number, room: number) {
      const step = (b - a) / count;
      for (let i = 0; i < count; i++) {
        const x = a + step * i, central = count >= 4 && i === count / 2;
        const jamb = count === 1 ? 0 : central ? .165 : .082;
        const half = count >= 4 && i >= count / 2 ? 1 : 0;
        const seed = Math.sin(1.738 * storey + 9.273 * room + half * 3.356) * 10275.83;
        const t = seed - Math.floor(seed);
        const plain = (room + i * 3 + storey * 7) % 11 < 4 ? sky : blue;
        const m = t < .146 ? lamp : t < .25 ? white : plain;
        if (jamb) face(f, x, x + jamb, sill, head, depth, central ? ivory : metal);
        // A contiguous UV cell per pane keeps reflections and the room
        // shader upright, with apartments on the same floor sharing a V.
        const u = room * 5 + i;
        surface(m).quad(f(x + step, sill, depth), f(x + step, head, depth),
          f(x + jamb, head, depth), f(x + jamb, sill, depth), u + 1, storey, u, storey + 1);
      }
    }

    // The solid masonry ends at each window. Recess the short casements
    // and build the enclosed balconies out to their white sill bands.
    function elevation(edge: number, slots: Opening[]) {
      const f = side(edge), limit = span(edge) / 2;
      let left = -limit;
      for (const [j, [x, width, count, balcony]] of slots.entries()) {
        const a = x - width / 2, b = x + width / 2;
        if (a <= left || b >= limit) throw new Error('Check Yunfang windows on face ' + edge);
        face(f, left, a, -.423, roof, 0, tile);
        left = b;
        const room = 11 * edge + j;
        const wall = balcony ? .318 : 0, glass = balcony ? .121 : -.178;
        for (let row = 0; row < floors; row++) {
          const y = row * pitch, low = row ? y : -.423, top = y + pitch;
          const sill = y + (balcony ? .945 : count === 1 ? 1.104 : .91);
          const head = top - (balcony ? .177 : count === 1 ? .365 : .352);
          if (balcony) {
            // A shallow alternating band of render and exposed slab. The
            // undercut runs back to the previous frame, not to a back wall.
            face(f, a, b, low, sill, wall, row === 0 ? tile : ivory);
            sides(f, a, b, low, sill, wall, ivory);
            shelf(f, a, b, low, wall, row ? glass : 0, deep);
            sides(f, a, b, sill, top, glass, metal);
            face(f, a, b, head, top, glass, deep);
            if (row === floors - 1) shelf(f, a, b, top, 0, glass, ivory);
          } else {
            face(f, a, b, low, sill, 0, tile);
            sides(f, a, b, sill, head, glass, deep);
            shelf(f, a, b, head, 0, glass, deep);
            face(f, a, b, head, top, 0, tile);
          }
          shelf(f, a, b, sill, glass, wall, metal);
          panes(f, a, b, sill, head, glass, count, row, room);
        }
        if (balcony) {
          box(f, x, roof - .042, .177, width + .174, .206, .544, ivory);
          if (count === 4) {
            // Terminate the pier inside the cap, short of the roof surface.
            const cap = roof - .08;
            box(f, x + .087, (cap - .392) / 2, .229, .153, cap + .392, .284, tile);
          }
        }
      }
      face(f, left, limit, -.423, roof, 0, tile);
    }

    // From the Baoding side, follow all 26 survey turns, including the
    // two short returns of the south wing and the long northern access side.
    const bays = new Map<number, Opening[]>([
      [0, [[-.55, 1.348, 2]]],
      [2, [[.43, 1.116, 1]]],
      [3, [[-2.082, 2.57, 2, true], [1.248, 1.912, 2]]],
      [6, [[-.929, 4.827, 4, true], [2.503, .864, 1]]],
      [9, [[-1.164, 5.595, 4, true], [2.913, 1.109, 2]]],
      [10, [[-.56, .739, 1]]],
      [11, [[-1.841, 1.044, 1], [1.202, 4.473, 4, true]]],
      [13, [[.147, 5.427, 4, true]]],
      [15, [[-.343, 1.214, 2]]],
      [16, [[.396, .564, 1]]],
      [17, [[-2.261, 1.477, 2], [1.428, 2.965, 2, true]]],
      [20, [[-.991, 3.873, 3, true], [2.058, 1.028, 1]]],
      [23, [[-2.015, 1.716, 2], [1.703, 1.854, 2]]],
      [24, [[.871, 1.143, 1]]],
      [25, [[-7.839, 1.44, 2], [-1.541, 1.152, 1], [1.905, 1.574, 2],
        [5.172, 1.408, 2], [8.31, 1.087, 1]]],
    ]);
    for (let i = 0; i < plan.length; i++) elevation(i, bays.get(i) ?? []);

    // Vertical utility lines in the narrow gaps beside the outer windows.
    for (const [edge, x] of [[3, -.522], [6, 1.807], [9, 2.056], [9, 3.838],
      [11, -.998], [13, -2.98], [15, .865], [23, .082], [25, 6.707]]) {
      const f = side(edge);
      surface(metal).strut(f(x, -.392, .037), f(x, roof + .603, .037), .114);
    }

    // Paired condenser covers flank the broad glass strips. Split the
    // plain aluminium panels into slats. Ochre uses the louvre finish.
    function covers(f: Face, x: number, level: number, d: number, grille: Finish) {
      const a = x - .941, b = x + .941, y = level * pitch + .154, h = .676, out = d + .395;
      sides(f, a, b, y, y + h, out, grille, d);
      shelf(f, a, b, y, out, d, deep);
      shelf(f, a, b, y + h, d, out, grille);
      face(f, x - .047, x + .047, y, y + h, out, deep);
      for (const [u, v] of [[a, x - .047], [x + .047, b]]) {
        const bands = grille === ochre ? 1 : 5;
        for (let i = 0; i < bands; i++) {
          face(f, u, v, y + i * h / bands, y + (i + 1) * h / bands, out, i % 2 ? deep : grille);
        }
      }
    }
    const south = side(9), second = side(11), third = side(13), gate = side(25);
    for (let i = 1; i < floors; i++) {
      if (i % 6 !== 3) covers(south, i % 2 ? -2.896 : .503, i, .318, metal);
      if (i % 4 !== 1) covers(second, -2.27, i, 0, ochre);
      if (i % 5 < 2) covers(third, -1.461, i, .318, metal);
      if (i % 3 === 0) covers(side(6), -.52, i, .318, metal);
    }

    // The neighbourhood photographs show several extended laundry poles
    // fixed just below the upper edge of a glazed balcony.
    const rack = surface(metal);
    for (const [f, x, row] of [
      [south, -1.85, 2], [south, -.64, 7], [south, -2.055, 11], [south, -.955, 16],
      [second, 1.245, 4], [second, 1.477, 10], [third, -.004, 2], [third, -.57, 13],
    ] as const) {
      const y = row * pitch + 2.56;
      for (const a of [x - 1.096, x + 1.096]) {
        rack.strut(f(a, y, .095), f(a, y, 1.289), .047);
        rack.strut(f(a, y - .45, .097), f(a, y, .77), .042);
      }
      rack.strut(f(x - 1.207, y, 1.238), f(x + 1.207, y, 1.238), .051);
      surface(row % 2 ? tile : ivory).quad(f(x - .906, y, 1.239), f(x - .884, y - .893, 1.344),
        f(x - .14, y - .854, 1.339), f(x - .22, y, 1.239));
    }

    // North courtyard entrance in the wide interval between the two
    // service windows. All three steps run below grade at their foot.
    const entry = -4.817;
    box(gate, entry, 1.35, .067, 3.51, 2.565, .223, deep);
    for (const hand of [-1, 1]) {
      box(gate, entry + hand * .61, 1.332, .195, 1.137, 1.837, .103, blue);
      box(gate, entry + hand * .118, 1.266, .271, .045, .516, .081, metal);
    }
    box(gate, entry, 2.394, .186, 2.522, .217, .126, white);
    box(gate, entry, 2.666, 1.032, 3.792, .172, 2.348, ivory);
    box(gate, entry, 2.775, 1.073, 3.904, .084, 2.433, tile);
    for (let i = 0; i < 3; i++) {
      const top = .137 * (3 - i), foot = -.416 - i * .006;
      box(gate, entry, (foot + top) / 2, 1.079 + i * .165, 3.746 + i * .084, top - foot, 2.217 + i * .311, tile);
    }

    // The roof follows the pinwheel footprint, even along the short
    // east and west returns. Only the central stair and lift rise above it.
    g.add(new ShapeGeometry(shanghaiShape({ points: plan })).rotateX(-Math.PI / 2), deep, [0, roof, 0]);
    const bottom: Plan = plan.map(([x, z]) => [x, -z]);
    g.add(new ShapeGeometry(shanghaiShape({ points: bottom })).rotateX(Math.PI / 2), deep, [0, -.423, 0]);
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    const rim = (d: number) => plan.map((_, i) => offsetPoint(loop, i + 1, d));
    g.extrude({ points: rim(.053), holes: [rim(-.223)] }, roof - .073, .712, tile);
    g.extrude({ points: rim(.108), holes: [rim(-.275)] }, roof + .577, .157, ivory);
    g.box([3.851, 2.685, 6.526], [-1.265, roof + 1.293, -2.167], ivory);
    g.box([4.147, .236, 6.832], [-1.265, roof + 2.704, -2.167], metal);
    for (let j = 0; j < 5; j++) {
      g.box([2.521, .135, .142], [-1.265, roof + .744 + j * .262, 1.119], deep);
    }
    for (const members of batches.values()) members.flush();
    return group();
  },
};
