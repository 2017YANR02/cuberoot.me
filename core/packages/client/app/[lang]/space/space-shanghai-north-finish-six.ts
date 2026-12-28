import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { elevation, fillet, floor, twins, type Twins } from './space-shanghai-bund-marina-twins-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Hongkou's proposed west elevation, 27 April 2026. The notice specifies
// exposed horizontal framing and revised bands, not fabrication dimensions.
// https://www.shhk.gov.cn/xwzx/002002/20260427/3e187967-e7f3-4051-9543-0ed59e94af18.html
// Fit the folded lower edge to the last L4 west ledge of No. 6 only.
// The 42 mm projection, 37 mm drop and recessed seals are estimates.
function westHem({ m }: Twins) {
  const a: Point = [-20.61, -51.94], b: Point = [-29.19, -14.33];
  const start = .602, end = .995;
  const { face, span } = elevation(between(a, b, start), between(a, b, end));
  const depth = .647, radius = depth * .48;
  const edge = fillet([[0, -.08], [span, -.08], [span, depth], [0, depth]],
    [0, 0, radius, radius], 4).slice(2).reverse();
  const path: Plan = [[0, .082]];
  const seals = new Set<number>();
  const pitch = length(a, b) / Math.round(length(a, b) / 1.46);
  for (const p of edge) {
    const last = path[path.length - 1];
    if (p[0] - last[0] > pitch) {
      // Keep both curved ends continuous. Split the straight section
      // on the existing curtain-wall grid, including its partial first bay.
      for (let x = pitch - start * length(a, b) % pitch; x < p[0] - .06; x += pitch) {
        if (x <= last[0] + .06) continue;
        path.push([x - .012, depth], [x - .006, depth], [x + .006, depth], [x + .012, depth]);
        seals.add(path.length - 3);
        seals.add(path.length - 2);
      }
    }
    path.push(p);
  }
  path.push([span, .082]);

  // The upper leg beds into the existing slab. Leave its pale facing
  // and bronze top trim exposed above the turned-under drip.
  const profile: Plan = [
    [-.071, -.354], [-.071, -.369], [-.018, -.398], [.021, -.398],
    [.042, -.377], [.042, -.325], [.029, -.311], [-.006, -.311],
  ];
  const rings = path.map((_, i) => profile.map(([d, h]) => {
    const recess = seals.has(i);
    const [x, z] = offsetPoint(path, i, d - (recess ? .007 : 0));
    return face(x, floor(4) + h + (recess ? .005 : 0), z);
  }));
  for (let i = 1; i < rings.length; i++) {
    const l = rings[i - 1], r = rings[i];
    for (let j = 0; j < profile.length - 1; j++) {
      const batch = seals.has(i) && seals.has(i - 1) ? m.dark :
        j === 3 || j === 5 ? m.chrome : j < 3 ? m.trim : m.champagne;
      batch.quad(l[j], r[j], r[j + 1], l[j + 1]);
    }
  }
  for (const i of [0, rings.length - 1]) {
    const ring = rings[i];
    for (let j = 1; j < ring.length - 1; j++) {
      if (i === 0) m.trim.triangle(ring[0], ring[j], ring[j + 1]);
      else m.trim.triangle(ring[0], ring[j + 1], ring[j]);
    }
  }
}

export const sixFinish: ShanghaiSite = {
  key: 'bundMarinaSixWestHem',
  ways: [],
  build(lots, material, font) {
    const site = twins(lots, material, font);
    site.g.group.name = 'Huishan No. 6 west ledge folded edge';
    westHem(site);
    return site.finishBlock();
  },
};
