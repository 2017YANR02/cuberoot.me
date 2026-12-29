import { between, block, front, localFace, scaled, sides, type Face } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import { box, pane, reveal } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// IMP Shanghai, building 4 at the Youcheng / Yaolong junction. Six storeys,
// 6 m ground floor, five 4.5 m plates, roof screen reaching about 32 m.
// https://www.biwuke.com/158/chanpininfo/101.html
// Narrow twin rails, tall black vents and the two entrance halls:
// https://www.biwuke.com/158/anliinfo/1.html
// East doorway and the roof layout relative to the two taller neighbours:
// https://www.biwuke.com/Public/Home/images/20210711/1625967706972092.jpg
const way = 862247026;
const lobby = .34, roof = lobby + 6 + 5 * 4.5, rim = lobby + 32;
const pair = [-1, 1];

// One lit room spans several adjacent panes. A negative start selects
// cooler work light, zero leaves this floor on the city reflection shader.
// Rows follow the west court, north, Yaolong Road and Youcheng Road sides.
const rooms = [
  [4, -9, 0, -5, 10],
  [0, 6, -4, 0, -9],
  [-6, 0, 9, 4, -5],
  [8, -4, 0, 9, -3],
];

export const bankR03: ShanghaiSite = {
  key: 'bankR03',
  ways: [way],
  build(lots, material) {
    const [sw, nw, ne] = lots.get('way/' + way)!.points;
    const { g, finish, outline, group } = block('IMP Shanghai Building 4', between(sw, ne, .5), lots, material);
    const plan = outline(way);
    const grid = localFace(0, 0, Math.atan2(ne[1] - nw[1], ne[0] - nw[0]));
    const frame = new Members(g, finish('Charcoal curtain frame', 0x253747, .49, .36, .035));
    const rail = new Members(g, exteriorFinish(finish('Satin sill rails', 0xc5cbcb, .56, .32, .088), 'aluminium'));
    const shadow = new Members(g, finish('Insulated blue spandrel', 0x445a69, .46, .23, .031));
    const vision = new Members(g, curtain(finish('Office reflection', 0x4e6c80, .42, .185, .001), 'laminate'));
    const glass = new Members(g, architecturalGlass(finish('Clear glazing', 0x6a8d9f, .21, .18, .001)));
    const stone = new Members(g, exteriorFinish(finish('Pale stone', 0xbcb8ad, .06, .62, .083), 'promenade'));
    const bronze = new Members(g, finish('Bronze returns', 0x8b674c, .45, .38, .105));
    const amber = new Members(g, finish('Warm lobby fittings', 0xffd29b, .06, .32, 1.09));
    const white = new Members(g, finish('Neutral ceiling lights', 0xc8e1f1, .07, .31, .74));
    const hedge = new Members(g, finish('Clipped hedges', 0x435f45, .02, .89, .052));
    glass.material.opacity = .39;

    g.extrude({ points: scaled(plan, 1.079) }, -.46, .64, frame.material);
    g.extrude({ points: scaled(plan, 1.065) }, .18, lobby - .18, stone.material);
    // Clipped beams inside the slab edge leave the exterior shadow boxes
    // readable across the river. Keep an open bay at both lobby doors.
    for (let floor = 0; floor < 6; floor++) {
      const top = lobby + 6 + floor * 4.5;
      g.extrude({ points: scaled(plan, .986) }, top - .47, .47, stone.material);
      for (let i = -2; i <= 2; i++) {
        box(stone, grid, 5.85 * i, top - .631, 0, .43, .322, 29.4);
        box(stone, grid, 0, top - .577, 5.63 * i, 30.64, .214, .46);
      }
    }
    for (const x of [-11.7, -5.85, 5.85, 11.7]) {
      for (const z of [-11.26, -5.63, 5.63, 11.26]) {
        box(stone, grid, x, (lobby + roof) / 2, z, .72, roof - lobby, .72);
      }
    }
    box(shadow, grid, 0, (lobby + roof) / 2, -2.12, 10.15, roof - lobby, 10.23);

    function occupied(f: Face, l: number, r: number, y: number, h: number, lamp: Members, row: number) {
      const d = -3.1 - (row % 3) * .63;
      pane(glass, f, l, r, y, h);
      reveal(stone, f, l, r, y, h, d);
      pane(shadow, f, l, r, y, h, d);
      // Lit ceiling and a strip of bounced light sit at different depths.
      // The partial blinds and bookcases only mask portions of this room.
      pane(lamp, f, l + .08, r - .08, h - 1.56, h - .09, d + .04);
      pane(bronze, f, l + .08, r - .08, h - 1.61, h - 1.52, d + .08);
      for (let i = 0; i < 3; i++) {
        const x = l + (r - l) * (i + .5) / 3;
        box(lamp, f, x, h - .157, -1.06, (r - l) * .21, .125, .57);
        if ((i + row) % 3 === 0) {
          box(bronze, f, x, y + .6, d + .55, 1.61, 1.2, .56);
          for (const dh of [.27, .63, .99]) pane(frame, f, x - .74, x + .74, y + dh, y + dh + .074, d + .842);
        }
      }
      const x = l + (r - l) * (.28 + .09 * (row % 4));
      box(rail, f, x, (h + y) / 2, -.84, .13, h - y, .175);
      const blind = h - .61 - .32 * (row % 4);
      pane(stone, f, l, x, blind, h, -.32);
      box(rail, f, (l + x) / 2, blind, -.32, x - l, .074, .094);
      box(frame, f, (x + r) / 2, y + .17, -1.05, r - x - .13, .34, .43);
      pane(frame, f, x + .59, x + 1.4, y + .4, y + .99, -1.13);
    }

    function upper(f: Face, edge: number, width: number) {
      const count = edge % 2 ? 16 : 15;
      const half = width / 2, spacing = width / count;
      const u = (bay: number) => bay * spacing - half;
      for (let i = 0; i < 5; i++) {
        const level = lobby + 6 + i * 4.5, lo = level + .36, hi = level + 3.63;
        const room = rooms[edge][i], start = Math.abs(room);
        const end = Math.min(start + 3 + (i + edge) % 3, count - 2);
        // Sightlines from the river favour the west edge and the southern
        // return. Preserve the same two slim extrusions on all four sides.
        pane(shadow, f, -half, half, level - .87, lo);
        for (const y of [level - .82, level + .31]) {
          box(rail, f, 0, y, .096, width + .17, .116, .203);
          pane(frame, f, -half, half, y - .153, y - .058, .064);
        }
        const vent = edge % 2 ? count - 2 : 2;
        for (let j = 0; j < count; j++) {
          if (room && j >= start && j < end) {
            if (j === start) occupied(f, u(start), u(end), lo, hi, room < 0 ? white : amber, i);
          } else if (j === vent) {
            const l = u(j), r = u(j + 1);
            pane(frame, f, l, r, lo, hi, -.196);
            reveal(frame, f, l, r, lo, hi, -.196);
            for (const x of [l + .088, r - .088]) box(frame, f, x, (lo + hi) / 2, .013, .092, hi - lo, .268);
            for (let k = 0; k < 11; k++) {
              const y = lo + .071 + k * .292;
              shadow.quad(f(r - .09, y, .133), f(r - .09, y + .12, -.051),
                f(l + .09, y + .12, -.051), f(l + .09, y, .133));
            }
          } else {
            const offset = edge * 29 + j + 117;
            sheet(vision, f, lo, hi, u(j), u(j + 1), 0, offset, 3 + i, offset + 1, 4 + i);
            if ((j + 2 * i + edge) % 6 === 2) {
              const a = u(j) + .115, b = u(j + 1) - .115;
              for (const x of [a, b]) pane(frame, f, x - .044, x + .044, lo, hi, .064);
              for (const y of [lo + 1.18, hi - .13]) box(frame, f, (a + b) / 2, y, .064, b - a, .081, .092);
            }
          }
        }
      }
      // Narrow vertical joints pass over the smoke-coloured floor edge
      // and continue through the unlit, flush roof spandrel.
      for (let j = 0; j < count; j++) {
        const x = u(j);
        const start = edge >= 2 && Math.abs(x - entrance(edge, width)) < 2.86 ? 4.05 : lobby;
        box(frame, f, x, (rim + start) / 2, .035, j ? .086 : .16, rim - start, .17);
        pane(rail, f, x - .025, x + .014, start, rim, .126);
      }
      pane(shadow, f, -half, half, roof - .87, rim);
      for (const y of [roof - .82, roof + .28, rim - .13]) {
        box(rail, f, 0, y, .096, width + .22, .125, .218);
      }
      // Cap and line the inner face of the high parapet for aerial views.
      box(frame, f, 0, rim - .064, -.233, width, .128, .49);
      box(shadow, f, 0, (rim + roof) / 2, -.227, width - .37, rim - roof - .08, .348);
    }

    function entrance(edge: number, width: number) {
      return edge === 2 ? 0 : -width / 8;
    }

    function doorway(f: Face, width: number, x: number) {
      const l = x - 2.86, r = x + 2.86, top = 3.83;
      pane(glass, f, -width / 2, l, lobby, lobby + 5.13);
      pane(glass, f, r, width / 2, lobby, lobby + 5.13);
      pane(glass, f, l, r, top, lobby + 5.13);
      pane(glass, f, l, r, lobby, top, -.77);
      reveal(frame, f, l, r, lobby, top, -.77);
      for (let i = -2; i <= 2; i++) box(rail, f, x + i * 1.423, 2.09, -.734, .076, 3.5, .088);
      for (const s of pair) {
        box(bronze, f, x + s * .21, 1.86, -.644, .05, 1.45, .126);
        box(frame, f, x + s * 3.02, 2.295, 0, .362, 3.91, .4);
        rail.strut(f(x + s * 2.58, 4.17, 1.64), f(x + s * 2.58, 5.34), .057, 6);
      }
      box(rail, f, x, 4.04, .71, 7.16, .24, 2.37);
      box(amber, f, x, 3.893, 1.61, 6.71, .058, .114);
      for (let j = -4; j <= 4; j++) box(frame, f, x + .811 * j, 3.878, .74, .091, .09, 1.57);
      box(stone, f, x, .061, 2.76, 9.28, .25, 4.47);
      box(stone, f, x, .26, 1.73, 8.74, .15, 3.46);
      for (const s of pair) {
        const u = x + 4.09 * s;
        rail.strut(f(u, .32, 1.16), f(u, 1.32, 1.16), .093);
        rail.strut(f(u, .15, 4.57), f(u, 1.16, 4.57), .093);
        rail.strut(f(u, 1.32, 1.16), f(u, 1.16, 4.57), .097);
        for (let k = 0; k < 4; k++) {
          const p = x + (1.76 + k * .88) * s;
          frame.strut(f(p, -.08, 5.75), f(p, .668, 5.75), .162, 8);
          amber.strut(f(p, .668, 5.75), f(p, .746, 5.75), .16, 8);
        }
      }
    }

    sides(plan, (a, b, edge, width) => {
      const f = front(a, b);
      upper(f, edge, width);
      if (edge >= 2) doorway(f, width, entrance(edge, width));
      else pane(glass, f, -width / 2, width / 2, lobby, lobby + 5.13);
      box(frame, f, 0, 3.835, .021, width, .113, .136);
      box(rail, f, 0, 5.227, .053, width, .106, .13);
      for (const s of pair) {
        box(stone, f, s * 9.32, 2.97, -1.45, .91, 5.26, .93);
        box(amber, f, s * 9.32, 3.08, -.963, .13, 4.85, .07);
        if (edge < 2) continue;
        const x = s * 11.54;
        box(frame, f, x, .24, 3.35, 5.64, .68, 1.94);
        box(rail, f, x, .574, 3.35, 5.72, .116, 2.02);
        box(hedge, f, x, .892, 3.35, 5.43, .572, 1.74);
        for (let j = -5; j <= 5; j++) {
          const height = .157 + .029 * ((j + edge + 8) % 5);
          box(hedge, f, x + j * .473, 1.136, 3.34, .457, height, 1.63);
        }
      }
    });

    // Set the smaller lobby core behind the two glazed entrance halls.
    for (let i = -1; i <= 1; i++) {
      const x = i * 2.8;
      box(bronze, grid, x, 1.94, 3.05, 2.41, 3.2, .23);
      for (const s of pair) box(rail, grid, x + .51 * s, 1.82, 3.19, .976, 2.96, .097);
      box(white, grid, x, 3.42, 3.194, 1.24, .063, .11);
    }
    for (let i = -3; i <= 3; i++) {
      for (const s of pair) {
        box(amber, grid, i * 3.96 + .98, 5.443, s * 9.04, .126, .053, 9.65);
        box(bronze, grid, i * 3.96 + 1.21, 5.419, s * 9.04, .073, .081, 9.65);
      }
    }
    box(bronze, grid, 1.24, .89, 8.86, 8.83, 1.1, 1.24);
    box(stone, grid, 1.24, 1.47, 8.86, 8.99, .13, 1.37);
    box(amber, grid, 1.24, .52, 9.483, 8.52, .085, .061);
    // Layer the lift core, counters and light shelves behind the western
    // return. No tenant lettering is inferred from the earlier shell photos.
    for (const s of pair) {
      const x = s * 5.16;
      box(bronze, grid, x, 2.89, -2.1, .26, 5.1, 10.27);
      for (let i = -3; i <= 3; i++) {
        const z = -2.1 + i * 1.43;
        box(stone, grid, s * 5.31, 2.91, z, .147, 4.91, 1.376);
        box(amber, grid, s * 5.403, 4.64, z, .074, .69, 1.32);
        box(rail, grid, s * 5.422, 4.24, z, .13, .091, 1.39);
      }
      box(frame, grid, s * 8.14, .837, -2.62, 1.36, .994, 7.71);
      box(stone, grid, s * 8.14, 1.389, -2.62, 1.5, .11, 7.84);
      for (let j = -1; j <= 1; j++) {
        const z = -2.62 + j * 2.46;
        box(amber, grid, s * 8.83, .94, z, .062, .53, 2.31);
        box(glass, grid, s * 8.18, 2.033, z, .04, 1.17, 2.36);
        box(rail, grid, s * 8.18, 2.63, z, .093, .044, 2.38);
      }
      // Concealed lighting and solid lower panels face the courtyard.
      box(amber, grid, s * 13.29, 4.87, 0, .16, .23, 23.12);
      box(bronze, grid, s * 13.09, 4.73, 0, .61, .11, 23.27);
    }

    // The high screen conceals the equipment below the 32 m silhouette.
    // Fan sizes and roof service runs are approximate.
    box(stone, grid, 0, roof + 1.44, -2.12, 10.25, 2.88, 10.37);
    box(rail, grid, 0, roof + 2.98, -2.12, 10.52, .2, 10.62);
    box(shadow, grid, -5.2, roof + .194, 8.31, 8.23, .388, 3.37);
    for (let i = 0; i < 4; i++) {
      const x = -8.19 + i * 1.993;
      box(rail, grid, x, roof + .948, 8.31, 1.82, 1.12, 2.79);
      box(frame, grid, x, roof + 1.539, 8.31, 1.58, .086, 2.54);
      for (let j = -4; j <= 4; j++) box(shadow, grid, x, roof + 1.61, 8.31 + j * .272, 1.51, .09, .087);
      rail.strut(grid(x, roof + .64, 6.95), grid(x, roof + .64, 5.47), .202, 6);
    }
    rail.chain([grid(-8.19, roof + .64, 5.47), grid(1.83, roof + .64, 5.47),
      grid(1.83, roof + .64, 3.01)], .215, 6);
    for (const s of pair) {
      const x = s * 9.88;
      box(frame, grid, s * 2.73, roof + 1.38, 3.114, 3.38, 1.91, .198);
      for (let i = 0; i < 8; i++) box(rail, grid, s * 2.73, roof + .653 + .218 * i, 3.21, 3.25, .071, .16);
      box(shadow, grid, x, roof + .785, -3.41, 4.89, 1.57, 9.74);
      for (const z of [-5.83, -.99]) {
        const ring = Array.from({ length: 20 }, (_, i) => {
          const t = i * Math.PI / 10;
          return grid(x + 1.98 * Math.cos(t), roof + 1.65, z + 1.98 * Math.sin(t));
        });
        rail.chain(ring, .148, 4, true);
        for (let k = -5; k <= 5; k++) {
          const d = k * .324, w = Math.sqrt(1.97 ** 2 - d * d);
          rail.strut(grid(x - w, roof + 1.65, z + d), grid(x + w, roof + 1.65, z + d), .083);
        }
      }
      for (let i = 0; i < 3; i++) {
        const d = .42 * i, z = -10.86 - d;
        rail.chain([grid(s * (3.73 + d), roof + .38, -7.25), grid(s * (3.73 + d), roof + .38, z),
          grid(x - s * d, roof + .38, z), grid(x - s * d, roof + .38, -8.19)], .196, 6);
      }
    }
    for (const m of [frame, rail, shadow, vision, glass, stone, bronze, amber, white, hedge]) m.flush();
    return group();
  },
};
