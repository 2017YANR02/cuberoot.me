import type { Face, Plan } from './space-shanghai-block';
import { type Area } from './space-shanghai-bund01-surface';
import { bay, both, type Gallery } from './space-shanghai-bund01-studio';
import { passengerLift, plasterWall, serviceDoor } from './space-shanghai-bund01-foyer';
import { bench } from './space-shanghai-bund01-windows';

// 3F occupies two fewer bays at the loggias, widens the NW reception,
// and gives the court two small setbacks at its east end.
// https://www.jfdaily.com/sgh/detail?id=1721161 (gmp, right-hand plan)
export const upperLoop: Area[] = [
  [29.04,.453,39.18,8.92],
  [.442,6.472,10.247,8.92],
  [.442,8.92,39.18,10.84],
  [.442,10.84,13.06,16.01],
  [.442,16.01,16.02,20.02],
  [.442,20.02,10.09,29.583],
  [26.08,10.84,39.18,24.423],
  [28.853,24.423,39.18,27.146],
  [26.821,27.146,39.18,29.583],
  [.442,29.583,39.18,39.91],
];

export const upperPiers: Plan = [
  [3.49,11.32], [7.03,11.32], [3.49,15.82], [7.03,15.82],
  [3.49,20.37], [7.03,20.37], [3.49,24.97], [7.03,24.97], [5.32,29.55],
  [32.36,5.59], [36.02,5.59], [32.36,11.01], [36.02,11.01],
  [28.71,16.42], [32.36,16.42], [28.71,21.91], [32.36,21.91], [32.36,27.31],
  [35.99,32.38], [5.32,33.21], [10.55,33.21], [15.79,33.21],
  [21.04,33.21], [26.26,33.21], [31.81,33.21],
  [5.32,36.86], [31.81,36.86], [35.99,36.86],
];

function reception(k: Gallery) {
  const { m, edge, pane, box } = k;
  const f = edge(8.642, 11.199, 0);
  // The entrance has both the public counter and an adjacent passage.
  box(m.lacquer, 0, .521, -.041, 3.116, .912, .733, f);
  box(m.iron, 0, .047, -.037, 2.965, .11, .647, f);
  box(m.iron, 0, 1.012, -.047, 3.143, .079, .827, f);
  box(m.brass, 0, .963, .331, 3.104, .014, .012, f);
  for (const side of both) {
    box(m.iron, side * .559, .547, .337, .017, .847, .013, f);
    const x = side * .812;
    box(m.nickel, x, 1.065, -.109, .219, .029, .165, f);
    box(m.nickel, x, 1.172, -.108, .058, .191, .038, f);
    box(m.iron, x, 1.313, -.11, .429, .245, .041, f);
    pane(m.lacquer, f, x, 1.314, -.088, .392, .221);
    box(m.shadow, x, 1.261, -.085, .052, .006, .005, f);
    for (let i = 0; i < 5; i++) {
      box(i % 2 ? m.pale : m.ink, x + side * .393 + i * .005, 1.053 + i * .008,
        .142, .162, .007, .223, f);
    }
  }
  const locker = edge(4.958, 6.874, 0);
  box(m.iron, 0, 1.034, 0, 7.815, 2.073, .676, locker);
  for (const i of bay(12)) {
    const x = (i - 5.5) * .646;
    for (const j of bay(3)) {
      const y = .389 + j * .636;
      box(m.lacquer, x, y, .361, .632, .626, .06, locker);
      box(m.nickel, x + .206, y, .397, .075, .138, .018, locker);
      box(m.iron, x + .206, y + .034, .411, .061, .041, .014, locker);
      box(m.brass, x + .206, y - .037, .421, .023, .052, .051, locker);
    }
  }
  const fold: Face = edge(10.247, 8.894, Math.PI / 2);
  plasterWall(k, fold, 4.941);
  // The guide counter belongs to the western circulation route. It has
  // no fictitious connection through the stores to the north corridor.
  plasterWall(k, edge(10.247, 13.765, Math.PI / 2), 4.984);
  serviceDoor(k, edge(10.247,14.649,Math.PI / 2), .996, true);
}

export function upperCore(k: Gallery) {
  const { edge } = k;
  const court: Plan = [
    [13.06,10.84], [26.08,10.84], [26.08,24.423], [28.853,24.423],
    [28.853,27.146], [26.821,27.146], [26.821,29.583], [10.09,29.583],
    [10.09,20.02], [16.02,20.02], [16.02,16.01], [13.06,16.01],
  ];
  court.forEach(([x,z], i) => {
    const [u,v] = court[(i + 1) % court.length];
    plasterWall(k, edge((u + x) / 2, (v + z) / 2, Math.atan2(z - v, x - u)), Math.hypot(x - u, z - v) + .071);
  });
  plasterWall(k, edge(5.235,6.472,0), 10.282);
  plasterWall(k, edge(19.641,8.92,0), 18.872);
  plasterWall(k, edge(29.04,4.524,-Math.PI / 2), 8.934);
  passengerLift(k, edge(16.02,18.01,Math.PI / 2), '3');
  passengerLift(k, edge(16.334,8.92,0), '3');
  for (const x of [12.93,20.247,24.251,27.036]) {
    serviceDoor(k, edge(x,8.92,0), x > 24 ? .965 : 1.162, true);
  }
  serviceDoor(k, edge(12.448,20.02,Math.PI), 1.154, true);
  serviceDoor(k, edge(13.06,13.841,Math.PI / 2), .995, false);
  reception(k);
  bench(k, [32.36, 13.715], Math.PI / 2, 3.513);
  bench(k, [32.36, 24.681], Math.PI / 2, 3.683);
  bench(k, [13.17, 33.21], 0, 3.526);
  bench(k, [23.64, 33.21], 0, 3.526);
}
