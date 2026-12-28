import { block, front, panel, scaled, sides, type Plan } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

// Shared by the shell and the street-level detail pass. The surveyed
// footprint is kept in world coordinates so both passes meet the same
// corners without a second hand-entered outline.
export const huishanRiverWingRing: Plan = [
  [767.94,145.2], [775.85,119.94], [794.6,120.65], [815.6,124.56],
  [834.4,129.68], [850.8,135.6], [846.1,157.1], [853.05,160.49],
  [850.14,168.83], [834.6,168.27], [823.5,166.21], [813.45,165.89],
  [802.27,165.08], [796.32,163.8], [789.9,161.46], [783.3,158.13],
  [777.17,154.38], [771.64,149.86],
];

// Esri World Imagery, tiles 19/214189/439101–2 and 19/214188/439102.
// Trace the bowed southwest edge, the long east return and the two
// banks of roof strips. Four floors and section depths are estimates.
export function riverWing(g: CityGeometry, finish: ReturnType<typeof block>['finish']) {
  const stone = finish('South wing pale fascia', 0xd6d0bf, .13, .57);
  const glass = finish('South wing blue glass', 0x375869, .38, .24);
  const frame = finish('South wing window channels', 0x34404a, .51, .34);
  const deck = finish('South wing terrace finish', 0x997965, .15, .6);
  const ring = huishanRiverWingRing;
  const widen = (s: number) => scaled(ring, s, [809, 144]);
  const roof = 17.82;
  g.extrude({ points: ring }, .06, roof - .06, glass);
  g.extrude({ points: widen(1.005) }, -.41, 1.07, stone);
  for (const y of [4.94, 9.16, 13.38, roof]) {
    g.extrude({ points: widen(1.007) }, y - .52, .39, frame);
    g.extrude({ points: widen(1.015) }, y - .17, .29, stone);
  }
  g.extrude({ points: widen(.998) }, roof + .08, .11, deck);
  // Continuous parapet and returned cap around the terrace.
  g.extrude({ points: widen(1.002), holes: [widen(.994)] }, roof + .1, 1, stone);
  g.extrude({ points: widen(1.003), holes: [widen(.993)] }, roof + 1.087, .066, frame);
  sides(ring, (a, b, _, w) => {
    const f = front(a, b), n = Math.ceil(w / 3.1), bay = w / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + .5) * bay;
      panel(g, f, [.124, 17.34, .152], [x, 9.06, .058], frame);
      panel(g, f, [.069, 17.29, .092], [x, 9.065, .158], stone);
    }
    for (const h of [3.61, 7.94, 12.16, 16.38]) {
      panel(g, f, [w - .32, .086, .128], [0, h, .052], frame);
    }
  });

  // Keep the apron in front of the recessed plant enclosure clear.
  const plant: Plan = [[792.1,126.6],[809.28,129.53],[803.1,149.34],[786.3,145.87]];
  g.extrude({ points: plant }, 17.96, 2.43, frame);
  g.extrude({ points: scaled(plant, 1.033, [798,138]) }, 20.35, .22, stone);
  const bank = (a: Plan[number], b: Plan[number], span: number, n: number) => {
    const f = front(a, b);
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const y of [.2, .8]) {
      panel(g, f, [w, 1.162, .31], [0, 18.559, span * y], frame);
    }
    const step = w / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + .5) * step;
      panel(g, f, [step - .149, .224, span], [x, 19.216, span / 2], stone);
      panel(g, f, [step - .341, .108, span - .281], [x, 19.35, span / 2], deck);
    }
  };
  bank([840.54,134.76], [812.96,128.3], 19.2, 12);
  bank([846.22,159.15], [830.86,153.23], 7.03, 7);
}
