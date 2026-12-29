import { ExtrudeGeometry, Shape, Vector2, type Material } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, front, length, localFace, onFace, panel, removeCollinearCaps, scaled, sides, wordmark,
  type Face, type Plan,
} from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { stationCenter, stationFoot, stationHeading, stationId, stationPosts, stationWay } from './space-shanghai-hongkou-station-base';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// No. 6 filling station, 9 Yangshupu Road. The mapped building is a roof,
// not a 12 m building. Keep the four surveyed corners and open sides.
// https://www.openstreetmap.org/way/1090253906
// https://ditu.amap.com/place/B00155HIAU
// The red fascia and white lettering use Shanghai Sinopec station imagery
// as a type reference. Column spacing, lettering size and height estimated.
// https://static.zhoudaosh.com/files/cnews/2018/20181228/E1D65428368FDEF870B0EFD899359847DBE20C809FA29D2A50C2A8C802024FC7/5.html
const clearance = 5.45;
const signs = [-1, 1] as const;

function fascia(g: CityGeometry, f: Face, font: Font, ink: Material) {
  const options = { depth: .043, weight: 0, curveSegments: 2 };
  wordmark(g, f, font, '中国石', [-1.97, 6.1, -.005], 2.1, .594, ink, options);
  // The shared sign font lacks 化. Model its two connected stroke groups
  // directly in the same raised sign plane.
  const strokes: Plan[] = [
    [[.27,1],[.41,.95],[.29,.72],[.29,0],[.15,0],[.15,.52],[.06,.43],[0,.56],[.14,.74]],
    [[.46,.98],[.6,.98],[.6,.63],[.86,.83],[.96,.72],[.6,.46],[.6,.21],
      [.62,.16],[.67,.15],[.8,.15],[.84,.18],[.86,.34],[1,.29],[.97,.12],
      [.93,.05],[.85,.015],[.59,.015],[.52,.04],[.47,.1],[.46,.18]],
  ];
  for (const points of strokes) {
    const shape = new Shape(points.map(([x, y]) => new Vector2(-.87 + .6 * x, 5.803 + .594 * y)));
    const geo = new ExtrudeGeometry(shape, { depth: .043, bevelEnabled: false }).translate(0, 0, -.005);
    removeCollinearCaps(geo);
    onFace(g, f, geo, ink);
  }
  wordmark(g, f, font, 'SINOPEC', [1.63, 6.092, -.005], 3.38, .451, ink,
    { ...options, spacing: .044, slant: .115 });
}

export const sinopecQuay: ShanghaiSite = {
  key: 'bundHongkouSinopecSix',
  ways: [stationWay],
  build(lots, material, font) {
    const [nw, sw, se, ne] = lots.get(stationId)!.points;
    const center = between(between(nw, se, .5), between(ne, sw, .5), .5);
    const { g, finish, group, outline } = block('Sinopec No. 6 canopy', stationCenter, lots, material);
    const corners = outline(stationWay);
    const heading = Math.atan2(ne[1] - nw[1] + se[1] - sw[1], ne[0] - nw[0] + se[0] - sw[0]);
    if (corners.length !== 4 || length(center, stationCenter) > .05 || Math.abs(heading - stationHeading) > .004 ||
        Math.abs(length(nw, ne) - 22.91) > .3 || Math.abs(length(nw, sw) - 13.14) > .3)
      throw Error('Check Yangshupu Road canopy axes');
    const at = localFace(0, 0, stationHeading);
    const red = finish('Red fascia panels', 0xc8232e, .18, .39);
    const white = finish('White enamel', 0xefece5, .12, .38);
    const silver = finish('Aluminium cappings', 0xaab0b1, .47, .39);
    const dark = finish('Folded reveals', 0x444a4c, .25, .58);
    const zinc = finish('Roof decking', 0x858c8f, .37, .64);
    const concrete = finish('Plinths', 0x89837d, .02, .88);

    // The continuous ceiling is supported by the four column heads. Caps
    // and perimeter folds overlap the substrate but leave no closed walls.
    g.extrude({ points: corners }, 5.589, .992, red);
    g.extrude({ points: scaled(corners, .993, [0, 0]) }, 5.51, .091, white);
    g.extrude({ points: scaled(corners, .991, [0, 0]) }, 6.572, .062, zinc);
    // Each fold runs continuously around the four corners, without
    // intersecting coplanar strip ends.
    const ring = (scale: number) => ({
      points: scaled(corners, scale, [0, 0]), holes: [scaled(corners, .995, [0, 0])],
    });
    g.extrude(ring(1.005), 6.537, .068, silver);
    g.extrude(ring(1.003), 5.666, .102, white);
    g.extrude(ring(1.005), 5.579, .068, dark);
    sides(corners, (a, b, _, w) => {
      const f = front(a, b);
      const [x, , z] = f(0, 0, 1);
      const [u, , v] = f(0, 0);
      // Only the street faces towards Yangshupu and Huimin roads.
      const signed = z - v > .9 || x - u < -.9;
      if (signed) fascia(g, f, font, white);
      const count = Math.round(w / 1.46);
      for (let j = 1; j < count; j++) {
        const joint = w * (j / count - .5);
        if (!signed || Math.abs(joint) > 3.42)
          panel(g, f, [.011, .786, .009], [joint, 6.151, .001], dark);
      }
    });

    for (let i = -9; i <= 9; i++) {
      panel(g, at, [.032, .041, 12.91], [i * 1.18, 6.65, 0], silver);
      panel(g, at, [.016, .023, 12.88], [i * 1.18, 5.504, 0], silver);
    }
    for (const z of new Set(stationPosts.map(p => p[1]))) {
      panel(g, at, [22.54, .081, .19], [0, clearance + .0405, z], silver);
    }
    // Here the visible ground is at world Y -1.002, lower than the path.
    // Seat the footing below both surfaces, retaining the original cap height.
    const bottom = -.39, cap = .215;
    for (const [x, z] of stationPosts) {
      panel(g, at, [stationFoot.width, cap - bottom, stationFoot.depth], [x, (bottom + cap) / 2, z], concrete);
      panel(g, at, [1.32, .096, .84], [x, .247, z], dark);
      panel(g, at, [.724, .423, .692], [x, .486, z], silver);
      panel(g, at, [.586, 4.883, .548], [x, 3.081, z], white);
      panel(g, at, [.661, .104, .625], [x, .737, z], red);
      panel(g, at, [.69, .135, .643], [x, 5.312, z], dark);
      panel(g, at, [1.03, .162, .752], [x, 5.438, z], silver);
      for (const side of signs) {
        panel(g, at, [.067, 4.483, .047], [x + side * .262, 3.01, z + Math.sign(z) * .268], silver);
        panel(g, at, [.599, .029, .027], [x, 3.012, z + side * .273], zinc);
      }
    }
    return group();
  },
};
