import type { Mesh } from 'three';
import { block, front, length, localFace, sides, type Face, type Plan } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { architecturalGlass } from './space-shanghai-glass';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { fold, solid } from './space-shanghai-west-campus-detail';

// 东航滨江中心沿龙兰路的短塔。园区边界 1431488263，基座按六个测绘点，保留西南切角。
// https://www.openstreetmap.org/way/745536107
// https://www.biwuke.com/115/ (T3, 11 floors, 1583.03 m² standard plate)
// https://www.biwuke.com/Public/Home/images/upload/image/20231104/1699076140112317.jpg
// https://www.donghangbinjiang.cn/images/0loupantu/3.jpg (east screen and north frame)
// https://www.donghangbinjiang.cn/images/0loupantu/2.jpg (open roof lattice)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/18/107166/219511
// https://www.thepaper.cn/newsDetail_forward_2300518 (T3 retail through 2F)
// Setbacks, vertical dimensions, plant details and occupied rooms are estimates.
const way = 745536107;
const lobby = .18, mezzanine = 5.64, office = 10.82, pitch = 4.06;
const roof = office + 9 * pitch, crown = roof + 3.78;
const flat = localFace(0, 0, 0);
const plate: Plan = [
  [.46, .35], [43.66, .35], [43.66, 1.76], [46.36, 1.76], [46.36, .35],
  [63.46, .35], [63.46, 25.55], [.46, 25.55],
];

// One UV unit per storey and per light. Offset the noise field around the
// corners so the tenant suites do not repeat across the north and south.
function glazing(b: Members, f: Face, w: number, lo: number, hi: number, d: number,
  bays: number, seed: number, floors = 1) {
  const r = w / 2;
  b.quad(f(r, lo, d), f(r, hi, d), f(-r, hi, d), f(-r, lo, d), seed, 0, seed + bays, floors);
}

