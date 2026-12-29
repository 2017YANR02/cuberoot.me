import { block, front, length, type Face } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Jiyang No. 2 Estate, south block of the diagonal pair, OSM 1431116174.
// https://www.openstreetmap.org/way/862247236
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214324/439056
// https://news.xinmin.cn/2022/09/24/32236750.html
// Use the six 2.8 m floors and ridge of nearby No. 35 as a height reference.
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/44/351356/1edfc7deac894b218ff37b1061ed62ce.pdf
// The individual balcony enclosures, stair spacing and lit rooms are estimates.
const way = 862247236;
const grade = .26, storey = 2.8, eave = storey * 6, ridge = 19.47;

export const bankY10: ShanghaiSite = {
  key: 'bankY10', ways: [way],
  build(lots, material) {
    const site = block('Jiyang diagonal south block', [-2162, 8997], lots, material);
    const { g, finish, outline } = site;
    const plan = outline(way);
    const south = front(plan[2], plan[3]), north = front(plan[0], plan[1]);
    const sw = length(plan[2], plan[3]), nw = length(plan[0], plan[1]);
    // Match the raised first floor across the lane at Y09. All facade
    // dimensions below are relative to this landing, including the steps.
    const ground = -1 - g.group.position.y - grade;
    const m = {
      cream: new Members(g, exteriorFinish(finish('Lime render', 0xe4dfd0, .025, .81, .022), 'dash')),
      brick: new Members(g, finish('Oxide red paint', 0xa65945, .02, .76, .018)),
      clay: new Members(g, exteriorFinish(finish('Tile slopes', 0x963d2d, .03, .77, .021), 'tile')),
      frame: new Members(g, finish('Aluminium sashes', 0xc7c7bd, .39, .39, .028)),
      shade: new Members(g, finish('Shadowed reveals', 0x313c43, .12, .51, .011)),
      glass: new Members(g, finish('Blue grey glass', 0x526374, .25, .28, .043)),
      blue: new Members(g, finish('Tinted balcony screens', 0x62889f, .21, .35, .031)),
      warm: new Members(g, finish('Room lamps', 0xffd59c, .08, .41, .61)),
      cool: new Members(g, finish('Kitchen light', 0xcfdee9, .12, .46, .38)),
    };
    g.extrude({ points: plan }, grade + ground - .12, .12 - ground, m.shade.material);

    function panel(b: Members, at: Face, l: number, r: number, y: number, h: number, d = 0) {
      b.quad(at(l, y, d), at(r, y, d), at(r, h, d), at(l, h, d), 0, 0, r - l, h - y);
    }

    // Each opening cuts the rendered wall. Fold the sides, soffit and sill
    // back to the sliding panes, including the smaller north stair landings.
    function windowBay(at: Face, wall: Members, a: number, b: number, y: number,
      w: number, seed: number, d = 0, sill = .86, head = 2.38, panes = 3) {
      const x = (a + b) * .5, l = x - w / 2, r = x + w / 2;
      const lo = y + sill, hi = y + head, back = d - (panes > 3 ? .1 : .17);
      panel(wall, at, a, b, y, lo, d);
      panel(wall, at, a, b, hi, y + storey, d);
      panel(wall, at, a, l, lo, hi, d);
      panel(wall, at, r, b, lo, hi, d);
      m.frame.quad(at(l, lo, d), at(r, lo, d), at(r, lo, back), at(l, lo, back));
      m.shade.quad(at(l, hi, back), at(r, hi, back), at(r, hi, d), at(l, hi, d));
      m.frame.quad(at(l, lo, back), at(l, hi, back), at(l, hi, d), at(l, lo, d));
      m.frame.quad(at(r, lo, d), at(r, hi, d), at(r, hi, back), at(r, lo, back));
      const lit = (seed * 17 + 23) % 37;
      const room = lit < 6 ? m.warm : lit < 9 ? m.cool : lit < 17 ? m.shade : lit > 31 ? m.blue : m.glass;
      panel(room, at, l, r, lo, hi, back);
      const step = w / panes;
      if (seed % 4 !== 0) {
        const left = seed % 3 === 0 ? l : r - step;
        panel(lit < 9 ? m.glass : m.shade, at, left, left + step, lo, hi - .27, back + .013);
      }
      if (lit === 3 || lit === 8 || lit === 13 || lit === 33) {
        const hem = hi - .42 - .13 * (seed % 4);
        panel(m.frame, at, l, r, hem, hi - .28, back + .021);
        panel(m.shade, at, l, r, hem - .026, hem, back + .021);
      }
      for (let k = 0; k <= panes; k++) {
        const u = l + step * k;
        panel(m.frame, at, Math.max(l, u - .024), Math.min(r, u + .024), lo, hi, back + .036);
      }
      panel(m.frame, at, l, r, hi - .295, hi - .251, back + .045);
      panel(m.frame, at, l, r, lo, lo + .053, back + .047);
      if (panes > 3) solid(m.frame, at, [x, lo - .048, d], [w + .15, .096, .19]);
    }

    function condenser(at: Face, u: number, y: number) {
      solid(m.frame, at, [u, y, .22], [.78, .51, .36]);
      const x = u - .086;
      const rim = (i: number) => at(x + .197 * Math.cos(i * Math.PI / 5),
        y + .197 * Math.sin(i * Math.PI / 5), .409);
      for (let j = 0; j < 10; j++) m.shade.triangle(at(x, y, .409), rim(j), rim(j + 1));
      for (let j = -2; j <= 2; j++) panel(m.frame, at, x - .18, x + .18, y + j * .067, y + j * .067 + .021, .418);
      for (const dx of [-.27, .27]) m.shade.strut(at(u + dx, y - .27), at(u + dx, y - .27, .42), .048);
    }

    function rack(u: number, y: number) {
      for (const dx of [-1.55, 1.55]) {
        m.shade.chain([south(u + dx, y + 1.58, .91), south(u + dx, y + 1.58, 1.92),
          south(u + dx, y + 1.22, .91)], .032);
      }
      for (const d of [1.45, 1.87]) m.frame.strut(south(u - 1.59, y + 1.6, d), south(u + 1.59, y + 1.6, d), .038);
    }

    function grille(u: number, y: number) {
      for (const h of [.94, 1.79, 2.63]) {
        m.frame.chain([south(u - 1.6, y + h, 1), south(u - 1.6, y + h, 1.19),
          south(u + 1.6, y + h, 1.19), south(u + 1.6, y + h, 1)], .041);
      }
      for (let k = -9; k <= 9; k++) {
        const x = u + 1.6 * k / 9;
        m.frame.strut(south(x, y + .94, 1.19), south(x, y + 2.63, 1.19), .026);
      }
    }

    function sunshade(u: number, y: number) {
      const l = u - 1.58, r = u + 1.58;
      const a = south(l, y + 2.7, 1), b = south(r, y + 2.7, 1);
      const c = south(r, y + 2.47, 1.83), d = south(l, y + 2.47, 1.83);
      m.blue.quad(a, d, c, b);
      panel(m.blue, south, l, r, y + 2.35, y + 2.47, 1.83);
      m.frame.chain([a, d, c, b], .04);
      for (const x of [l, r]) m.frame.strut(south(x, y + 2.04, .92), south(x, y + 2.47, 1.83), .031);
    }

    // The projecting pairs are on the bright southeast side. The outer
    // returns include corner lights between the solid balcony aprons.
    const balcony = 3.32, projection = 1.02;
    for (let unit = -1; unit <= 1; unit++) {
      const x = unit * sw / 3;
      for (const sign of [-1, 1]) {
        const u = x + sign * balcony / 2;
        const edge = x + sign * balcony;
        const end = x + sign * sw / 6;
        const side: Face = (s, y, d = 0) => south(edge + sign * d, y, projection / 2 - sign * s);
        for (let floor = 0; floor < 6; floor++) {
          const y = floor * storey, wall = floor < 2 ? m.brick : m.cream;
          const room = ((unit + 1) * 2 + (sign + 1) / 2) * 6 + floor;
          windowBay(south, wall, Math.min(edge, end), Math.max(edge, end), y, 1.93, room + 41);
          windowBay(south, wall, u - balcony / 2, u + balcony / 2, y, 3.12, room * 3 + 4,
            projection, .91, 2.66, 5);
          windowBay(side, wall, -projection / 2, projection / 2, y, .77, room * 3 + 4, 0, .91, 2.66, 2);
          if (floor && (room * 13 + 7) % 31 < 20) {
            const offset = .45 - ((room * 7) % 5) * .21;
            condenser(south, (edge + end) / 2 + offset * sign, y + .42 + .04 * (room % 3));
          }
          if (floor && [2, 4, 7, 11, 16, 19, 22, 27, 31, 34].includes(room)) rack(u, y);
          if ([0, 13, 24].includes(room)) grille(u, y);
          if ([5, 14, 28].includes(room)) sunshade(u, y);
        }
        m.frame.strut(south(edge + sign * .13, ground, .097), south(edge + sign * .13, eave, .097), .105, 6);
      }
      solid(m.shade, south, [x, ground / 2, projection / 2], [2 * balcony, -ground, projection]);
      solid(m.cream, south, [x, eave, .56], [2 * balcony + .26, .21, 1.18]);
    }

    // North stairwells are picked out in the same red as the lower storeys.
    for (let unit = -1; unit <= 1; unit++) {
      const x = unit * nw / 3, half = 1.46;
      for (const s of [-1, 1]) {
        const edge = x + s * half, mid = x + s * 3.71, end = x + s * nw / 6;
        solid(m.cream, north, [edge - s * .081, eave / 2, .22], [.162, eave, .46]);
        m.frame.strut(north(edge + s * .18, ground, .092), north(edge + s * .18, eave, .092), .105, 6);
        for (let floor = 0; floor < 6; floor++) {
          const y = floor * storey, wall = floor < 2 ? m.brick : m.cream;
          const seed = 100 + floor * 7 + unit * 17 + s * 3;
          windowBay(north, wall, Math.min(edge, mid), Math.max(edge, mid), y, 1.02, seed, 0, 1.15, 2.34, 2);
          windowBay(north, wall, Math.min(mid, end), Math.max(mid, end), y, 1.76, seed + 13);
          if (floor && seed % 5 === 1) condenser(north, (mid + end) / 2 - .37, y + .46);
        }
      }
      for (let k = 1; k < 6; k++) {
        windowBay(north, m.brick, x - 1.3, x + 1.3, k * storey, 1.42, 31 + unit + k, .39, .23, 1.68);
      }
      panel(m.brick, north, x - 1.3, x + 1.3, 0, storey, .39);
      solid(m.shade, north, [x, 1.1, .415], [1.88, 2.2, .11]);
      for (const s of [-1, 1]) {
        const u = x + .438 * s;
        panel(m.glass, north, u - .392, u + .392, .41, 1.96, .5);
        solid(m.frame, north, [u - s * .29, 1.1, .55], [.038, .43, .06]);
      }
      solid(m.cream, north, [x, 2.39, .75], [2.8, .15, 1.62]);
      solid(m.warm, north, [x, 2.285, .9], [.62, .052, .18]);
      solid(m.shade, north, [x, ground / 2, .5], [2.63, -ground, 1]);
      for (let i = 1; i <= 3; i++) {
        const top = ground * i / 4, bottom = ground - .06;
        solid(m.frame, north, [x, (top + bottom) / 2, .85 + .3 * i], [2.68, top - bottom, .3]);
      }
    }

    // Mostly blind end walls; one vertical run of openings, with a return
    // at the eaves and a fine joint at each floor line.
    for (const i of [1, 3]) {
      const a = plan[i], b = plan[(i + 1) % 4], at = front(a, b);
      const hw = length(a, b) / 2, x = i === 1 ? -3.31 : 3.31;
      for (let k = 0; k < 6; k++) {
        const y = k * storey, wall = k < 2 ? m.brick : m.cream;
        panel(wall, at, -hw, x - 1.34, y, y + storey);
        panel(wall, at, x + 1.34, hw, y, y + storey);
        windowBay(at, wall, x - 1.34, x + 1.34, y, 1.07, i * 19 + k, 0, .86, 2.37, 2);
        panel(m.frame, at, -hw, hw, y + .023, y + .067, .015);
        if (k === 2 || k === 4) condenser(at, x, y + .42);
      }
      m.frame.strut(at(-x, ground, .085), at(-x, eave, .085), .112, 6);
    }

    // Develop all four slopes from the measured, slightly skewed eaves.
    // The short hips end at the same two vertices as the longer tile runs.
    const a = north(nw / 2 + .34, eave, .44), b = north(-nw / 2 - .34, eave, .44);
    const c = south(sw / 2 + .34, eave, .44), d = south(-sw / 2 - .34, eave, .44);
    const mix = (p: Vec3, q: Vec3, t: number): Vec3 => [
      p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t,
    ];
    const west = mix(a, d, .5), east = mix(b, c, .5), centre = mix(west, east, .5);
    const l = mix(west, east, .103), r = mix(west, east, .897);
    l[1] = r[1] = ridge;
    m.clay.quad(a, l, r, b);
    m.clay.quad(c, r, l, d);
    m.clay.triangle(b, r, c);
    m.clay.triangle(d, l, a);
    for (const [p, q, left] of [[a, b, l], [b, c, r], [c, d, r], [d, a, l]]) {
      m.cream.quad(p, q, mix(q, centre, .15), mix(p, centre, .15));
      m.cream.strut(p, q, .18, 4, .21);
      m.clay.strut(p, left, .15, 6);
    }
    m.clay.strut(l, r, .19, 8);
    for (const at of [south, north]) {
      const rear = at === north, hw = rear ? 1.39 : 1.15;
      for (let i = -1; i <= 1; i++) {
        const x = i * (rear ? nw : sw) / 3;
        const out = rear ? .44 : .51;
        const foot = eave + .06, top = eave + (rear ? 1.1 : .67), peak = top + .57;
        const p = at(x - hw, top, out), q = at(x + hw, top, out), apex = at(x, peak, out);
        panel(m.cream, at, x - hw, x + hw, foot, top, out);
        m.cream.triangle(p, q, apex);
        if (rear) {
          panel(m.shade, at, x - .28, x + .28, top - .72, top - .2, out + .025);
          for (let j = 0; j < 4; j++) {
            const h = top - .67 + .12 * j;
            panel(m.frame, at, x - .27, x + .27, h, h + .035, out + .04);
          }
        }
        for (const s of [-1, 1]) {
          const edge = at(x + s * hw, top, out), tail = at(x + s * hw, top, -3.6);
          const tip = at(x, peak, -3.6);
          if (s > 0) {
            m.clay.quad(edge, tail, tip, apex);
            m.cream.triangle(at(x + hw, foot, out), tail, edge);
          } else {
            m.clay.quad(edge, apex, tip, tail);
            m.cream.triangle(at(x - hw, foot, out), edge, tail);
          }
        }
        m.cream.chain([p, apex, q], .115);
      }
    }
    for (const batch of Object.values(m)) batch.flush(geometry => geometry.translate(0, grade, 0));
    return site.group();
  },
};
