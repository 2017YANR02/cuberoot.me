import { between, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { ground } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';

// Flagpoles stand on the uninterrupted lawn north of the public plaza.
// In the museum's construction photographs the bare masts form a grid.
// End the rows on the two oblique footpaths, away from Mengzi Road.
function flagLawn(k: Landscape, aluminium: Members) {
  const { fill, strip, lawn, granite, steel, light, alley, shrubs } = k;
  const field: Plan = [[102.92, -14.59], [125.79, -13.15], [138.11, 68.55], [111.19, 74.11]];
  fill(lawn, field, .031);
  strip(granite, field.concat([field[0]]), .281, .047);
  for (let n = 0; n < 6; n++) {
    const t = (n + .839) / 6.621;
    const start = between(field[0], field[1], t), end = between(field[3], field[2], t);
    for (let j = 0; j < 19; j++) {
      const [x, z] = between(start, end, (j + .873) / 19.88);
      if (!k.clear([x, z], .41)) continue;
      steel.strut([x, .032, z], [x, .376, z], .21);
      aluminium.strut([x, .35, z], [x, 11.756, z], .087);
      aluminium.strut([x, 11.756, z], [x, 11.984, z], .144);
      if (!(j % 4 || n % 5)) light.strut([x, .359, z], [x, .47, z], .228);
    }
  }
  alley([130.13, -10.31], [140.05, 69.51], 11, 7.86);
  fill(lawn, [[92.28, -32.71], [121.61, -30.17], [123.44, -20.22], [102.69, -21.78]], .034);
  alley([90.38, -29.1], [124.11, -25.78], 5, 7.65);
  shrubs([102.87, -24.72], [120.78, -22.71], 1.831);
  fill(lawn, [[85.72, 2.31], [91.71, 1.88], [96.71, 43.81], [88.47, 42.91]], .023);
  alley([88.61, 4.78], [92.48, 42.5], 5, 5.69);
  fill(lawn, [[89.34, 60.32], [99.19, 62.06], [101.28, 76.12], [90.47, 78.27]], .017);
  shrubs([94.49, 64.91], [95.89, 75.14], 2.335);
}

// The eastern apron fans out from the raised red court. Align the joint
// with the host slab and keep footway 765656051 exposed to the entrance.
function mainSquare(k: Landscape, terra: Members, aluminium: Members) {
  const { fill, strip, slope, paving, granite, lawn, steel, light, box, bench, lamp } = k;
  const joint: Plan = [[84.3, 84.7], [84.2, 117.4]];
  slope(terra, joint, ground + .001, 3.811, -.019);
  strip(granite, joint, .356, .006, 4.032);
  fill(terra, [[84.27, 84.37], [103.38, 81.42], [137.76, 75.09], [143.3, 82.16],
    [143.1, 108.37], [121.57, 108.89], [108.89, 113.71], [84.09, 117.89]], -.029);
  // A change of brick size and a seam at the tips of the stone inlays.
  for (const line of [
    [[87.98, 88.86], [111.69, 86.68], [139.97, 81.46]],
    [[87.98, 109.66], [109.48, 106.98], [125.03, 103.11], [142.82, 103.06]],
  ] as Plan[]) {
    strip(paving, line, .317, -.003);
    strip(granite, line, .121, .002, .239);
  }
  // Triangular green insets at the public edge, south of the main path.
  for (const bed of [
    [[112.74, 102.94], [119.48, 105.09], [115.68, 108.78]],
    [[120.29, 109.74], [126.31, 102.53], [137.64, 108.19]],
    [[122.87, 102.14], [127.98, 99.3], [133.15, 101.58]],
    [[128.64, 99.06], [141.44, 98.93], [140.87, 106.86]],
  ] as Plan[]) {
    fill(lawn, bed, .068);
    strip(paving, bed.concat([bed[0]]), .297, .097);
  }
  // Low posts, paving lights and two timber seats. Leave a full-width
  // gap on both sides of the photographed threshold, including the ramp.
  for (const z of [83.18, 86.23, 89.36, 103.34, 106.49, 109.53]) {
    const x = z < 96 ? 142.541 : 142.31;
    aluminium.strut([x, .002, z], [x, .826, z], .196, 6);
    light.strut([x, .83, z], [x, .948, z], .203, 6);
  }
  for (const [x, z] of [[92.99, 86.81], [108.53, 84.18], [124.72, 81.38],
    [92.64, 112.4], [108.87, 109.81], [124.51, 110.62]]) {
    box(steel, x, .118, z, .446, .326, .255);
    box(light, x, .262, z, .426, .061, .279);
  }
  bench([92.68, 82.27], [97.14, 81.73]);
  bench([92.93, 121.41], [97.04, 121.93]);
  for (const x of [90.8, 100.51]) {
    lamp([x, 81.28], 3.847);
    lamp([x, 120.16], 3.847);
  }
  // Brick thresholds continue into the two small side courts.
  strip(terra, [[85.18, 61.16], [91.95, 56.07], [102.37, 55.75]], 4.016, -.017);
  strip(terra, [[85.35, 116.77], [91.78, 126.27], [92.21, 159.45], [84.61, 174.37],
    [66.91, 181.18], [41.05, 182.71]], 5.14, -.021);
  strip(granite, [[84.79, 120.83], [88.61, 127.37], [88.83, 161.43], [82.82, 171.28]], .267, -.009);
}

function museumGarden(k: Landscape, terra: Members) {
  const { fill, strip, alley, shrubs, lawn, granite, paving, steel, lamp, bench } = k;
  // Black drive and broad white edges in the museum's opening aerial.
  const north: Plan = [[-9.08, 161.77], [-8.14, -2.05], [-1.87, -10.76], [82.96, -10.76],
    [94.38, .98], [105.02, 78.01]];
  const south: Plan = [[106.91, 112.36], [112.33, 171.84], [101.39, 186.09], [72.31, 201.46],
    [53.84, 229.33], [52.66, 250.61], [64.42, 266.74]];
  for (const p of [north, south]) {
    strip(paving, p, 7.689, -.016);
    strip(steel, p, 6.564, .001);
    strip(granite, p, .417, .007, 3.115);
  }
  strip(granite, [[-20.13, 187.78], [44.43, 192.72], [67.88, 201.58]], 7.64, -.018);
  strip(granite, [[-18.41, 238.66], [36.79, 236.16], [52.68, 249.42]], 7.6, -.016);
  strip(terra, [[64.52, 173.09], [70.55, 191.34], [75.88, 213.32]], 3.224, -.011);
  fill(lawn, [[-12.91, -37.16], [81.66, -33.41], [87.17, -18.59], [-14.81, -18.83]], .023);
  alley([-11.74, -34.51], [80.39, -30.62], 12, 7.48);
  alley([5.14, -24.51], [69.11, -24.51], 7, 6.866);
  for (let x = -7; x < 79; x += 18.234) lamp([x, -15.13], 5.861);
  fill(lawn, [[-19.38, -13.33], [-13.91, -12.63], [-14.04, 171.37], [-19.53, 166.15]], .011);
  alley([-17.16, -12.28], [-16.23, 165.43], 18, 8.071);
  fill(lawn, [[100.67, 131.64], [107.05, 169.14], [90.61, 179.66], [96.94, 160.79], [96.21, 128.92]], .026);
  shrubs([100.44, 136.82], [101.97, 162.33], 1.963);
  fill(lawn, [[111.99, 114.09], [134.21, 109.67], [141.34, 114.23], [140.09, 177.73],
    [119.61, 175.37]], .029);
  alley([138.17, 114.55], [137.96, 181.18], 8, 7.89);
  strip(terra, [[112.86, 113.11], [129.68, 151.22], [128.49, 181.22]], 2.031, .076);
  for (const [x, z] of [[112.57, 150.37], [102.43, 189.71], [80.17, 199.4]]) lamp([x, z]);
  for (const [x, z] of [[118.63, 146.34], [115.91, 131.42], [124.27, 172.18]])
    bench([x, z - 1.72], [x, z + 1.72]);
  // South courtyard connects to the retained seaplane workshop.
  fill(lawn, [[4.67, 179.19], [44.72, 180.42], [38.83, 186.53], [6.46, 183.6]], .027);
  fill(lawn, [[-11.26, 197.38], [35.33, 199.38], [49.46, 208.87], [46.64, 221.04],
    [34.89, 230.47], [-12.31, 232.06]], .034);
  alley([-9.41, 201.47], [32.19, 204.34], 6, 7.71);
  alley([-8.08, 228.1], [35.67, 221.2], 5, 6.71);
  shrubs([-7.97, 220.17], [31.59, 216.27], 2.25);
  fill(lawn, [[-10.31, 246.8], [32.34, 243.5], [48.81, 252.17], [56.23, 263.82], [-10.32, 264.34]], .039);
  alley([-8.28, 251.01], [40.72, 254.23], 6, 8.46);
  fill(lawn, [[79.14, 208.81], [93.42, 211.04], [88.47, 253.21], [71.72, 257.22], [61.33, 236.71]], .016);
  alley([82.93, 212.47], [82.76, 251.76], 5, 7.31);
  fill(lawn, [[96.73, 198.53], [118.84, 188.07], [140.72, 185.29], [139.91, 209.71], [97.66, 206.76]], .023);
  alley([99.82, 202.67], [137.91, 201.39], 5, 8.43);
  alley([137.83, 213.09], [136.89, 249.71], 5, 7.26);
  strip(terra, [[99.93, 257.13], [127.29, 259.07]], 4.415, .029);
  for (const p of [[94.31, 253.86], [131.41, 255.34], [92.01, 210.64], [134.14, 211.17]] as Point[]) lamp(p);
}

export const expoApproach: ShanghaiSite = {
  key: 'jiangnanExpoApproach', ways: [], requires: [490656160, 490656165, 496382749],
  build(lots, material, _font, roads) {
    const [a, b] = lots.get('way/490656160')!.points;
    const k = landscape('Expo Museum East Approach', a, Math.atan2(b[1] - a[1], b[0] - a[0]), lots, material, roads);
    const terra = k.paint('Brick paving', 0xb0765b, .051, .774, .119, 'square');
    const aluminium = k.paint('Bare flagpoles', 0xb2b7b9, .43, .339, .265);
    const border: Plan = [[-21.74, -39.81], [94.6, -38.12], [124.71, -36.73], [139.24, 38.11],
      [144.71, 81.1], [142.51, 261.64], [-13.36, 270.11], [-16.21, 189.77], [-22.21, 184.26]];
    k.pad(k.paving, border, -.054);
    flagLawn(k, aluminium);
    mainSquare(k, terra, aluminium);
    museumGarden(k, terra);
    return k.build();
  },
};
