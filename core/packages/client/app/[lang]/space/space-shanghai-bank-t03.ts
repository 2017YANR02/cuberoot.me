import { ShapeGeometry } from 'three';
import { block, front, length, offsetPoint, panel, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { shanghaiShape } from './space-shanghai-geometry';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';

// Yunfang, Lane 20 Baoding Road. Second tower from the Dalian Road end.
// https://www.openstreetmap.org/way/1352904843
// https://www.fang.com/xiaoqu/sh-1210526444/ (street, gate and rear entrance)
// https://image2a.5i5j.com/floor/c135224b2b8642c4a4aed40595e765c2.jpg (renovated balconies)
// https://shanghai.anjuke.com/prop/view/S3058649391259649 (18 storeys)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439105
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214180/439106
// Basic mapping has only a 12 m fallback. Pitch, bay dimensions, rooftop
// room and fittings are estimates. Retain the full asymmetric footprint.
const way = 1352904843;
const cheek = .088;
const floors = 18, pitch = 2.8, roof = floors * pitch, base = -.43;

type Bay = [start: number, end: number, type: 'loggia' | 'flat' | 'slot' | 'entry'];

// Across each original edge, in metres. Three staggered southern rows of
// enclosed balconies. Narrow slots follow the deep, mostly blind returns.
// The common entrance sits in the inside corner of the long northern wall.
const bays: Partial<Record<number, Bay[]>> = {
  0: [[1.06, 2.82, 'flat']],
  2: [[1.02, 2.88, 'flat']],
  3: [[.31, 1.36, 'slot'], [1.79, 4.45, 'loggia'], [4.69, 7.12, 'loggia']],
  4: [[.79, 2.43, 'flat']],
  6: [[.33, 3.31, 'loggia']],
  9: [[.29, 3.48, 'loggia'], [3.73, 6.81, 'loggia'], [7.14, 8.17, 'slot']],
  10: [[4.44, 5.29, 'slot']],
  11: [[.38, 1.54, 'flat'], [1.97, 4.52, 'loggia'], [4.78, 7.22, 'loggia']],
  13: [[.34, 3.04, 'loggia'], [3.31, 6.09, 'loggia']],
  15: [[.74, 2.51, 'flat']],
  16: [[3.89, 4.75, 'slot']],
  17: [[.74, 2.58, 'flat'], [4.24, 6.11, 'flat']],
  18: [[.98, 2.62, 'flat']],
  20: [[.69, 2.47, 'flat'], [3.98, 5.78, 'flat']],
  22: [[1.09, 2.15, 'slot']],
  23: [[.8, 2.73, 'flat'], [3.6, 4.69, 'slot'], [5.56, 7.48, 'flat']],
  24: [[.67, 2.62, 'flat'], [4.74, 5.96, 'flat']],
  25: [[.79, 2.76, 'entry'], [3.64, 5.36, 'flat'], [6.67, 8.65, 'flat'],
    [9.73, 11.64, 'flat'], [12.72, 14.47, 'flat'], [15.73, 16.6, 'slot'], [17.5, 19.23, 'flat']],
};

function sheet(m: Members, f: Face, a: number, b: number, low: number, high: number, d = 0) {
  m.quad(f(a, low, d), f(b, low, d), f(b, high, d), f(a, high, d));
}

export const bankT03: ShanghaiSite = {
  key: 'bankT03',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('Yunfang middle tower facing Huimin Road', [1041, -395], lots, material);
    const p = outline(way);
    if (p.length !== 26 || Math.abs(length(p[25], p[0]) - 19.9) > .03)
      throw Error('Review Yunfang middle tower survey edges');
    const render = (role: string, hex: number) =>
      new Members(g, exteriorFinish(finish(role, hex, .035, .814, .042), 'dash'));
    const glazing = (role: string, hex: number, light: number) =>
      new Members(g, curtain(finish(role, hex, .233, .31, light), 'apartment'));
    const m = {
      wall: render('ivory mosaic', 0xd8d5c9),
      peach: render('apricot balcony tiles', 0xcea375),
      roof: new Members(g, finish('roofing and lintels', 0x605d54, .1, .79)),
      trim: new Members(g, finish('aluminium casements', 0xbfbba9, .42, .41)),
      dusk: glazing('recessed glass', 0x354450, .019),
      sky: glazing('light glass', 0x758992, .042),
      linen: glazing('curtains', 0x968770, .24),
      lamp: glazing('living rooms', 0xbd996b, 1.151),
      cool: glazing('cool lamps', 0x98b9ca, .79),
    };
    // Cut window apertures directly into the exterior wall
    // to keep individual lit panes legible from across the river.
    const edge = (i: number) => front(p[(i + 1) % p.length], p[i]);
    const wrap = [p[p.length - 1], ...p, p[0]];
    const inside = p.map((_, i) => offsetPoint(wrap, i + 1, -.29));
    g.add(new ShapeGeometry(shanghaiShape({ points: inside })).rotateX(-Math.PI / 2), m.roof.material, [0, roof, 0]);
    g.add(new ShapeGeometry(shanghaiShape({ points: p.map(([x, z]) => [x, -z]) })).rotateX(Math.PI / 2),
      m.roof.material, [0, base, 0]);

    function condenser(f: Face, x: number, y: number, inset: number, halfWidth: number, cover: Members) {
      const l = x - halfWidth, r = x + halfWidth, u = y + .176, v = y + .749, out = inset + .418;
      cover.quad(f(l, u, inset), f(l, u, out), f(l, v, out), f(l, v, inset));
      cover.quad(f(r, u, out), f(r, u, inset), f(r, v, inset), f(r, v, out));
      cover.quad(f(l, v, out), f(r, v, out), f(r, v, inset), f(l, v, inset));
      cover.quad(f(l, u, inset), f(r, u, inset), f(r, u, out), f(l, u, out));
      sheet(cover, f, l, r, u, u + .16, out);
      sheet(m.roof, f, l, r, u + .16, u + .23, out);
      sheet(cover, f, l, r, u + .23, u + .35, out);
      sheet(m.roof, f, l, r, u + .35, u + .42, out);
      sheet(cover, f, l, r, u + .42, v, out);
    }

    function opening(f: Face, i: number, bay: number, a: number, b: number, type: Bay[2]) {
      const veranda = type === 'loggia', slot = type === 'slot';
      const frame = veranda ? m.peach : m.wall;
      const depth = veranda ? .237 : 0, glass = veranda ? .041 : -.128;
      const inset = slot ? glass : depth;
      const ctr = (a + b) / 2;
      // Jamb returns run continuously past each slab. Exposed ends of
      // the projecting veranda strips turn back to the ivory tile plane.
      if (veranda) {
        frame.quad(f(a, base), f(a, base, depth), f(a, roof, depth), f(a, roof));
        frame.quad(f(b, base, depth), f(b, base), f(b, roof), f(b, roof, depth));
        frame.quad(f(a, roof, depth), f(b, roof, depth), f(b, roof), f(a, roof));
        frame.quad(f(a, base), f(b, base), f(b, base, depth), f(a, base, depth));
        sheet(frame, f, a, a + cheek, base, roof, depth);
        sheet(frame, f, b - cheek, b, base, roof, depth);
        a += cheek;
        b -= cheek;
      }
      frame.quad(f(a, base, depth), f(a, base, glass), f(a, roof, glass), f(a, roof, depth));
      frame.quad(f(b, base, glass), f(b, base, depth), f(b, roof, depth), f(b, roof, glass));
      const lip = (y: number, reverse: boolean) => {
        const l = reverse ? b : a, r = reverse ? a : b;
        frame.quad(f(l, y, depth), f(r, y, depth), f(r, y, glass), f(l, y, glass));
      };
      if (slot) {
        lip(roof, false);
        lip(base, true);
      }
      let last = base;
      for (let level = 0; level < floors; level++) {
        const door = type === 'entry' && level === 0;
        const y = level * pitch;
        const sill = y + (door ? .31 : veranda ? .91 : slot ? 1.01 : .94);
        const head = y + (veranda ? 2.63 : 2.46);
        sheet(frame, f, a, b, last, sill, inset);
        if (!slot) {
          lip(sill, false);
          lip(head, true);
        }
        last = head;
        const n = Math.sin(23.3 * level + 3.174 * i + 71.31 * bay) * 613.47;
        const light = n - Math.floor(n);
        const room = door ? m.dusk : light < .14 ? m.lamp : light < .225 ? m.cool :
          light < .32 ? m.linen : light < .625 ? m.sky : m.dusk;
        const leaves = slot ? 1 : veranda ? 3 : 2;
        const w = (b - a) / leaves;
        // The base pane spans the opening. Exported distant geometry
        // can discard narrow mullions while the glazing stays unbroken.
        // Each household owns five UV cells in the apartment shader.
        const u = (i * 8 + bay + 214) * 5;
        const pane = (mtrl: Members, start: number, end: number) => {
          const left = a + w * start, right = a + w * end;
          mtrl.quad(f(right, sill, glass), f(right, head, glass), f(left, head, glass), f(left, sill, glass),
            u + end, level, u + start, level + 1);
        };
        if (veranda && light > .71 && light < .92) {
          pane(m.linen, 0, 1);
          pane(room, 1, leaves);
        } else pane(room, 0, leaves);
        for (let j = 1; j < leaves; j++) {
          const x = a + w * j;
          sheet(m.trim, f, x - .036, x + .036, sill, head, glass + .046);
        }
        if (veranda) sheet(m.trim, f, a, b, head - .337, head - .271, glass + .066);
        const retrofit = Math.abs(Math.sin(8 * i + 2.72 * bay + 6.17 * level) * 824.19) % 1;
        if (level > 0 && retrofit < (slot ? .51 : veranda ? .21 : .085)) {
          // Punched metal condenser covers below the casements.
          const x = veranda ? b - .64 : ctr;
          const cover = veranda ? m.peach : m.trim;
          const halfWidth = Math.min(.45, (b - a) / 2 - .017);
          condenser(f, x, y, inset, halfWidth, cover);
          if (veranda && retrofit < .092) condenser(f, x - .986, y, inset, halfWidth, cover);
        }
        if (veranda && level > 0 && retrofit > .81) {
          const h = y + 2.03;
          for (const x of [a + .24, b - .24])
            m.trim.strut(f(x, sill - .09, .183), f(x, h, 1.08), .045);
          m.trim.strut(f(a + .14, h, 1.069), f(b - .14, h, 1.069), .054);
          if (retrofit > .863) {
            // Fold a towel over selected drying rails. The short reverse
            // hangs inside the rail and the longer edge catches the sun.
            const fabric = level % 3 ? m.wall : m.roof;
            const l = ctr - .21 - light * .38, r = l + .784;
            fabric.quad(f(l, h - .87, 1.152), f(r, h - .824, 1.202), f(r, h, 1.088), f(l, h, 1.088));
            fabric.quad(f(l, h, 1.088), f(r, h, 1.088), f(r, h, 1.05), f(l, h, 1.05));
            fabric.quad(f(r, h - .56, .951), f(l, h - .61, .96), f(l, h, 1.05), f(r, h, 1.05));
          }
        } else if (veranda && level > 0 && retrofit > .656) {
          const eave = head + .053;
          m.trim.quad(f(a, eave - .128, .79), f(b, eave - .128, .79), f(b, eave, .227), f(a, eave, .227));
          m.roof.quad(f(a, eave - .03, .222), f(b, eave - .03, .222),
            f(b, eave - .156, .79), f(a, eave - .156, .79));
          sheet(m.trim, f, a, b, eave - .156, eave - .128, .79);
        }
      }
      sheet(frame, f, a, b, last, roof, inset);
    }

    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length, f = edge(i);
      const span = length(p[i], p[j]), half = span / 2;
      let last = -half;
      for (const [index, [left, right, type]] of (bays[i] ?? []).entries()) {
        if (left - half <= last || right >= span) throw Error('Yunfang window outside facade');
        // Continue the masonry to the inside face of each cheek.
        const overlap = type === 'loggia' ? cheek : 0;
        sheet(m.wall, f, last, left - half + overlap, base, roof);
        opening(f, i, index, left - half, right - half, type);
        last = right - half - overlap;
      }
      sheet(m.wall, f, last, half, base, roof);
      // Miter the 26 turns of the light parapet around the dark roof.
      const top = roof + .73;
      sheet(m.wall, f, -half, half, roof, top);
      const [x, z] = inside[i], [u, v] = inside[j];
      m.wall.quad([u, roof, v], [x, roof, z], [x, top, z], [u, top, v]);
      m.wall.quad(f(-half, top), f(half, top), [u, top, v], [x, top, z]);
    }

    // Exposed stacks run through the blank strips beside the return
    // windows and wrap over the outer edge of the parapet.
    for (const [i, offset] of [[3, 1.54], [6, 3.68], [9, 6.97], [11, 1.76], [13, 3.17],
      [16, 4.99], [20, 3.12], [23, 3.19], [25, 6.04], [25, 14.94]]) {
      const f = edge(i), x = offset - length(p[i], p[(i + 1) % p.length]) / 2;
      m.trim.chain([f(x, .4, -.026), f(x, .4, .132), f(x, roof + .46, .132), f(x, roof + .46, -.074)], .102);
    }
    // North-side communal door and short concrete canopy, tucked into the
    // turn beside the north wing. Each step descends to below ground.
    const door = edge(25);
    const dx = 1.775 - length(p[25], p[0]) / 2;
    panel(g, door, [5.72, .34, 1.94], [dx + 1.19, 2.69, .955], m.wall.material);
    panel(g, door, [2.96, .75, 1.04], [dx, -.073, .501], m.roof.material);
    panel(g, door, [3.04, .609, .38], [dx, -.15, 1.196], m.trim.material);
    for (const sign of [-1, 1])
      panel(g, door, [.12, 2.27, .19], [dx + sign * .967, 1.405, .024], m.trim.material);
    panel(g, door, [1.94, .11, .17], [dx, 2.35, -.05], m.trim.material);
    panel(g, door, [.34, .42, .096], [dx + 1.39, 1.51, .034], m.peach.material);

    // The dark top of the overrun has a thin white rim. A short return
    // extends to the south of the room. The outer wings stay flat.
    g.box([5.76, 2.59, 7.41], [-5.11, roof + 1.282, -3.26], m.wall.material);
    g.box([6.13, .23, 7.83], [-5.11, roof + 2.666, -3.26], m.trim.material);
    g.box([5.55, .083, 7.28], [-5.11, roof + 2.811, -3.26], m.roof.material);
    g.box([5.26, 1.36, 2.35], [-5.11, roof + .667, 1.58], m.wall.material);
    g.box([4.84, .11, 1.93], [-5.11, roof + 1.391, 1.58], m.roof.material);
    g.box([.174, 2.02, .93], [-2.165, roof + 1, -5.42], m.roof.material);
    for (let k = 0; k < 5; k++)
      g.box([.194, .105, 2.16], [-2.165, roof + 1.28 + k * .169, -2.3], m.roof.material);
    for (const batch of Object.values(m)) batch.flush();
    return group();
  },
};
