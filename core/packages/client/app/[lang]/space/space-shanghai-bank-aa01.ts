import { block, front, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua, landward of the old high-pile dock. Plan items 21–24 separate
// the jog, bicycle route and the grove in the Industrial Memory Square.
// https://www.iflaapr.com/sites/default/files/content-files/IFLA%20APR%202019%20LA%20Excellence/IFLA_APR_LA_ParksOpenSpace_EX_P2.pdf#page=7
// https://m.thepaper.cn/newsDetail_forward_8857739
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214333/439043
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214333/439044
// https://finance.sina.com.cn/roll/2025-11-03/doc-infwcqvf5443482.shtml
// OSM contributors, ODbL. Way 298135192, footway 1038601338,
// running track 730658599 and greenway 441860473. Q01 owns the dike.
const anchor: Point = [-3020, 9560];
const north = 9502.1, south = 9634.2;
const running: Plan = [
  [-3072.15,north], [-3060.87,9518.43], [-3045.64,9540.36], [-3036.46,9553.64],
  [-3032.44,9560.11], [-3029.05,9566.9], [-3010.15,9608.8], [-3005.66,9616.31],
  [-3004.125,9618.875], [-3003.925,9622.325],
];
const cycle: Plan = [
  [-3041.875,north], [-3039.9,9504.2], [-3006.4,9537.7], [-2988,9557.7],
  [-2975.8,9582.8], [-2966,9603.8], [-2961.425,9622.425], [-2960.925,9625.325],
];
const walkX = (z: number) => -3107.5 + 63.3 * (z - 9418.9) / 219;
const eastX = (z: number) => -2993 + 59.8 * (z - 9383.2) / 376.1;
const at = (x: number, y: number, z = 0): Vec3 => [x - anchor[0], y, z - anchor[1]];
const plan = ([x,z]: Point): Point => [x - anchor[0], z - anchor[1]];
const side = [-1,1] as const;
const tau = Math.PI * 2;

export const bankAA01: ShanghaiSite = {
  key: 'bankAA01', ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Yaohua Industrial Memory Square grove', anchor, lots, material);
    const m = {
      shadow: new Members(g, bedding(finish('Evergreen shade', 0x254d37, .005, .96, .012))),
      mid: new Members(g, bedding(finish('Park green', 0x497940, .005, .94, .017))),
      sun: new Members(g, bedding(finish('Sunlit new foliage', 0x819d48, .005, .93, .022))),
      tips: new Members(g, plantMaterial(finish('Leaf sprays', 0xdbefb3, .006, .89, .012))),
      wood: new Members(g, exteriorFinish(finish('Square and tree bark', 0x736251, .02, .88, .023), 'court')),
      dark: new Members(g, finish('Cycle lane and lamp standards', 0x383334, .10, .72, .016)),
      red: new Members(g, exteriorFinish(finish('Rubber running path', 0x974e43, .015, .88, .017), 'tarmac')),
      stone: new Members(g, exteriorFinish(finish('Granite inlay', 0xb1ada5, .035, .74, .025), 'terrace')),
      light: new Members(g, finish('Path lights', 0xffdfac, .09, .29, 2.13)),
    };
    let seed = 730658599;
    const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const jitter = () => 2 * rand() - 1;

    // Cut the north seam in the common map plane. At the other end the
    // final chord follows the first chord of Q02, including its cross-section.
    function strip(batch: Members, path: Plan, lo: number, hi: number, y: number, curb = false) {
      const edge = (i: number, d: number, h: number): Vec3 => {
        if (i === 0 && path[0][1] === north) {
          const scale = path === running ? 2.22 / 1.825 : Math.hypot(20.5,21.8) / 21.8;
          const width = path === running ? 1.825 : 2.36;
          const inset = path === running ? 1.66 : 2.18;
          const line = batch === m.stone;
          const depth = line ? Math.sign(d) * width * (Math.abs(d) > inset ? 1 : .956) : d;
          const level = path === running ? (line ? .084 : .07) : (line ? .059 : .047);
          return at(path[0][0] - depth * scale, h < 0 ? h : level, north);
        }
        const [x,z] = offsetPoint(path,i,d);
        return at(x,h,z);
      };
      for (let i = 1; i < path.length; i++) {
        const a = edge(i-1,hi,y), b = edge(i,hi,y), c = edge(i,lo,y), d = edge(i-1,lo,y);
        batch.quad(a,b,c,d);
        if (!curb) continue;
        batch.quad(a,edge(i-1,hi,-.16),edge(i,hi,-.16),b);
        batch.quad(d,c,edge(i,lo,-.16),edge(i-1,lo,-.16));
      }
    }
    strip(m.red, running, -1.825, 1.825, .07, true);
    // Keep the cycleway on its existing line. Its dark wearing course
    // bridges the map's 2 m grey centre and the shoulders on either side.
    strip(m.dark, cycle, -2.36, 2.36, .053, true);
    for (const s of side) {
      strip(m.stone, running, s * 1.66 - .0405, s * 1.66 + .0405, .082);
      strip(m.stone, cycle, s * 2.18 - .0465, s * 2.18 + .0465, .064);
    }
    for (let i = 1; i < cycle.length; i++) {
      const a = cycle[i-1], b = cycle[i], n = Math.ceil(length(a,b) / 1.114);
      for (let j = 0; j < n; j++) {
        const t = (j+.5)/n, x = a[0] + (b[0] - a[0])*t, z = a[1] + (b[1] - a[1])*t;
        m.stone.quad(at(x-.078,.069,z),at(x,.069,z+.078),at(x+.078,.069,z),at(x,.069,z-.078));
      }
    }

    // The aerial shows a field of small trees in a dark plaza, interrupted
    // by a sinuous pale band. The band forks at the northern corner.
    const court: Plan = [
      [-3073.5,9532.24], [-3058.41,9544.13], [-3041.76,9552.85],
      [-3035.18,9564.61], [-3032.8,9588.4], [-3028.3,9599.66],
      [-3038.53,9612.29], [-3049.45,9615.58],
    ];
    g.extrude({ points: court.map(plan) }, -.25, .281, m.wood.material);
    const inlay: Plan = [
      [-3055.4,9550.3],[-3054.68,9560.04],[-3052.71,9569.38],[-3049.52,9577.52],
      [-3044.4,9588.13],[-3042.2,9595.62],[-3042.96,9602.48],[-3044.41,9609.99],
    ];
    strip(m.stone, inlay, -1.65, 1.65, .05);
    strip(m.stone, [[-3052.6,9569.42],[-3049.2,9565.92],[-3042.62,9562.31]], -1.05,1.05,.055);
    const courtTrees: Plan = [
      [-3064.36,9547.8], [-3057.03,9546.92], [-3061.41,9558.38], [-3049.51,9555.38],
      [-3058.72,9568.33], [-3041.97,9558.7], [-3041.61,9570.39], [-3055.58,9578.6],
      [-3038.47,9581.07], [-3052.49,9589.61], [-3035.91,9591.58], [-3049.37,9600.08],
      [-3035.84,9600.72], [-3047.29,9608.25],
    ];
    // Slatted seats leave a gap for the recessed lamp below the front lip.
    for (const [x,z] of [[-3059.01,9552.33],[-3041.2,9575.82],[-3051.64,9595.39],[-3037.84,9596.2]]) {
      const frame = front(plan([x + .58,z + 1.96]),plan([x - .58,z - 1.96]));
      for (const s of side) box(m.dark, frame, s * .86, .25, 0, .13, .44, .67);
      for (let j = 0; j < 4; j++) box(m.wood, frame, 0, .49, (j - 1.5) * .18, 2.39, .089, .154);
      box(m.light, frame, 0, .399, .269, 1.43, .065, .066);
    }
    for (const [x,z] of [[-3063.44,9510.2],[-3049.88,9530.46],[-3035.52,9549.25],
      [-3022.73,9572.41],[-3019.67,9595.48],[-3001.34,9617.45],[-2993.39,9546.48],[-2968.1,9589.25]]) {
      drum(m.dark, at, x, z, -.16, .25, .19, .14, 6);
      drum(m.dark, at, x, z, .23, 4.93, .107, .078, 6);
      drum(m.light, at, x, z, 4.93, 5.23, .24, .288, 7);
      drum(m.dark, at, x, z, 5.23, 5.37, .329, .088, 7);
    }

    // Smooth each irregular lobe separately. One material can carry both
    // the tuft of the front tree and a shadowed part of the one behind it.
    type Tuft = { x: number; y: number; z: number; radius: number; height: number; count: number };
    const lobes = new Map<Members,Tuft[]>([[m.shadow,[]],[m.mid,[]],[m.sun,[]]]);
    const crowns: Tuft[] = [];
    const shade = new Members(g, m.shadow.material);
    function tuft(batch: Members, x: number, y: number, z: number, r: number, h: number, n: number) {
      const angle = rand() * tau, start = at(x + jitter() * .12*r,y - h,z + jitter() * .16*r);
      const tip = at(x + jitter() * .31*r,y + h,z + jitter() * .31*r);
      const lower: Vec3[] = [], upper: Vec3[] = [];
      for (let i = 0; i < n; i++) {
        const a = angle + (i + jitter() * .09) * tau / n;
        const dx = Math.cos(a) * r, dz = Math.sin(a) * r;
        const u = .83 + jitter() * .16, v = .73 + jitter() * .21;
        lower.push(at(x + dx*u, y - h * (.29 + jitter() * .24), z + dz*u));
        upper.push(at(x + dx*v - dz*.29, y + h * (.43 + jitter() * .26), z + dz*v + dx*.29));
      }
      for (let i = 0; i < n; i++) {
        const j = (i+1)%n;
        batch.triangle(start,lower[i],lower[j]);
        batch.quad(lower[i],upper[i],upper[j],lower[j]);
        batch.triangle(tip,upper[j],upper[i]);
      }
      const bounds = { x:x-anchor[0], y, z:z-anchor[1], radius:r, height:h, count:n * 12 };
      lobes.get(batch)!.push(bounds);
      return bounds;
    }
    // Ground contact is a scalloped pool of low planting. Broad crowns
    // split at the first fork; the understory is darker and less regular.
    function foliage(x: number, z: number, h: number, r: number, type: 'court'|'edge'|'deep'|'column') {
      const plaza = type === 'court', column = type === 'column', full = type !== 'deep';
      const root = plaza ? .037 : -.089;
      const drift = jitter() * .071 * h, skew = jitter() * .05 * h, phase = rand() * tau;
      const fork = at(x + drift*.48, .33*h, z + skew*.48);
      m.wood.strut(at(x,-.2,z),fork,.038*h,full ? 5 : 4);
      const primary = column ? m.shadow : (plaza ? (z % 5 < 3 ? m.sun : m.mid) : rand() < .27 ? m.sun : m.mid);
      const secondary = primary === m.sun ? m.mid : m.shadow;
      const limit = full ? 3 : 2;
      for (let j = 0; j < limit; j++) {
        const a = phase + 2.19 * j;
        const w = j === 0 ? .09 : column ? .29 : .585;
        const u = x + drift + Math.cos(a) * r * w, v = z + skew + Math.sin(a) * r * w;
        const level = column ? .705 - j*.121 : .745 - j*.073 + .042 * Math.sin(phase * 3 + j);
        const radius = r * (j === 0 ? .842 : .61 + rand() * .17);
        const height = h * (column ? .293 : .224 + rand() * .052);
        if (full || j === 0) m.wood.strut(fork,at(u,h*level,v),h*(j === 0 ? .024 : .016),full ? 4 : 3);
        const lobe = tuft(j === 0 ? primary : j === 1 ? secondary : m.mid,u,h*level,v,radius,height,full ? 6 : 5);
        if (!plaza && j === 0) crowns.push(lobe);
      }
      // The city's existing alpha-tested branch texture covers the rim.
      for (let i = 0; i < (full ? 11 : 5); i++) {
        const a = phase + 2.4*i, dx = Math.cos(a), dz = Math.sin(a);
        const t = rand(), d = (.86 - t*.33)*r, u = x + drift + dx*d, v = z + skew + dz*d;
        const y = h * (.59 + .28*t), dy = h * (.13 + .087*rand()), w = r * (.247 + rand()*.11);
        const leaf = (s: number, top: number) =>
          at(u - dz*s*w + dx*top*r*.31, y + top*dy, v + dx*s*w + dz*top*r*.31);
        m.tips.quad(leaf(-1,-1),leaf(-1,1),leaf(1,1),leaf(1,-1), .002,.995,.445,.005);
      }
      if (plaza) {
        box(m.dark, at, x, root, z, 1.73,.032,1.73);
        for (let j = 0; j < 3; j++) {
          const a = phase + j*tau/3;
          m.wood.strut(at(x + .73*Math.cos(a),root,z + .73*Math.sin(a)),at(x+drift*.39,h*.27,z+skew*.39),.067);
        }
      } else {
        const n = full ? 7 : 6;
        const rootAt = (i: number) => {
          const t = phase + i*tau/n, d = r * (.638 + .107*Math.sin(3*t));
          return at(x + d*Math.cos(t), root, z + d*Math.sin(t));
        };
        for (let i = 0; i < n; i++) shade.triangle(at(x,root+.032,z),rootAt(i+1),rootAt(i));
      }
    }

    for (const [x,z] of courtTrees) foliage(x,z,6.32 + 2.15*rand(),2.27 + .97*rand(),'court');
    const lineDistance = (x: number, z: number, path: Plan) => {
      let d = Infinity;
      for (let i = 1; i < path.length; i++) {
        const [u,v] = path[i-1], dx = path[i][0] - u, dz = path[i][1] - v;
        const t = Math.min(1, Math.max(0, ((x-u)*dx + (z-v)*dz) / (dx*dx + dz*dz)));
        d = Math.min(d,Math.hypot(u + dx*t - x, v + dz*t - z));
      }
      return d;
    };
    // Continue the clearances beyond the seam to keep planting off the
    // two paths in the short overlap with Q02. Along the plaza the trees
    // west of the paved edge are exclusively the surveyed rows above.
    const jogging = [...running, [-2999.925,9691.325] as Point];
    const riding = [...cycle, [-2955.925,9654.325] as Point];
    const courtGap = (x: number, z: number) => {
      const i = court.findIndex(p => p[1] > z);
      if (i > 0) {
        const [a,b] = court[i-1], [c,d] = court[i];
        if (x <= a + (c-a)*(z-b)/(d-b)) return 0;
      }
      return lineDistance(x,z,court);
    };
    const trees: Plan = [];
    // Keep open the grass pocket opposite the cabin. The two dense belts
    // in the overhead image meet above the north half of the greenway.
    for (let row = 0; row < 16; row++) {
      const axis = north + 5.8 + row * 8.03;
      for (let col = 0; col < 13; col++) {
        const z = axis + jitter()*2.18, x = walkX(z) + 5.25 + col * 8.31 + jitter()*2.24;
        if (z < north+4.1 || z > south-4 || x < walkX(z)+3.8 || x > eastX(z)-4.15) continue;
        if (courtGap(x,z) < 2.15) continue;
        if (Math.hypot((x+2981)/16.5,(z-9614)/13) < 1) continue;
        if (lineDistance(x,z,jogging) < 3.97 || lineDistance(x,z,riding) < 4.12) continue;
        if (trees.some(p => length([x,z],p) < 5.62)) continue;
        trees.push([x,z]);
        const frontRow = x < walkX(z)+23, tall = x > eastX(z)-19 && rand() < .46;
        const h = tall ? 12.2 + 3.61*rand() : 8.54 + 4.86*rand() + 1.85*Math.cos(row*.83+col*.33);
        const r = Math.min(tall ? 4.47 : 7.15, h * (.488+rand()*.138), (z - north)*.66,
          (south - z)*.66, (x - walkX(z)-1.23)*.63, (eastX(z) - x)*.64);
        foliage(x,z,h,r,tall?'column':frontRow?'edge':'deep');
      }
    }
    // Forest floor: break up the line of trunks with groups of understory
    // plants. Leave broad gaps towards the square and the cabin's lawn.
    for (const [i,[x,z]] of trees.entries()) {
      const runGap = lineDistance(x,z,jogging);
      const rideGap = lineDistance(x,z,riding);
      const room = Math.min(runGap - 2.12, rideGap - 2.65, x - walkX(z) - 1.2,
        eastX(z) - x, z - north, south - z, courtGap(x,z) - .25);
      if (room < 2.17 || i % 4 === 2) continue;
      const a = rand() * tau;
      const r = Math.min(2.36 + 1.38*rand(),room * .64), h = .44 + rand()*.78;
      const u = x + .39*r*Math.cos(a), v = z + .39*r*Math.sin(a);
      tuft(i % 5 === 0 ? m.mid : m.shadow,u,h*.77,v,r,h,5);
      if (i % 3 === 0) {
        tuft(i % 2 ? m.sun : m.mid,x - r*.76*Math.cos(a),h*.48,z - r*.76*Math.sin(a),r*.68,h*.72,5);
      }
      // Small crossed fronds break the edge of each bed in the shared atlas.
      for (let j = 0; j < 3; j++) {
        const t = a + j*2.09, dx = Math.cos(t), dz = Math.sin(t);
        const a0 = u + r*.73*dx, b0 = v + r*.73*dz;
        const shoot = (s: number, f: number) => at(a0 + f*.48*dx - s*.34*dz,
          h*(.34 + .97*f), b0 + f*.48*dz + s*.34*dx);
        m.tips.quad(shoot(-1,0),shoot(-1,1),shoot(1,1),shoot(1,0),.002,.995,.445,.005);
      }
    }
    // Upper twigs of the broadest crowns grow past the central leader.
    // They face the river and form a broken silhouette from the west bank.
    for (const [i,[x,z]] of trees.entries()) {
      if (i%2 || x > eastX(z)-18 || x < walkX(z)+9 || z < north+6 || z > south-6) continue;
      const spread = Math.min(3.72, lineDistance(x,z,running)*.44, lineDistance(x,z,cycle)*.44);
      const centre = crowns[i];
      if (centre.radius <= 3.18 || centre.y <= 5.2) continue;
      tuft(i % 6 ? m.mid : m.sun, centre.x + anchor[0] - centre.radius*.69,
        centre.y - .06*centre.height, centre.z + anchor[1] + jitter()*.43*centre.radius,
        spread, centre.height*.83, 5);
    }
    for (const b of Object.values(m)) {
      const shapes = lobes.get(b);
      if (!shapes) { b.flush(); continue; }
      b.flush(geo => {
        const p = geo.attributes.position, n = geo.attributes.normal;
        let k = 0;
        for (const c of shapes) {
          for (let i = 0; i < c.count; i++, k++) {
            const x = (p.getX(k) - c.x) / c.radius + n.getX(k) * .26;
            const y = (p.getY(k) - c.y) / c.height + n.getY(k) * .26;
            const z = (p.getZ(k) - c.z) / c.radius + n.getZ(k) * .26;
            const len = Math.hypot(x,y,z);
            n.setXYZ(k,x/len,y/len,z/len);
          }
        }
      });
    }
    shade.flush();
    return group();
  },
};
