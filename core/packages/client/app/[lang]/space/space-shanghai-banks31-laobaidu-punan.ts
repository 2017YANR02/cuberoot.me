import { glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { clear, edge, frame, fuelKit, type FuelKit } from './space-shanghai-banks31-laobaidu-punan-kit';
import { punan } from './space-shanghai-banks31-laobaidu-punan-plan';
import { pump } from './space-shanghai-banks31-laobaidu-punan-pumps';
import { forecourt } from './space-shanghai-banks31-laobaidu-punan-yard';
import { block, length, planPoint, type Face } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

const { anchor, way, key, roof, pumps } = punan;

function nameboard(k: FuelKit, f: Face, u: number) {
  const y = clear + 1.089;
  for (const [i, c] of (['中', '国', '石', '油'] as const).entries()) {
    glyph(k.sign, f, c, u + (i - 1.5) * 1.296, y, .073, .971);
  }
  // Raised yellow petals and the white rim behind them.
  function rosette(radius: number, z: number) {
    const point = (a: number, r: number) => f(u - 3.239 + r * Math.cos(a), y + r * Math.sin(a), z);
    for (let j = 0; j < 20; j++) {
      const p = (i: number) => point((i + .5) * Math.PI / 10, i % 2 === 0 ? radius : .813 * radius);
      (z < .047 ? k.ivory : k.yellow).triangle(point(0, 0), p(j), p(j + 1));
    }
  }
  rosette(.621, .042);
  rosette(.567, .077);
}

function canopy(k: FuelKit) {
  const { box, slab, ivory, red, yellow, enamel, aluminium, charcoal, lamps } = k;
  slab(ivory, roof, clear, clear + .287);
  slab(red, roof, clear + .287, clear + .419);
  slab(yellow, roof, clear + .419, clear + .562);
  slab(red, roof, clear + .562, clear + 1.709);
  const rim = clear + 1.709;
  const apex = frame(35.996, rim + 1.104, -27.887);
  for (const [i, a] of roof.entries()) {
    const b = roof[(i + 1) % roof.length], f = edge(a, b), span = length(a, b);
    enamel.triangle(frame(a[0], rim, a[1]), frame(b[0], rim, b[1]), apex);
    enamel.strut(frame(a[0], rim, a[1]), apex, .091);
    box(aluminium, f, 0, rim - .014, -.042, span, .082, .134);
    box(aluminium, f, 0, clear - .064, -.254, span - .162, .139, .113);
    const n = Math.ceil(span / 2.064);
    for (let j = 1; j < n; j++) box(red, f, span * (j / n - .5), clear + .574, .021, .031, 1.116, .056);
    if (i === 0 || i === 5) nameboard(k, f, i === 0 ? .944 : -7.375);
  }
  for (let j = 0; j < 20; j++) {
    const z = -46.463 + j * 1.929;
    const x = Math.max(22.509, 44.391 - (z + 48.16) / .594, 44.053 + (z + 7.182) / .652);
    box(aluminium, frame, (x + 47.557) / 2, clear - .037, z, 47.557 - x, .054, .044);
  }
  for (let i = 0; i < 4; i++) {
    const x = 25.381 + i * 6.397;
    box(ivory, frame, x, clear - .093, -27.972, .192, .148, 16.381 + i * 5.773);
    const n = i < 2 ? 4 : 6;
    for (let j = 0; j < n; j++) {
      const z = -27.966 + (j + .5 - n / 2) * 5.031;
      box(charcoal, frame, x, clear - .148, z, .691, .129, .719);
      box(lamps, frame, x, clear - .177, z, .561, .03, .589);
    }
  }
}

// OSM tags the irregular blue roof rather than a solid building at
// 1864 South Pudong Road. The single through lane is way 1429938672.
// https://www.sptcc.com/etc.html
export const punanFuel: ShanghaiSite = {
  key, ways: [way],
  build(lots, material) {
    const site = block('Punan Service Station', anchor, lots, material);
    const plan = site.outline(way);
    if (plan.length !== roof.length || plan.some((p, i) => length(p, planPoint(frame, ...roof[i])) > .042))
      throw Error('Recheck the Punan canopy over the service road');
    const k = fuelKit(site);
    canopy(k);
    pumps.forEach((_, i) => pump(k, i));
    forecourt(k);
    return k.done();
  },
};
