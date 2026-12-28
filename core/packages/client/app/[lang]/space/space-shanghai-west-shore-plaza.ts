import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { facade, type Facade } from './space-xuhui-elements';
import { plot, type Plot } from './space-xuhui-plot';
import { plaza, right } from './space-xuhui-survey';
import { landing, retail } from './space-xuhui-twins-gallery';
import { galleryLevel } from './space-xuhui-twins-podium';

// AI Plaza, northwest corner on Yunjin Road. Fig. 34 shows the paired
// rounded heads, fluted spandrels and progressively shorter bronze frames.
// https://www.shanghai.gov.cn/cmsres/d5/d520b31c5c6b4b6598f48548e260f029/d4d9ae09144c189a5dfa4b40996bd969.pdf#page=53
// Scale the radii, fin pitches and returns to the existing retail levels
// and mullions in twins-plaza. Omit the temporary opening-day graphics.
const corner = [-386.375, 21.704] as const;
const slope = .588 / 151.866;
const buildingTop = 54.928;
const storey = (buildingTop - retail) / 8;
const levels = [landing, retail, retail + storey, retail + 2 * storey, retail + 3 * storey];

// One quarter-round between a square column and the lintel. Mirror the
// sweep as well as its winding so both soffits face the shop opening.
function haunch(p: Plot, f: Facade, x: number, side: number) {
  const r = 1.44, top = landing - .578;
  const point = (i: number, d: number) =>
    f.at(x + side * r * (1 - Math.cos(i * right / 8)), top - r * (1 - Math.sin(i * right / 8)), d);
  const front = .245, back = -.226;
  for (let i = 0; i < 8; i++) {
    const a = side > 0 ? i : i + 1, b = side > 0 ? i + 1 : i;
    p.tri('bronze', f.at(x, top, front), point(a, front), point(b, front));
    p.tri('reveal', f.at(x, top, back), point(b, back), point(a, back));
    p.quad('reveal', point(a, front), point(a, back), point(b, back), point(b, front));
  }
}

function frames(p: Plot, f: Facade, direction: number, posts: number[], upperDepth: number) {
  const half = .323, floor = plaza + .032, top = landing - .574;
  for (let i = 0; i < posts.length; i++) {
    const x = direction * posts[i];
    f.box('bronze', x, (floor + top) / 2, .0095, 2 * half, top - floor, .471);
    haunch(p, f, x - direction * half, -direction);
    if (i + 1 < posts.length) haunch(p, f, x + direction * half, direction);
    // Recess each end of the backing into a post. The corner cap
    // terminates both runs without overlapping their top flanges.
    const start = i ? posts[i - 1] + half : .052, end = posts[i] - half;
    f.box('reveal', direction * (start + end) / 2, galleryLevel + .1, .047, end - start + .008, 1.183, .168);
    const count = Math.round((end - start) / .235);
    const fold = (k: number, h: number, d: number) =>
      f.at(direction * (start + (end - start) * k / count), galleryLevel + h, d);
    for (let j = 0; j < count; j++) {
      const a = direction > 0 ? j : j + 1, b = direction > 0 ? j + 1 : j;
      const m = (a + b) / 2;
      p.quad('bronze', fold(a, -.49, .127), fold(m, -.49, .211), fold(m, .69, .211), fold(a, .69, .127));
      p.quad('reveal', fold(m, -.49, .211), fold(b, -.49, .127), fold(b, .69, .127), fold(m, .69, .211));
    }
  }
  // Each higher band drops a bay towards the corner. Keep the two
  // corner panes free and set the small groups of fins behind the rim.
  for (let i = 1; i < levels.length; i++) {
    const n = Math.min(posts.length, levels.length - i);
    const bottom = levels[i - 1] + .064, height = levels[i] - bottom - .203;
    const depth = i === 1 ? .49 : upperDepth;
    for (let j = 0; j < n; j++) {
      const u = direction * posts[j];
      f.box('bronze', u, bottom + height / 2, .24 - depth / 2, .277, height, depth);
      if (j === 0 || (i + j) % 2) continue;
      for (let k = -3; k <= 3; k++) {
        const x = (u + direction * posts[j - 1]) / 2 + k * .37;
        f.box('reveal', x, bottom + height / 2, -.274, .104, height, .584, .296);
      }
    }
  }
}

export const westShorePlaza: ShanghaiSite = {
  key: 'westBundPlazaBronzeArcade', ways: [], requires: [1159159174],
  build: plot('AI Plaza Yunjin Road bronze corner', [-313, 49], p => {
    p.paint('bronze', 0xc39772, .47, .38, .102);
    p.paint('reveal', 0x865f48, .45, .43, .059);
    p.paint('lit-edge', 0xffe2bd, .18, .33, 1.22);
    const west = facade(p, ...corner, right);
    const north = facade(p, ...corner, Math.PI - Math.atan(slope));
    const w = [12.96, 22.69, 34.86], n = [12.12, 24.09, 36.06, 48.03, 60];
    frames(p, west, 1, w, 3.98);
    frames(p, north, -1, n, 1.87);
    p.box('bronze', corner[0] - .061, galleryLevel + .097, corner[1] - .061, .243, 1.19, .243);
    // Fold both elevations around the same corner instead of intersecting
    // two projecting ledges. Above the podium the shelves reach the glass.
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i], low = i < 2;
      const dz = low ? .255 : 1.62, dx = low ? .255 : 3.79;
      const a = w[Math.min(w.length, levels.length - i) - 1] + (i ? .161 : .328);
      const b = n[levels.length - 1 - i] + (i ? .161 : .328);
      const [x, z] = corner;
      p.slab('bronze', [[x - .265, z - .265], [x + b, z - .265 - b * slope],
        [x + b, z + dz - b * slope], [x + dx, z + dz - dx * slope],
        [x + dx, z + a], [x - .265, z + a]], y - (i ? .207 : .578), y + .068);
      // Keep the two legs of the 29 mm lamp on a single folded section.
      const u = b - .04, v = a - .04, out = .2825, inside = .2535;
      p.slab('lit-edge', [[x - out, z + v], [x - out, z - out],
        [x + u, z - out - u * slope], [x + u, z - inside - u * slope],
        [x - inside, z - inside], [x - inside, z + v]], y - .035, y + .017);
    }
  }),
};
