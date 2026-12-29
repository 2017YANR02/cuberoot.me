import type { Material } from 'three';
import {
  block, front, length, localFace, panel, planPoint, sides, wall,
  type Face, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Huili School Shanghai (now Hiba Academy), south building, lot 10-01.
// The 2017 theatre drawing predates the eight-storey completed building.
// The covered passage crosses Linyao Road to the older school on the north.
// https://www.openstreetmap.org/way/1332567948
// https://www.biwuke.com/znzlyj/fuwuinfo/45.html
// https://city.cri.cn/20211028/afb197cb-5707-670e-4d6a-c1d0d620684e.html
// https://www.dlrgroup.com/media/2023/03/80_16106_00_N48_weblg-aspect-ratio-820-615.jpg
// https://www.dlrgroup.com/media/2021/03/80_16106_00_N49_weblg.jpg
// https://oss.wellingtoncollege.cn/wellington/20260107/1767764510713_019224500158963442.jpg
const way = 1332567948;
const origin: Point = [-2426, 10188];
const grade = .21, plinth = 4.65, beam = 14.37, attic = 30.26, eave = 35.1, ridge = 41.46;
const link = 16.38;

export const bankP04: ShanghaiSite = {
  key: 'bankP04',
  ways: [way],
  build(lots, material) {
    const { g, finish, outline, group } = block('Hiba Academy Shanghai South Building', origin, lots, material);
    const lot = outline(way);
    const [sw, nw, ne, se] = lot;
    const w = length(nw, ne), d = (length(nw, sw) + length(ne, se)) / 2;
    const frame = localFace(...nw, Math.atan2(ne[1] - nw[1], ne[0] - nw[0]));
    const p = (x: number, z: number) => planPoint(frame, x, z);
    const rect = (x: number, z: number, r: number, b: number): Plan => [p(x, z), p(r, z), p(r, b), p(x, b)];
    const ring = (inset: number) => rect(inset, inset, w - inset, d - inset);
    const make = (m: Material) => new Members(g, m);
    const brick = make(exteriorFinish(finish('Red brick piers', 0xa35743, .038, .79, .116), 'brick'));
    const shadow = make(exteriorFinish(finish('Brick reveals', 0x743b34, .042, .76, .072), 'brick'));
    const stone = make(exteriorFinish(finish('Limestone courses', 0xe6d9c1, .062, .65, .157), 'ashlar'));
    const slate = make(exteriorFinish(finish('Blue grey standing seams', 0x47535b, .374, .36, .094), 'aluminium'));
    const steel = make(finish('Painted frames', 0x29363c, .42, .29, .058));
    const plant = make(exteriorFinish(finish('Plant screens', 0x879196, .39, .37, .082), 'louvre'));
    const glass = make(curtain(finish('Shaded classrooms', 0x38566a, .31, .23, .001), 'laminate'));
    const hall = make(curtain(finish('Occupied rooms', 0x6d7e83, .23, .23, .001), 'entrance'));
    const amber = make(finish('Corridor lighting', 0xffddaa, .095, .32, 1.16));
    const green = make(bedding(finish('Roof garden', 0x788843, .026, .8, .093)));
    const box = (m: Members, x: number, y: number, z: number, width: number, height: number, depth: number) =>
      panel(g, frame, [width, height, depth], [x, y, z], m.material);

    // The planted roof steps around a deep light well. Skin the podium
    // continuously up to the cornice, without coincident internal caps.
    const well = rect(21.2, 11.45, 30.4, 28.58);
    g.extrude({ points: lot }, -.47, grade + .47, stone.material);
    wall(g, ring(.74), grade, plinth, stone.material);
    wall(g, ring(.74), plinth, eave, shadow.material);
    g.extrude({ points: well }, beam - .21, .21, slate.material);
    g.extrude({ points: ring(.12), holes: [well] }, eave - .37, .37, stone.material);
    wall(g, ring(.18), eave, ridge, slate.material, ring(2.11));
    wall(g, well.slice().reverse(), beam, ridge, shadow.material);
    g.extrude({ points: ring(2.04), holes: [well] }, ridge - .22, .23, slate.material);

    // A triplet of narrow punched windows is set between each pair of
    // buttresses. The high-level row and the dormers above it line up.
    let pane = 0;
    function elevation(f: Face, span: number, count: number, side: number) {
      const half = span / 2;
      const width = (span - 12.2) / count;
      const trim = (m: Members, x: number, y: number, out: number, a: number, b: number, depth: number) =>
        panel(g, f, [a, b, depth], [x, y, out], m.material);
      const course = (y: number, h: number, out: number) => trim(stone, 0, y, out, span, h, .64);
      course(plinth - .11, .4, -.33);
      course(eave - .23, .36, -.019);
      course(eave - .57, .21, -.17);
      // Each pier is carried to a wider stone base. The minor brick
      // piers stop at the lintel of the uppermost classroom windows.
      for (let i = 0; i <= count; i++) {
        const u = (i - count / 2) * width;
        trim(stone, u, (grade + plinth) / 2, -.378, 1.77, plinth - grade, .81);
        trim(brick, u, (plinth + eave) / 2, -.369, 1.53, eave - plinth - .56, .804);
        trim(stone, u, plinth + .22, -.32, 1.66, .48, .73);
        trim(stone, u, eave - .72, -.186, 1.65, .19, .59);
        for (const s of [-1, 1]) {
          const x = u + s * .727;
          trim(shadow, x, (plinth + eave - .35) / 2, .032, .079, eave - plinth - 1.47, .094);
          trim(stone, x, plinth - .411, .055, .21, .27, .192);
        }
      }
      for (let i = 0; i < count; i++) {
        const u = (i + .5 - count / 2) * width;
        const clear = width - 1.54;
        const spacing = clear / 3;
        const bridgeBay = side === 0 && i === count - 2;
        const entry = side === 0 && i === count - 1;
        trim(brick, u, attic + 2.02, -.417, clear, 4.03, .655);
        trim(stone, u, attic - .09, -.206, clear, .28, .42);
        trim(stone, u, beam, -.223, clear, .56, .49);
        trim(brick, u, beam + .61, -.51, clear, .74, .47);
        trim(steel, u, beam - .44, -.426, clear, .14, .56);
        for (const sign of [-1, 1]) {
          const x = u + sign * spacing / 2;
          const inner = spacing - 1.48;
          trim(brick, x, (plinth + beam) / 2, -.532, inner, beam - plinth - .47, .46);
          trim(brick, x, (beam + attic + .9) / 2, -.531, inner, attic - beam - 1.14, .45);
          trim(stone, x, (grade + plinth) / 2, -.465, .43, plinth - grade - .18, .62);
        }
        for (const j of [-1, 0, 1]) {
          const x = u + j * spacing;
          const key = pane++;
          const lit = (key * key * 5 + key * 11 + 3 * side) % 17;
          const sash = (m: Members, y0: number, y1: number, size: number, out: number, floors: number) =>
            sheet(m, f, y0, y1, x - size / 2, x + size / 2, out, key, 0, key + 1, floors);
          // Recess the transoms under the brick returns. The opaque band
          // over the double-height hall reads at the opposite bank.
          const bottom = bridgeBay ? 9.4 : 5.29;
          sash(lit < 3 ? hall : glass, bottom, beam - .49, 1.48, -.655, bridgeBay ? 1 : 2);
          sash(lit === 4 || lit === 12 ? hall : glass, beam + 1.06, attic - .31, 1.48, -.654, 3);
          if (!bridgeBay) sash(shadow, 8.92, 9.93, 1.5, -.612, 1);
          for (const y of [19.59, 24.45]) {
            sash(shadow, y - .65, y + .51, 1.5, -.607, 1);
            sash(steel, y + .41, y + .55, 1.53, -.562, 1);
          }
          for (const y of [12.94, 17.86, 22.78, 27.53])
            sash(steel, y, y + .091, 1.49, -.58, 1);
          if (lit < 3 || lit === 4 || lit === 12) {
            const h = lit < 3 ? 13.34 : lit === 4 ? 28.97 : 23.33;
            sash(amber, h, h + .091, 1.29, -.565, 1);
          }
          for (const sx of [-.707, 0, .707]) {
            const left = x + sx;
            sheet(steel, f, bottom, attic - .38, left - .043, left + .043, -.543);
          }
          trim(stone, x, bottom - .102, -.426, 1.51, .19, .67);
          trim(shadow, x, attic - .401, -.422, 1.5, .19, .607);
          trim(stone, x, 32.27, -.081, 1.93, 2.71, .23);
          sash(lit < 6 ? hall : glass, 31.18, 33.4, 1.38, .046, 1);
          sash(steel, 32.68, 32.78, 1.39, .073, 1);
          trim(steel, x, 32.28, .074, .087, 2.23, .049);
          trim(stone, x, 2.3, -.574, spacing - .38, 4.11, .42);
          sash(entry || lit < 4 ? hall : glass, entry ? .31 : .87, 3.96, 1.72, -.346, 1);
          sash(steel, 3.12, 3.24, 1.79, -.288, 1);
          trim(steel, x, 2.36, -.309, .093, 3.15, .118);
          if (!entry) trim(stone, x, .804, -.273, 1.88, .13, .42);
        }
        // Three projecting hoods per bay. Their cheeks disappear into
        // the roof while the back edge of the hood meets the slope.
        for (const j of [-1, 0, 1]) {
          const x = u + j * spacing;
          trim(stone, x, 36.59, -.526, 1.85, 2.41, 1.13);
          trim(slate, x, 37.88, -.55, 2.012, .214, 1.39);
          const id = pane++;
          sheet(id % 11 === 1 ? hall : glass, f, 35.65, 37.53, x - .692, x + .692, .052, id, 0, id + 1, 1);
          trim(steel, x, 36.59, .065, .084, 1.94, .055);
          trim(slate, x, 35.481, -.009, 1.918, .12, .347);
        }
        if (entry) {
          trim(slate, u, 3.91, .91, clear + .48, .236, 2.77);
          trim(amber, u, 3.783, 2.18, clear - .22, .038, .091);
          for (const s of [-1, 1]) {
            trim(stone, u + s * 3.34, 1.955, .186, .41, 3.59, .93);
            trim(amber, u + s * 3.34, 2.33, .667, .143, .71, .076);
            trim(steel, u + s * 2.89, 2.03, 1.025, .117, 3.56, .14);
            trim(steel, u + s * .14, 1.38, -.195, .052, .855, .184);
          }
          trim(steel, u, 3.11, -.13, 6.38, .144, .41);
          trim(amber, u, 3.591, -.267, 6.24, .059, .157);
          for (let j = 0; j < 3; j++)
            trim(stone, u, .045 + j * .079, 1.64 - j * .496, 7.54, .178, .57);
        }
      }
      // The corner bays contain the stairs and the blank end of the hall.
      // The north-east bay has a stone infill in place of the upper window.
      for (const s of [-1, 1]) {
        const x = s * (half - 3.22);
        const blank = s < 0 && (side === 0 || side === 3);
        trim(stone, x, (grade + plinth) / 2, -.44, 5.37, plinth - grade, .68);
        trim(brick, x, (plinth + eave - .67) / 2, -.394, 5.36, eave - plinth - .67, .687);
        for (const level of [beam, attic]) trim(stone, x, level, -.066, 5.22, .31, .178);
        trim(stone, x, 32.27, -.021, 1.89, 2.76, .192);
        if (!blank) {
          const id = pane++;
          sheet(glass, f, 31.18, 33.4, x - .67, x + .67, .094, id, 0, id + 1, 1);
          for (const y of [1.02, 5.38, 10.24, 15.53, 20.34, 25.16]) {
            const stair = pane++;
            sheet(y === 10.24 ? hall : glass, f, y, y + 3.24, x - .628, x + .628, -.023, stair, 0, stair + 1, 1);
            trim(steel, x, y + 1.6, .002, .076, 3.27, .054);
            trim(steel, x, y + 2.53, .047, 1.249, .087, .12);
          }
        }
      }
      // Hemmed vertical ribs converge toward each hip.
      const seams = Math.floor(span / .89);
      for (let i = 0; i <= seams; i++) {
        const t = 2 * i / seams - 1;
        steel.strut(f((half - .18) * t, eave, -.158), f((half - 2.11) * t, ridge, -2.088), .041);
      }
    }
    sides(ring(0), (a, b, i, width) => elevation(front(a, b), width, i % 2 ? 3 : 4, i));

    // Roof access and planting around the deep rectangular daylight well.
    // The west and east mechanical runs are separated by the lawn.
    g.extrude({ points: ring(2.39), holes: [rect(19.66, 9.93, 31.88, 30.21)] }, ridge, .108, green.material);
    sides(well, (a, b, i, width) => {
      const inside = front(b, a);
      const panes = i % 2 ? 7 : 4;
      const h = ridge - beam;
      sheet(glass, inside, beam + .25, eave - .92, -width / 2, width / 2, .035, 137, 0, 137 + panes, 4);
      for (let j = 1; j < panes; j++)
        panel(g, inside, [.185, h, .15], [width * (j / panes - .5), beam + h / 2, .086], brick.material);
      panel(g, inside, [width + .37, .89, .37], [0, ridge + .412, -.18], brick.material);
      panel(g, inside, [width + .46, .112, .51], [0, ridge + .895, -.18], stone.material);
    });
    sides(ring(2.19), (a, b, i, width) => {
      const f = front(a, b);
      panel(g, f, [width + .16, .624, .206], [0, ridge + .28, 0], stone.material);
      if (i === 0 || i === 3) return;
      panel(g, f, [width - .86, 1.49, .168], [0, ridge + 1.21, -.343], plant.material);
    });
    box(stone, 9.02, ridge + .119, 8.58, 12.63, .2, 11.35);
    box(brick, 8.19, ridge + 1.3, 8.06, 9.62, 2.44, 9.78);
    box(slate, 8.19, ridge + 2.59, 8.06, 9.87, .21, 10.01);
    box(plant, 8.19, ridge + 2.74, 8.06, 8.49, .153, 8.66);
    box(steel, 10.45, ridge + 1.237, 12.995, 1.621, 2.08, .149);
    box(slate, 10.45, ridge + 2.305, 13.437, 1.88, .12, 1.16);
    // A narrow path skirts the planted part of the roof. The classroom
    // windows face into the well below the raised red brick perimeter.
    box(stone, 15.84, ridge + .14, 22.96, 1.48, .102, 28.18);
    box(stone, 23.91, ridge + .14, 8.13, 17.62, .102, 1.47);
    box(stone, 24.86, ridge + .14, 36.31, 16.52, .102, 1.47);
    for (const x of [5.12, 9.46, 13.35]) {
      box(brick, x, ridge + .331, 34.64, 3.61, .48, 1.53);
      box(green, x, ridge + .638, 34.64, 3.25, .32, 1.28);
    }
    for (let j = 0; j < 4; j++) {
      const z = 16.27 + j * 2.08;
      box(brick, 7.28, ridge + .321, z, 6.32, .472, 1.39);
      box(green, 7.28, ridge + .61, z, 5.93, .36, 1.05);
    }
    box(stone, 40.07, ridge + .11, 20, 10.96, .194, 34.18);
    box(brick, 41.17, ridge + 1.08, 22, 7.23, 2.07, 22.3);
    box(plant, 41.17, ridge + 2.17, 22, 7.42, .18, 22.56);
    for (let j = 0; j < 7; j++) {
      const z = 12.64 + 3.13 * j;
      box(slate, 41.17, ridge + 2.318, z, 6.88, .17, .14);
      box(plant, 37.53, ridge + 1.22, z, .157, 1.31, 2.66);
    }
    for (let j = 0; j < 8; j++) {
      const z = 4.62 + j * 3.94;
      box(plant, 35.94, ridge + .817, z, 2.46, 1.27, 2.57);
      box(steel, 35.94, ridge + 1.49, z, 2.24, .118, 2.31);
      for (const dx of [-.65, 0, .65]) box(slate, 35.94 + dx, ridge + 1.6, z, .135, .131, 2.25);
    }
    for (const x of [32.94, 33.38]) {
      slate.strut(frame(x, ridge + .45, 5.29), frame(x, ridge + .45, 34.63), .225, 6);
      slate.strut(frame(x, ridge + .45, 5.29), frame(35.15, ridge + .45, 5.29), .225, 6);
    }

    // One crossing, owned by this site only. Its north landing is 28 m
    // along the south wall of OSM 863176774. At that wall the deck meets
    // floor two and the crown of the barrel clears the existing eave.
    const linkPoint = (u: number, y: number, t: number): Vec3 => {
      const [x, z] = p(link + u, .82);
      const endX = -2473.9 + .9509 * (28 + u) - origin[0];
      const endZ = 10161.8 - .3095 * (28 + u) - origin[1] - .08;
      return [x + (endX - x) * t, y, z + (endZ - z) * t];
    };
    const endPlan = (u: number, t: number): Point => {
      const [x, , z] = linkPoint(u, 0, t);
      return [x, z];
    };
    const bridge: Plan = [endPlan(-2.66, 0), endPlan(-2.66, 1), endPlan(2.66, 1), endPlan(2.66, 0)];
    g.extrude({ points: bridge }, plinth, .42, steel.material);
    for (const side of [-1, 1]) {
      const start = side < 0 ? 0 : 1;
      const a = endPlan(side * 2.59, start), b = endPlan(side * 2.59, 1 - start);
      const face = front(a, b), span = length(a, b);
      panel(g, face, [span, 1.17, .204], [0, 5.615, 0], brick.material);
      panel(g, face, [span, .16, .283], [0, 6.21, 0], stone.material);
      sheet(hall, face, 6.28, 8.46, -span / 2, span / 2, 0, 0, 0, 10, 1);
      panel(g, face, [span, .31, .24], [0, 8.59, 0], steel.material);
      panel(g, face, [span, .15, .32], [0, 4.85, .03], stone.material);
      panel(g, face, [span, .061, .093], [0, 8.391, .04], amber.material);
      for (let i = 1; i < 10; i++)
        panel(g, face, [.095, 2.38, .179], [span * (i / 10 - .5), 7.39, 0], steel.material);
    }
    const vault = (i: number, t: number) => linkPoint(2.7 * i / 6, 9.28 - .58 * (i / 6) ** 2, t);
    for (let i = -6; i < 6; i++) {
      slate.quad(vault(i, 0), vault(i + 1, 0), vault(i + 1, 1), vault(i, 1));
      for (const t of [.07, .33, .59, .85]) steel.strut(vault(i, t), vault(i + 1, t), .077);
    }
    for (let j = 1; j <= 5; j++)
      steel.strut(linkPoint(-2.63, 4.626, j / 6), linkPoint(2.63, 4.626, j / 6), .153, 4, .221);
    for (const m of [brick, shadow, stone, slate, steel, plant, glass, hall, amber, green]) m.flush();
    return group();
  },
};
