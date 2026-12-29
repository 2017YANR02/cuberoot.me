import type { Mesh } from 'three';
import { between, block, front, length, sides, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';

// West Bund Star Complex, 158 Longqi Road. The OSM polygon encloses the
// whole complex. The tall building occupies just the western part.
// https://www.openstreetmap.org/way/1446460218
// https://www.skyscrapercenter.com/building/west-bund-star-complex/46247
// https://m.thepaper.cn/baijiahao_19385038 (east elevation, built form)
// https://www.canxingdasha.cn/static/picture/44.jpg (section and garden levels)
// https://www.biwuke.com/056/anliinfo/37.html (street and courtyard photos)
// Sizes of bays, recesses, plant, studio rigging and lighting are estimates.
const way = 1446460218;
const lobby = 12.2, pitch = 4.5, crown = 101;
const level = (floor: number) => lobby + (floor - 3) * pitch;
const rect = (l: number, r: number, b: number, f: number): Plan => [[l, b], [r, b], [r, f], [l, f]];

function site(lots: Lot, material: MaterialFactory) {
  const [ne, se, sw] = lots.get('way/' + way)!.points;
  const { g, group, finish } = block('Canxing Tower and glass studio', between(ne, sw, .5), lots, material);
  // Looking from the lawn, local +x is towards the north, +z towards the river.
  const yaw = Math.atan2(se[1] - ne[1], ne[0] - se[0]);
  const glass = new Members(g, curtain(finish('office units', 0x526c83, .43, .21, .006), 'laminate'));
  const clear = new Members(g, architecturalGlass(finish('studio glazing', 0xa1bec3, .34, .15)));
  const silver = new Members(g, finish('satin fins', 0xb6c1c9, .55, .34, .055));
  const chalk = new Members(g, finish('ivory cladding', 0xe2e2db, .26, .41, .044));
  const steel = new Members(g, finish('recesses and plant', 0x364550, .36, .44, .023));
  const warm = new Members(g, finish('lobby and stage lamps', 0xffdc9b, .14, .35, 1.78));
  const red = new Members(g, finish('red courtyard arch', 0xc62a35, .32, .4, .24));
  const paving = finish('terrace paving', 0xa49c8e, .07, .81, .018);
  const leaf = finish('planter crowns', 0x637949, .02, .86);
  const railCorners = new Set<string>();
  const rail = (a: Point, b: Point, y: number) => {
    const f = front(a, b), r = length(a, b) / 2;
    sheet(clear, f, y + .05, y + 1.12, -r, r, 0);
    silver.strut(f(-r, y + 1.13), f(r, y + 1.13), .077);
    for (let i = 0, n = Math.ceil(r * .58); i <= n; i++) {
      // Open rail runs share corner posts only where adjoining runs meet.
      if (i === 0 || i === n) {
        const corner = [y, ...(i === 0 ? b : a)].join(',');
        if (railCorners.has(corner)) continue;
        railCorners.add(corner);
      }
      const u = (2 * i / n - 1) * r;
      silver.strut(f(u, y), f(u, y + 1.13), .043);
    }
  };
  const planter = (x: number, y: number, z: number, w: number, d: number) => {
    g.box([w, .41, d], [x, y + .205, z], paving);
    g.box([w - .12, .35, d - .12], [x, y + .57, z], leaf);
  };
  const complete = () => {
    for (const batch of [glass, clear, silver, chalk, steel, warm, red]) batch.flush();
    // The preview reads raw positions and Blender expects a translation-only anchor.
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  };
  return { g, glass, clear, silver, chalk, steel, warm, red, paving, planter, rail, complete };
}
type Site = ReturnType<typeof site>;

// Three visible sides per pressure cap. Keep the narrow returns so they
// catch light even where the view runs almost parallel to the facade.
function fin(m: Members, face: Face, x: number, lo: number, hi: number, w: number, projection: number) {
  const l = x - w / 2, r = x + w / 2;
  sheet(m, face, lo, hi, l, r, projection);
  for (const [u, back, tip] of [[l, 0, projection], [r, projection, 0]]) {
    m.quad(face(u, lo, back), face(u, lo, tip), face(u, hi, tip), face(u, hi, back));
  }
}

function tower(s: Site) {
  const { g, glass, steel, silver, chalk, warm, rail, planter } = s;
  const back = -42.6, east = -9.4, left = -26.25, right = 26.25;
  const south = rect(left, 6.75, back, east), north = rect(9.75, right, back, east);
  // The garden floors wrap the ends of the plate. Their deepest cuts are
  // real openings bounded by the column line and an inset office wall.
  function skin(plan: Plan, start: number, top: number, zone: number, joint = false) {
    const lo = level(start);
    sides(plan, (a, b, i, w) => {
      const f = front(a, b), r = w / 2;
      // No windows, fins or louvers on the shared walls. Only the two
      // short returns of the slot are exposed outside the garden floors.
      if (a[0] === b[0] && (joint || a[0] === 6.75 || a[0] === 9.75)) {
        if (joint) sheet(steel, f, lo, top, -r, r, 0);
        else if (w > 32) {
          sheet(steel, f, lo, top, -r, -r + 1.17, 0);
          sheet(steel, f, lo, top, r - 1.17, r, 0);
        }
        return;
      }
      const bays = Math.max(1, Math.round(w / (zone === 2 ? 1.5 : 1.23)));
      const origin = zone * 53 + i * 29;
      const high = Math.min(top, level(20));
      sheet(glass, f, lo, high, -r, r, 0, origin, start, origin + bays, 3 + (high - lobby) / pitch);
      // The top occupied floor is taller. Continue its glazing in front
      // of the plant deck up to a narrow screened cornice.
      if (top > high) {
        sheet(glass, f, high, 98.9, -r, r, 0, origin, 20, origin + bays, 21);
        sheet(steel, f, 98.9, top, -r, r, 0);
      }
      for (let j = 0; j <= bays; j++) {
        const u = -r + j * w / bays;
        fin(silver, f, u, lo, top, joint ? .06 : .089, joint ? .09 : .217);
      }
      for (let h = lo; h < high - .1; h += pitch) {
        sheet(silver, f, h + .03, h + .107, -r, r, .027);
        sheet(steel, f, h + .107, h + .52, -r, r, .024);
        if (joint || w < 10) continue;
        // The dark ventilation sashes fall on a few persistent vertical axes.
        for (let j = 3; j < bays; j += 7) {
          const u = -r + (j + .5) * w / bays, y = h + 2.85;
          if ((Math.round((h - lobby) / pitch) + j + zone) % 4 === 0) continue;
          sheet(steel, f, y, y + .22, u - .5, u + .5, .07);
          silver.quad(f(u - .5, y, .135), f(u + .5, y, .135), f(u + .5, y + .15, .019), f(u - .5, y + .15, .019));
        }
      }
      if (top === crown) {
        for (let y = 99.07; y < crown - .3; y += .46) sheet(silver, f, y, y + .104, -r, r, .051);
        sheet(chalk, f, crown - .32, crown, -r, r, .231);
      }
    });
  }
  // The slender slot between the 33 m and 16.5 m parts is set back on
  // both broad faces. The exposed vertical end of each block reads through it.
  skin(rect(6.75, 9.75, back + 1.16, east - 1.16), 3, 99.7, 3, true);
  skin([[left, back], [6.75, back], [6.75, east], [-10, east], [-10, -16.6], [left, -16.6]], 3, level(5), 1);
  skin(south, 5, level(11), 1);
  skin(rect(-18.4, 6.75, back + 3.8, east - 4.75), 11, level(13), 1);
  skin(south, 13, crown, 1);
  skin(north, 3, level(7), 2);
  skin(rect(9.75, 18.8, back + 2.9, east - 3.4), 7, level(9), 2);
  skin(north, 9, crown, 2);

  for (const [floor, l, r, z] of [[3, left, -10, -16.6], [7, 9.75, right, back], [11, left, 6.75, back]]) {
    const y = level(floor), w = r - l, d = east - z, x = (l + r) / 2;
    g.box([w, .27, d], [x, y - .135, z + d / 2], s.paving);
    g.box([w, .32, d], [x, y + 2 * pitch + .14, z + d / 2], steel.material);
    const outer = floor === 7 ? r : l;
    rail([l, east], [r, east], y);
    rail([outer, z], [outer, east], y);
    if (floor !== 3) rail([l, z], [r, z], y);
    for (const col of [l + 1.24, r - 1.24, ...(w > 20 ? [x - 4.9, x + 4.9] : [])]) {
      g.box([1.18, 9, 1.1], [col, y + 4.5, east - 1.21], chalk.material);
      warm.strut([col - .56, y + 8.84, east - 2.18], [col + .56, y + 8.84, east - 2.18], .074);
    }
    if (floor !== 3) for (const depth of [-40.8, -31, -21]) {
      g.box([1.13, 9, 1.14], [outer + Math.sign(x - outer) * 1.24, y + 4.5, depth], chalk.material);
    }
    planter(x, y, east - .745, w * .35, .89);
  }
  // The plant deck sits entirely behind the projecting upper screen.
  g.box([52.43, .35, 30.81], [0, 97.03, -26], steel.material);
  g.box([22, 2.8, 9], [-1, 98.6, -25.6], silver.material);
  for (const z of [-36.4, -15.6]) for (const x of [-17, -10, -3, 4, 11, 18]) {
    g.box([5.7, 1.86, 4.27], [x, 98.12, z], silver.material);
    for (let i = -3; i <= 3; i++) {
      const v = z + i * .49;
      steel.quad([x - 2.5, 99.06, v + .16], [x + 2.5, 99.06, v + .16],
        [x + 2.5, 99.13, v - .16], [x - 2.5, 99.13, v - .16]);
    }
  }
}

function podium(s: Site) {
  const { g, silver, steel, glass, clear, chalk, warm, paving, rail, planter } = s;
  // A transparent double-height lobby behind piers at the foot of the tower.
  g.box([52.51, .37, 33.21], [0, lobby - .19, -26], steel.material);
  g.box([27.6, lobby, 11.75], [0, lobby / 2, -26], steel.material);
  sides(rect(-24.6, 24.6, -39.8, -11.6), (a, b, i, w) => {
    const f = front(a, b), r = w / 2, n = Math.round(w / 1.61);
    sheet(clear, f, .08, lobby, -r, r, 0);
    // Closed loops leave the final mullion to the adjoining face.
    for (let j = 0; j < n; j++) {
      const u = j * w / n - r;
      silver.strut(f(u, .07), f(u, lobby), .119);
    }
    for (const y of [3.25, 6.38, 9.5]) silver.strut(f(-r, y), f(r, y), .113);
    for (let j = 0; j < 5; j++) {
      const u = (j - 2) * w / 5;
      warm.strut(f(u - 1.54, 11.84, -3), f(u + 1.54, 11.84, -3), .145);
    }
    if (i % 2) return;
    for (let j = -2; j <= 2; j++) {
      const u = j * 1.64;
      steel.strut(f(u, .06, .154), f(u, 3.25, .154), .14);
      if (j) silver.strut(f(u - .35 * Math.sign(j), .78, .27), f(u - .35 * Math.sign(j), 1.62, .27), .061);
    }
    for (const u of [-22, -13.4, -5, 5, 13.4, 22]) chalk.strut(f(u, 0, 1.41), f(u, lobby, 1.41), 1.12);
    g.box([10.74, .23, 4.2], f(0, 3.46, 1.52), silver.material);
    warm.strut(f(-4.7, 3.31, 3.36), f(4.7, 3.31, 3.36), .095);
  });

  // Upper retail ring, open along the east-west route at street level.
  const bridge: Plan = [[-42.7, -42.5], [-26.4, -42.5], [-26.4, 22], [5.5, 22],
    [5.5, 42.6], [-42.7, 42.6]];
  const link = rect(26.4, 42.7, -42.5, 7.8);
  for (const plan of [bridge, link]) {
    g.extrude({ points: plan }, 5.4, .47, steel.material);
    g.extrude({ points: plan }, 13.32, .32, paving);
    sides(plan, (a, b, i, w) => {
      const f = front(a, b), r = w / 2, bays = Math.round(w / 1.29);
      sheet(glass, f, 7.66, 10.96, -r, r, 0, i * 37, 0, i * 37 + bays, 1);
      for (const [lo, hi] of [[5.46, 7.66], [10.96, 13.67]]) sheet(chalk, f, lo, hi, -r, r, .033);
      for (let j = 0; j <= bays; j++) {
        const u = j * w / bays - r;
        fin(j % 3 ? silver : chalk, f, u, 5.46, 13.67, .093, j % 4 ? .209 : .33);
      }
      if (w > 18) rail(a, b, 13.66);
    });
  }
  for (const dir of [-1, 1]) {
    const end = dir < 0 ? 34 : 30;
    sides(rect(dir * 34 - 6, dir * 34 + 6, -40, end), (a, b, i, w) => {
      const f = front(a, b), r = w / 2, bays = Math.max(2, Math.round(w / 2.07));
      sheet(glass, f, .06, 5.41, -r, r, 0, 91 + i * 29, 1, 91 + i * 29 + bays, 2);
      for (let j = 0; j < bays; j++) {
        const u = j * w / bays - r;
        steel.strut(f(u, .06), f(u, 5.4), .141);
      }
      warm.strut(f(-r, 4.94, .117), f(r, 4.94, .117), .071);
    });
    for (let j = 0; j < 8; j++) {
      const z = -37 + j * 10.85;
      g.box([.79, 5.46, .79], [dir * 41, 2.73, z], chalk.material);
    }
    for (const z of [-33, -20, -7]) planter(dir * 40.8, 13.64, z, 1.24, 10.3);
    g.box([11, 3.61, 15], [dir * 34.1, 15.45, -29], steel.material);
    for (let i = 0; i <= 8; i++) {
      silver.strut([dir * 39.65, 13.96 + i * .382, -36.5], [dir * 39.65, 13.96 + i * .382, -21.5], .108);
    }
  }
  for (const x of [-23, -12, 4]) chalk.strut([x, .08, 39.3], [x, 5.44, 39.3], .82);
  for (const x of [-21, -11]) planter(x, 13.64, 39.9, 8, 1.24);
  g.box([10, 3.34, 8], [-27.8, 15.31, 30.3], steel.material);
  for (let j = 0; j < 11; j++) silver.strut([-32.8 + j, 13.64, 34.32], [-32.8 + j, 16.98, 34.32], .093);
}

function studio(s: Site) {
  const { g, silver, steel, chalk, clear, warm, red, rail } = s;
  const studioPlan = rect(5.5, 42.7, 7.8, 42.6);
  for (const y of [5.4, 22.16]) g.extrude({ points: studioPlan }, y, .66, steel.material);
  sides(studioPlan, (a, b, i, w) => {
    const f = front(a, b), r = w / 2;
    sheet(clear, f, 5.38, 22.86, -r, r, 0);
    for (let j = 0; j < 16; j++) {
      const u = j * w / 16 - r;
      silver.strut(f(u, 5.38), f(u, 22.86), .084);
    }
    for (let j = 0; j <= 8; j++) {
      const y = 5.38 + j * 2.185;
      silver.strut(f(-r, y), f(r, y), .096);
    }
    for (const y of [5.41, 20.57]) sheet(silver, f, y, y + 2.22, -r, r, .028);
    for (const u of [-.41, -.14, .14, .41]) chalk.strut(f(w * u, .08, -1.52), f(w * u, 22.25, -1.52), .81);
    if (i % 2 === 0) for (const dir of [-1, 1]) {
      chalk.strut(f(dir * 5.21, 7.58, -1.54), f(-dir * 5.21, 20.71, -1.54), .89, 4, .62);
    }
    rail(a, b, 22.82);
  });
  // The stage and suspended lighting grid stay visible behind the clear box.
  g.box([26, .62, 14.75], [24.1, 6.37, 20.45], s.paving);
  g.box([28.1, 11.16, .86], [24.1, 12.18, 12.78], steel.material);
  for (const z of [16, 23, 30, 37]) {
    steel.strut([7, 19.86, z], [41.2, 19.86, z], .49);
    for (let i = 0; i < 6; i++) {
      const x = 10 + i * 5.6;
      silver.strut([x, 19.86, z], [x, 22.27, z], .112);
      warm.strut([x - .74, 19.51, z], [x + .74, 19.51, z], .185);
    }
  }
  for (const z of [13, 18, 37]) silver.strut([8, 12.1, z], [40, 12.1, z], .31);
  for (const dir of [-1, 1]) {
    const x = dir * 5.66;
    rail([x, 13], [x, 40.2], .12);
    s.planter(x + dir * 1.08, .12, 26.62, 1.49, 24);
    red.chain([[dir * 3.86, .09, 42.1], [dir * 2.84, 3.51, 40.5], [dir * 1.79, 4.94, 39.9], [0, 5.41, 39.7]], .58, 4, true);
  }
}

export const bankI03: ShanghaiSite = {
  key: 'bankI03',
  ways: [way],
  build(lots, material) {
    const s = site(lots, material);
    s.g.box([87.14, .7, 87.07], [0, -.23, 0], s.paving);
    tower(s);
    podium(s);
    studio(s);
    return s.complete();
  },
};
