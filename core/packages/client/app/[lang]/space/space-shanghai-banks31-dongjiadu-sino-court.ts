import { type Survey } from './space-shanghai-banks31-dongjiadu-bay-survey';
import {
  courtKey, courtWay, garden, lamps, moon, northArch, paths, rim, roundel, southArch,
} from './space-shanghai-banks31-dongjiadu-sino-court-plan';
import { centre, ground } from './space-shanghai-banks31-dongjiadu-sino-plan';
import { both } from './space-shanghai-banks31-dongjiadu-wharf';
import { verge } from './space-shanghai-banks31-dongjiadu-yuelai-court';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, localFace, sides, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { box, ellipse, loft, post, top } from './space-shanghai-raffles-one-kit';

export const frame = (k: Landscape, b: Survey) => localFace(...k.project(b.centre), b.angle);

function pavement(k: Landscape) {
  const edge = rim.map(k.project);
  k.pad(k.granite, verge(k, edge, .582), -.074);
  k.pad(k.granite, edge, ground - .071);
  k.fill(k.paving, verge(k, edge, -.641), ground - .044);
  k.fill(k.lawn, garden.map(k.project), ground - .026);
  sides(edge, (a, b, i, w) => {
    if (i + 1 === edge.length) return;
    const f = front(a, b);
    box(k.granite, 0, ground - .177, -.212, w + .036, .354, .415, f);
    top(k.paving, -w / 2, w / 2, -.382, -.049, ground + .008, f);
    const n = Math.max(1, Math.round(w / 1.227));
    for (let j = 1; j < n; j++) {
      const x = w * (j / n - .5);
      top(k.steel, x - .008, x + .008, -.411, -.018, ground + .017, f);
    }
  });
  for (const [w, rank, world] of paths) {
    const lane = world.map(k.project);
    const h = ground - .011 + rank * .012;
    k.strip(k.granite, lane, w + .316, h);
    k.strip(k.paving, lane, w, h + .004);
    for (const s of both) {
      k.strip(k.granite, lane, .058, h + .008, s * (w / 2 - .188));
      if (w > 3.51) k.strip(k.granite, lane, .029, h + .008, s * (w / 2 - .321));
    }
  }
  // Fill in the circles rather than carrying strips over the pool rims.
  for (const b of [moon, roundel]) {
    const f = frame(k, b), v = b === moon ? 12.132 : 9.041;
    const circle = ellipse(v * 2, v * 2, 44);
    const p = (size: number) => circle.map(([a, b]): Point => {
      const [x, , z] = f(a * size, 0, b * size);
      return [x, z];
    });
    k.fill(k.granite, p(1), ground - .018);
    k.fill(k.paving, p(.968), ground - .013);
  }
  for (const b of [northArch, southArch]) {
    const f = frame(k, b), r = b.w / 2, v = b === northArch ? 7.448 : 6.236;
    top(k.granite, -r, r, -v, v, ground - .008, f);
    top(k.paving, .237 - r, r - .237, .39 - v, v - .39, ground + .001, f);
    for (const s of both) {
      const x = (r - 1.232) * s;
      top(k.granite, x - .094, x + .094, .41 - v, v - .412, ground + .012, f);
    }
  }
}

// Globe lamps visible behind the podium beside Zhonghua Road.
// https://imgwcs2.soufunimg.com/viewimage/house/2019_04/05/60c4231c-cf54-47a5-9d32-9593a6141b52/1400x1050.jpg
function globe(k: Landscape, p: Point) {
  const f = localFace(...k.project(p), 0);
  loft(k.steel, f, 0, 0, ellipse(.437, .437, 8), [
    [-.068, 1], [.23, 1], [.362, .658], [.931, .602], [1.069, .349],
    [3.125, .271], [3.495, .387], [3.588, .813], [3.693, .785],
  ]);
  loft(k.light, f, 0, 0, ellipse(.549, .549, 10), [
    [3.678, .455], [3.839, .841], [4.022, 1], [4.148, .969], [4.257, .833],
  ]);
  loft(k.steel, f, 0, 0, ellipse(.722, .722, 8), [
    [4.228, .936], [4.282, 1], [4.391, .545], [4.445, .314], [4.635, .071],
  ]);
  for (let i = 0; i < 5; i++) {
    const c = Math.cos(i * Math.PI * .4), s = Math.sin(i * Math.PI * .4);
    k.steel.strut(f(.183 * c, 3.669, .183 * s), f(.321 * c, 4.249, .321 * s), .019, 4);
  }
  for (const h of [.851, 1.091, 3.165]) {
    const r = h > 1 ? .103 : .159;
    post(k.steel, 0, h, 0, r, .102, 8, r, f);
  }
}

export const sinoCourt: ShanghaiSite = {
  key: courtKey, ways: [], requires: [courtWay],
  build(lots, material, _font, roads) {
    const k = landscape('Sino Park avenues', centre, 0, lots, material, roads);
    pavement(k);
    for (const p of lamps) globe(k, p);
    return k.build();
  },
};
