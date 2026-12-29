import {
  between, block, front, length, offsetPoint, panel, planPoint, sides,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Junkang Financial Plaza. CCTN's north-up site drawing marks the east
// petal 9F. The rotated drawings show its long southeast shop and the
// concave outer face of the bridge to the south petal.
// https://www.gooood.cn/shanghai-junkang-finacial-plaza-by-cctn-architectural-design.htm
// https://m.fx361.com/news/2021/0415/20110165.html  4.5 m storeys
// https://www.forcitis.com/case/office-hotel/201  2.2 + 0.8 m curtain modules
// https://www.openstreetmap.org/relation/14895239  east outer ring only
const origin: Point = [-3019, 8932];
const survey: Plan = [
  [19.1, -.9], [7.6, -19.4], [5.5, -22.3], [1.1, -22.8], [-2.7, -21.4],
  [-16.5, -13.3], [-17.3, 8.4], [-4.2, 18.1], [-1.8, 19.6], [.6, 19.5],
  [3, 18.7], [6.2, 16.4],
];
const up = ([x, z]: Point, y: number): Vec3 => [x, y, z];

function parallel(ring: Plan, out: number) {
  const chain = [ring[ring.length - 1], ...ring, ring[0]];
  return ring.map((_, i) => offsetPoint(chain, i + 1, -out));
}

function fillet(a: Point, b: Point, c: Point, d: Point): Plan {
  return Array.from({ length: 6 }, (_, i) => {
    const t = i / 5;
    const mid = between(b, c, t);
    return between(between(between(a, b, t), mid, t), between(mid, between(c, d, t), t), t);
  });
}

// On the court the cores and connecting faces stay put. Only the point
// facing Yaolong Road unfolds from level 4 to 9. Fit the intermediate
// throws to the third-floor and ninth-floor drawings.
function petal(floor: number): Plan {
  const p = survey, t = (9 - floor) / 6;
  const inset = t * t * (3 - 2 * t);
  const tip = between(p[0], [12.9, .12], inset);
  const south = between(p[11], [5.3, 15.7], inset);
  const north = between(p[1], [6.1, -18.1], inset);
  return [
    tip, ...fillet(south, between(p[9], p[10], 1.36), between(p[9], p[8], 1.26), p[7]),
    p[6], p[5], ...fillet(p[4], between(p[4], p[3], 1.32), between(p[1], p[2], 1.45), north),
  ];
}

// The outer return bows toward the garden, the inside follows a chord.
// Each end lands 0.65 m behind its own glass line, including the slightly
// different bearings of the two surveyed bridge faces.
function southLink(): Plan {
  const from = front(survey[7], survey[6]);
  const to = front([-27.2, 22], [-11.8, 34.8]);
  const turn = (f: Face, sign: number) => planPoint(f, sign * 5.4, -.65);
  const a = turn(from, 1), b = turn(to, -1);
  const axis = front(a, b), span = length(a, b);
  const curve = Array.from({ length: 9 }, (_, i) =>
    planPoint(axis, span * (.5 - i / 8), -1.15 * Math.sin(Math.PI * i / 8)));
  return [...curve, turn(to, 1), turn(from, -1)];
}

export const bankG07: ShanghaiSite = {
  // G02 owns the shared relation. A Map keyed by relation id would lose
  // four of the five independent rings.
  key: 'bankG07', ways: [], requires: ['relation/14895239'],
  build(lots, material) {
    const { g, finish, group } = block('Junkang east petal and south link', origin, lots, material);
    g.group.position.y = -.44;
    const glass = new Members(g, architecturalGlass(finish('Solar glass', 0x476675, .23, .17)));
    const shade = new Members(g, finish('Shaded rooms and gaskets', 0x293e4b, .23, .46, .029));
    const alloy = new Members(g, finish('Champagne sunshades', 0xd6c5a9, .48, .29, .092));
    const silver = new Members(g, finish('Glazing posts', 0xa59b8d, .54, .28, .063));
    const amber = new Members(g, finish('Warm office returns', 0xbba486, .11, .45, .63));
    const frost = new Members(g, finish('Cool office blinds', 0x91a6ae, .14, .43, .45));
    const lamp = new Members(g, finish('Recessed lights', 0xffdfae, .08, .31, 1.32));
    const stone = new Members(g, finish('Deck and services', 0x999c99, .07, .69, .026));
    const green = new Members(g, finish('Low planted roofs', 0x546a3f, .01, .82, .018));

    function course(m: Members, lower: Plan, low: number, high: number, upper = lower) {
      lower.forEach((a, i) => {
        const j = (i + 1) % lower.length;
        m.quad(up(a, low), up(upper[i], high), up(upper[j], high), up(lower[j], low));
      });
    }
    function slab(m: Members, ring: Plan, bottom: number, top: number) {
      g.extrude({ points: ring }, bottom, top - bottom, m.material);
    }
    function strip(m: Members, f: Face, l: number, r: number, lo: number, hi: number, d: number) {
      m.quad(f(l, lo, d), f(r, lo, d), f(r, hi, d), f(l, hi, d));
    }
    function shelf(ring: Plan, y: number, depth: number) {
      const edge = parallel(ring, depth), lens = parallel(ring, depth - .09);
      course(alloy, edge, y + .13, y + .13, ring);
      course(alloy, edge, y, y + .13);
      course(lamp, lens, y, y, edge);
      course(silver, ring, y, y, lens);
    }

    // Each pair of panes has a real rear wall behind the transparent skin.
    // Curtains, dividers and strip lights vary in small office groups.
    function offices(floor: number) {
      const y = (floor - 1) * 4.5;
      const ring = petal(floor), inside = parallel(ring, -1.42);
      slab(shade, parallel(ring, .07), y - .4, y);
      course(glass, ring, y + .28, y + 4.05);
      course(shade, ring, y, y + .28);
      course(shade, ring, y + 4.05, y + 4.1);
      shelf(ring, y + .35, .76);
      shelf(ring, y + 3.92, .61);
      sides(ring, (a, b, side, width) => {
        const f = front(a, b), n = Math.max(1, Math.round(width / 3)), pitch = width / n;
        const rear = (t: number) => between(inside[side], inside[(side + 1) % ring.length], t);
        for (let k = 0; k < n; k++) {
          const left = k * pitch - width / 2, right = left + pitch;
          const code = (floor * 13 + side * 7 + Math.floor(k / 2) * 5) % 11;
          const room = code < 3 ? shade : code < (floor < 7 ? 9 : 5) ? amber : frost;
          const l = rear(1 - k / n), r = rear(1 - (k + 1) / n);
          room.quad(up(l, y), up(r, y), up(r, y + 4.1), up(l, y + 4.1));
          if (code >= 3) {
            strip(lamp, f, left + .18, right - .2, y + 3.32, y + 3.39, -.69);
            if (code % 3 === 1) strip(shade, f, left + .12, right - .12, y + .33, y + .85, -.46);
          }
          if (!(k % 2))
            shade.quad(up(l, y), f(left, y, -.09), f(left, y + 4.1, -.09), up(l, y + 4.1));
          for (const u of [left, left + pitch * 2.2 / 3]) {
            silver.strut(f(u, y + .44, .059), f(u, y + 3.96, .059), .073);
          }
          if (!(k % 2)) {
            silver.strut(f(left, y + .34, 0), f(left, y + .34, .64), .076, 4, .105);
          }
        }
      });
    }
    for (let level = 3; level <= 9; level++) offices(level);

    // The low southeast shop has a planted roof. The office lobby faces
    // the central garden, with its round vestibule under a shallow canopy.
    const lower = petal(3);
    const shops: Plan = [[4.8, -16.2], [34.75, 26.2], [12.52, 33.76], [-5.4, 16.1]];
    const lobby = front(survey[6], survey[5]);
    function storefront(ring: Plan, h: number, shop: boolean) {
      slab(stone, parallel(ring, .19), -.45, .04);
      slab(shade, parallel(ring, -2.44), .04, h - .38);
      course(glass, ring, 3.4, h - .4);
      course(silver, ring, 3.29, 3.4);
      sides(ring, (a, b, i, w) => {
        if (shop && i === 3) return;
        const f = front(a, b), n = Math.max(1, Math.round(w / 2.06));
        const entrance = !shop && a === survey[6];
        if (entrance) {
          strip(glass, f, -w / 2, -1.25, .04, 3.29, 0);
          strip(glass, f, 1.25, w / 2, .04, 3.29, 0);
        } else strip(glass, f, -w / 2, w / 2, .04, 3.29, 0);
        for (let j = 0; j < n; j++) {
          const u = w * (j / n - .5), step = w / n;
          const lintel = entrance && Math.abs(u) < 1.57 ? 3.29 : .04;
          silver.strut(f(u, lintel, .045), f(u, h - .4, .045), .084);
          if (j && j < n - 1) {
            strip((j + i) % 5 ? amber : frost, f, u, u + step, .24, h - .61, -1.86);
            strip(lamp, f, u + .12, u + step - .12, h - 1.1, h - .98, -.72);
          }
        }
      });
    }
    storefront(lower, 9, false);
    storefront(shops, 6.4, true);
    slab(alloy, parallel(shops, .57), 6, 6.4);
    slab(green, parallel(shops, -.95), 6.4, 6.51);
    course(glass, shops, 6.4, 7.44);
    course(silver, shops, 7.44, 7.52);
    sides(shops, (a, b, side, w) => {
      if (side === 3) return;
      const f = front(a, b), n = Math.ceil(w / 3.2);
      for (let j = 0; j < n; j++) {
        const u = (j / n - .5) * w;
        silver.strut(f(u, 6.4), f(u, 7.47), .058);
      }
      if (side === 0 || side === 1) {
        const u = side === 0 ? -w * .27 : 0;
        panel(g, f, [5.08, .24, 1.46], [u, 3.39, .71], silver.material);
        strip(lamp, f, u - 2.38, u + 2.38, 3.32, 3.38, 1.456);
        for (const x of [-1.82, 0, 1.82])
          silver.strut(f(u + x, .04, .12), f(u + x, 3.33, .12), .105);
        for (const x of [-.18, .18])
          alloy.strut(f(u + x, .82, .19), f(u + x, 1.82, .19), .048);
      }
    });
    panel(g, lobby, [8.54, .32, 3.48], [0, 3.68, 1.45], alloy.material);
    panel(g, lobby, [9.6, .16, 4.1], [0, -.028, 1.8], stone.material);
    for (const u of [-3.19, 3.19]) {
      silver.strut(lobby(u, .05, 2.5), lobby(u, 3.53, 2.5), .19, 8);
      lamp.strut(lobby(u, 3.47, .36), lobby(u, 3.47, 2.8), .076);
    }
    const drum = Array.from({ length: 16 }, (_, i) => {
      const a = i * Math.PI / 8;
      return planPoint(lobby, Math.cos(a) * 1.57, .91 + Math.sin(a) * 1.57);
    });
    slab(silver, drum, 3.08, 3.28);
    for (const i of [0, 1, 2, 5, 6, 7])
      glass.quad(up(drum[i], .06), up(drum[i], 3.08), up(drum[i + 1], 3.08), up(drum[i + 1], .06));
    for (const i of [0, 3, 5, 8]) silver.strut(up(drum[i], .06), up(drum[i], 3.08), .073);
    for (const i of [1, 5, 9, 13]) {
      const centre = planPoint(lobby, 0, .91);
      glass.quad(up(centre, .06), up(drum[i], .06), up(drum[i], 3.08), up(centre, 3.08));
      silver.strut(up(drum[i], .06), up(drum[i], 3.08), .048);
    }

    // Both glazed bridges land on the same two structural faces. The
    // open space between them is over the two-storey shopping passage.
    const bridge = southLink();
    for (const h of [0, 31.5]) {
      const roof = h + 9;
      slab(alloy, bridge, h - .42, h + .13);
      slab(silver, bridge, h + 4.21, h + 4.52);
      slab(alloy, bridge, roof - .48, roof);
      course(glass, bridge, h + .13, h + 4.21);
      course(glass, bridge, h + 4.52, roof - .48);
      slab(shade, parallel(bridge, -1.72), h + .13, roof - .48);
      sides(bridge, (a, b, side, w) => {
        if (side === 8 || side === 10) return;
        const f = front(a, b), n = Math.max(1, Math.round(w / 1.86));
        for (let j = 0; j < n; j++) {
          const u = (j / n - .5) * w;
          silver.strut(f(u, h + .13, .04), f(u, roof - .48, .04), .087);
          for (const y of [h + 3.77, h + 8.05]) {
            const backing = (side + j + Math.round(y)) % 5;
            if (backing) strip(backing === 1 || h ? frost : amber, f, u, u + w / n, y - 3.53, y + .29, -1.26);
            strip(lamp, f, u + .16, u + w / n - .16, y, y + .085, -.48);
          }
        }
      });
      slab(green, parallel(bridge, -.83), roof, roof + .13);
      course(glass, bridge, roof, roof + .96);
      course(silver, bridge, roof + .96, roof + 1.04);
    }

    // The three elevation datums are the office roof, open crown and
    // service enclosure. Plant layouts and the light distribution are estimates.
    const roof = petal(9), rim = parallel(roof, -.72);
    slab(alloy, roof, 40.1, 40.5);
    slab(stone, parallel(roof, -.21), 40.5, 40.58);
    course(glass, rim, 40.58, 41.73);
    course(silver, rim, 41.73, 41.81);
    shelf(rim, 43.27, .35);
    sides(rim, (a, b, _, w) => {
      const n = Math.max(1, Math.round(w / 4.4));
      for (let i = 0; i < n; i++) {
        const p = between(a, b, i / n);
        alloy.strut(up(p, 40.58), up(p, 43.4), .206);
      }
    });
    g.box([9.1, 4.55, 14.8], [-4.3, 42.855, -.85], stone.material);
    g.box([9.43, .22, 15.04], [-4.3, 45.24, -.85], alloy.material);
    for (const x of [-8.88, .28]) {
      g.box([.12, 1.88, 9.86], [x, 43.44, -.9], shade.material);
      for (let i = 0; i < 8; i++)
        g.box([.22, .081, 9.86], [x, 42.68 + i * .22, -.9], silver.material);
    }
    // A low trunk and four rectangular branches connect the fan casings
    // to the plant room. The opposite bank has screened service intakes.
    g.box([1.06, .83, 15.14], [1.74, 41.05, 0], silver.material);
    for (const z of [-7.1, -2.4, 2.3, 7]) {
      g.box([4.31, .62, .81], [2.21, 41.08, z], alloy.material);
      g.box([3.55, 1.51, 3.48], [5.6, 41.335, z], stone.material);
      const fan: Plan = Array.from({ length: 12 }, (_, i) =>
        [5.6 + 1.25 * Math.cos(i * Math.PI / 6), z + 1.25 * Math.sin(i * Math.PI / 6)]);
      slab(shade, fan, 42.09, 42.22);
      for (let i = 0; i < 6; i++)
        silver.strut(up(fan[i], 42.24), up(fan[i + 6], 42.24), .057);
      g.box([2.46, 1.77, 3.11], [-11.58, 41.465, z], silver.material);
      g.box([2.14, .12, 2.68], [-11.58, 42.41, z], shade.material);
      for (let i = -3; i <= 3; i++)
        silver.strut([-12.68, 42.51, z + i * .34], [-10.48, 42.51, z + i * .34], .088);
    }
    for (const part of [glass, shade, alloy, silver, amber, frost, lamp, stone, green]) part.flush();
    const model = group();
    model.userData.reconstruction = {
      source: 'OSM relation/14895239 east polygon, CCTN floor plans and elevations, FORCITIS curtain wall study',
      storeys: 9, floorHeight: 4.5, roof: 40.5, screen: 43.4, plantRoom: 45.35,
      estimated: ['intermediate cantilevers', 'shop fronts', 'south link curvature', 'roof equipment', 'lighting'],
    };
    return model;
  },
};
