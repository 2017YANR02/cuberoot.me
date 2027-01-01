import type { Point } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { ground, signs } from './space-shanghai-banks31-jiangnan-kit';
import type { Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// The two service galleries and their exposed frame are visible in the
// 2023 riverside views. The former Expo thermometer has been dismantled.
// Mirror the existing stack's taper, 48 facets, azimuth and entrance cuts.
export function stackFrame(k: Landscape, [cx, cz]: Point, alloy: Members) {
  const { steel, light } = k;
  const r = (y: number) => 8.4 - (y - ground) * 5.7 / 165;
  const at = (j: number, h: number, offset: number): Vec3 => {
    const a = j * Math.PI / 24;
    return [cx + (r(h) + offset) * Math.sin(a), h, cz + (r(h) + offset) * Math.cos(a)];
  };
  const band = (m: Members, y: number, height: number, offset: number, gap = 0) => {
    for (let i = gap; i < 48 - gap; i++)
      m.quad(at(i, y, offset), at(i + 1, y, offset), at(i + 1, y + height, offset), at(i, y + height, offset));
  };
  // Datum joints around the base and a split curb, open toward the walk.
  for (const [y, t] of [[.243, .417], [3.992, .091], [12.483, .104], [20.781, .084], [30.667, .085]])
    band(alloy, y, t, .034, y < 1 ? 2 : 0);
  for (let i = 2; i < 46; i++) {
    const a = at(i, .236, 1.813), b = at(i + 1, .236, 1.813);
    steel.quad(at(i, .236, .023), a, b, at(i + 1, .236, .023));
    if (i % 4 === 0) light.strut(at(i, .255, 1.654), at(i + .658, .255, 1.654), .088);
  }
  // Frame heights read as ratios to the known 165 m shell, excluding
  // the crown already carried by powerArtStack.
  for (const y of [74.7, 117.49]) {
    const deck = .873;
    for (let i = 0; i < 48; i++) {
      alloy.quad(at(i, y, -.016), at(i, y, deck), at(i + 1, y, deck), at(i + 1, y, -.016));
      const b = y - .193;
      steel.quad(at(i, b, deck), at(i, b, -.018), at(i + 1, b, -.018), at(i + 1, b, deck));
      if (i % 2) continue;
      steel.strut(at(i, b, deck - .043), at(i, y + 1.141, deck), .095);
      if (i % 4 === 0) steel.strut(at(i, b, deck - .036), at(i, y - 1.288, .051), .153);
    }
    band(steel, y - .212, .287, deck);
    for (const h of [.535, 1.059]) band(steel, y + h, .099, deck + .036);
  }
  for (const y of [82.9, 91.7, 100.4, 109.32, 126.28, 136.16, 146.11, 155.7])
    band(alloy, y, .135, .104);
  for (let j = 0; j < 48; j += 4) {
    alloy.strut(at(j, 72.52, .083), at(j, 160.298, .103), .171);
    if (j % 12) continue;
    steel.strut(at(j, 69.02, .137), at(j, 160.236, .164), .149, 4, .236);
    for (let y = 69.2; y < 160; y += 5.417)
      steel.strut(at(j - .327, y, .16), at(j + .327, y, .16), .152);
  }
}

// The 2012 architect's ground, first and roof plans of the chimney
// insertion show two separate side wings with a north return. Both stop
// short of the shaft, leaving the historic bridges and south opening free.
export function stackPlinth(k: Landscape, [cx, cz]: Point, concrete: Members, alloy: Members) {
  const { box, steel, granite, light, strip } = k;
  const north = cz - 14.26, south = cz + 5.39;
  const roof = 9.374, deck = 2.781;
  const low = (x0: number, x1: number, z0: number, z1: number, h0: number, h1: number, m: Members) =>
    box(m, (x0 + x1) / 2, (h0 + h1) / 2, (z0 + z1) / 2, x1 - x0, h1 - h0, z1 - z0);

  for (const side of signs) {
    const left = side < 0 ? -45.71 : cx + 11.36, right = side < 0 ? cx - 11.36 : 46.23;
    const outer = side < 0 ? left : right, inner = side < 0 ? right : left;
    const w = right - left, z = (north + south) / 2;
    // Recessed, dark ground grille under the cantilever, with the two
    // screens split around the ends of the open car bays.
    for (const dz of [north + 1.977, south - .804]) {
      const a = left + 2.5, b = right - 2.5;
      low(a, b, dz - .092, dz + .092, ground + .009, deck - .188, steel);
      const n = Math.ceil((b - a) / .797);
      for (let j = 0; j <= n; j++)
        box(alloy, a + j * (b - a) / n, 1.393, dz, .085, 2.353, .219);
    }
    for (let j = 0; j <= 4; j++) {
      const x = left + 2.49 + j * (w - 4.98) / 4;
      for (const v of [north + 2.1, south - .814]) {
        box(concrete, x, 1.424, v, .434, 2.414, .47);
        box(light, x, 2.443, v + .273, .237, .091, .065);
      }
    }
    low(left, right, north + .161, south, deck - .302, deck, granite);
    low(left, right, north + .257, south - .143, roof - .328, roof, concrete);
    low(left + .339, right - .339, north + .407, south - .377, roof + .012, roof + .073, granite);
    // Long horizontal courtside slots, concrete reveals and folded metal
    // screens. The east wing has two additional narrow apertures.
    low(left, right, south - .385, south, deck, 4.647, concrete);
    low(left, right, south - .386, south, 7.142, roof, concrete);
    const a = side < 0 ? left + 2.13 : right - 17.68, b = side < 0 ? left + 18.71 : right - 2.08;
    low(left + .03, right - .03, south - .793, south - .453, 4.461, 7.343, steel);
    const pier = (l: number, r: number) => low(l, r, south - .39, south, 4.647, 7.142, concrete);
    if (side < 0) pier(left, a);
    else {
      pier(left, left + 3.754);
      pier(left + 5.127, left + 7.643);
      pier(left + 9.017, a);
    }
    pier(b, right);
    for (let j = 0; j <= 12; j++) {
      const x = a + (b - a) * j / 12;
      box(alloy, x, 5.89, south - .152, .097, 2.472, .119);
      if (j < 12) {
        const w = (b - a) / 12;
        for (let n = 0; n < 5; n++) {
          const y = 4.714 + n * .449;
          alloy.quad([x, y, south - .204], [x + w, y + .283, south - .204],
            [x + w, y + .449, south - .204], [x, y + .166, south - .204]);
        }
      }
    }
    // The outside return is C-shaped in section. An open portion above
    // the recessed band reveals the roof beams when seen from the street.
    box(concrete, outer - side * .284, 4.201, z, .566, 3.416, south - north - .75);
    box(concrete, outer - side * .284, 8.341, z, .568, 2.066, south - north - .75);
    box(steel, outer - side * .943, 6.613, z, .138, 1.624, south - north - .753);
    box(concrete, outer - side * .727, 1.393, north + .721, 1.449, 2.369, 1.38);
    box(granite, inner + side * .171, 5.967, z, .341, 6.303, south - north - .815);
    for (const u of [north + .275, south - .182]) {
      box(concrete, (left + right) / 2, 9.791, u, w - .035, .867, .276);
      box(alloy, (left + right) / 2, 10.25, u, w - .029, .113, .33);
    }
    for (const x of [left + .205, right - .205]) {
      box(concrete, x, 9.79, z, .297, .868, south - north - .767);
      box(alloy, x, 10.246, z, .345, .113, south - north - .818);
    }
    // A staggered pair of recessed roof lights is visible from the bridge.
    for (const j of signs) {
      const x = (left + right) / 2 - j * side * w * .207;
      const v = z - j * 5.967, span = w * .397;
      box(concrete, x, 9.636, v, span, 1.079, 3.448);
      box(steel, x, 10.185, v, span - .422, .127, 3.054);
      for (let n = -2; n <= 2; n++) box(alloy, x + n * span / 5, 10.307, v, .118, .161, 3.317);
    }
    // The edges of the visitor lane stay free of the service doors.
    strip(granite, [[left + .278, south + .757], [right - .278, south + .757]], .281, .234);
  }

  // North-side ramp, its public opening and the strip of deep shadow
  // wrapping onto the two end walls. The opening is kept free at grade.
  const west = -45.71, east = 46.23;
  low(west, -8.938, north, north + .517, ground, 5.94, concrete);
  low(12.865, east, north, north + .517, 2.63, 5.94, concrete);
  low(-8.938, 12.865, north, north + .517, 2.692, 5.94, concrete);
  low(west, east, north, north + .516, 7.31, roof, concrete);
  low(west, east, north + .742, north + .894, 5.768, 7.457, steel);
  low(west, west + 6.85, north - .02, north + .736, 5.94, 7.31, concrete);
  low(cx - 11.36, cx + 11.36, north + .527, north + 3.641, roof - .35, roof, concrete);
  low(cx - 11.36, cx + 11.36, north + .113, north + .412, roof, 10.223, concrete);
  low(cx - 11.36, cx + 11.36, north + 3.514, north + 3.791, roof, 10.189, concrete);
  const ramp = (x: number): number => Math.min(2.631, .226 + (x - 12.865) * .123);
  for (const [a, b] of [[12.865, 32.424], [32.424, east]]) {
    const h0 = ramp(a), h1 = ramp(b), near = north - .024, far = north + 2.591;
    concrete.quad([a, h0, near], [b, h1, near], [b, .211, near], [a, .211, near]);
    granite.quad([a, h0, near], [a, h0, far], [b, h1, far], [b, h1, near]);
  }
  // Slanted reveal in the long slit, as seen from Huayuangang Road.
  steel.quad([15.79, 5.914, north - .019], [east, 5.914, north - .019],
    [east, 3.07, north - .019], [15.79, 5.732, north - .019]);
  steel.strut([15.79, 5.758, north - .058], [east, 3.049, north - .058], .091);
}
