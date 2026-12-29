import { IcosahedronGeometry } from 'three';
import { block, front, localFace, panel, roundedPlan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial, tree } from './space-shanghai-planting';

// The landscape practice describes a raised planted deck, seating and
// routes between the offices. The light paths and tree beds on the west
// side of the inlet are also visible between the two curved roof lines.
// https://www.archina.com/index.php?a=show&g=works&id=7750&m=index
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214188/439102
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214189/439102
// The canopy, joint widths and bed dimensions are estimates fitted to the
// lower wing's existing 22 m east elevation, level bands and mullion pitch.
const origin: Point = [820, 115];
const at = (x: number, z: number): Point => [x - origin[0], z - origin[1]];

export const courtEdge: ShanghaiSite = {
  key: 'huishanCourtPaving',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Huishan inlet forecourt', origin, lots, material);
    const pavers = exteriorFinish(finish('Grey granite paving', 0xbcb9ad, .062, .76, .061), 'promenade');
    const kerb = finish('Basalt kerb', 0x666b69, .06, .84, .058);
    const steel = finish('Silver canopy returns', 0xd3d8d3, .38, .33, .082);
    const panelGlass = finish('Smoked panels', 0x527580, .42, .206, .084);
    const teak = finish('Tree bark and bench slats', 0x725039, .045, .81, .041);
    const canopy = plantMaterial(finish('Broadleaf canopy', 0xdbe9ae, .018, .78, .072));
    const hedge = finish('Clipped border', 0x456429, .015, .89, .082);
    const flowers = finish('Flower clusters', 0xbb504d, .021, .72, .101);
    const grade = .059;
    // Overlap both footings below the bottom step, clear of the original
    // door thresholds. Return along the low block to the edge of the quay.
    const outline = [
      at(770.8, 113.9), at(778.2, 101.4), at(807.7, 90.1), at(820.2, 90.8),
      at(856.94, 101.4), at(856.94, 169.86), at(813.7, 169.86), at(811.6, 163.8),
      at(843.5, 159), at(843.7, 135.8), at(815.9, 123.6), at(775.4, 121.7),
    ];
    g.extrude({ points: outline }, -.413, grade + .413, pavers);
    // Dark stone strips following the change in direction of the north
    // block. The line terminates short of the landing beside its entrance.
    const north = localFace(21, -29.2, .265);
    for (let j = -17; j <= 5; j++) {
      const x = j * 2.73;
      const d = j < -11 ? 12.6 : 17.4;
      panel(g, north, [.133, .025, d], [x, grade - .007, 19.8 + d / 2], kerb);
    }
    for (const d of [20.31, 20.58, 32.04]) {
      panel(g, north, [61.37, .028, .093], [-13.1, grade - .01, d], kerb);
    }
    // The rain shelter returns into the first spandrel. Two end posts sit
    // on independent plinths outside the shallow fan of treads.
    const east = front(at(850.8, 135.6), at(846.1, 157.1));
    for (let j = 0; j < 4; j++) {
      const y = .203 + j * .148;
      const reach = 2.13 - j * .39;
      panel(g, east, [11.27 - j * .61, .161, reach], [0, y - .0805, reach / 2], pavers);
      panel(g, east, [11.08 - j * .61, .035, .039], [0, y - .031, reach], kerb);
    }
    for (const s of [-1, 1]) {
      const x = s * 6.14;
      panel(g, east, [.536, .728, .536], [x, -.041, 3.493], kerb);
      g.beam(east(x, .31, 3.493), east(x, 4.09, 3.493), .227, steel, .227, true);
      for (const side of [-1, 1])
        g.beam(east(x, 3.14, 3.493), east(x + side * .88, 4.076, 3.493), .086, steel);
      g.beam(east(x, 4.81, .343), east(x, 4.174, 3.92), .063, steel, .063, true);
    }
    panel(g, east, [14.72, .264, .434], [0, 4.047, 3.54], steel);
    panel(g, east, [14.93, .206, .226], [0, 4.19, 4.084], steel);
    for (let i = -6; i <= 6; i++) {
      const x = 1.22 * i;
      panel(g, east, [.105, .211, 4.273], [x, 4.126, 2.042], steel);
      if (i < 6) panel(g, east, [1.14, .076, 4.121], [x + .61, 4.198, 1.997], panelGlass);
    }
    // A narrow outer seal along the existing steel-framed shopfront.
    for (const y of [.729, 3.284]) {
      panel(g, east, [14.23, .112, .28], [0, y, .113], steel);
    }
    for (let j = -3; j <= 3; j++) {
      panel(g, east, [.074, 2.574, .135], [1.47 * j, 2.011, .222], steel);
    }

    function courtTree(x: number, z: number, angle: number, h: number, r: number, bench: boolean) {
      const [px, pz] = at(x, z);
      const f = localFace(px, pz, angle);
      const run = bench ? 2.53 : 1.6;
      const edge = roundedPlan(f, run, 1.28, 4.7, 18);
      const inset = roundedPlan(f, run - .143, 1.137, 4.7, 18);
      g.extrude({ points: edge }, -.412, .744, kerb);
      g.extrude({ points: edge, holes: [inset] }, .316, .128, pavers);
      g.extrude({ points: inset }, .318, .139, hedge);
      tree(g, [px, .386, pz], h, r, teak, canopy);
      for (let j = 0; j < 15; j++) {
        const t = Math.PI * 2 * j / 15;
        const w = .294 + .078 * Math.sin(j * 16.73);
        g.add(new IcosahedronGeometry(w).scale(1.26, .79, 1),
          j % 5 === 0 ? flowers : hedge, f((run - .47) * Math.cos(t), .509, .774 * Math.sin(t)));
      }
      if (!bench) return;
      for (const u of [-1.74, 0, 1.74]) {
        panel(g, f, [.14, .47, .518], [u, .273, 1.513], kerb);
      }
      for (let j = 0; j < 5; j++)
        panel(g, f, [4.36, .068, .086], [0, .527, 1.357 + .103 * j], teak);
    }
    courtTree(782.2, 110.4, .266, 7.98, 2.63, true);
    courtTree(794.5, 108.1, .265, 8.65, 2.61, false);
    courtTree(808.1, 106.5, .265, 7.76, 2.45, true);
    courtTree(812.8, 117.9, 3.392, 6.77, 2.22, true);
    courtTree(845.8, 122.5, 3.392, 7.73, 2.59, true);
    courtTree(852.5, 115.3, .265, 8.46, 2.21, true);
    courtTree(852.65, 133.4, -1.345, 6.46, 1.98, false);
    courtTree(852.67, 155.42, -1.35, 6.83, 2.14, true);
    return group();
  },
};
