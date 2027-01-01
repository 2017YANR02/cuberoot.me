import * as THREE from 'three';
import { between, localFace, type Plan } from './space-shanghai-block';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { footing, ground, signs, yard } from './space-shanghai-banks31-jiangnan-kit';
import { dockClub } from './space-shanghai-banks31-jiangnan-dock-club';
import { sailLetters, type Sail } from './space-shanghai-banks31-jiangnan-dock-fabric';
import { boarding, dockRoofKey, dockRoofWay, mastBase, mastX, mastZ, museumFrame, museumKey, museumWalks,
  museumWay, shoe } from './space-shanghai-banks31-jiangnan-dock-plan';
import { exhibitionTray, stern } from './space-shanghai-banks31-jiangnan-dock-display';

// The hull is a retired museum exhibit. The two public boarding bridges
// and lit concrete tray are based on the 2026 reopening photographs.
// https://www.shobserver.com/sgh/detail?id=4020682
export const dockMuseum: ShanghaiSite = {
  key: museumKey, ways: [museumWay],
  build(lots, material, font) {
    const k = yard('Jiangnan No 3 Dock Museum', [-1422.85, 6352.55], lots, material);
    const { g, outline, axes, box, post, paint } = k;
    const { build } = axes(...museumFrame(outline(museumWay)), true);
    const bottom = paint('Oxide red', 0xa53d2b, .273, .54, .368);
    const top = paint('Coal paint', 0x212933, .314, .421, .137);
    const steel = paint('Walkway steel', 0x42464a, .49, .449, .076);
    const railing = paint('Bridge rail', 0x838483, .517, .382, .086);
    const marks = paint('Exhibit lettering', 0xe7e1d3, .17, .53, .31);
    const base = paint('Worn concrete', 0xb0a598, .063, .802, .077, 'promenade');
    const coping = paint('Stone edge', 0x867769, .037, .813, .069, 'promenade');
    const light = paint('Recessed lamps', 0xffefd1, .096, .41, 2.31);
    const exhibit = { base, coping, steel, rail: railing, light, coal: top, red: bottom };
    exhibitionTray(k, exhibit);
    // Stations along the OSM silhouette, stern to bow. Each section
    // carries a continuous black upper band over the fuller red body.
    const rows = [
      [1.14, .31, 4.56, 1.08], [3.86, 1.157, 4.59, 1.658], [9.2, 2.018, 4.68, 2.24],
      [16.4, 2.67, 4.66, 2.77], [22.7, 3.08, 4.43, 3.28], [30, 3.5, 4.32, 3.54],
      [37.8, 3.78, 4.32, 3.54], [54.8, 3.75, 4.32, 3.54], [61.4, 3.39, 4.31, 3.52],
      [66, 3.04, 4.28, 3.47], [69.8, 2.47, 4.27, 3.44], [72.3, 1.568, 4.22, 3.37],
      [73.94, .75, 4.23, 3.31], [74.43, .185, 4.22, 2.94],
    ];
    function shell(i: number, j: number): Vec3 {
      const [z, w, h, r] = rows[i], a = j * Math.PI / 8;
      return [.193 + w * Math.sin(a), h + r * Math.cos(a), z];
    }
    for (let i = 1; i < rows.length; i++) {
      for (let j = 0; j < 16; j++) {
        const m = j < 3 || j >= 13 ? top : bottom;
        m.quad(shell(i - 1, j), shell(i, j), shell(i, j + 1), shell(i - 1, j + 1));
        if (i === 1) m.triangle([.193, rows[0][2], rows[0][0]], shell(0, j), shell(0, j + 1));
        if (i === rows.length - 1)
          m.triangle([.193, rows[i][2], rows[i][0]], shell(i, j + 1), shell(i, j));
      }
    }
    for (let z = 19; z < 71; z += 6.43)
      box(steel, .193, 1.06, z, 2.58, 1.51, 1.196);
    stern(k,exhibit);
    const deck: Plan = [[-.42, 21.29], [.83, 21.29], [1.31, 25.73], [1.31, 61.21],
      [.823, 65.09], [-.42, 65.09], [-.932, 61.21], [-.932, 25.73]];
    g.extrude({ points: deck }, 7.26, .647, steel.material);
    const tower: Plan = [[-.362, 32.72], [.748, 32.72], [1.079, 34.29], [1.079, 42.28],
      [.958, 42.86], [.476, 43.26], [-.09, 43.26], [-.58, 42.86], [-.697, 42.28], [-.697, 34.29]];
    g.extrude({ points: tower }, 7.54, 3.538, top.material);
    g.extrude({ points: tower.map(([x, z]) => [x * 1.19, z + (z < 38 ? -.142 : .142)]) }, 11.028, .174, steel.material);
    box(top, .193, 12.29, 39.13, 1.21, 2.38, 2.39);
    box(steel, .193, 13.525, 39.13, 1.343, .154, 2.5);
    post(railing, .193, 41.7, 11.17, 13.966, .059);
    for (const s of signs) {
      box(top, .19 + s * 3.05, 6.114, 66.93, 3.04, .263, 1.163);
      const x = .193 + s * .94;
      railing.strut([x, 11.89, 34.18], [x, 11.89, 42.74], .058);
      for (let i = 0; i < 7; i++) railing.strut([x, 11.2, 34.18 + 1.42 * i], [x, 11.89, 34.18 + 1.42 * i], .052);
      printSign(g, localFace(.19 + s * .925, 38.59, -s * Math.PI / 2), font, '长城 191', [0, 9.78, .036],
        4.78, .573, marks.material);
    }

    // The 2026 visitor walk has two return staircases and landings on
    // the east side. Keep the gangways off the exhibit until the deck.
    for (const {z,h,heading} of museumWalks) {
      const {inner:a, outer:b, run} = boarding;
      box(steel, -2.954, h - .137, z, 6.518, .274, 1.582);
      box(steel, (a+b)/2, h / 2, z + heading * (run + .88), 3.63, .245, 1.817);
      box(steel, -.1, h - .388, z, 1.27, .677, 1.68);
      for (const s of signs) {
        const k = z + s * .756;
        railing.strut([.307, h + 1.049, k], [-6.12, h + 1.049, k], .084);
        for (let i = 0; i <= 5; i++) {
          const x = .307 - 1.282 * i;
          railing.strut([x, h, k], [x, h + 1.053, k], .073);
        }
      }
      for (const x of [a, b]) {
        for (const t of [.12, run + .932]) {
          const y = t > run ? h / 2 : x === a ? h - .2 : .661;
          post(steel, x, z + heading * t, .354, y, .165, .165, 6);
        }
        const hi = x === a ? h : .443, lo = h / 2 + .123;
        const y = (t: number) => hi + (lo - hi) * t;
        for (let i = 0; i < 20; i++)
          box(steel, x, y((i + .51) / 20) - .08, z + heading * run * (i + .5) / 20, 1.699, .214, .318);
        for (const s of signs) {
          const u = x + s * .782;
          for (const dy of [-.169, 1.04])
            railing.strut([u, hi + dy, z], [u, lo + dy, z + heading * run], dy < 0 ? .177 : .079);
          for (let j = 0; j <= 5; j++) {
            const v = z + heading * run * j / 5;
            railing.strut([u, y(j / 5) - .25, v], [u, y(j / 5) + 1.06, v], .077);
          }
        }
      }
    }
    return build();
  },
};

