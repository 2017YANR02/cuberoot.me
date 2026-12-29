import { localFace, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { tankPlot } from './space-shanghai-xuhui26-tank';
import type { Vec3 } from './space-state';
import { stations } from './space-xuhui-land';
import type { Plot } from './space-xuhui-plot';
import { runningPath } from './space-xuhui-running';
import { ease, heading, plaza } from './space-xuhui-survey';

// OPEN's aerial shows the curved walk around the heliport.
// https://www.openarch.com/sites/default/files/pdf/2019-08/2019_07_TA.pdf#page=2
// Use runner()'s original stations and rise. Sizes below are fitted to the
// existing posts, timber and cladding, not surveyed construction details.
function section(pt: Point, angle: number) {
  const z = pt[1], at = localFace(...pt, angle);
  const deck = plaza + .018 + 1.247 * ease(-98.83, -71, z) * ease(14.21, -16, z);
  return (d: number, h: number) => at(0, deck + h, d);
}

function shoes(p: Plot, at: ReturnType<typeof section>, angle: number) {
  // Each canted post and short brace end above the timber. Use the
  // proportions of cableRail's baseplate on the adjoining landing.
  // The GLB and procedural walk place their rescue rings differently.
  // Fit under either block without following the rings' spacing.
  for (const side of [-1, 1]) {
    p.box('graphite', ...at(side * 3.276, .002), .126, .07, .2, angle);
  }
}

// The host's landward fascia faces into the deck. Fold an exterior skin
// 18 mm outside it and turn both edges into the original deck section.
const edge: [distance: number, height: number][] = [
  [3.522, -.466], [3.548, -.484], [3.622, -.484],
  [3.622, .033], [3.493, -.007], [3.456, -.022],
];

function cap(p: Plot, points: Vec3[], end: boolean) {
  for (let j = 1; j + 1 < points.length; j++) {
    const a = points[j], b = points[j + 1];
    p.tri('zinc', points[0], end ? b : a, end ? a : b);
  }
}

export const xuhuiBoardwalkFeet: ShanghaiSite = {
  key: 'xuhuiBoardwalkFeet', ways: [],
  build: tankPlot('West Bund curved walk shoes and shore fascia', [221, -65], p => {
    const route = stations(runningPath, 1.921);
    const angle = (j: number) => heading(route[j - 1], route[j + 1]);
    let previous: Vec3[] | undefined;
    for (let j = 1; j + 1 < route.length; j++) {
      const z = (route[j - 1][1] + route[j][1]) / 2;
      if (z <= -99 || z >= 15) continue;
      const a = angle(j), at = section(route[j], a);
      shoes(p, at, a);
      if (!previous) {
        const start = section(route[j - 1], angle(j - 1));
        previous = edge.map(([d, h]) => start(d, h));
        cap(p, previous, false);
      }
      const current = edge.map(([d, h]) => at(d, h));
      for (let i = 1; i < edge.length; i++) {
        p.quad(i > 3 ? 'graphite' : 'zinc', previous[i - 1], current[i - 1], current[i], previous[i]);
      }
      previous = current;
    }
    if (previous) cap(p, previous, true);
  }),
};
