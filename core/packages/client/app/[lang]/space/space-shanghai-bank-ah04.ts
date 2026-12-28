import { block, type Point } from './space-shanghai-block';
import { riverFinish } from './space-bund-river-finish';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Houtan. The narrow river wood, the winding planted channel behind it,
// and two small ochre clearings are visible at 31.178 N, 121.463 E.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214315/439037
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214315/439036
// https://www.turenscape.com/en/news/detail/327.html
// https://www.landscapeperformance.org/case-study-briefs/shanghai-houtan-park
// The river profile is clipped from OSM way 71118319. The minor channel,
// deck outlines and tree locations are estimated from the aerial, with the
// east edge kept clear of cycle route 441860473. Heights are estimates.
const anchor: Point = [-3467, 8360];
const profile: Point[] = [[.0515464, 0], [0, 2], [1, 26], [1.7, 39.8], [1.5, 53.6], [5.1305344, 70]];
const river = (z: number) => {
  let i = 1;
  while (i < profile.length - 1 && z > profile[i][1]) i++;
  const [a, u] = profile[i - 1], [b, v] = profile[i];
  return a + (b - a) * (z - u) / (v - u);
};
// North to south: station, west reeds, east reeds and landward footpath.
const stations = [
  [0, 14.2, 19.3, 31], [2, 13.4, 18.9, 30.38], [6, 12.3, 19.4, 30.4],
  [10, 11.9, 20.2, 31.1], [14, 10.7, 22.5, 32.1], [18, 10.5, 24.5, 33.4],
  [21, 11.4, 24.4, 34.5], [24, 12.4, 23.7, 35], [26, 13.6, 23.3, 35],
  [29.9, 15.2, 22.2, 35], [33, 16.66, 21.1, 35], [36, 17.3, 20.4, 34.7],
  [39.8, 16.1, 20.8, 34.5], [43, 15.4, 22.1, 34.14], [47, 15.54, 24.4, 33.6],
  [50, 16.2, 25.4, 33.21], [53.6, 16.3, 26.6, 33.15], [57, 16.8, 27.2, 33.15],
  [60, 17.7, 27.6, 33.4], [64, 18.5, 29.9, 35], [67, 20.4, 31.9, 37.1], [70, 22.2, 33.5, 39.4],
];

