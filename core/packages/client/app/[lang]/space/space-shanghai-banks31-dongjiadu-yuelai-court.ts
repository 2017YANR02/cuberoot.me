import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import {
  court, courtyardKey, grade, lamps, origin, stands, yuelaiWay, zhongfuWay,
} from './space-shanghai-banks31-dongjiadu-yuelai-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { bike } from './space-shanghai-banks31-shiliupu-dongye-court';
import { front, localFace, sides, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, top, turn } from './space-shanghai-raffles-one-kit';

// A closed offset needs one incoming and one outgoing edge at each
// vertex. Strip both auxiliary points before closing the cap.
export function verge(k: Landscape, rim: Plan, offset: number): Plan {
  const line = k.parallel([rim[rim.length - 1], ...rim, rim[0]], offset);
  return line.slice(1, 1 + rim.length);
}
const beds: Plan[] = [
  [
    [-421.566, 3412.313], [-405.33, 3412.02], [-403.635, 3412.945],
    [-406.011, 3414.025], [-418.774, 3414.7],
  ],
  [
    [-391.986, 3409.697], [-366.973, 3405.983], [-368.52, 3408.199],
    [-390.717, 3411.775],
  ],
  [
    [-419.53, 3455.676], [-407, 3455.28], [-407.292, 3451.178],
    [-395.096, 3452.512], [-397.017, 3456.831], [-407.58, 3459.921],
    [-415.892, 3460.346],
  ],
  [
    [-382.725, 3461.34], [-375.947, 3458.387], [-369.706, 3460.317],
    [-365.928, 3466.12], [-377.615, 3473.821], [-382.42, 3470.374],
  ],
  [
    [-365.726, 3457.435], [-361.73, 3449.718], [-357.264, 3476.274],
    [-366.775, 3476.475], [-365.918, 3471.843], [-362.413, 3466.736],
  ],
  [
    [-427.489, 3488.626], [-418.275, 3492.284], [-418.072, 3495.367],
    [-427.553, 3491.009],
  ],
  [
    [-392.414, 3504.572], [-378.473, 3506.582], [-379.022, 3508.852],
    [-392.947, 3506.819],
  ],
  [
    [-367.014, 3508.495], [-355.397, 3507.742], [-354.079, 3510.013],
    [-365.469, 3510.951],
  ],
];
const trees: [number, number, number][] = [
  [-418.28, 3413.428, 6.614], [-411.94, 3413.331, 6.313], [-405.615, 3413.133, 6.918],
  [-389.62, 3410.633, 6.713], [-383.334, 3409.747, 6.615], [-377.233, 3408.863, 6.128],
  [-370.757, 3407.94, 6.642], [-364.646, 3415.14, 6.216], [-413.431, 3458.753, 8.129],
  [-406.973, 3456.675, 8.861], [-397.944, 3454.689, 8.384], [-379.784, 3469.467, 7.291],
  [-365.914, 3464.708, 8.642], [-363.27, 3472.387, 8.137], [-436.428, 3485.91, 6.521],
  [-423.595, 3491.355, 7.916], [-412.388, 3495.812, 6.836], [-405.203, 3498.553, 6.217],
  [-390.864, 3505.756, 7.458], [-383.154, 3507.245, 7.127], [-369.839, 3509.442, 7.057],
  [-360.31, 3509.515, 7.339], [-352.37, 3504.159, 6.401],
];

function grate(k: Landscape, p: Point, angle: number) {
  const f = localFace(...p, angle);
  top(k.lawn, -.781, .781, -.781, .781, grade + .013, f);
  for (const a of [0, Math.PI / 2]) {
    const g = turn(f, 0, 0, a);
    for (const s of both) {
      box(k.granite, 0, grade, s * .796, 1.644, .113, .071, g);
      for (let j = 0; j < 6; j++) {
        const u = (j * .089 + .256) * s;
        box(k.steel, 0, grade + .026, u, Math.abs(u) * 2 - .061, .029, .049, g);
      }
    }
  }
}

