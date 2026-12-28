import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from 'three';
import { block, localFace, panel, planPoint, scaled, wall, type Plan } from './space-shanghai-block';
import { stationEquipment } from './space-shanghai-hongkou-edge-pumps';
import { stationCenter, stationHeading, stationPosts, stationWay } from './space-shanghai-hongkou-station-base';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Yangshupu Road No. 6. Use the actual column grid and Shanghai Sinopec
// finishes. Equipment count and dimensions are estimates from comparable
// two-row single-column islands, not a survey of individual dispensers.
// https://sheitc.sh.gov.cn/djjcdt/20230103/9e4274f3e3824cc39aa1e4fda93fda90.html
// https://fjkt.ccic.com/cms_files/filemanager/206661245/attach/20248/2024620161054881.pdf#page=17
// https://m.thepaper.cn/newsDetail_forward_26383959
export const sinopecEdge: ShanghaiSite = {
  key: 'bundHongkouSinopecForecourt',
  ways: [],
  requires: [stationWay],
  build(lots, material) {
    const { g, finish, group } = block('No. 6 forecourt', stationCenter, lots, material);
    const concrete = finish('Brushed concrete', 0xb5b3ab, .02, .89);
    const tile = finish('Anti-slip tile', 0x737879, .03, .86);
    const red = finish('Red enamel', 0xcb242e, .22, .34);
    const white = finish('Porcelain panels', 0xf0f0ea, .15, .44);
    const metal = finish('Stainless steel', 0x9da7aa, .56, .33);
    const black = finish('Rubber and bezels', 0x202429, .05, .66);
    const yellow = finish('Reflective yellow', 0xffbb28, .09, .42);
    const lcd = finish('Meter glass', 0x85b9b8, .23, .26);
    const at = localFace(0, 0, stationHeading);
    const both = [-1, 1];
    // A narrow apron slopes back to the visible ground outside the roof.
    // The central deck finishes at world -0.64 and clears both streets.
    const rectangle = (a: number, b: number): Plan =>
      [[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,z]) => planPoint(at, x, z));
    const apron = rectangle(12.45, 7.16);
    g.extrude({ points: apron }, -.416, .426, concrete);
    wall(g, rectangle(14.3, 9.01), -.401, .01, concrete, apron);
    for (let i = -2; i <= 2; i++)
      panel(g, at, [.021, .008, 14.31], [i * 4.98, .008, 0], tile);
    for (const d of both) {
      panel(g, at, [24.89, .008, .022], [0, .009, d * 4.75], tile);
      for (const x of both) {
        panel(g, at, [4.64, .009, .096], [x * 4.95, .01, d * 3.95], white);
      }
    }
    stationPosts.forEach(([px, z], i) => {
      const side = Math.sign(px);
      const x = side * 4.19;
      const outline: Plan = stationEquipment[i].map(([a,b]) => [a - stationCenter[0], b - stationCenter[1]]);
      g.extrude({ points: outline }, -.386, .558, concrete);
      g.extrude({ points: scaled(outline, .988, planPoint(at, side * 4.95, z)) }, .158, .048, tile);
      // Paired guards at the exposed end and one beyond the canopy post.
      for (const [u, v] of [[3.1, -.27], [3.1, .27], [6.89, 0]]) {
        const stem = (r: number, y: number, h: number, m: typeof yellow) =>
          g.add(new CylinderGeometry(r, r, h, 12), m, at(u * side, y, z + v));
        stem(.105, .231, .067, metal);
        stem(.072, .657, .89, yellow);
        stem(.075, .623, .147, black);
        stem(.075, .951, .147, black);
        stem(.077, 1.097, .039, metal);
      }
      // A twin-sided dispenser, high hose boom, metering head and kickplate.
      panel(g, at, [1.34,.145,.657], [x,.265,z], black);
      panel(g, at, [1.249,.777,.561], [x,.714,z], red);
      panel(g, at, [1.275,.079,.58], [x,1.082,z], metal);
      panel(g, at, [1.18,.688,.523], [x,1.451,z], white);
      panel(g, at, [1.659,.145,.654], [x,2.278,z], red);
      panel(g, at, [1.58,.051,.612], [x,2.207,z], metal);
      for (const a of both) {
        panel(g, at, [.105,1.22,.447], [x + a * .614,1.622,z], metal);
        panel(g, at, [.889,.48,.036], [x,1.46,z + a * .273], black);
        panel(g, at, [.439,.25,.021], [x - a * .14,1.5,z + a * .298], lcd);
        for (let j = 0; j < 3; j++) {
          panel(g, at, [.224,.036,.018], [x + a * .261,1.38 + .091*j,z + a * .295], metal);
          panel(g, at, [.124,.018,.015], [x - a * .07,1.422 + .075*j,z + a * .31], black);
        }
        panel(g, at, [.729,.057,.022], [x,.878,z + a * .284], white);
        for (const d of both) {
          const socket = (u: number, y: number, w: number) => at(x + d * u, y, z + a * w);
          const curve = new CatmullRomCurve3([
            [.751,2.244,.174],[.89,1.83,.182],[.977,.8,.19],
            [.856,.508,.267],[.707,.703,.313],[.619,1.062,.342],
          ].map(([u,y,w]) => new Vector3(...socket(u,y,w))));
          g.add(new TubeGeometry(curve, 18, .023, 7, false), black);
          panel(g, at, [.127,.37,.086], [x + d * .577,1.241,z + a * .253], black);
          g.beam(socket(.628,1.038,.339), socket(.566,1.31,.309), .077, d === a ? yellow : red, .088);
          g.beam(socket(.57,1.298,.319), socket(.548,1.39,.234), .046, metal, .046, true);
        }
      }
    });
    return group();
  },
};