export const bankAH04: ShanghaiSite = {
  key: 'bankAH04',
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Houtan inlets', anchor, lots, material);
    g.group.position.y = -1.002;
    const shade = new Members(g, bedding(finish('evergreen understory', 0x214b37, .012, .914, .024)));
    const jade = new Members(g, bedding(finish('willow and privet', 0x497940, .009, .914, .023)));
    const lime = new Members(g, bedding(finish('willow shoots', 0x8da649, .008, .901, .026)));
    const spray = new Members(g, plantMaterial(finish('twig sprays', 0x9cc16a, .006, .904, .014)));
    const stalk = new Members(g, finish('reed panicles', 0xcab470, .012, .929, .028));
    const bark = new Members(g, finish('bark and iron', 0x584739, .073, .839, .028));
    const stone = new Members(g, finish('riprap', 0x807860, .047, .836, .041));
    const oak = new Members(g, riverFinish(finish('timber walk', 0xa26c4b, .078, .691, .056), 'oak'));
    const pool = new Members(g, finish('wetland channel', 0x405f58, .43, .236, .042));
    stalk.material.side = 2;
    let state = 481931;
    const sample = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };
    const turn = Math.PI * 2;

    // A shallow, planted bank rises behind the stone toe. The Huangpu is
    // at +.502 on this datum. The inner water is a separate, still ribbon.
    const rows = stations.map(([z, w, e, foot]) => {
      const x = river(z), crest = 1.07 + .13 * Math.sin(z * .218);
      const line: Vec3[] = [
        [x + .084, -.089, z], [x + .27, .499, z], [x + 1.44, .812, z],
        [x + 3.07, crest, z], [w - 2.224, 1.029, z], [w - .591, .786, z],
        [w, .563, z], [e, .563, z], [e + 1.394, .875, z], [foot - 2.221, 1.07, z],
        [foot + 2.01, 1.134, z], [43.68, 1.056 + .19 * Math.sin(z * .311), z],
        [48.58, .261, z], [49.661, -.063, z],
      ];
      return line;
    });
    const layers = [stone, stone, jade, shade, jade, lime, pool, jade, lime, jade, shade, jade, jade];
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1], b = rows[i];
      layers.forEach((set, k) => set.quad(a[k], b[k], b[k + 1], a[k + 1]));
    }

    for (const row of [rows[0], rows[rows.length - 1]]) {
      for (let i = 2; i < row.length - 1; i++) {
        const a = row[i - 1], b = row[i];
        const c: Vec3 = [a[0], -.054, a[2]], d: Vec3 = [b[0], -.054, b[2]];
        if (a[2] === 0) shade.quad(a, b, d, c);
        else shade.quad(c, d, b, a);
      }
    }

    // Asymmetric folded shells. Individual forks carry the leaf masses;
    // the longer side branches of the willows turn down at their tips.
    function tuft(x: number, y: number, z: number, width: number, height: number, depth: number,
      lower: Members, upper: Members, n = 5) {
      const angle = turn * sample();
      const bottom: Vec3 = [x, y - .86 * height, z];
      const crown: Vec3 = [x + width * (sample() - .5) * .645, y + height, z + depth * (sample() - .5) * .545];
      const skirt: Vec3[] = [], neck: Vec3[] = [];
      for (let j = 0; j < n; j++) {
        const a = angle + turn * (j + .285 * sample()) / n;
        const w = width * (.775 + .224 * sample()), d = depth * (.761 + .238 * sample());
        skirt.push([x + w * Math.cos(a), y - height * (.116 + .428 * sample()), z + d * Math.sin(a)]);
        neck.push([x + w * .816 * Math.cos(a + .286), y + height * (.246 + .419 * sample()), z + d * .84 * Math.sin(a + .286)]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        lower.triangle(bottom, skirt[i], skirt[j]);
        (i % 3 ? lower : upper).quad(skirt[i], neck[i], neck[j], skirt[j]);
        upper.triangle(neck[i], crown, neck[j]);
      }
    }

    function tree(x: number, z: number, h: number, width: number, kind: 'willow' | 'dawn' | 'laurel') {
      const base: Vec3 = [x, -.03, z];
      const conifer = kind === 'dawn', willow = kind === 'willow';
      const head: Vec3 = [x + (sample() - .5) * .658, .81 + h * (conifer ? .909 : .731), z + .439 * (sample() - .5)];
      const fork = (t: number): Vec3 => [x + t * (head[0] - x), t * head[1], z + t * (head[2] - z)];
      bark.strut(base, head, .022 * h + .067, 6);
      const spin = turn * sample();
      const count = willow ? 6 : 5;
      for (let k = 0; k < count; k++) {
        const a = spin + k * 2.399;
        const t = (k + .12) / count;
        const r = width * (conifer ? .304 * (1 - t) : .586 - t * .227);
        const p = fork((conifer ? .28 : .421) + .44 * t);
        const q: Vec3 = [p[0] + r * Math.cos(a), 1.019 + h * ((conifer ? .328 : .547) + (conifer ? .569 : .274) * t), p[2] + r * Math.sin(a)];
        bark.strut(p, q, .116 - k * .009);
        const w = width * (conifer ? .89 - .468 * t : .549 + sample() * .161);
        const rise = h * (conifer ? .222 : .191 + .048 * sample());
        const lo = conifer || !willow && k % 3 ? shade : jade;
        const hi = willow || k % 3 === 2 ? lime : jade;
        tuft(...q, w, rise, w * .87, lo, hi, 6);
        // Branch cutouts use the city's existing, locally packed tree atlas.
        for (let b = 0; b < 4; b++) {
          const yaw = a + b * 1.581;
          const dx = Math.cos(yaw), dz = Math.sin(yaw), half = .343 * w;
          const point = (d: number, lift: number, side: number): Vec3 => [
            q[0] + w * d * dx - side * dz, q[1] + rise * lift, q[2] + w * d * dz + side * dx,
          ];
          spray.quad(point(.31, -.106, -half), point(.31, -.106, half),
            point(1.038, .713, half), point(1.038, .713, -half), .002, .996, .444, .006);
          if (willow) {
            const l = -.862 - .58 * sample();
            const end = point(1.004, l, .022);
            jade.triangle(point(.476, .273, -.139), point(.54, .244, .119), end);
            lime.triangle(point(.54, .244, .119), point(.867, -.24, .179), end);
          }
        }
      }
    }
    // The strip tightens between the Huangpu and the north pool. Open
    // sight lines are left to both timber overlooks on the far side.
    for (const [x, z, h, w, form] of [
      [6.43, 4.59, 9.84, 3.15, 1], [9.52, 8.03, 7.84, 2.74, 0],
      [5.163, 11.71, 11.97, 2.397, 2], [7.41, 16.627, 8.576, 3.619, 0],
      [4.581, 21.131, 7.67, 2.381, 1], [9.033, 23.961, 11.29, 3.336, 1],
      [5.997, 28.524, 13.3, 2.658, 2], [11.904, 31.609, 8.804, 3.924, 0],
      [7.148, 34.94, 10.24, 3.354, 1], [10.143, 39.641, 12.21, 2.949, 2],
      [6.112, 43.447, 8.431, 3.484, 0], [12.662, 46.164, 7.758, 2.655, 1],
      [8.191, 50.141, 10.592, 3.9, 1], [6.431, 55.223, 12.631, 2.409, 2],
      [13.611, 57.546, 8.621, 3.11, 0], [9.496, 61.407, 9.746, 3.613, 1],
      [15.237, 65.274, 11.936, 2.93, 2],
      [24.95, 6.717, 9.328, 3.85, 0], [39.494, 9.214, 13.27, 3.042, 2],
      [27.92, 16.714, 10.791, 3.135, 1], [43.151, 19.021, 9.063, 3.157, 1],
      [43.4, 33.02, 12.119, 2.95, 2], [27.226, 37.154, 9.573, 3.841, 1],
      [26.523, 44.826, 8.925, 3.068, 0], [40.881, 43.915, 7.976, 3.581, 1],
      [42.434, 57.244, 12.917, 2.605, 2], [32.154, 63.737, 8.386, 2.308, 0],
      [44.329, 65.783, 9.187, 2.948, 1],
    ]) tree(x, z, h, w, form === 0 ? 'willow' : form === 2 ? 'dawn' : 'laurel');

    // Rubble at the water line. Reeds occur in drifts along the tidal
    // margin and under the willows on both sides of the inner wetland.
    for (let i = 0; i < 53; i++) {
      const z = 1.067 + 1.299 * i, size = .465 + .288 * sample();
      tuft(river(z) + 1.014 + .748 * sample(), .726, z, size, .265 + .273 * sample(), .837, stone, stone, 4);
    }
    function reeds(x: number, z: number, h: number) {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.408, dx = Math.cos(a), dz = Math.sin(a);
        const base: Vec3 = [x + .456 * dx, .286, z + .54 * dz];
        const mid: Vec3 = [base[0] + .112 * dx, .838 + .417 * h, base[2] + .129 * dz];
        const top: Vec3 = [base[0] + .38 * dx, .89 + h * (.67 + .48 * sample()), base[2] + .344 * dz];
        const bend: Vec3 = [mid[0] - .099 * dz, mid[1] - .083, mid[2] + .097 * dx];
        const set = i % 3 ? lime : stalk;
        set.triangle(base, mid, bend);
        set.triangle(bend, mid, top);
      }
    }
    for (let i = 0; i < stations.length; i++) {
      const [z, w, e] = stations[i];
      if (!i || i === stations.length - 1) continue;
      reeds(w - .45, z, .976 + .623 * sample());
      reeds(e + .335, z + .575, .876 + .608 * sample());
      if (i % 3) reeds(river(z) + 2.537, z - .5, 1.31);
      tuft(river(z) + 3.02, 1.13, z, 1.527, .759, 1.819, shade, jade);
      tuft(46.007 - 2.428 * sample(), .979, z, 2.029, 1.072, 1.663, jade, lime);
    }

    for (let i = 0; i < 31; i++) {
      const z = 1.91 + i * 2.164;
      const x = river(z) + 3.83 + 2.314 * sample();
      tuft(x, 1.255, z, 1.515, .792 + .844 * sample(), 1.352, shade, i % 3 ? jade : lime);
      if (i % 2) reeds(river(z) + 1.724, z + .34, 1.22 + .586 * sample());
    }

    // Narrow footway and broad viewing bays. This path does not replace
    // the existing cycleway farther inland. The board edges meet on the
    // same transverse station, including the short approach transitions.
    function along(z: number) {
      let k = 1;
      while (k + 1 < stations.length && z > stations[k][0]) k++;
      const a = stations[k - 1], b = stations[k];
      const t = (z - a[0]) / (b[0] - a[0]);
      return a[3] + t * (b[3] - a[3]);
    }
    function edge(z: number, right: boolean, y: number): Vec3 {
      const ramp = Math.min(1, z / 5, (70 - z) / 5);
      const first = Math.max(0, Math.min(1, (z - 21.5) / 2.3, (33.78 - z) / 2.32));
      const second = Math.max(0, Math.min(1, (z - 49) / 2.03, (60 - z) / 2.43));
      const widen = right ? 3.921 * first + 1.067 * second : 5.896 * first + 3.817 * second;
      return [along(z) + (right ? 1 : -1) * (1.124 + widen), y + ramp * .082, z];
    }
    const cuts = Array.from({ length: 141 }, (_, i) => i / 2);
    for (let i = 1; i < cuts.length; i++) {
      const z = cuts[i - 1], next = cuts[i], h = 1.263;
      const a = edge(z, false, h), b = edge(next, false, h);
      const c = edge(next, true, h), d = edge(z, true, h);
      const lo = edge(z, false, .602), hi = edge(next, false, .602);
      const far = edge(z, true, .609), end = edge(next, true, .609);
      (i % 7 ? oak : bark).quad(a, b, c, d);
      oak.quad(a, lo, hi, b);
      oak.quad(d, c, end, far);
    }
    for (const [start, finishZ] of [[24.2, 31.04], [51.38, 57.194]]) {
      for (let i = 0; i < 7; i++) {
        const z = start + (finishZ - start) * i / 6;
        const p = edge(z, false, 1.065);
        p[0] += .184;
        bark.strut(p, [p[0], 2.381, z], .097);
        if (!i) continue;
        const prev = edge(start + (finishZ - start) * (i - 1) / 6, false, 1.08);
        for (const h of [1.764, 2.035, 2.359]) {
          bark.strut([prev[0] + .184, h, prev[2] + .01], [p[0], h, z - .01], h === 2.359 ? .101 : .031);
        }
      }
    }
    for (const m of [shade, jade, lime, spray, stalk, bark, stone, oak, pool]) m.flush();
    return group();
  },
};
