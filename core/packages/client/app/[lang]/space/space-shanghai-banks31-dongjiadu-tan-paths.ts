import { walk } from './space-shanghai-banks31-dongjiadu-paving';
import { annexWay } from './space-shanghai-banks31-dongjiadu-tan-court-plan';
import { hallWay, lodgeWay, parcels, ring } from './space-shanghai-banks31-dongjiadu-tan-plan';
import { ground, pathKey, paths, type Path } from './space-shanghai-banks31-dongjiadu-tan-paths-plan';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { front, length, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { box, top } from './space-shanghai-raffles-one-kit';

export const tanWays = [...parcels.flatMap(p => p.houses.map(h => h.way)), lodgeWay, hallWay, annexWay];

// Transverse slotted drainage grates and a narrow kerb against the
// red glazed pavers visible along the internal pedestrian streets.
// https://p5.itc.cn/images01/20220403/8ca124299d5643a8870fbbdd3f50da6a.jpeg
function drain(k: Landscape, { line, y, width }: Path, segment: number, offset: number) {
  const a = k.project(line[segment]), b = k.project(line[segment + 1]);
  const w = length(a, b), r = width / 2 - .301;
  const along = (s: number): Point => [
    a[0] + (b[0] - a[0]) * (offset + s) / w,
    a[1] + (b[1] - a[1]) * (offset + s) / w,
  ];
  const q = along(0), p = along(1);
  const f = front([q[0] - p[1] + q[1], q[1] + p[0] - q[0]], [q[0] + p[1] - q[1], q[1] - p[0] + q[0]]);
  box(k.granite, 0, y - .033, 0, r * 2, .082, .367, f);
  top(k.steel, -r + .06, r - .06, -.107, .108, y + .014, f);
  const bars = Math.floor((r * 2 - .168) / .087);
  for (let i = 0; i < bars; i++) {
    const u = (i / bars - .5) * (r * 2 - .188) + .042;
    top(k.granite, u - .019, u + .019, -.116, .114, y + .02, f);
  }
}

export const tanPaths: ShanghaiSite = {
  key: pathKey, ways: [], requires: tanWays,
  build(lots, material, _font, roads) {
    const k = landscape('Shanghai Tan paths', [-347.296, 3571.481], 0, lots, material, roads);
    const clays = { ...k, paving: k.paint('Terracotta path', 0xa5765e, .062, .747, .104, 'square') };
    const grit = { ...k, paving: k.paint('Basalt pavers', 0x706e67, .046, .861, .085, 'promenade') };
    k.pad(k.granite, ground.map(k.project), -.086);
    const verge = [ground[ground.length - 1], ...ground, ground[0]];
    k.fill(k.lawn, ground.map((_, i) => k.project(offsetPoint(verge, i + 1, 2.116))), -.067);
    for (const [index, way] of tanWays.entries()) {
      const p = ring(k.plan(way));
      const rim = [p[p.length - 1], ...p, p[0]];
      k.fill(k.granite, k.parallel(rim, 1.228).slice(1, -1), index % 2 === 0 ? -.056 : -.043);
    }
    const surface = { clay: clays, grey: grit, tile: k };
    for (const lane of paths) {
      walk(surface[lane.surface], lane);
      if (lane.grate) drain(k, lane, ...lane.grate);
    }
    return k.build();
  },
};