// Jiangnan Square is a paired cone, cable-supported PVC membrane.
// https://www.taiyokogyo.com.cn/index.php/2024/09/12/shanghai-expo-jiangnan-square/
export const dockStage: ShanghaiSite = {
  key: dockRoofKey, ways: [dockRoofWay],
  build(lots, material, font) {
    const k = yard('Jiangnan Square Twin Canopy',
      [-1259.6, 6336.9], lots, material);
    const { outline, axes, box, post, paint, foundation } = k;
    const p = outline(dockRoofWay);
    const { build, plan } = axes(between(p[0], p[1], .5), p[1], true);
    const rim = plan(dockRoofWay);
    const membrane = paint('White tensile fabric', 0xedece4, .038, .638, .298);
    membrane.material.side = THREE.DoubleSide;
    const panels: Sail[] = [];
    const ink = paint('Printed canvas', 0xa43731, .071, .591, .159);
    const arch = paint('Aluminium truss', 0xc2c3c2, .421, .417, .173);
    const cable = paint('Galvanized rails', 0xa3a4a8, .632, .352, .138);
    const support = paint('Steelwork', 0x595860, .387, .461, .084);
    const back = paint('Spandrel', 0x23242a, .284, .549, .043);
    const screen = paint('Club glazing', 0x344958, .238, .32, .141, 'glass');
    const slab = paint('Cast plinth', 0xa19682, .039, .82, .079, 'promenade');
    const spot = paint('Downlights', 0xffe3b9, .173, .27, 1.78);

    // Clockwise sweep of each half when seen from the sky. The crowns
    // share one sagging central ridge, without a false wall between them.
    for (const s of signs) {
      const end = s < 0 ? 0 : 1, elbow = s < 0 ? 6 : 2, rear = s < 0 ? 5 : 3;
      const edge: Vec3[] = [];
      const steps = 10;
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        edge.push([0, 17.24 - 15.37 * t * t, t * rim[end][1]]);
      }
      for (let j = 0; j < steps; j++) {
        const t = j / steps, [x, z] = between(rim[end], rim[elbow], t);
        edge.push([x, 1.87 + 2.63 * t + 17.84 * t * (1 - t), z - 1.7 * s * t * (1 - t)]);
      }
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        const [x, z] = t < .5 ? between(rim[elbow], rim[rear], 2 * t) : between(rim[rear], rim[4], 2 * t - 1);
        edge.push([x, t < .5 ? 4.5 + 13.78 * t : 11.39 - 6.17 * (t - .5), z]);
      }
      for (let j = 0; j < steps; j++) {
        const t = j / steps;
        edge.push([rim[4][0] * (1 - t), 8.305 + 8.935 * t + 24.12 * t * (1 - t), rim[4][1] * (1 - t)]);
      }
      const centre: Vec3 = [mastX, 24.68, s * mastZ];
      const at = (j: number, t: number): Vec3 => {
        const e = edge[j % edge.length], sag = 8.61 * t * (1 - t);
        return [centre[0] + t * (e[0] - centre[0]), centre[1] + t * (e[1] - centre[1]) - sag,
          centre[2] + t * (e[2] - centre[2])];
      };
      for (let j = 0; j < edge.length; j++) {
        const [a, b] = s > 0 ? [j + 1, j] : [j, j + 1];
        for (let k = 0; k < 6; k++) {
          const t = (k + 1) / 6;
          const start=k ? at(a,k/6) : centre;
          const end=at(b,t);
          panels.push([start,at(a,t),end]);
          if(k) panels.push([start,end,at(b,k/6)]);
        }
        if (j < 30 || s < 0) arch.strut(at(j, 1), at(j + 1, 1), j < 10 ? .439 : .185);
        if (j < 10) {
          const lower = (n: number): Vec3 => {
            const [x, y, z] = edge[n];
            return [x - .65, y - 1.23, z];
          };
          arch.strut(lower(j), lower(j + 1), .277);
          arch.strut(j % 2 ? lower(j) : edge[j], j % 2 ? edge[j + 1] : lower(j + 1), .139);
          if (j || s > 0) {
            box(back, -.66, lower(j)[1] - .256, lower(j)[2], .378, .43, .525);
            box(spot, -.641, lower(j)[1] - .481, lower(j)[2], .286, .078, .366);
          }
        }
      }
      // Keep the whole north-south cycleway (way/1307691769) clear
      // below the membrane. The pair of masts sit to its east.
      const [x, h, z] = centre;
      post(arch, x, z, h - .59, h + .176, .816, .72);
      post(support, x, z, h + .127, h + 1.46, .106);
      for (const k of signs) {
        const u = x + k * .479;
        arch.strut([u, ground, z], [u, h, z], .296);
        for (let n = 0; n < 7; n++) {
          const a = 3.26 * n + .735;
          cable.strut([u, a, z], [x - k * .479, a + 3.26, z], .119);
        }
      }
      post(slab, x, z, footing, .64, mastBase, mastBase, 8);
      foundation(slab, shoe.x, .6975, rim[end][1], shoe.w, shoe.d);
      arch.strut([-.596, .59, rim[end][1]], edge[10], .592);
      post(support, rim[elbow][0], rim[elbow][1], 3.899, 4.56, .328);
      post(support, rim[rear][0], rim[rear][1], 7.824, 11.46, .296);
      cable.strut([x, 12.12, z], [rim[rear][0], 9.46, rim[rear][1]], .237);
    }
    for(const panel of panels)membrane.triangle(...panel);
    post(support, rim[4][0], rim[4][1], 7.816, 8.453, .296);
    sailLetters(ink,font,panels);
    dockClub(k, font, {arch,cable,support,back,screen,slab,spot});
    // Rigging beneath the ridge, clear of cyclists and the two cone tips.
    for (const y of [11.46, 12.46])
      cable.strut([mastX, y, -mastZ], [mastX, y, mastZ], .182);
    for (let i = 0; i < 14; i++) {
      cable.strut([mastX, 11.46 + i % 2, -mastZ + 1.598 * i],
        [mastX, 12.46 - i % 2, -mastZ + 1.598 * (i + 1)], .11);
      box(back, mastX, 11.14, -10.36 + 1.598 * i, .463, .579, .416);
    }
    return build();
  },
};
