import {
  between, block, front, length, panel, planPoint, sides,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// DDB's elevations, section and plans 3, 8–17. The design datum is +4.50
// at the street, +54.50 at the parapet and +59.00 at the plant enclosures.
// https://www.credaward.com/project/招商局集团上海中心/
// Built corner and entrance photos: https://www.pdzsjzx.cn/
// https://www.openstreetmap.org/way/524011532 records the upper L, 11 levels.
const way = 524011532;
const floors = [10.3, 14.6, 18.9, 23.2, 27.5, 31.8, 36.1, 40.4, 44.7, 49.2];
const garden = 6.8, glassHead = 28.6, soffit = 30.7;

export const bankH08: ShanghaiSite = {
  key: 'bankH08',
  ways: [way],
  build(lots, material) {
    const { g, outline, finish, group } = block('China Merchants Group Shanghai Center', [-1681, 7725], lots, material);
    const stone = new Members(g, exteriorFinish(finish('Warm grey granite', 0xb9ada0, .09, .56, .075), 'cladding'));
    const silver = new Members(g, finish('Anodised returns', 0xb6b8b4, .55, .32, .09));
    const bronze = new Members(g, finish('Graphite bronze', 0x383f43, .45, .35, .03));
    const vent = new Members(g, exteriorFinish(finish('Louvred screens', 0x535c60, .39, .46, .035), 'louvre'));
    const office = new Members(g, curtain(finish('Vision panes', 0x6c8494, .42, .2, .001), 'laminate'));
    const shop = new Members(g, curtain(finish('Lobby wall', 0x879b9d, .34, .21, .001), 'entrance'));
    const glass = new Members(g, architecturalGlass(finish('Suspended glass', 0x9fc6cc, .23, .14, .001)));
    const light = new Members(g, finish('Recessed warm light', 0xffd597, .08, .38, 1.77));
    const leaf = new Members(g, bedding(finish('Sky garden foliage', 0x4a6443, .04, .79, .113)));
    const box = (m: Members, f: Face, u: number, y: number, d: number, w: number, h: number, t: number) =>
      panel(g, f, [w, h, t], [u, y, d], m.material);
    const bar = (m: Members, f: Face, l: number, r: number, y: number, d: number, t: number, h = t) =>
      m.strut(f(l, y, d), f(r, y, d), t, 4, h);
    const slab = (points: Plan, low: number, top: number, m = stone) =>
      g.extrude({ points }, low, top - low, m.material);
    const ring = outline(way);
    const [nw, ne, se, sw, elbow, west] = ring;
    const northJamb = between(ne, nw, 8 / 34), eastJamb = between(ne, se, 10 / 19);
    const inner: Point = [northJamb[0] + eastJamb[0] - ne[0], northJamb[1] + eastJamb[1] - ne[1]];
    const court = [northJamb, ne, eastJamb, inner];
    const south = front(se, sw), half = length(se, sw) / 2;
    // The double-height drop-off hall and the service lane project beyond
    // the upper footprint. The street corner steps down to a single storey.
    const tail = planPoint(south, half, 6), foot = planPoint(south, -half - 11.2, 6);
    const shoulder = between(elbow, west, 11.2 / length(elbow, west));
    const eastKnee = planPoint(south, half - 8.4, 6);
    const wingCorner = planPoint(south, half - 8.4);
    const wing = [shoulder, elbow, sw, wingCorner, eastKnee, foot];
    slab([nw, ne, tail, foot, shoulder, west], -.48, .5);
    slab([nw, northJamb, inner, eastJamb, se, sw, elbow, west], 9.96, 10.3);
    slab(court, 6.47, garden);
    slab([eastJamb, tail, eastKnee, between(eastJamb, inner, 8.4 / length(eastJamb, inner))], 6.47, garden);
    slab(wing, 10.3, 10.56);
    slab(court, 30.42, soffit, silver);

    // Each bay has a stone pier, a recessed opening light and a folded
    // sill. The top two floors share tall piers without a stone crossbar.
    function bays(a: Point, b: Point, n: number, offset: number, overGarden = false) {
      const f = front(a, b), w = length(a, b), pitch = w / n;
      const base = overGarden ? soffit : floors[0];
      const levels = overGarden ? [soffit, ...floors.slice(6)] : floors;
      for (let j = 0; j <= n; j++) {
        // At either end of the void the full-height bay owns the jamb.
        if (overGarden && ((j === 0 && b !== ne) || (j === n && a !== ne))) continue;
        const x = (j - n / 2) * pitch;
        const width = j === 0 || j === n ? .53 : .44;
        // The western 17 bays of the north elevation narrow to metal
        // mullions in front of the lounge, under the glazed roof light.
        const lounge = a === nw && j >= 9 && j < n;
        const top = lounge ? 40.64 : 49.4;
        box(stone, f, x, (top + base) / 2, -.16, width, top - base, .79);
        box(bronze, f, x + width / 2, (top + base) / 2, -.34, .08, top - base, .22);
        if (lounge) box(silver, f, x, 45.02, -.27, .18, 8.76, .44);
      }
      for (let j = 1; j < levels.length; j++) {
        const low = levels[j - 1], high = levels[j], index = floors.indexOf(high);
        sheet(office, f, low, high, -w / 2, w / 2, -.418, offset, index - 1, offset + n, index);
        bar(bronze, f, -w / 2, w / 2, high - 1.08, -.364, .124, .066);
        bar(silver, f, -w / 2, w / 2, high - .13, -.378, .152, .08);
        if (low < 44.7) box(stone, f, 0, low + .14, -.14, w, .28, .59);
        for (let i = 0; i < n; i++) {
          const l = (i - n / 2) * pitch + .214, r = l + pitch - .428;
          const sill = low + (low < 44.7 ? .29 : .03);
          silver.quad(f(l, sill, -.417), f(l, sill - .049, .16), f(r, sill - .049, .16), f(r, sill, -.417));
          bronze.quad(f(r, high - .15, -.417), f(r, high - .15, -.09), f(l, high - .15, -.09), f(l, high - .15, -.417));
        }
      }
      const stop = a === nw ? -w / 2 + 9 * pitch : w / 2;
      sheet(vent, f, 47.81, 49.22, -w / 2, stop, -.292);
      bar(silver, f, -w / 2, stop, 47.8, -.252, .16, .087);
    }
    bays(nw, northJamb, 26, 8);
    bays(northJamb, ne, 8, 0, true);
    bays(ne, eastJamb, 10, 43, true);
    bays(eastJamb, se, 9, 34);
    bays(se, sw, 14, 53);
    bays(sw, elbow, 8, 67);
    const stair = between(west, nw, .54);
    bays(elbow, between(west, elbow, .085), 18, 75);
    bays(stair, nw, 6, 93);
    const stairWall = front(west, nw);
    box(stone, stairWall, length(stair, nw) / 2, 24.85, -1.62, length(west, stair), 48.75, 3.38);

    // Portal glazing is set back from the columns. Each entrance gets
    // a separate vestibule, suspended ceiling and bronze door furniture.
    function storefront(a: Point, b: Point, count: number, top: number, recess = .64, door = -1) {
      const f = front(a, b), w = length(a, b), step = w / count;
      const posts = recess > 1 ? .82 : .51;
      sheet(shop, f, .5, top, -w / 2, w / 2, -recess, 0, 0, count * 2, top > 7 ? 2 : 1);
      for (let j = 0; j <= count; j++) {
        const x = (j - count / 2) * step;
        if (j !== 0 || (b !== eastKnee && b !== northGate)) {
          box(stone, f, x, (top + .5) / 2, -.32, posts, top - .5, .88);
        }
        if (j === count) break;
        const mid = x + step / 2;
        box(bronze, f, mid, (top + .5) / 2, -recess + .06, .082, top - .5, .148);
        bar(light, f, x + .48, x + step - .48, top - .43, -recess + .37, .09, .054);
      }
      if (recess > 1) {
        for (const side of [-1, 1]) {
          box(stone, f, side * (w / 2 - .08), (top + .5) / 2, -(recess + .7) / 2, .61, top - .5, recess - .64);
        }
        for (let j = 0; j < 3; j++) {
          const y = 9.72, d = -.96 - .69 * j;
          box(silver, f, 0, y, d, w - .52, .19, .67);
          bar(light, f, -w / 2 + .64, w / 2 - .64, y - .112, d, .062, .06);
        }
      }
      bar(silver, f, -w / 2, w / 2, 3.84, -recess + .057, .124, .103);
      if (door < 0) return;
      const u = (door + .5 - count / 2) * step;
      const depth = recess - .15;
      for (const side of [-1, 1]) {
        box(bronze, f, u + side * 1.76, 2.14, -depth, .17, 3.28, .31);
        box(silver, f, u + side * .23, 1.91, -depth + .206, .06, 1.12, .09);
        for (const y of [1.38, 2.44]) box(silver, f, u + side * .23, y, -depth + .11, .06, .064, .184);
      }
      box(bronze, f, u, 3.82, -depth, 3.72, .245, .38);
      box(light, f, u, 3.679, -depth + .033, 3.25, .041, .08);
      sheet(glass, f, .53, 3.69, u - 1.69, u + 1.69, -depth + .04);
      const landing = a === foot ? 3.1 : .27;
      const stairWidth = Math.max(5.8, step * 2.64);
      if (a === foot) box(stone, f, u, .25, landing / 2, stairWidth, .5, landing);
      for (let j = 1; j <= 3; j++)
        box(stone, f, u, .075 * j, landing + .2 + .4 * (3 - j), stairWidth, .15 * j, .4);
    }
    const northGate = between(northJamb, nw, 25.2 / length(northJamb, nw));
    storefront(nw, northGate, 7, 10.3, .71, 4);
    storefront(northGate, northJamb, 3, 10.3, 2.82, 1);
    storefront(northJamb, ne, 6, garden);
    storefront(ne, tail, 17, garden, .72, 9);
    storefront(tail, eastKnee, 3, garden);
    storefront(eastKnee, foot, 7, 10.3);
    storefront(foot, shoulder, 6, 10.3, .72, 2);
    storefront(shoulder, west, 7, 10.3);
    storefront(stair, nw, 5, 10.3);
    const flank = front(wingCorner, eastKnee);
    sheet(vent, flank, garden, 10.3, -3, 3, 0);
    box(stone, flank, -3, 8.55, -.07, .46, 3.5, .59);
    box(stone, flank, 3.16, 8.55, -.05, .96, 3.5, .64);
    sheet(vent, south, garden, 10.3, half - 8.4, half, -.53);
    const entry = front(foot, shoulder);
    const u = -length(foot, shoulder) / 12;
    // The court entry in the approach photo has a three-wing revolving
    // door beneath a flat laminated canopy. Leave both mouths open.
    const rim = (i: number, y: number): Vec3 => {
      const angle = i * Math.PI / 9;
      return entry(u + 1.56 * Math.sin(angle), y, .84 + 1.56 * Math.cos(angle));
    };
    const pivot = (y: number) => entry(u, y, .84);
    box(bronze, entry, u, .48, 1.16, 4.23, .072, 3.78);
    silver.strut(pivot(.51), pivot(3.39), .129, 8);
    for (let i = 0; i < 18; i++) {
      const next = i + 1;
      silver.quad(rim(i, 3.39), rim(next, 3.39), rim(next, 3.69), rim(i, 3.69));
      silver.triangle(pivot(3.69), rim(i, 3.69), rim(next, 3.69));
      light.triangle(pivot(3.39), rim(next, 3.39), rim(i, 3.39));
      if (i % 9 >= 2 && i % 9 <= 6) {
        glass.quad(rim(i, .56), rim(next, .56), rim(next, 3.39), rim(i, 3.39));
        silver.strut(rim(i, .551), rim(next, .551), .088);
      }
      if (i % 9 === 2 || i % 9 === 7) silver.strut(rim(i, .53), rim(i, 3.39), .083);
      if (i % 6 === 0) {
        glass.quad(pivot(.56), rim(i, .56), rim(i, 3.39), pivot(3.39));
        bronze.strut(rim(i, .54), rim(i, 3.39), .061);
        silver.strut(pivot(.57), rim(i, .57), .085);
      }
    }
    box(glass, entry, u, 5.5, 2.21, 12.8, .094, 5.53);
    for (let i = -4; i <= 4; i++) {
      const x = u + 1.59 * i;
      box(bronze, entry, x, 5.35, 2.21, .13, .2, 5.66);
      if (i % 2 === 0) silver.strut(entry(x, 5.48, 4.96), entry(x, 7.65, -.34), .071);
    }
    for (let i = 0; i < 5; i++) bar(bronze, entry, u - 6.45, u + 6.45, 5.45, 4.99 - i * 1.18, .132, .2);
    const east = front(ne, se);
    const end = length(ne, se) / 2;
    sheet(vent, east, garden, 10.3, -end, end - length(ne, eastJamb), -.78);
    for (let j = 0; j <= 6; j++) box(stone, east, -end + j * 3.85, 8.55, -.64, .6, 3.5, .74);

    // Clear point-supported return at the northeast corner. Five real
    // balcony edges and their light coves are visible behind the glass.
    function suspended(a: Point, b: Point) {
      const f = front(a, b), h = length(a, b) / 2;
      sheet(glass, f, garden, glassHead, -h, h, -.09);
      for (let row = 0; row <= 10; row++) {
        const y = garden + (glassHead - garden) * row / 10;
        bar(silver, f, -h, h, y, -.14, .055, .039);
        for (let col = 1; col <= 3; col++) {
          const x = h * (col / 2 - 1);
          box(silver, f, x, y, -.107, .26, .079, .155);
          if (!row) box(silver, f, x, (garden + glassHead) / 2, -.142, .043, glassHead - garden, .054);
        }
      }
      for (const x of [-h + 1.04, h - 1.04])
        box(stone, f, x, (garden + soffit) / 2, -1.45, .5, soffit - garden, .5);
    }
    const glassEnd = between(ne, se, 15.7 / length(ne, se));
    suspended(northJamb, ne);
    suspended(ne, glassEnd);
    const grille = front(glassEnd, eastJamb), gw = length(glassEnd, eastJamb);
    sheet(vent, grille, garden, soffit, -gw / 2, gw / 2, -.74);
    for (let i = 0; i <= 18; i++) box(bronze, grille, gw * (i / 18 - .5), 18.75, -.51, .079, 23.9, .43);
    for (const [a, b] of [[northJamb, inner], [inner, eastJamb]]) {
      const f = front(a, b), h = length(a, b) / 2;
      sheet(shop, f, garden, soffit, -h, h, 0, 0, 0, 9, 5);
      for (const y of floors.slice(0, 5)) {
        box(stone, f, 0, y - .18, .94, h * 2, .36, 1.9);
        bar(light, f, -h, h, y - .37, 1.57, .103, .049);
        sheet(glass, f, y, y + 1.09, -h, h, 1.83);
        bar(silver, f, -h, h, y + 1.1, 1.83, .085);
        for (let j = 0; j <= 8; j++) {
          const x = h * (j / 4 - 1);
          silver.strut(f(x, y, 1.83), f(x, y + 1.1, 1.83), .047);
        }
      }
    }
    const plants = front(northJamb, ne);
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.6;
      box(stone, plants, x, 7.12, -3.46, 2.53, .64, 1.67);
      box(leaf, plants, x, 7.52, -3.46, 2.35, .32, 1.49);
      const height = 9.62 + .55 * Math.cos(i * 2);
      bronze.strut(plants(x, 7.42, -3.46), plants(x, height, -3.46), .113, 6);
      for (let n = 0; n < 12; n++) {
        const branch = (j: number): Vec3 => {
          j %= 12;
          const angle = j * Math.PI / 6, radius = .91 + .18 * Math.cos(j * 5 + i);
          return plants(x + radius * Math.cos(angle), height + .23 * Math.sin(j * 2), -3.46 + radius * Math.sin(angle));
        };
        const crown = (j: number): Vec3 => {
          const angle = j * Math.PI / 6, r = .64 + .19 * Math.sin(3 * angle + i);
          return plants(x + r * Math.cos(angle), height + .85, -3.46 + r * Math.sin(angle));
        };
        leaf.triangle(crown(n + 1), crown(n), plants(x, height + 1.24, -3.46));
        leaf.quad(branch(n), crown(n), crown(n + 1), branch(n + 1));
        leaf.triangle(branch(n), branch(n + 1), plants(x, height - .63, -3.46));
      }
    }

    // The glazed roof light follows the oblique north wing. The eastern
    // plant room follows the other grid, parallel to the service lane.
    slab(ring, 49.16, 49.32, silver);
    sides(ring, (a, b, _, span) => {
      const f = front(a, b);
      box(stone, f, 0, 49.61, -.035, span + .19, .72, .41);
      box(silver, f, 0, 49.974, -.035, span + .27, .052, .53);
    });
    const roof = front(nw, ne), centre = length(nw, ne) / 2 - 24.2;
    box(bronze, roof, centre, 49.47, -7.55, 24.2, .3, 11.3);
    box(glass, roof, centre, 49.68, -7.55, 24, .063, 11.1);
    for (let i = 0; i <= 12; i++) box(silver, roof, centre - 12 + i * 2, 49.71, -7.55, .106, .15, 11.18);
    for (let i = 0; i <= 6; i++) bar(silver, roof, centre - 12, centre + 12, 49.72, -2 - i * 1.85, .116, .141);
    function plant(f: Face, x: number, z: number, width: number, depth: number) {
      box(stone, f, x, 51.88, z, width, 5.12, depth);
      box(silver, f, x, 54.46, z, width + .12, .08, depth + .12);
      for (let j = -1; j <= 1; j++) {
        box(vent, f, x + j * width / 3.5, 51.6, z + depth / 2, width * .22, 2.68, .12);
        box(silver, f, x + j * width / 3.5, 52.99, z + depth / 2, width * .24, .113, .32);
      }
    }
    plant(south, -5.2, -19.8, 17.7, 12.4);
    plant(stairWall, 4.6, -1.9, 14.8, 3.54);
    for (const m of [stone, silver, bronze, vent, office, shop, glass, light, leaf]) m.flush();
    return group();
  },
};
