import { block, localFace, type Plan, type Point } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Youcheng Road, beside Yaohua Service Station. The high river walk and
// red jogging trail are separate from the cycleway along Yaojiang Road.
// https://www.openstreetmap.org/way/298135192
// https://www.openstreetmap.org/way/730658599
// https://www.openstreetmap.org/way/441860473
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214327/439041
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439042
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123641707Q3&pos=2_2&z=4
// https://mapsv0.bdimg.com/?qt=pdata&sid=0900030012200821123641707Q3&pos=1_6&z=4
const origin: Point = [-3107, 9222];
const bank: Plan = [[-3197.6, 9160.7], [-3180.9, 9205.3], [-3163.3, 9249.8], [-3149, 9283.8]];
const running: Plan = [[-3098, 9160.7], [-3097.86, 9172], [-3096.36, 9187], [-3094.3, 9201],
  [-3092.43, 9214], [-3090.41, 9228], [-3087.92, 9245], [-3085.5, 9262], [-3082.76, 9280.79], [-3081.31, 9283.8]];
const footpath: Plan = [[-3157, 9159.9], [-3106.5, 9284.9]];
const cycleway: Plan = [[-3060.62, 9160.7], [-3057.9, 9167.3], [-3048.7, 9188.3],
  [-3039.3, 9229.2], [-3035.9, 9251.8], [-3035.9, 9279], [-3036.484, 9283.8]];
const road: Plan = [[-3092.3, 9087.4], [-3041.5, 9209.4], [-3007.9, 9310.8]];

// Surveyed groups in the two satellite tiles. Rows here record broad
// belts of shade, leaving the river-side glades and the doorway clear.
const groves = [
  [9166, -3173, -3164, -3150, -3142, -3135, -3123, -3113, -3104, -3089, -3080, -3071],
  [9174, -3178, -3168, -3149, -3139, -3125, -3117, -3107, -3087],
  [9183, -3164, -3157, -3137, -3129, -3110, -3102, -3088, -3059],
  [9192, -3170, -3162, -3139, -3129, -3120, -3106, -3087],
  [9201, -3161, -3154, -3136, -3126, -3116, -3105, -3084, -3051],
  [9210, -3166, -3157, -3147, -3127, -3115, -3103, -3086],
  [9219, -3154, -3144, -3123, -3112, -3103, -3070, -3050],
  [9227, -3157, -3142, -3120, -3109, -3084, -3075, -3066, -3057, -3048, -3034],
  [9236, -3151, -3135, -3115, -3104, -3078, -3070, -3062, -3053, -3046, -3032],
  [9245, -3145, -3134, -3117, -3108, -3099, -3074, -3065, -3056, -3047, -3029],
  [9254, -3142, -3130, -3111, -3101, -3092, -3076, -3067, -3058, -3049, -3028],
  [9263, -3144, -3132, -3123, -3102, -3092, -3074, -3066, -3054, -3045, -3027],
  [9272, -3136, -3121, -3106, -3098, -3089, -3073, -3060, -3048, -3026],
  [9279, -3130, -3119, -3096, -3087, -3070, -3062, -3054, -3045, -3026],
];

function eastAt(path: Plan, z: number) {
  const i = Math.max(1, path.findIndex(p => p[1] >= z));
  const [x0, z0] = path[i - 1], [x1, z1] = path[i];
  return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
}

