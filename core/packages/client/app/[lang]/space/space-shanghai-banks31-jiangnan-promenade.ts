import { front, length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { signs } from './space-shanghai-banks31-jiangnan-kit';

// This section of the wall was raised before the July 2026 reopening.
// A continuous stone coping and a line of stools face the open river.
function riverWall(k: Landscape, shore: Plan) {
  const { strip, box, granite, paving, steel, light, bark } = k;
  for (let j = 1; j < shore.length; j++) {
    const a = shore[j - 1], b = shore[j], f = front(a, b), w = length(a, b);
    box(granite, 0, -.204, .276, w + .076, 2.82, .773, f);
    box(paving, 0, 1.267, .273, w + .096, .152, .892, f);
    box(steel, 0, -.083, -.113, w - .012, .326, .064, f);
    const n = Math.floor(w / 9.47);
    for (let i = 0; i < n; i++) {
      const u = w * ((i + .5) / n - .5);
      box(granite, u, .436, -.144, .219, 1.498, .168, f);
      if (i % 2) box(light, u, 1.106, .69, .414, .102, .107, f);
    }
  }
  const line: Plan = [shore[shore.length - 2], shore[shore.length - 1]];
  strip(granite, line, 6.624, .101, 3.412);
  strip(paving, line, 3.156, .116, 2.007);
  strip(steel, line, .126, .118, 5.084);
  for (const z of [-107.37, -133.13, -177.83]) {
    const x = 127.69 + .0013 * z;
    box(steel, x - .47, 1.366, z, .889, .108, 7.291);
    for (let i = -3; i <= 3; i++) {
      const v = z + i * 1.079;
      box(steel, x - 1.36, .166, v, .397, .097, .397);
      box(steel, x - 1.36, .523, v, .113, .653, .115);
      box(bark, x - 1.36, .871, v, .343, .094, .363);
    }
  }
}

// Small, red pitched roofs identified from the river elevation and the
// aerial. Keep their silhouette, without assigning a historic name or use.
function redRoofs(k: Landscape, wall: Members) {
  const { box, track, steel, granite, light } = k;
  const x = 113.82, edge = 7.974;
  for (let i = 0; i < 3; i++) {
    const z = -88.457 + i * 6.693, h = i === 0 ? 8.117 : 6.341, l = h + 1.61;
    box(granite, x, .441, z, 16.038, .972, 6.654);
    box(wall, x, (h + .88) / 2, z, edge * 2, h - .88, 6.65);
    const gable = (s: number, y: number, v: number): Vec3 => [x + s * 8.259, y, z + v];
    for (const s of signs) {
      const a: Vec3 = [x + s * edge, h - .031, z - s * 3.325];
      const b: Vec3 = [x + s * edge, h - .031, z + s * 3.325];
      wall.triangle(a, [x + s * edge, l + .009, z], b);
      track.quad(gable(-s, l, 0), gable(-s, h - .017, 3.358 * s),
        gable(s, h - .017, 3.358 * s), gable(s, l, 0), 0, 0, 16.518, 3.743);
      box(wall, x, h - .144, z + 3.313 * s, 16.518, .206, .102);
      for (const v of [-1.647, .09, 1.673]) {
        box(steel, x + s * 7.986, h - 1.945, z + v, .078, 1.623, 1.103);
        box(wall, x + s * 8.05, h - 2.762, z + v, .239, .123, 1.265);
        box(wall, x + s * 8.043, h - 1.73, z + v, .075, .075, 1.08);
      }
      box(steel, x + s * 7.993, 1.952, z, .063, 1.226, 1.054);
      box(wall, x + s * 8.031, 1.911, z, .122, .056, 1.065);
      box(light, x + s * 8.016, h - .966, z, .152, .178, .241);
    }
    if (i === 1) continue;
    for (let j = 0; j < 6; j++) {
      const s = i ? 1 : -1, u = x + (j - 2.5) * 2.356;
      box(steel, u, h - 2.22, z + s * 3.343, 1.384, 1.839, .078);
      box(wall, u, h - 1.894, z + s * 3.414, 1.392, .084, .062);
      if (j === 1 || j === 2 || j === 5) {
        box(steel, u, 2.091, z + s * 3.342, 1.284, 1.262, .078);
        box(wall, u, 1.46, z + s * 3.437, 1.482, .128, .189);
        box(wall, u, 2.138, z + s * 3.421, .073, 1.26, .065);
      }
    }
    const s = i ? 1 : -1, door = x + 2.276;
    box(steel, door, 1.49, z + s * 3.349, 2.25, 2.821, .121);
    box(wall, door, 3.102, z + s * 3.861, 3.047, .169, 1.341);
    box(light, door, 2.988, z + s * 3.913, 1.421, .075, .164);
    box(granite, door, .166, z + s * 3.869, 2.75, .239, 1.288);
  }
}

function stoneGarden(k: Landscape, pale: Members) {
  const { strip, granite, paving, lawn, shrubs, tree, alley, lamp, bench, bark } = k;
  // Low, flat limestone shelves follow the winding paths and leave clear
  // openings towards the Huangpu.
  function stone([x, z]: Point, radius: number, height: number, phase: number) {
    if (!k.clear([x, z], radius * 1.54)) return;
    const m = phase > 1.49 ? pale : granite;
    const edge = (i: number, top: boolean): Vec3 => {
      const a = i * Math.PI / 3 + phase;
      const r = radius * (1 + .138 * Math.sin(3 * a)) * (top ? .849 : 1);
      return [x + r * Math.sin(a), top ? height + .069 * Math.sin(a) : -.028, z + 1.217 * r * Math.cos(a)];
    };
    for (let i = 0; i < 6; i++) {
      const a = edge(i, true), b = edge(i + 1, true);
      m.quad(edge(i, false), edge(i + 1, false), b, a);
      m.triangle([x + .192, height + .087, z], a, b);
    }
  }
  for (const [x, z, angle] of [[104, -132, .511], [112, -111, 2.46], [110, -146, 3.34],
    [101.81, -27.65, .154], [111.45, -19.13, 2.89], [109.31, 1.78, .611]]) {
    const ux = Math.cos(angle), uz = Math.sin(angle);
    for (const i of [-3, -1, 1, 3])
      stone([x + ux * i, z + uz * i], .992 + .114 * i, .402 + .081 * i, angle + .275 * i);
    shrubs([x - 3.049 * ux - 1.718 * uz, z - 3.049 * uz + 1.718 * ux],
      [x + 3.049 * ux - 1.718 * uz, z + 3.049 * uz + 1.718 * ux], 1.087);
  }
  // New paths meet the two mapped spurs of footway 775160491, leaving
  // their carriageway crossings as the sole access through the kerbs.
  const garden: Plan = [[103, -104.9], [105.67, -115.66], [103.56, -123.8], [108.78, -135.6],
    [106.75, -147.81], [111.93, -159.41], [111.53, -168], [114.8, -186.8]];
  const south: Plan = [[103, -67], [109.24, -57.7], [106.05, -45.21], [112.28, -34.28],
    [108.82, -27.31], [105.84, -11.83], [106.44, 6.19], [100.21, 15.12]];
  for (const p of [garden, south]) {
    strip(granite, p, 3.783, .051);
    strip(paving, p, 3.097, .082);
  }
  for (const p of [[[93.62, -146.73], [106.99, -146.76], [116.66, -152.81]],
    [[94.72, -38.87], [107.64, -42.27], [118.62, -40.23]],
    [[95.91, -5.69], [106.14, -6.42], [117.53, -10.69]]] as Plan[])
    strip(paving, p, 2.639, .076);
  for (const [x, z] of [[110.9, -135.82], [103, -164.55], [102, -122.56],
    [100.91, -45.61], [103.6, -14.09], [111.2, 6.51]])
    bench([x, z - 1.618], [x, z + 1.619]);
  for (const [x, z] of [[96, -165], [112.74, -124.21], [110, -100.63], [114.23, -39.29], [109.1, -4.86]])
    lamp([x, z], 4.28);
  for (const [x, z, h] of [[98, -123.4, 8.1], [100, -153, 9.14], [108.48, -161.02, 8.74],
    [100.53, -20.12, 8.596], [111.26, -9.03, 9.8], [103.73, -49.724, 7.68]]) {
    const stake = tree([x, z], h);
    if (!stake) continue;
    for (const s of signs)
      bark.strut([x + s * 1.168, .048, z + .67], stake, .087);
  }
  // Broad tree runs flank the views from Huayuangang Road. Vary the
  // spacing and heights, leave the bar walk and running strip exposed.
  alley([96.54, -183.6], [96.88, -110.63], 10, 8.352, 3.11);
  alley([113.21, -148.26], [113.31, -106.94], 6, 8.771, 1.6);
  alley([97.28, -65.19], [97.98, 5.88], 9, 8.63, 2.13);
  alley([114.4, -46.27], [114.88, 5.16], 7, 7.258, 1.5);
  shrubs([99.51, -169.24], [99.45, -152.49], 1.81);
  shrubs([98.11, -141.24], [97.75, -111.49], 2.276);
  shrubs([109.39, -116.21], [112.69, -128.38], 1.485);
  shrubs([113.97, -158.21], [114.18, -178.49], 1.436);
  shrubs([101.52, -57.01], [100.48, -44.81], 1.48);
  shrubs([99.51, -34.17], [99.62, -15.86], 1.82);
  strip(lawn, [[93.24, -181.62], [94.51, -111.41]], 4.16, .019);
}

export const promenade: ShanghaiSite = {
  key: 'bansongPromenade', ways: [], requires: [298132744, 793731900],
  build(lots, material, _font, roads) {
    const angle = Math.atan2(5607.4 - 5540.9, -421.8 + 532.8);
    const k = landscape('Bansongyuan Rock Garden', [-495.15, 5603.95], angle, lots, material, roads);
    const { pad, fill, strip, paving, granite, steel, lawn, alley, shrubs, bench, lamp } = k;
    const running = k.paint('Ochre running track', 0xd1a672, .027, .807, .17, 'tarmac');
    const pale = k.paint('Pale limestone', 0xe5dfcf, .052, .755, .166, 'promenade');
    // The short returns are the original vertices of the Huangpu water
    // polygon. No rail across the neighbouring pier access or old stairs.
    const shore = ([[-436, 5754.9], [-433.8, 5751.5], [-419.7, 5759.8], [-383.2, 5698.9],
      [-396.6, 5691.2], [-386.4, 5672.5], [-367.9, 5640.8], [-361.4, 5641.9],
      [-357.6, 5638], [-358.5, 5633.1], [-361.3, 5629.8], [-248.9, 5441.6]] as Plan).map(k.project);
    pad(paving, [[80.06, 98.94], ...shore, [119.41, -265.61], [94.24, -205.28], [88.1, -191.63],
      [91.641, -80.7], [93.36, 8.91]], -.048);
    riverWall(k, shore);
    // Raised riverside path and the sand-coloured strip from the city's
    // 2026 completion photographs. Detour landward of the gabled houses.
    const lane: Plan = [[118.83, 99], [120.46, 24.91], [120.41, -41.91], [116.92, -53.51],
      [101.15, -66.88], [98.97, -88.46], [106.51, -97.62], [119.37, -100.91], [119.43, -183.81],
      [117.51, -204.91], [120.72, -236.41], [122.16, -265.71]];
    strip(granite, lane, 8.91, .087);
    strip(running, lane, 3.616, .123);
    strip(pale, lane, .119, .142, 1.631);
    strip(pale, lane, .119, .141, -1.631);
    strip(steel, lane, .238, .102, 4.03);
    strip(paving, [[125.07, 97.53], [125.5, 23.42], [124.56, -33.42], [125.91, -57.76]], 4.032, .124);
    // Already mapped pedestrian paths split the park. Four separate
    // planted surfaces avoid hiding either approach or the road beneath.
    fill(lawn, [[91.37, -195.84], [103.01, -201.34], [112.5, -185.65], [112.79, -159.65],
      [115.11, -107.47], [101.24, -107.38], [94.21, -94.52]], -.013);
    fill(lawn, [[96.55, -67.48], [101.66, -61.31], [114.03, -49.78], [115.07, 7.53],
      [104.87, 13.07], [95.6, 8.85]], -.017);
    fill(lawn, [[104.36, -210.34], [107.09, -225.26], [117.57, -249.64], [111.55, -197.97]], -.006);
    alley([109.74, -229.17], [108.85, -205.98], 4, 6.91);
    alley([96.54, -198.67], [106.62, -190.71], 3, 8.437);
    stoneGarden(k, pale);
    redRoofs(k, pale);
    fill(lawn, [[94.73, 16.57], [115.87, 16.57], [113.82, 93.45], [83.84, 91.98]], .012);
    alley([97.82, 20.57], [87.72, 91.56], 10, 8.93);
    alley([109.96, 19.63], [108.98, 92.42], 9, 7.61, 2.9);
    shrubs([104.63, 24.85], [101.74, 48.54], 2.056);
    shrubs([101.74, 56.54], [98.36, 89.34], 2.474);
    strip(paving, [[91.61, 52.23], [117.08, 52.2]], 3.457, .048);
    for (const z of [26.57, 44.5, 56.36, 75.54]) bench([113.08, z], [113.21, z + 3.79]);
    // Curved planting alongside the inset stone terrace at the southern
    // return of the seawall. The running lane stays behind the terrace.
    const bed: Plan = [[133.53, 29.44], [136.19, 35.31], [137.13, 52.14], [136.82, 77.43], [133.38, 90.81]];
    strip(lawn, bed, 6.52, .024);
    strip(paving, bed, 1.672, .047, -4.16);
    alley([135.53, 31.84], [136.93, 87.23], 8, 6.469);
    for (const z of [27, 47.48, 67.96, 88.44]) lamp([141.73, z], 4.79);
    for (const z of [-199.74, -182.1, -152.44, -119.37, -44.67, -12.06, 22.01, 48.61, 70.19, 90.73])
      lamp([z < -60 ? 114.59 : 114.87, z], 5.331);
    return k.build();
  },
};
