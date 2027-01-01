import { margin, wharfLanes } from './space-shanghai-banks31-dongjiadu-fuxing-lanes';
import { standard } from './space-shanghai-banks31-dongjiadu-fuxing-markers';
import { dachuzhan, northWing, offices, pavilions } from './space-shanghai-banks31-dongjiadu-fuxing-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { clears } from './space-shanghai-banks31-planting';
import { between, length, type Plan, type Point } from './space-shanghai-block';

function row(line: Plan, step: number, start: number, end: number, plant: (p: Point, i: number) => void) {
  let target = start, distance = 0, n = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const span = length(a, b), extra = i === line.length - 1 ? end : 0;
    while (target < distance + span - extra) {
      plant(between(a, b, (target - distance) / span), n++);
      target += step;
    }
    distance += span;
  }
}

export function gardens(k: Landscape, lawns: Plan[], lights: Plan) {
  const walls = [dachuzhan.way, northWing.way, ...offices.map(([id]) => id),
    ...pavilions.map(b => b.way)].map(k.plan);
  const paths = wharfLanes.map(l => [...margin(l, 1), ...margin(l, -1).reverse()].map(k.project));
  const seats: Plan = [];
  for (const p of lights) standard(k, p);
  const free = (p: Point, r: number) => paths.every(w => clears(p, w, r));
  const green = (p: Point) => lawns.some(w => !clears(p, w, 0));
  const built = (p: Point, r: number) => walls.some(w => !clears(p, w, r));
  function tree(p: Point, h: number) {
    if (!green(p) || !free(p, h * .238 + .556) || built(p, h * .5 + .42) ||
        lights.some(q => length(p, q) < h * .36) || seats.some(q => length(p, q) < 2.05))
      return;
    k.tree(p, h, -.086);
  }

  // The inlaid stones and timber boxes take up the last nine metres
  // at the Waima Road end. Keep a clear sight line to the street name.
  for (const [i, lane] of wharfLanes.entries()) {
    if (i > 14) break;
    const side = i === 8 || i === 9 || i === 12 ? -1 : 1;
    row(margin(lane, side, -.746).map(k.project), i < 7 ? 23.37 : 31.317, 11.58, 10, p => {
      if (!free(p, .385) || built(p, 1.299) || !k.clear(p, .61) ||
          lights.some(q => length(p, q) < 11.32)) return;
      if (i < 7) standard(k, p);
      else k.lamp(p, 4.18);
      lights.push(p);
    });
  }
  for (const coords of [
    [[216.43, 3668.74], [227.67, 3666.62]],
    [[243.21, 3663.84], [254.83, 3661.92]],
    [[273.26, 3665.94], [275.77, 3677.41]],
    [[214.94, 3675.89], [214.54, 3688.71]],
  ] as Plan[]) {
    const [a, b] = coords.map(k.project);
    for (const t of [.25, .75]) {
      const p = between(a, b, t);
      if (!free(p, 1.728)) continue;
      k.bench(between(a, b, t - .129), between(a, b, t + .129));
      seats.push(p);
    }
  }

  // Offset rows on the Zhongshan South Road side, paired trees on
  // the narrow Waima Road verge and low planting between the offices.
  for (const [i, lane] of wharfLanes.entries()) {
    for (const s of both) {
      const inner = i < 8, side = inner ? -2.133 : -2.561;
      const line = margin(lane, s, side).map(k.project);
      row(line, inner ? 7.623 : 8.348, s > 0 ? 4.73 : 6.22, lane.name ? 9.35 : 3.84,
        p => tree(p, inner ? 5.868 : 7.739));
      row(line, 1.536, 4.362, lane.name ? 9.088 : 3.647, ([x, z], n) => {
        const r = 1.159 + .076 * Math.sin(n * 2.37);
        const p: Point = [x, z];
        if (!green(p) || !k.clear(p, r * 1.22) || built(p, r * 1.19 + .26) ||
            !free(p, r * 1.23) || lights.some(q => length(p, q) < .98) ||
            seats.some(q => length(p, q) < 2.319)) return;
        k.crown(k.hedge, x, .286, z, r, .536 + .113 * Math.sin(n * 8.03));
      });
    }
  }
  for (const line of [
    [[180.35, 3658.19], [190.31, 3683.74], [196.26, 3693.28]],
    [[199.21, 3673.48], [198.97, 3689.06]],
    [[199.56, 3678.99], [212.76, 3677.23]],
    [[222.69, 3791.86], [227.38, 3816.96]],
    [[243.84, 3787.55], [252.37, 3806.46]],
    [[241.83, 3878.39], [285.52, 3869.83]],
    [[267.86, 3886.69], [274.87, 3863.85]],
    [[366.17, 3910.41], [379.18, 3945.27]],
    [[362.58, 3984.11], [391.19, 3974.46]],
    [[314.77, 4009.98], [327.54, 4033.43]],
  ] as Plan[]) row(line.map(k.project), 6.12, 1.83, 2, p => tree(p, 6.472));
}
