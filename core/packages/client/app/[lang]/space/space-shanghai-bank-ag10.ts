import { IcosahedronGeometry } from 'three';
import { between, block, front, length, offsetPoint, type Face, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { solid } from './space-shanghai-west-campus-detail';
import type { Vec3 } from './space-state';

// Jiyang I, middle of the three T-shaped houses south of Dezhou Road.
// https://www.openstreetmap.org/way/862247275
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214332/439059
// https://m.fang.com/xiaoqu/sh/1210764776.html
// https://www.pudong.gov.cn/zwgk/ghj_gkml_zdgz_jzdtgs/2026/166/356235.html
// No. 19 on Lane 170, Xiying Road gives a local floor pitch and eaves
// reference. The roof junctions, individual windows and trees are estimated.
const way = 862247275;
const grade = .26, step = 2.8, eave = step * 6;

export const bankAG10: ShanghaiSite = {
  key: 'bankAG10', ways: [way],
  build(lots, material) {
    const site = block('Jiyang I central T block', [-2003, 9523], lots, material);
    const { g, outline, finish } = site;
    const plan = outline(way), ground = -1 - g.group.position.y - grade;
    const next = (i: number) => plan[(i + 1) % plan.length];
    const face = (i: number) => front(plan[i], next(i));
    const span = (i: number) => length(plan[i], next(i));
    const m = {
      lime: new Members(g, exteriorFinish(finish('Pale yellow render', 0xeadfbe, .02, .83, .024), 'dash')),
      ochre: new Members(g, finish('Apricot spandrels', 0xc3926e, .02, .8, .022)),
      red: new Members(g, exteriorFinish(finish('Fired red tile', 0x944232, .03, .72, .018), 'tile')),
      alloy: new Members(g, finish('Aluminium frames', 0xc9c9bf, .41, .42, .026)),
      dark: new Members(g, finish('Recesses and supports', 0x384043, .19, .62, .014)),
      glass: new Members(g, finish('Blue grey panes', 0x5a6f7d, .31, .24, .032)),
      warm: new Members(g, finish('Room lamps', 0xffd39b, .056, .48, .81)),
      cool: new Members(g, finish('Kitchen lamps', 0xd1e3ec, .055, .51, .51)),
      leaf: new Members(g, finish('Courtyard canopy', 0x4e703e, .012, .93, .018)),
    };
    g.extrude({ points: plan }, ground + grade - .13, .13 - ground, m.dark.material);

    function plate(b: Members, at: Face, left: number, right: number, y: number, h: number, d = 0) {
      b.quad(at(left, y, d), at(right, y, d), at(right, h, d), at(left, h, d), 0, 0, right - left, h - y);
    }

    function bay(at: Face, a: number, b: number, y: number, w: number, seed: number,
      panes = 3, sill = .86, head = 2.35, depth = 0, wall = m.lime) {
      const x = (a + b) / 2, left = x - w / 2, right = x + w / 2;
      const lo = y + sill, hi = y + head, back = depth - .175;
      plate(wall, at, a, b, y, lo, depth);
      plate(wall, at, a, b, hi, y + step, depth);
      plate(wall, at, a, left, lo, hi, depth);
      plate(wall, at, right, b, lo, hi, depth);
      m.ochre.quad(at(left, lo, depth), at(right, lo, depth), at(right, lo, back), at(left, lo, back));
      m.dark.quad(at(left, hi, back), at(right, hi, back), at(right, hi, depth), at(left, hi, depth));
      m.alloy.quad(at(left, lo, back), at(left, hi, back), at(left, hi, depth), at(left, lo, depth));
      m.alloy.quad(at(right, lo, depth), at(right, hi, depth), at(right, hi, back), at(right, lo, back));
      const light = (seed * 13 + 11) % 41;
      const room = light < 7 ? m.warm : light < 10 ? m.cool : light < 24 ? m.glass : m.dark;
      plate(room, at, left, right, lo, hi, back);
      const pitch = w / panes;
      if (seed % 3) {
        const u = seed % 2 ? left : right - pitch;
        plate(room === m.glass ? m.dark : m.glass, at, u, u + pitch, lo, hi - .235, back + .013);
      }
      for (let i = 0; i <= panes; i++) {
        const u = left + i * pitch;
        plate(m.alloy, at, Math.max(left, u - .024), Math.min(right, u + .024), lo, hi, back + .041);
      }
      plate(m.alloy, at, left, right, hi - .26, hi - .213, back + .053);
      solid(m.alloy, at, [x, lo - .043, depth - .029], [w + .13, .086, .235]);
      if (seed % 7 === 2 || seed % 13 === 1) {
        const edge = hi - .53 - .19 * (seed % 3);
        plate(m.alloy, at, left, right, edge, hi - .25, back + .019);
        plate(m.dark, at, left, right, edge - .028, edge, back + .019);
      }
    }

    function condenser(at: Face, x: number, y: number) {
      solid(m.alloy, at, [x, y, .21], [.785, .53, .36]);
      const centre = x - .096;
      const rim = (i: number) => at(centre + .196 * Math.cos(.2 * Math.PI * i),
        y + .196 * Math.sin(.2 * Math.PI * i), .398);
      for (let i = 0; i < 10; i++) m.dark.triangle(at(centre, y, .398), rim(i), rim(i + 1));
      for (let j = -2; j <= 2; j++) {
        const h = y + .063 * j;
        plate(m.alloy, at, centre - .175, centre + .175, h, h + .018, .412);
      }
      for (const s of [-1, 1]) m.dark.strut(at(x + s * .28, y - .28), at(x + s * .28, y - .28, .43), .046);
    }

    // The projecting south arm has a broad bank of enclosed balconies
    // set into a peach panel between two continuous cream piers.
    const south = face(6), width = span(6), outer = width / 2, half = outer - 1.27;
    for (const s of [-1, 1]) {
      const u = s * half / 2;
      plate(m.lime, south, Math.min(s * half, s * outer), Math.max(s * half, s * outer), 0, eave);
      solid(m.lime, south, [s * (half + .09), eave / 2, -.072], [.18, eave, .31]);
      m.alloy.strut(south(s * (outer - .4), ground, .082), south(s * (outer - .4), eave, .082), .105, 6);
      for (let k = 0; k < 6; k++) {
        const y = k * step, seed = 15 + s * 8 + k;
        bay(south, u - half / 2, u + half / 2, y, half - .25, seed, 5, .85, 2.54, -.17, m.ochre);
        if ([7, 10, 25].includes(seed)) {
          for (const h of [.82, 1.63, 2.55]) {
            m.alloy.chain([south(u - 1.61, y + h, -.35), south(u - 1.61, y + h, .09),
              south(u + 1.61, y + h, .09), south(u + 1.61, y + h, -.35)], .037);
          }
          for (let j = -8; j <= 8; j++) {
            const x = u + 1.61 * j / 8;
            m.alloy.strut(south(x, y + .82, .09), south(x, y + 2.55, .09), .024);
          }
        } else if (k > 0 && (seed % 3 === 2 || seed === 27)) {
          for (const dx of [-1.49, 1.49]) {
            m.dark.chain([south(u + dx, y + 1.23, -.35), south(u + dx, y + 1.23, .9),
              south(u + dx, y + .72, -.19)], .038);
          }
          for (const d of [.55, .86]) m.alloy.strut(south(u - 1.56, y + 1.24, d), south(u + 1.56, y + 1.24, d), .035);
        }
      }
    }
    solid(m.lime, south, [0, eave / 2, -.17], [.14, eave, .124]);

    // Follow the two unequal returns of the T independently. Windows on
    // the short shoulders face the same courtyards as the front balconies.
    for (const i of [0, 1, 3, 4, 5, 7]) {
      const at = face(i), h = span(i) / 2;
      for (let k = 0; k < 6; k++) {
        const y = k * step, seed = i * 17 + k;
        if (i === 0 || i === 4) {
          bay(at, -h, h, y, 1.72, seed, 3, .86, 2.39);
        } else if (i === 1 || i === 3) {
          const x = i === 1 ? 1.73 : -1.73;
          plate(m.lime, at, -h, x - 1.23, y, y + step);
          plate(m.lime, at, x + 1.23, h, y, y + step);
          bay(at, x - 1.23, x + 1.23, y, 1.19, seed, 2, .88, 2.38);
          if (k && seed % 3 === 0) condenser(at, x, y + .435);
        } else {
          const middle = i === 5 ? -.57 : .57;
          bay(at, -h, middle, y, i === 5 ? 1.37 : 2.14, seed, 3, .93, 2.36);
          bay(at, middle, h, y, i === 5 ? 2.14 : 1.37, seed + 22, 3, .93, 2.36);
          if (k && seed % 5 !== 2) condenser(at, (i === 5 ? 1 : -1) * (1.76 + .31 * (seed % 3)), y + .47);
        }
        if (k) plate(m.alloy, at, -h, h, y + .023, y + .055, .014);
      }
      if (i === 1 || i === 3) {
        const u = (i === 1 ? -1 : 1) * (h - .34);
        m.alloy.strut(at(u, ground, .085), at(u, eave, .085), .107, 6);
      }
    }

    // Single north entrance, half-level stair lights and a shallow canopy.
    const north = face(2), rear = span(2) / 2;
    for (const s of [-1, 1]) {
      const mid = s * 4.1;
      solid(m.lime, north, [s * 1.44, eave / 2, .14], [.19, eave, .32]);
      m.alloy.strut(north(s * 1.72, ground, .078), north(s * 1.72, eave, .078), .104, 6);
      for (let k = 0; k < 6; k++) {
        const y = k * step, seed = 175 + 9 * s + k;
        bay(north, Math.min(s * 1.53, mid), Math.max(s * 1.53, mid), y, 1.05, seed, 2, 1.16, 2.3);
        bay(north, Math.min(mid, s * rear), Math.max(mid, s * rear), y, 1.98, seed + 31);
        if (k && [167, 170, 186, 189].includes(seed)) condenser(north, s * 6.15, y + .41);
      }
    }
    for (let k = 1; k < 6; k++) bay(north, -1.35, 1.35, k * step, 1.57, k + 90, 3, .3, 1.67, .23);
    plate(m.lime, north, -1.35, 1.35, 0, step, .23);
    solid(m.dark, north, [0, 1.1, .262], [1.89, 2.2, .11]);
    for (const s of [-1, 1]) {
      const x = .44 * s;
      plate(m.glass, north, x - .39, x + .39, .43, 2.05, .33);
      solid(m.alloy, north, [s * .126, 1.06, .369], [.042, .49, .082]);
    }
    solid(m.lime, north, [0, 2.37, .71], [3.06, .15, 1.54]);
    solid(m.warm, north, [0, 2.27, .85], [.59, .054, .23]);
    solid(m.dark, north, [0, ground / 2, .51], [2.9, -ground, 1.02]);
    for (let j = 1; j <= 3; j++) {
      const top = ground * j / 4, bottom = ground - .08;
      solid(m.alloy, north, [0, (top + bottom) / 2, .86 + .32 * j], [2.9, top - bottom, .32]);
    }

    // The two valleys run from the re-entrant corners to the common ridge.
    // Extend the eaves at each surveyed angle, preserving the skew south arm.
    const loop = [plan[plan.length - 1], ...plan, plan[0]];
    const over = plan.map((_, i) => offsetPoint(loop, i + 1, -.28));
    g.extrude({ points: over }, grade + eave - .16, .16, m.lime.material);
    const lifted = (p: Point, y: number): Vec3 => [p[0], y, p[1]];
    const [sw, a, b, c, d, se, e, f] = over.map(p => lifted(p, eave));
    const peak = eave + 2.38;
    const west = between(over[1], over[2], .5), east = between(over[3], over[4], .5);
    const w = lifted(west, peak), t = lifted(east, peak);
    const centre = lifted(between(west, east, .5), peak);
    const fore = lifted(between(over[6], over[7], .5), peak);
    m.red.quad(b, w, t, c);
    m.red.quad(sw, centre, w, a);
    m.red.quad(d, t, centre, se);
    m.red.quad(f, fore, centre, sw);
    m.red.quad(se, centre, fore, e);
    m.red.chain([w, centre, t], .184, 8);
    m.red.strut(centre, fore, .19, 8);
    for (const p of [sw, se]) m.red.strut(p, centre, .126, 6);
    for (const [l, r, top] of [[b, a, w], [d, c, t], [f, e, fore]]) {
      m.lime.triangle(l, r, top);
      m.lime.chain([l, top, r], .16);
    }
    for (const i of [1, 3, 6]) {
      const at = face(i);
      plate(m.dark, at, -.38, .38, eave + .62, eave + 1.19, .296);
      for (let k = 0; k < 4; k++) {
        const y = eave + .68 + k * .126;
        plate(m.alloy, at, -.37, .37, y, y + .043, .312);
      }
    }

    // A small gabled stair vent set into the north pitch.
    const low = eave + .1, high = eave + .94;
    const left = north(-.96, high, .24), right = north(.96, high, .24);
    const apex = north(0, high + .51, .24), back = north(0, high + .51, -2.74);
    const u = north(-.96, high, -2.74), v = north(.96, high, -2.74);
    plate(m.lime, north, -.96, .96, eave, high, .24);
    m.lime.triangle(left, right, apex);
    m.lime.triangle(north(-.96, eave, .24), left, u);
    m.lime.triangle(north(.96, eave, .24), v, right);
    m.red.quad(left, apex, back, u);
    m.red.quad(right, v, back, apex);
    m.lime.chain([left, apex, right], .127);
    plate(m.dark, north, -.34, .34, low + .05, high - .12, .26);
    for (let k = 0; k < 5; k++) {
      const y = low + .1 + .127 * k;
      plate(m.alloy, north, -.33, .33, y, y + .048, .281);
    }

    // Existing planting strips east of the house and in the two corners.
    function planting(at: Face, u: number, d: number, width: number, height: number) {
      solid(m.dark, at, [u, ground + .05, d], [width, .28, 1.36]);
      for (const s of [-1, 1]) solid(m.alloy, at, [u, ground + .17, d + s * .653], [width, .14, .085]);
      const crown = (x: number, y: number, z: number, r: number, detail: number) => {
        const shape = new IcosahedronGeometry(1, detail).rotateY(x * 1.73).rotateZ(z * .5);
        shape.scale(r, r * (detail ? 1.24 : .86), r * .94);
        const p = at(x, ground + y, z);
        p[1] += grade;
        g.add(shape, m.leaf.material, p);
      };
      for (let j = 0; j < 6; j++) crown(u + (j - 2.5) * width / 6, .54, d + .088 * Math.cos(j * 2), .56 + .08 * Math.sin(j), 0);
      m.dark.strut(at(u, ground + .15, d), at(u, ground + height * .72, d), .19, 7);
      for (let j = 0; j < 4; j++) {
        const angle = j * 2.42, x = u + .85 * Math.cos(angle), z = d + .76 * Math.sin(angle);
        const y = height * (.65 + j * .052);
        m.dark.strut(at(u, ground + height * .35, d), at(x, ground + y, z), .105, 5);
        crown(x, y, z, height * .236, 1);
      }
    }
    planting(face(3), .82, 2.64, 5.37, 7.1);
    planting(face(7), -.59, 2.07, 4.2, 4.84);
    for (const batch of Object.values(m)) batch.flush(geometry => geometry.translate(0, grade, 0));
    return site.group();
  },
};
