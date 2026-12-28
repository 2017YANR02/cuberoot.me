import { block, localFace, type Plan, type Point } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Jingyao, 11-3. Two greens on the north of the serpentine walk,
// small trees at the paired pavilions, and a planted verge at the west gate.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// https://www.shzjy.com/Project/Info/10198
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214328/439051
// Canopy radii are clipped to the OSM building and path clearances before
// placement, including ways 1315337000–07, 1315337012–15 and 1315337019.
// The pavilion's own western trees are already in bankX10.
const origin: Point = [-2580, 9170];
const beds: Plan[] = [
  [[18,44],[21,43],[52,42],[57,46],[54,50],[19,51],[15,49]],
  [[52,34],[54,20],[65,17],[65,28],[61,33]],
  [[6,72],[6.8,73],[20,106],[17,111],[13,107],[6,87]],
  [[61,46],[65,43],[66,65],[62,71],[61,61]],
  [[72,42],[78,42],[76,51],[74,57],[72,54]],
  [[85,31],[93,28],[137,28],[141,31.2],[136,32.8],[130,34],[119,36],[116,38],[110,39],[100,36],[87,35]],
  [[141,19],[142,19],[147,26],[143,26]],
  [[157,27],[163,25],[196,25.8],[198,26.5],[166,27.5],[161,36],[159,35]],
  [[120,46],[124,42],[136,41],[145,40],[150,40],[156,42],[151,47],[147,50],[123,51]],
  [[110,53],[113,55],[116,65],[116,80],[122,82],[123,90],[117,91],[109,94]],
  [[126,82],[149,82],[156,81],[157,89],[151,94],[144,91],[137,94],[129,96],[126,92]],
  [[166.6,55],[168,53],[169,55],[177,56],[190,56],[197,63],[200,71],[195,77],[196,86],[188,90],[176,90],[178.7,84],[179,75],[178,69],[172,66],[171,62]],
  [[211,55],[212,54],[216,64],[203,65],[200,59],[208,57]],
  [[217,76],[220,76],[224,89],[218,90]],
  [[113,100],[125,104],[136,103],[144,99],[151,102],[159,101],[164,97],[166,98],[152,107],[115,107]],
  [[112,114],[116,114],[115,138],[111,138]],
  [[80,115],[88,114],[99,114],[102,126],[97,127],[91,121],[83,120]],
  [[18,122],[22,120],[30,138],[24,138],[21,131]],
];
const trees: [x: number, z: number, radius: number][] = [
  [19,47,3.2], [25,46,3.1], [31,46,2.9], [37.5,46,2.9], [45,46,3],
  [52,46,3.2], [56,27,3.4], [61,21,3.6], [56,32,3.3], [34,30,3.5],
  [41,25,3.4], [47,20,3.2], [8,78,1.9], [9,84.7,2.9], [11,91.2,3],
  [13.9,98,3.1], [16,104,3.3], [18.8,109.6,3], [20,123,1.8], [22.6,128,2.5],
  [26,135,3.4], [63,48,3.3], [63.8,56,3.1], [63.5,63.4,2.9], [75,46,1.5],
  [75.3,51.2,1.6], [71,65,1.8], [71,83,1.5], [71.1,91,1.6], [71.5,99,2],
  [90,32,3.5], [96,32,3.4], [102,32,3.1], [109,34,3], [114,32,2.9],
  [121,32.5,3], [128,31,3.1], [136,32,1.7], [142.1,22.8,1.8], [145,28,3.6],
  [162.3,32.6,3.2], [160,28.8,3.5], [172,26.3,1.3], [181,26.4,1.2], [191,24.5,2.7],
  [197,24,2.9], [112,51.5,3], [122,47,3.2], [127,45,3.4], [134,46,3.6],
  [141,43.5,3.6], [146,45.1,3.5], [151.3,41.2,3.1], [112.7,58,3.1], [112.2,65,3],
  [112.8,73,2.9], [112.5,81.7,3], [116,88.8,3.1], [130,86,3.3], [136,90,3.5],
  [142,85,3.6], [152,87,3.6], [166.8,56.3,1.7], [171,59,3.2], [181.6,59.7,3],
  [188,62,2.9], [194,67,2.9], [178.5,65.5,3], [182,73,3.2], [190,77,3.4],
  [181,81,3.6], [187,85,3.6], [193,84,3.5], [210.8,61.1,3.3], [220,79,1.8],
  [222,86,2.2], [119,104,2.9], [131,106,2.3], [152,104,3.1], [113,119,3.3],
  [113,127,3.5], [114,134,3.4], [86,117,3.6], [93,117,3.4], [98,121,3.2],
];
const lanterns: Plan = [
  [16,52], [57,42], [66,69], [77.1,77.6], [63,106], [108,42],
  [136,33], [156,31], [148,50], [109.2,70], [118,91], [137,103],
  [152,106.8], [171,64], [181,91], [193,96.8], [218,96.5], [103,119],
  [109.5,133], [12,88], [19,108],
];

