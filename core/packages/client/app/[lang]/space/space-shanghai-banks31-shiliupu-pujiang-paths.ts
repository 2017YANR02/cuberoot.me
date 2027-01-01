import { IcosahedronGeometry } from 'three';
import { between, length, type Point } from './space-shanghai-block';
import { box, shift } from './space-shanghai-bund-bfc-kit';
import type { Street } from './space-shanghai-banks31-shiliupu-street-kit';

function shrubs(k: Street, a: Point, b: Point, count: number, base: number) {
  for (let j = 0; j < count; j++) {
    const [x, d] = between(a, b, (j + .5) / count);
    const scale = .691 + .202 * Math.sin(x * 2.35 + d * 3.019);
    const shrub = new IcosahedronGeometry(scale);
    shrub.scale(1.253, .847, 1.162).rotateY(x * .436);
    k.g.add(shrub, k.hedge.material, k.f(x + .402 * Math.sin(d), base + scale * .201, d + .421 * Math.sin(x)));
  }
}

// Keep the two masonry wing walls clear of the public pavement. End the
// railings at stone posts before the retail front, leaving that side open.
function balustrade(k: Street, a: Point, b: Point) {
  const { dark, frame, pier, warm } = k;
  const n = 6, span = length(a, b) / n;
  const f = shift(k.f, a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
  k.pavingBlock(f, pier, n * span / 2, .709, 0, span * n, .671);
  for (const y of [.763, 1.826, 2.148]) box(f, dark, span * n / 2, y, 0, span * n, .075, .146);
  for (let j = 0; j <= n; j++) {
    const u = span * j;
    k.pavingBlock(f, pier, u, 2.255, 0, .581, .71);
    box(f, k.roof, u, 2.291, 0, .723, .168, .889);
    if (j % 2 === 0) box(f, warm, u, 1.826, .323, .224, .354, .137);
    if (j === n) break;
    for (let i = 0; i < 12; i++) {
      const x = u + .366 + (span - .732) * i / 11;
      dark.strut(f(x, .674), f(x, 2.274), .048);
      if (i % 3 === 1) frame.strut(f(x, 1.957), f(x, 2.068), .127);
    }
  }
}

export function gardenPaths(k: Street) {
  balustrade(k, [-30.198, -35.146], [-41.716, -66.606]);
  balustrade(k, [-23.342, -16.342], [-14.729, 5.937]);
  shrubs(k, [-18.493, -8.886], [-14.868, 3.262], 13, .392);
  shrubs(k, [-27.367, -38.227], [-36.723, -62.544], 25, .479);
  shrubs(k, [-1.787, -9.863], [-3.054, -23.617], 13, .395);
  shrubs(k, [-3.867, -33.527], [-4.159, -36.131], 3, .395);
  shrubs(k, [19.403, -32.862], [9.531, -36.853], 13, .49);
  shrubs(k, [36.202, -25.987], [42.591, -22.461], 9, .49);
  shrubs(k, [42.191, -48.084], [56.478, -39.484], 16, .503);
  // Close the gaps to the adjoining blocks, with a separate planter
  // either side of the driveway. Keep the middle 7 m clear.
  k.island([[50.568, -2.787], [54.422, -5.276], [56.626, -4.479], [56.667, -.758],
    [52.862, .973], [50.766, .608]], .628, k.hedge);
  k.island([[49.385, -11.616], [53.784, -20.193], [57.158, -20.661],
    [58.398, -16.173], [56.559, -11.336], [52.977, -9.841]], .512, k.hedge);
  k.island([[53.079, -29.413], [55.821, -35.187], [65.248, -30.314],
    [61.418, -25.376], [58.394, -22.776]], .644, k.hedge);
  for (const [x, d, h] of [[53.091, -2.218, 9.321], [53.636, -13.872, 8.821],
    [55.133, -18.382, 7.455], [56.932, -29.166, 9.104], [61.153, -29.837, 8.818],
    [12.291, -24.973, 7.665], [19.586, -35.819, 7.328]])
    k.groveTree(x, d, h);
  shrubs(k, [51.684, -.684], [55.963, -2.083], 6, .727);
  shrubs(k, [51.516, -11.677], [55.155, -18.262], 9, .651);
  shrubs(k, [55.347, -31.612], [62.4, -27.773], 8, .763);
  for (const s of [-1, 1]) {
    const f = shift(k.f, 25.517, -28.44, -.331);
    const p = (j: number, side: number): Point => {
      const angle = s * (.674 + j * .146);
      const radius = 4.653 + side * 1.059;
      const [u, , d] = f(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      const [x, , z] = k.f(0, 0);
      return [u - x, d - z];
    };
    const arc = Array.from({ length: 12 }, (_, i) => i);
    k.island([...arc.map(j => p(j, 1)), ...arc.reverse().map(j => p(j, -1))], .354, k.hedge);
    for (const j of arc) shrubs(k, p(j, .556), p(j, -.097), 1, .531);
  }
}