// An open lane crosses the block between the hotel and the staggered
// residential wing. Plant only the islands on the two sides of the lane.
function treesAndBeds(k: Landscape) {
  for (const bed of beds) {
    const p = bed.map(k.project);
    k.fill(k.lawn, p, grade + .047);
    sides(p, (a, b, _, w) => box(k.granite, 0, grade, 0, w + .092, .212, .178, front(a, b)));
    const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
    const xmax = Math.max(...xs), zmax = Math.max(...zs);
    for (let x = Math.min(...xs) + .46; x < xmax; x += 1.354) {
      for (let z = Math.min(...zs) + .51; z < zmax; z += 1.449) {
        const centre: Point = [x + .344 * Math.cos(z), z + .315 * Math.sin(x)];
        const r = .745 + .261 * Math.cos(x * z);
        if (clears(centre, p, 0) || !k.clear(centre, r + .32)) continue;
        k.crown(k.hedge, centre[0], .314, centre[1], r, .381 + .095 * Math.sin(x));
      }
    }
  }
  for (const [x, z, h] of trees) {
    const p = k.project([x, z]);
    const placed = k.tree(p, h, grade - .072);
    if (placed && beds.every(b => clears([x, z], b, .952))) grate(k, p, .092 * Math.sin(z));
  }
}

function parking(k: Landscape) {
  const white = k.paint('Parking lines', 0xe1dbc8, .088, .714, .157);
  const paint = k.paint('Painted tubes', 0xc69b3c, .359, .459, .095);
  const dark = k.paint('Tyres', 0x323134, .053, .82, .043);
  for (const [j, lot] of stands.entries()) {
    const f = localFace(...k.project(lot.centre), lot.angle);
    const n = Math.floor(lot.w / 1.148);
    const r = lot.w / 2, d = lot.d / 2;
    top(k.granite, -r, r, -d, d, grade + .014, f);
    for (const s of both) {
      top(white, -r, r, d * s - .039, d * s + .039, grade + .025, f);
      top(white, r * s - .037, r * s + .037, -d, d, grade + .023, f);
    }
    for (let i = 0; i < n; i++) {
      const x = lot.w * ((i + .5) / n - .5);
      const g = turn(f, x, 0, 1.347 + .083 * Math.cos(i * 7 + j));
      const floor: Face = (u, y, out) => g(u, y + grade - .113, out);
      if (i > 0 && i % 4 === j) continue;
      bike({ frame: (i + j) % 3 === 1 ? paint : k.steel, dark }, floor);
      for (const s of both)
        k.steel.strut(g(.732, grade, s * .197), g(.732, grade + .579, s * .197), .041);
      k.steel.strut(g(.732, grade + .557, -.216), g(.732, grade + .557, .216), .054);
    }
  }
}

// The outer apron returns beneath the road. Only the inner part rises
// above the asphalt, so gaps between uneven road joins are covered.
export const yuelaiCourt: ShanghaiSite = {
  key: courtyardKey, ways: [], requires: [zhongfuWay, yuelaiWay],
  build(lots, material, _font, roads) {
    const k = landscape('Yuelai courtyard', origin, 0, lots, material, roads);
    const rim = court.map(k.project);
    k.pad(k.granite, verge(k, rim, .551), -.058);
    k.pad(k.granite, rim, grade - .022);
    k.fill(k.paving, verge(k, rim, -.714), grade);
    sides(rim, (a, b, i, w) => {
      const f = front(a, b);
      const n = Math.floor(w / 4.117);
      for (let t = 0; t < n; t++) {
        const x = w * ((t + .5) / n - .5);
        top(k.steel, x - .008, x + .008, -.709, -.048, grade - .017, f);
        if ((t + i) % 4 === 1) {
          top(k.steel, x + .523, x + 1.345, -.511, -.118, grade - .011, f);
          for (let j = 0; j < 7; j++) top(k.granite, x + .547 + .109 * j,
            x + .611 + .109 * j, -.474, -.167, grade - .006, f);
        }
      }
    });
    treesAndBeds(k);
    parking(k);
    for (const p of lamps) k.lamp(k.project(p), 3.687);
    return k.build();
  },
};