export const bankAI04: ShanghaiSite = {
  key: 'bankAI04', ways: [],
  build(lots, material) {
    const {g, finish, group} = block('Jingyao courtyard gardens', origin, lots, material);
    const lawn = new Members(g, bedding(finish('Low planting', 0x698044, .004, .89, .019)));
    const shade = new Members(g, bedding(finish('Camphor shade', 0x234636, .008, .92, .009)));
    const green = new Members(g, bedding(finish('Broadleaf canopy', 0x4b753d, .007, .91, .017)));
    const lime = new Members(g, bedding(finish('Golden tips', 0x92a851, .005, .92, .026)));
    const leaves = new Members(g, plantMaterial(finish('Leaf sprays', 0xcee3a7, .005, .91, .015)));
    const wood = new Members(g, finish('Trunks and timber', 0x72533e, .026, .84, .021));
    const stone = new Members(g, exteriorFinish(finish('Garden stone', 0xb7b2a0, .024, .71, .037), 'terrace'));
    const frame = new Members(g, finish('Graphite lanterns', 0x30383a, .38, .43, .028));
    const light = new Members(g, finish('Path diffusers', 0xffdc9d, .06, .36, 2.13));
    const site = localFace(0, 0, 0), tau = 2 * Math.PI;
    let seed = 1315337013;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

    for (const points of beds) {
      g.extrude({ points }, -.34, .428, lawn.material);
    }

    // Two offset rings, asymmetric tips and a low shadow lobe give the
    // crowns depth when seen through the gaps between the apartment slabs.
    const under = new Members(g, shade.material);
    const crowns = new Map<Members, [number, number, number, number, number, number][]>();
    function tuft(m: Members, x: number, y: number, z: number, radius: number, h: number, n: number) {
      const shapes = crowns.get(m) ?? [];
      shapes.push([x, y, z, radius, h, 12 * n]);
      crowns.set(m, shapes);
      const low: Vec3[] = [], high: Vec3[] = [];
      const phase = tau * rand();
      const base: Vec3 = [x, y - h, z];
      const top: Vec3 = [x + (rand() - .5) * .53 * radius, y + h, z + (rand() - .5) * .42 * radius];
      for (let i = 0; i < n; i++) {
        const a = phase + (i + rand() * .13) * tau / n, b = a + .39;
        const r = radius * (.79 + .2 * rand()), s = radius * (.63 + .3 * rand());
        low.push([x + r * Math.cos(a), y - (.19 + .26 * rand()) * h, z + r * Math.sin(a)]);
        high.push([x + s * Math.cos(b), y + (.28 + .27 * rand()) * h, z + s * Math.sin(b)]);
      }
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        m.triangle(base, low[i], low[j]);
        m.quad(low[i], high[i], high[j], low[j]);
        m.triangle(top, high[j], high[i]);
      }
    }

    for (const [i,[x,z,r]] of trees.entries()) {
      const angle = rand() * tau, h = 2.43 + r * (1.48 + .49 * rand());
      const dx = Math.cos(angle), dz = Math.sin(angle), broad = r > 2.48;
      const fork: Vec3 = [x + dx * .09 * r, .38 * h, z + dz * .09 * r];
      wood.strut([x,-.26,z], fork, .032 * h, 4);
      const main = i % 7 === 1 ? lime : i % 5 === 0 ? shade : green;
      const count = broad && i % 3 !== 0 ? 3 : 2;
      for (let k = 0; k < count; k++) {
        const t = angle + k * 2.32;
        const d = (k === 0 ? .09 : .41) * r;
        const u = x + Math.cos(t) * d, v = z + Math.sin(t) * d;
        const y = h * (k === 0 ? .737 : .546 + rand() * .13);
        wood.strut(fork, [u,y,v], k === 0 ? h * .023 : h * .016, 3);
        const batch = k === 0 ? main : k === 1 ? shade : green;
        tuft(batch, u, y, v, r * (k ? .563 : .843), (k ? .181 : .278) * h, k ? 4 : 6);
      }
      // A scalloped skirt of low foliage sits partly below the turf.
      const centre: Vec3 = [x, .35 + rand() * .41, z];
      const skirt = (t: number): Vec3 => {
        const a = angle + t * tau / 7, d = r * (.72 + .11 * Math.sin(3 * a));
        return [x + d * Math.cos(a), -.13, z + d * Math.sin(a)];
      };
      for (let j = 0; j < 7; j++) under.triangle(centre, skirt(j + 1), skirt(j));
      for (let j = 0; j < 4; j++) {
        const t = angle + j * 2.4, c = Math.cos(t), s = Math.sin(t);
        const y = (.59 + rand() * .22) * h;
        const spray = (a: number, b: number): Vec3 =>
          [x + r * ((.67 + .18 * b) * c - .295 * a * s), y + h * b * .158,
            z + r * ((.67 + .18 * b) * s + .295 * a * c)];
        leaves.quad(spray(-1,-1), spray(-1,1), spray(1,1), spray(1,-1), .002,.995,.445,.005);
      }
    }

    // Low path lights with a visible diffuser below the cap. Taller poles
    // are limited to the broad north and east lawns.
    for (const [i,[x,z]] of lanterns.entries()) {
      const high = i === 6 || i === 10 || i === 14;
      const h = high ? 3.78 : .74;
      drum(frame, site, x, z, -.24, h, high ? .098 : .144, high ? .076 : .119, 5, false, false);
      drum(light, site, x, z, h, h + .25, high ? .23 : .115, high ? .27 : .115, 6, true, false);
      drum(frame, site, x, z, h + .25, h + .34, high ? .306 : .154, high ? .22 : .128, 6);
    }
    for (const [x,z,a] of [[128,94,.16],[190,90.8,-.02],[101.3,35.6,.035]]) {
      const f = localFace(x,z,a);
      for (const u of [-.84,.84]) box(stone,f,u,.14,0,.26,.59,.65);
      for (const v of [-.22,0,.22]) box(wood,f,0,.47,v,2.46,.104,.195);
      box(light,f,0,.381,.23,1.4,.046,.069);
    }
    for (const [x,z] of [[122,105],[124,105.8],[143,104],[145,104.5],[147,104],[149,103.6],[136,86],[137,87],[149,88]]) {
      tuft(x % 2 ? green : lime, x, .36, z, 1.32, .66, 4);
    }
    // Blend each lobe's ellipsoid normal with its facets, keeping the
    // trunk, understory and leaf cards independent of the canopy normals.
    for (const [m, shapes] of crowns) m.flush(geometry => {
      const {position, normal} = geometry.attributes;
      let k = 0;
      for (const [x,y,z,r,h,count] of shapes) {
        for (let i = 0; i < count; i++, k++) {
          const a = (position.getX(k) - x) / r + .2 * normal.getX(k);
          const b = (position.getY(k) - y) / h + .2 * normal.getY(k);
          const c = (position.getZ(k) - z) / r + .2 * normal.getZ(k);
          const length = Math.hypot(a,b,c);
          normal.setXYZ(k, a / length, b / length, c / length);
        }
      }
    });
    for (const m of [lawn, under, leaves, wood, stone, frame, light]) m.flush();
    return group();
  },
};