export const bankAA07: ShanghaiSite = {
  key: 'bankAA07', ways: [],
  build(lots, material) {
    const { g, group, finish } = block('Yaohua station riverside gardens', origin, lots, material);
    const granite = new Members(g, exteriorFinish(finish('Weathered flood wall', 0x928d82, .04, .89, .064), 'cladding'));
    const kerb = new Members(g, finish('Stone caps and edges', 0xcecbc0, .06, .74, .086));
    const bark = new Members(g, finish('Asphalt, rails and trunks', 0x373b34, .097, .8, .035));
    const track = new Members(g, exteriorFinish(finish('Red jogging path', 0x974e43, .02, .878, .056), 'tarmac'));
    const low = new Members(g, bedding(finish('Canopy shadow', 0x285039, .01, .97, .038)));
    const mid = new Members(g, bedding(finish('Camphor green', 0x4b753e, .014, .88, .057)));
    const sun = new Members(g, bedding(finish('Young growth and meadow', 0x829c47, .016, .89, .073)));
    const leaf = new Members(g, plantMaterial(finish('Outer branches', 0xabc587, .015, .88, .056)));
    const light = new Members(g, finish('Warm promenade lamps', 0xffd092, .08, .28, 2.18));
    const point = localFace(-origin[0], -origin[1], 0);
    const onBank = (z: number, x: number, y: number) => point(eastAt(bank, z) + x, y, z);
    // Constant-Z cuts let the two adjoining wall segments share each
    // vertex of the coping, promenade and sloping grass down to the park.
    for (let i = 1; i < bank.length; i++) {
      const [xa, za] = bank[i - 1], [xb, zb] = bank[i];
      // At the northern join the neighbour measures the concrete
      // thickness normal to the wall. Interpolate its two exposed edges.
      const wall = (z: number, d: number, h: number) => {
        if (z !== bank[0][1] || d > 1) return onBank(z, d, h);
        const axis = d === -.565 || d === -.586 ? -.27 : -.31;
        return onBank(z, axis + (d - axis) * 1.07, h);
      };
      function strip(m: Members, x0: number, y0: number, x1: number, y1: number) {
        m.quad(wall(za, x0, y0), wall(zb, x0, y0), wall(zb, x1, y1), wall(za, x1, y1));
      }
      strip(granite, -.565, -1.23, -.565, 2.695);
      strip(bark, -.586, .056, -.586, .466);
      strip(kerb, -.565, 2.695, -.65, 2.695);
      strip(kerb, -.65, 2.695, -.65, 2.985);
      strip(kerb, -.65, 2.985, .03, 2.985);
      strip(kerb, .03, 2.985, .03, 2.72);
      strip(granite, .03, 2.72, 3.56, 2.72);
      strip(kerb, 3.56, 2.72, 3.8, 2.72);
      strip(sun, 3.8, 2.72, 11.5, -.18);
      const span = Math.hypot(xb - xa, zb - za), posts = Math.ceil(span / 2.19);
      for (const height of [3.27, 3.77]) {
        const start = i === 1 ? onBank(za, -.3138, height > 3.7 ? 3.96 : 3.31) : onBank(za, -.28, height);
        bark.strut(start, onBank(zb, -.28, height), .06);
      }
      if (i === 1) {
        bark.strut(onBank(za, -.3138, 3.62), onBank(zb, -.28, 3.52), .036);
        bark.strut(onBank(zb, -.28, 2.976), onBank(zb, -.28, 3.793), .063);
      }
      for (let j = 0; j < posts; j++) {
        const z = za + (zb - za) * (j + .35) / posts;
        const taper = i === 1 ? (zb - z) / (zb - za) : 0, dx = -.28 - .0338 * taper;
        bark.strut(onBank(z, dx, 2.976), onBank(z, dx, 3.793 + .19 * taper), .062);
        if (j % 3 === 1) bark.strut(onBank(z, -.57, .418), onBank(z, -.57, 2.691), .024);
      }
      for (const t of [.246, .748]) {
        const z = za + t * (zb - za), x = eastAt(bank, z);
        const face = localFace(x - origin[0], z - origin[1], Math.atan2(zb - za, xb - xa));
        box(light, face, 0, 2.456, .555, 1.44, .138, .19);
        drum(bark, face, 0, -3.04, 2.698, 6.466, .114, .075, 7);
        drum(bark, face, 0, -3.04, 6.46, 6.61, .125, .286, 7);
        drum(light, face, 0, -3.04, 6.61, 6.864, .278, .298, 7);
        drum(bark, face, 0, -3.04, 6.864, 7.013, .35, .083, 7);
      }
    }

    // Cross-sections transition from the narrower northern trail to
    // the measured offset at the fork toward the pump house.
    function path(nodes: Plan, pavement: Members, halfWidths: number[], height: number) {
      for (let i = 1; i < nodes.length; i++) {
        const [xa, za] = nodes[i - 1], [xb, zb] = nodes[i];
        const h = (z: number) => pavement === track ? Math.min(height, .036 + (z - 9160.7) * .0031) : height;
        const a = (d: number, y = h(za)) => point(xa + d, y, za);
        const b = (d: number, y = h(zb)) => point(xb + d, y, zb);
        const wa = halfWidths[i - 1], wb = halfWidths[i], line = pavement === track ? .075 : .1;
        pavement.quad(a(-wa + line), b(-wb + line), b(wb - line), a(wa - line));
        kerb.quad(a(-wa), b(-wb), b(-wb + line), a(-wa + line));
        kerb.quad(a(wa - line), b(wb - line), b(wb), a(wa));
        pavement.quad(a(-wa, -.2), b(-wb, -.2), b(-wb), a(-wa));
        pavement.quad(a(wa), b(wb), b(wb, -.2), a(wa, -.2));
        if (pavement !== bark) continue;
        const dots = Math.round(Math.hypot(xb - xa, zb - za) / 1.12);
        for (let j = 0; j < dots; j++) {
          const t = (j + .5) / dots, x = xa + (xb - xa) * t, z = za + (zb - za) * t;
          const dot = (k: number) => point(x + .076 * Math.cos(k * Math.PI / 3), .069, z + .076 * Math.sin(k * Math.PI / 3));
          for (let k = 1; k <= 4; k++) kerb.triangle(dot(0), dot(k + 1), dot(k));
        }
      }
    }
    path(running, track, [1.5, 1.716, 1.84, 1.844, 1.844, 1.844, 1.844, 1.844, 1.92, 2.0265], .07);
    path(cycleway, bark, [2.55, 2.569, 2.499, 2.401, 2.374, 2.369, 2.3774], .047);
    // The station entrance and the two benches face the paved cross-path.
    const spur: Plan = [[-3092.36, 9216.4], [-3081, 9212.72], [-3061, 9205.06], [-3046.38, 9200.37]];
    for (let i = 1; i < spur.length; i++) {
      const [x, z] = spur[i - 1], [u, v] = spur[i];
      granite.quad(point(x, .023, z + 1.51), point(u, .023, v + 1.51),
        point(u, .023, v - 1.51), point(x, .023, z - 1.51));
    }
    granite.quad(point(-3061.01, .211, 9202.438), point(-3059.85, .025, 9203.34),
      point(-3057.84, .025, 9202.57), point(-3059.348, .211, 9201.361));
    for (const z of [9169.71, 9172.47]) {
      const seat = localFace(eastAt(running, z) + 2.47 - origin[0], z - origin[1], 1.426);
      for (const x of [-.758, .758]) {
        bark.chain([seat(x, -.26, .218), seat(x, .326, .138), seat(x, .326, -.209),
          seat(x, -.27, -.317)], .063);
        bark.chain([seat(x, .33, .163), seat(x, .564, .17), seat(x, .614, -.274), seat(x, .868, -.327)], .043);
      }
      for (let i = 0; i < 3; i++) {
        box(track, seat, 0, .384, .181 - i * .177, 1.94, .066, .155);
        box(track, seat, 0, .509 + i * .146, -.251 - i * .028, 1.94, .118, .049);
      }
    }
    for (const z of [9178, 9207, 9238, 9271]) {
      const x = eastAt(running, z) + 2.421;
      bark.chain([point(x, -.277, z), point(x, 3.762, z), point(x - .152, 4.13, z),
        point(x - .743, 4.294, z)], .082, 6);
      box(bark, point, x - .823, 4.284, z, .45, .128, .269);
      box(light, point, x - .839, 4.201, z, .32, .05, .2);
    }
    // A short transverse edging at the change of surfacing.
    kerb.quad(point(-3099.5, .044, 9160.7), point(-3099.5, .044, 9160.82),
      point(-3096.5, .044, 9160.82), point(-3096.5, .044, 9160.7));

    // The low planting on the upper bank comes in groups, leaving
    // gaps to see the grass below the first trees. Each patch follows
    // the grade into the turf instead of sitting on a horizontal plinth.
    for (const [start, count, depth] of [[9165, 6, 8.26], [9188, 9, 6.51], [9216, 6, 8.35],
      [9244, 8, 7.73], [9261, 9, 6.2], [9275, 4, 9.02]]) {
      for (let i = 0; i < count; i++) {
        const z = start + i * 1.636, dx = depth + .599 * Math.sin(z);
        const shrub = (x: number, h: number, dz: number) =>
          onBank(z + dz, dx + x, 2.72 - (dx + x - 3.8) * 2.9 / 7.7 + h);
        const tip = shrub(.037, .781 + .19 * Math.cos(z * 1.749), .31);
        const flank = (k: number, t: number) => {
          const a = k * Math.PI / 3, r = 1.37 + .302 * Math.sin(z + a);
          return shrub(.71 * t * r * Math.cos(a), t > .9 ? -.107 : .447, t * r * Math.sin(a));
        };
        for (let k = 0; k < 6; k++) {
          const a = flank(k, .77), b = flank(k + 1, .77);
          (k < 3 ? mid : low).quad(flank(k, 1), a, b, flank(k + 1, 1));
          (i % 4 ? mid : sun).triangle(tip, b, a);
        }
      }
    }

    // Keep each tree's irregular outline independent of edits to neighbouring
    // groups. The broad surfaces shade the lower branches at long range,
    // while the outer shoots use the same leaf atlas as the Pudong parks.
    // Use a shared normal on both sides of a change of foliage colour.
    // The key quantizes local positions to centimetres, enough to match
    // the handoff from double-precision coordinates to Float32 mesh data.
    const normals = new Map<number, Vec3>();
    const key = (x: number, y: number, z: number) =>
      Math.round(x * 100) * 1e9 + Math.round(z * 100) * 1e4 + Math.round(y * 100);
    function smooth(p: Vec3, centre: Vec3) {
      const x = p[0] - centre[0], y = p[1] - centre[1], z = p[2] - centre[2];
      const d = Math.hypot(x, y, z);
      normals.set(key(...p), [x / d, y / d, z / d]);
    }
    function specimen(x: number, z: number, size: number, radius: number, seed: number) {
      const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const h = size, r = radius, spin = random() * Math.PI * 2, n = 7;
      const cx = x + (random() - .5) * .27 * r, cz = z + (random() - .5) * .22 * r;
      const limb = (a: number, radial: number, y: number): Vec3 =>
        point(cx + Math.cos(a) * radial * r, h * y, cz + Math.sin(a) * radial * r);
      const fork = point(x + (cx - x) * .56, .317 * h, z + (cz - z) * .56);
      bark.strut(point(x, -.51, z), fork, h * .037, 5);
      const base = point(cx, .393 * h, cz), tip = limb(spin, .224, 1);
      const bottom: Vec3[] = [], upper: Vec3[] = [];
      const bright = random() > .69, deep = random() < .38;
      const centre = point(cx, h * .657, cz);
      smooth(base, centre);
      smooth(tip, centre);
      for (let i = 0; i < n; i++) {
        const a = spin + i * Math.PI * 2 / n, reach = .718 + random() * .371;
        bottom.push(limb(a, reach, .467 + .151 * random()));
        upper.push(limb(a + .167, reach * (.614 + .27 * random()), .72 + .219 * random()));
        smooth(bottom[i], centre);
        smooth(upper[i], centre);
        for (let tier = 0; tier <= (i % 3 === 0 ? 1 : 0); tier++) {
          const theta = a + tier * .391, c = Math.cos(theta), s = Math.sin(theta);
          const level = tier ? .732 : .502, reachOut = reach * (tier ? .736 : .925);
          const p = limb(theta, reachOut, level + random() * .113);
          const half = r * (.146 + random() * .088), dy = r * (.272 + .106 * random());
          const twig = (i: number, j: number): Vec3 => [
            p[0] - s * half * i + c * dy * j * .733, p[1] + dy * j, p[2] + c * half * i + s * dy * j * .733,
          ];
          leaf.quad(twig(-1, -1), twig(-1, 1), twig(1, 1), twig(1, -1), .002, .995, .445, .005);
        }
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        low.triangle(base, bottom[i], bottom[j]);
        const outside = deep || random() < .227 ? low : mid;
        outside.triangle(bottom[i], upper[i], bottom[j]);
        (bright && random() < .36 ? sun : outside).triangle(upper[i], upper[j], bottom[j]);
        (bright || (!deep && random() > .639) ? sun : mid).triangle(tip, upper[j], upper[i]);
      }
      // Lateral forks break the silhouette below the central leader.
      // Give each its own smaller volume, deep underside and leaf sprays.
      for (const side of [-1, 1]) {
        const a = spin + side * (1.43 + random() * .46);
        const [u, v, w] = limb(a, .608 + random() * .122, .478 + random() * .132);
        const d = r * (.473 + random() * .168);
        const root: Vec3 = [u, v - .163 * h, w], peak: Vec3 = [u, v + .204 * h, w];
        smooth(root, [u, v, w]);
        smooth(peak, [u, v, w]);
        bark.strut(fork, [u, v, w], h * .019, 3);
        const rim: Vec3[] = [];
        for (let j = 0; j < 5; j++) {
          const theta = a + j * 2 * Math.PI / 5;
          const distance = d * (.782 + random() * .342);
          rim.push([u + Math.cos(theta) * distance, v + (.062 - random() * .121) * h, w + Math.sin(theta) * distance]);
          smooth(rim[j], [u, v, w]);
        }
        for (let j = 0; j < 5; j++) {
          const p = rim[j], q = rim[(j + 1) % 5];
          low.triangle(root, p, q);
          (deep || j === 1 ? low : mid).triangle(peak, q, p);
          if (j !== 0 && j !== 4) continue;
          const spray = ([x, y, z]: Vec3, k: number): Vec3 =>
            [x + k * (x - u), y + k * d, z + k * (z - w)];
          leaf.quad(spray(p, -.463), spray(p, .371), spray(q, .371), spray(q, -.463), .002, .995, .445, .005);
        }
      }
      // Contact shade slopes down into the existing grass, below the
      // original footpath and both of the new running and riding surfaces.
      const ring: Vec3[] = [];
      for (let j = 0; j < 6; j++) {
        const t = spin + j * Math.PI / 3, d = r * (.713 + random() * .248);
        ring.push(point(x + d * Math.cos(t), -.112, z + d * Math.sin(t)));
      }
      for (let j = 0; j < 6; j++) low.triangle(point(x, -.04, z), ring[(j + 1) % 6], ring[j]);
    }
    for (const [row, ...stems] of groves) {
      for (const east of stems) {
        const seed = Math.abs(east * 1193 + row * 2279);
        const x = east + Math.sin(seed * .133) * 1.391;
        const z = row + Math.sin(seed * .0698) * 1.924;
        const setback = x - eastAt(bank, z);
        if (setback < 11.77 || x > eastAt(road, z) - 3.9) continue;
        if ([footpath, running, cycleway].some(path => Math.abs(x - eastAt(path, z)) < 3.22)) continue;
        const stationX = (x + 3070.85) * .839 - (z - 9188) * .544;
        const stationZ = (x + 3070.85) * .544 + (z - 9188) * .839;
        if (Math.abs(stationX) < 9.17 && stationZ > -12 && stationZ < 13.37) continue;
        if (x > -3095 && x < -3043 && Math.abs(z - 9216.4 + (x + 3092.36) * .353) < 3.44) continue;
        const main = 10.81 + Math.sin(.0058 * seed) * 2.42 + Math.cos(.391 * seed) * 1.86;
        const height = setback < 20 ? main * .781 : main;
        const clearance = Math.min(z - bank[0][1], bank[bank.length - 1][1] - z, eastAt(road, z) - x);
        const radius = Math.min(height * (.445 + .063 * Math.sin(.12 * seed)), clearance * .626);
        specimen(x, z, Math.min(height, radius * 2.85), radius, seed);
      }
    }
    for (const m of [granite, kerb, track, leaf, light]) m.flush();
    bark.flush(geometry => {
      // Trim the diagonal handrail ends flush to the two adjoining cuts.
      const p = geometry.attributes.position;
      const min = bank[0][1] - origin[1], max = bank[bank.length - 1][1] - origin[1];
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i);
        if (z < min || z > max) p.setZ(i, Math.max(min, Math.min(max, z)));
      }
      geometry.computeVertexNormals();
    });
    for (const m of [low, mid, sun]) m.flush(geometry => {
      const { position, normal } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const n = normals.get(key(position.getX(i), position.getY(i), position.getZ(i)));
        if (!n) continue;
        const x = n[0] + normal.getX(i) * .34, y = n[1] + normal.getY(i) * .34, z = n[2] + normal.getZ(i) * .34;
        const d = Math.hypot(x, y, z);
        normal.setXYZ(i, x / d, y / d, z / d);
      }
    });
    return group();
  },
};