export const bankI04: ShanghaiSite = {
  key: 'bankI04', ways: [way],
  build(lots, material) {
    const { g, group, finish, outline } = block('CEA West Bund Center T3', [-4461.2, 9507.1], lots, material);
    const survey = outline(way);
    const [ne, se, , , , nw] = survey;
    if (survey.length !== 6 || Math.abs(length(nw, ne) - 94.18) > .45 || Math.abs(length(ne, se) - 25.91) > .45) {
      throw Error('Review the Longlan Road frontage and southwest chamfer of CEA T3');
    }
    const yaw = Math.atan2(nw[1] - ne[1], ne[0] - nw[0]);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const base: Plan = survey.map(([x, z]) => [c * (x - nw[0]) - s * (z - nw[1]), s * (x - nw[0]) + c * (z - nw[1])]);
    g.group.position.x += nw[0];
    g.group.position.z += nw[1];
    const m = {
      office: new Members(g, curtain(finish('Blue grey low E', 0x44637a, .29, .19), 'laminate')),
      retail: new Members(g, curtain(finish('Shopfronts', 0x345364, .23, .21), 'entrance')),
      clear: new Members(g, architecturalGlass(finish('Outer glass', 0x8cafbd, .17, .13))),
      apron: new Members(g, finish('Fritted aprons', 0x324653, .38, .22, .032)),
      frame: new Members(g, finish('Recesses and bronze frames', 0x242e36, .34, .37, .026)),
      trim: new Members(g, finish('Silver pressure caps', 0xc1c9cc, .51, .28, .117)),
      stone: new Members(g, exteriorFinish(finish('Pale stone', 0xc9c3b9, .05, .58, .084), 'cladding')),
      warm: new Members(g, finish('Warm light', 0xffd195, .03, .52, .81)),
      cool: new Members(g, finish('Office diffusers', 0xb7d9ed, .04, .43, .55)),
    };

    // Ground plate penetrates the city ground. Set the shops behind the
    // column line and turn the tall white canopy around the street corner.
    g.extrude({ points: base }, -.64, lobby + .64, m.stone.material);
    g.extrude({ points: base }, mezzanine - .42, .42, m.stone.material);
    g.extrude({ points: base }, office - .42, .42, m.stone.material);
    // The full floor plate cantilevers over the chamfered service corner.
    g.extrude({ points: plate }, office - .38, .41, m.apron.material);
    sides(base, (a, b, side, span) => {
      const f = front(a, b), r = span / 2, bays = Math.max(1, Math.round(span / 7.8));
      const bay = span / bays, back = -1.52;
      glazing(m.retail, f, span, lobby, mezzanine - .42, back, bays * 4, side * 51);
      glazing(m.office, f, span, mezzanine, office - .42, 0, bays * 5, side * 69);
      solid(m.stone, f, [0, mezzanine - .21, .45], [span, .42, .91]);
      solid(m.frame, f, [0, mezzanine + .42, .013], [span, .84, .19]);
      solid(m.apron, f, [0, office - .91, .027], [span, .98, .23]);
      for (let j = 0; j < bays; j++) {
        const u = -r + (j + .5) * bay;
        solid(m.stone, f, [u - .43 * bay, 2.69, -.42], [.57, 5.08, .72]);
        solid(m.frame, f, [u - .43 * bay, 7.91, .07], [.54, 4.55, .27]);
        solid(m.warm, f, [u, mezzanine - .445, -.56], [bay * .48, .068, .16]);
        if ((j + 3 * side) % 4 !== 1) {
          const low = 3.84 + .15 * (j % 3);
          fold(m.warm, f, u - bay * .39, u + bay * .32, [[low, back + .04], [low + .24, back + .04]]);
          fold(m.apron, f, u - bay * .38, u - bay * .21, [[.32, back + .11], [1.35, back + .11]]);
        }
        for (let k = 0; k < 4; k++) {
          const x = u + (k / 4 - .5) * bay;
          m.trim.strut(f(x, lobby, back + .04), f(x, 5.24, back + .04), .066);
        }
        for (let k = 1; k < 5; k++) {
          const x = u + (k / 5 - .5) * bay;
          m.trim.strut(f(x, 6.44, .035), f(x, office - 1.37, .035), .054);
        }
      }
      if (side !== 0 && side !== 5 && side !== 1) return;
      // Paired doors in the deep shop line. The threshold continues under
      // the canopy, with three independent risers down to street level.
      const u = side === 5 ? -r + 2.5 * bay : -r + (Math.floor(bays / 2) + .5) * bay;
      solid(m.frame, f, [u, 3.51, -.98], [4.68, .36, 1.76]);
      solid(m.warm, f, [u, 3.35, -.115], [4.22, .067, .055]);
      for (const sign of [-1, 1]) {
        solid(m.trim, f, [u + sign * 1.94, 1.74, -1.24], [.22, 3.19, .6]);
        solid(m.frame, f, [u + sign * .98, 3.03, -1.38], [1.9, .09, .2]);
        solid(m.clear, f, [u + sign * .925, 1.61, -1.35], [1.83, 2.82, .048]);
        solid(m.trim, f, [u + sign * .147, 1.39, -1.26], [.047, 1.02, .13]);
      }
      for (let j = 0; j < 3; j++) {
        const h = lobby - j * .154;
        solid(m.stone, f, [u, (h - .57) / 2, j * .39 + .19], [5.94, h + .57, .39]);
      }
    });

    // A low projection at the park end, with a framed, unlettered display
    // on the east wall. Its roof meets the main curtain at the fourth slab.
    const wing: Plan = [[63.46, .24], [93.98, .24], [93.98, 25.67], [63.46, 25.67]];
    const terrace = office + 2 * pitch;
    g.extrude({ points: wing }, terrace - .26, .26, m.apron.material);
    sides(wing, (a, b, i, w) => {
      if (i === 3) return;
      const f = front(a, b);
      const lights = Math.round(w / 1.48);
      glazing(m.office, f, w, office, terrace - .26, 0, lights, 173 + i * 26, 2);
      for (let j = 1; j < lights; j++) {
        const x = w * (j / lights - .5);
        m.frame.strut(f(x, office, .044), f(x, terrace - .22, .044), .069);
      }
      for (const y of [office, office + pitch, terrace - .18]) {
        solid(m.trim, f, [0, y, .056], [w, .136, .168]);
      }
      solid(m.apron, f, [0, terrace + .19, -.14], [w, .43, .28]);
      if (i !== 1) return;
      solid(m.frame, f, [0, 14.61, .21], [20.72, 8.83, .38]);
      for (const sign of [-1, 1]) {
        solid(m.trim, f, [sign * 10.35, 14.61, .42], [.17, 8.9, .17]);
        solid(m.trim, f, [0, 14.61 + sign * 4.41, .42], [20.76, .17, .17]);
      }
    });
    // The roof image shows a dark ribbed inset behind the east screen.
    // Model the parallel slats and the recessed tray, leaving both ends free.
    solid(m.frame, flat, [78.93, terrace + .105, 12.89], [24.6, .21, 21.24]);
    for (let j = 0; j < 27; j++) {
      const x = 67.32 + .89 * j;
      solid(m.apron, flat, [x, terrace + .335, 12.89], [.46, .26, 21]);
    }
    for (const z of [2.4, 12.89, 23.38]) {
      solid(m.trim, flat, [78.93, terrace + .43, z], [24.66, .16, .093]);
    }

    // Double skin with individual top-hung vents. The projecting bottom
    // rail and the triangular side cheeks read even against bright sky.
    function sash(f: Face, x: number, y: number, half: number, throwOut: number) {
      const l = x - half, r = x + half;
      const p = f(l, y, throwOut), q = f(r, y, throwOut);
      const a = f(l, y + 1.26, .07), b = f(r, y + 1.26, .07);
      m.apron.quad(q, b, a, p);
      m.frame.triangle(f(l, y), p, a);
      m.frame.triangle(f(r, y), b, q);
      m.frame.strut(p, q, .067);
    }
    sides(plate, (a, b, i, w) => {
      const f = front(a, b), r = w / 2;
      const bays = Math.round(w / 1.48), spacing = w / bays;
      if (i === 1 || i === 3) {
        fold(m.frame, f, -r, r, [[office, 0], [crown, 0]]);
        return;
      }
      if (i === 2) {
        glazing(m.office, f, w, office, roof, 0, 2, 281, 9);
        glazing(m.clear, f, w, roof, crown, 0, 2, 0);
        m.frame.strut(f(0, office, .03), f(0, crown, .03), .11);
        solid(m.trim, f, [0, crown - .15, 0], [w, .3, .29]);
        return;
      }
      glazing(m.office, f, w, office, roof, -.39, bays, i * 53, 9);
      glazing(m.clear, f, w, office, crown, 0, bays, 0);
      for (let j = 0; j < bays; j++) {
        const u = -r + j * spacing;
        m.frame.strut(f(u, office, -.054), f(u, crown, -.054), .074);
        m.trim.strut(f(u, roof, -.14), f(u, crown, -.14), .112);
      }
      for (let row = 0; row < 9; row++) {
        const y = office + row * pitch;
        fold(m.apron, f, -r, r, [[y, -.41], [y, .045], [y + .92, .045], [y + .92, -.41]]);
        for (const h of [y + .17, y + .89]) {
          fold(m.trim, f, -r, r, [[h, .04], [h, .18], [h + .082, .18], [h + .082, .04]]);
        }
        for (let j = 0; j < bays; j += 5) {
          const key = Math.floor(32767 * Math.abs(Math.sin(i * 27.23 + row * 17.82 + j * 13.76)));
          const u = -r + (j + .5) * spacing;
          if (j + 2 < bays && key % 4 !== 1) {
            sash(f, u + spacing, y + 1.16, spacing * .47, .24 + .041 * (key % 5));
          }
          if (key % 7 < 3 || j + 3 >= bays) continue;
          const left = u - .37 * spacing, right = u + (1.26 + (key % 3) * .29) * spacing;
          const h = y + 3.38 - .136 * (key % 4);
          const lamp = key % 3 === 1 ? m.warm : m.cool;
          fold(lamp, f, left, right, [[h, -.28], [h + .21, -.28]]);
          if (key % 5 < 2) {
            const start = u + spacing * .6;
            fold(lamp, f, start, start + spacing * .82, [[h - 1.28, -.34], [h, -.34]]);
            for (let k = 0; k < 4; k++) {
              const slat = h - .22 - k * .29;
              fold(m.frame, f, start, start + spacing * .82, [[slat, -.21], [slat + .084, -.21]]);
            }
          }
          if (key % 3 === 0) fold(m.stone, f, left, u + .49 * spacing, [[h - .74, -.17], [y + pitch, -.17]]);
        }
      }
      solid(m.trim, f, [0, crown - .15, -.1], [w, .3, .48]);
    });

    // North vertical frame runs down over the shop fascia and breaks the
    // continuous horizontal silver bands by the recessed service joint.
    const north = localFace(45.01, .35, Math.PI);
    for (const sign of [-1, 1]) {
      solid(m.frame, north, [sign * 4.6, 24.66, .22], [.58, 36.4, .55]);
      solid(m.trim, north, [sign * 4.6, 24.66, .51], [.23, 36.4, .06]);
    }
    solid(m.frame, north, [0, 42.71, .22], [9.76, .55, .55]);
    solid(m.trim, north, [0, 42.71, .51], [9.42, .22, .06]);
    g.extrude({ points: plate }, roof - .32, .32, m.apron.material);

    // West plant banks, paired lift cores on the south and a void under
    // the east roof grid. Keep the sky visible through the crown.
    for (const x of [14.1, 48.65]) {
      solid(m.stone, flat, [x, roof + 1.49, 18.92], [9.68, 2.98, 9.5]);
      solid(m.trim, flat, [x, roof + 3.04, 18.92], [9.98, .17, 9.76]);
      solid(m.frame, flat, [x, roof + 1.52, 14.13], [7.76, 2.11, .12]);
      for (let j = 0; j < 9; j++) {
        solid(m.apron, flat, [x, roof + .69 + j * .214, 14.05], [7.82, .081, .19]);
      }
    }
    for (let j = 0; j < 7; j++) {
      for (let k = 0; k < 2; k++) {
        const x = 4.36 + j * 3.75, z = 4.1 + k * 4.41;
        solid(m.trim, flat, [x, roof + .84, z], [2.71, 1.68, 3.13]);
        solid(m.frame, flat, [x, roof + 1.71, z], [2.47, .08, 2.89]);
        for (let l = 0; l < 6; l++) {
          solid(m.apron, flat, [x + .38 * (l - 2.5), roof + 1.8, z], [.13, .12, 2.85]);
        }
      }
    }
    for (let j = 0; j <= 10; j++) {
      const x = 31.16 + j * 3.2;
      solid(m.trim, flat, [x, crown - .31, 6.24], [.17, .36, 11.72]);
      if (j % 2 === 0) solid(m.frame, flat, [x, roof + 1.82, 12], [.2, 3.64, .2]);
    }
    for (let j = 0; j <= 5; j++) {
      solid(m.frame, flat, [47.16, crown - .5, .51 + j * 2.3], [32.25, .23, .17]);
    }
    // Return of the L-shaped roof grid above the eastern windows.
    for (let j = 0; j <= 3; j++) {
      const x = 54.14 + j * 3.04;
      solid(m.trim, flat, [x, crown - .31, 18.72], [.17, .36, 13.26]);
      solid(m.frame, flat, [x, roof + 1.82, 25.3], [.2, 3.64, .2]);
    }
    for (let j = 1; j <= 6; j++) {
      solid(m.frame, flat, [58.69, crown - .5, 12.01 + j * 2.2], [9.28, .23, .17]);
    }
    for (const mbr of Object.values(m)) mbr.flush();
    const result = group();
    for (const mesh of result.children as Mesh[]) mesh.geometry.rotateY(yaw);
    return result;
  },
};
