import { block, length, type Plan, type Point } from './space-shanghai-block';
import { box } from './space-shanghai-bund-cssc-kit';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Yaohua Road / Jiyang Road, north of the Jingyao housing compound.
// The plan leaves the filling station and vehicle apron between two
// separate green pockets, with a long shelter belt along Jiyang Road.
// https://m.thepaper.cn/newsDetail_forward_20726287
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg
// The crown centres and changes in row spacing follow World Imagery:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439050
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439052
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439053
const anchor: Point = [-2462, 9131];
const at = (x: number, y: number, z = 0): Vec3 => [x - anchor[0], y, z - anchor[1]];
const tau = Math.PI * 2;
const opposite: Plan = [
  [-2569.5,9097.3],[-2563.3,9094],[-2558,9090.1],[-2552.1,9085.3],[-2543.2,9086.8],[-2536.5,9084.5],
  [-2571,9106.7],[-2564.9,9102.6],[-2557.2,9098.8],[-2550.3,9095.5],[-2538.6,9091.1],[-2529.1,9084.2],
];
const garden: Plan = [
  [-2572,9176.7],[-2569,9169.8],[-2559,9166],[-2550.6,9174.2],[-2545.7,9169.6],[-2537.8,9176.7],
  [-2539.6,9157.1],[-2533,9164.7],[-2521.7,9171.6],[-2513.1,9166.5],[-2528.6,9145.6],
];
const grove: Plan = [
  [-2445.4,9106],[-2443.9,9097.3],[-2439.8,9088.8],[-2432.9,9088.6],[-2425.5,9083.5],
  [-2417.6,9086.3],[-2409.1,9086.5],[-2402,9089.1],[-2396.9,9087.1],[-2391.8,9091.7],
  [-2397.4,9099.1],[-2405.6,9097.3],[-2414,9096],[-2421.7,9093.2],[-2428.8,9095.5],
  [-2435.7,9100.1],[-2440,9106.2],[-2432.1,9105.4],[-2425.2,9103.4],[-2416.5,9101.9],
  [-2412,9105.4],[-2404,9106.7],[-2395.1,9105.4],[-2390,9108.5],[-2443.1,9111.8],
  [-2433.4,9111.8],[-2425.5,9110.3],[-2392.6,9114.9],[-2399.4,9111.6],[-2419.9,9112.3],
];
const inner: Plan = [
  [-2390.3,9085.3],[-2386.7,9093.4],[-2384.9,9101.1],[-2382.6,9110.3],[-2378.8,9119.2],
  [-2377.5,9124.9],[-2373.1,9134.1],[-2372.6,9140.2],[-2368.8,9146.6],[-2367.8,9154.8],
  [-2364,9163.7],[-2361.9,9170.1],[-2360.1,9177.8],[-2388.5,9123.8],[-2383.1,9133.3],
  [-2380,9142.2],[-2377,9150.9],[-2374.7,9160.9],[-2372.4,9166.8],[-2369.1,9173.4],[-2366.5,9178.5],
];
const outer: Plan = [
  [-2381.8,9084.2],[-2379.3,9091.7],[-2376.2,9099.3],[-2374.9,9106.7],[-2372.1,9113.9],
  [-2368.8,9121.8],[-2366.8,9129],[-2361.1,9144.3],[-2358.3,9152.5],[-2355.5,9159.4],[-2352.2,9166.8],
];

function distance([x,z]: Point, [a,b]: Point, [u,v]: Point) {
  const dx = u-a, dz = v-b;
  const t = Math.min(1, Math.max(0, ((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz || 1)));
  return Math.hypot(x-a-t*dx,z-b-t*dz);
}

export const bankAI05: ShanghaiSite = {
  key: 'bankAI05', ways: [],
  build(lots, material, _font, roads) {
    const { g, finish, group } = block('Jingyao north road gardens', anchor, lots, material);
    const m = {
      deep: new Members(g, bedding(finish('Dense camphor shade', 0x204936, .006, .963, .015))),
      middle: new Members(g, bedding(finish('River green', 0x49753e, .008, .935, .024))),
      high: new Members(g, bedding(finish('Young shoots', 0x809d4d, .008, .927, .024))),
      twigs: new Members(g, plantMaterial(finish('Branch tips', 0xcde4ac, .006, .95, .016))),
      bark: new Members(g, finish('Trunks and fork wood', 0x634e3d, .014, .91, .021)),
      bronze: new Members(g, finish('Lamp posts and rails', 0x363c39, .379, .56, .021)),
      curb: new Members(g, finish('Granite sockets', 0x938c7d, .064, .81, .038)),
      light: new Members(g, finish('Warm path lanterns', 0xffdc9f, .09, .46, 2.064)),
    };
    // The footway is a single long ring around this block. Keep whole
    // crossing segments even if neither endpoint is in this small plot.
    const street: [Point, Point, number][] = [];
    for (const { points, width } of roads) {
      for (let i = 1; i < points.length; i++) {
        const a = points[i-1], b = points[i];
        if (Math.max(a[0],b[0]) < -2596 || Math.min(a[0],b[0]) > -2329 ||
          Math.max(a[1],b[1]) < 9059 || Math.min(a[1],b[1]) > 9203) continue;
        street.push([a,b,width / 2 + .52]);
      }
    }
    const structures: Plan[] = [];
    for (const way of [862247013,862247014,862247030,862247031,862247032,1269024711,
      1269024712,1315336994,1315336995,1315337016]) {
      const shape = lots.get('way/' + way);
      if (shape) structures.push(shape.points);
    }
    function clearance(p: Point) {
      const [x,z] = p;
      let r = Math.min(x+2575, -2350-x, z-9080, 9182-z);
      for (const [a,b,margin] of street) r = Math.min(r,distance(p,a,b)-margin);
      for (const ring of structures) {
        let inLot = false;
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i+1)%ring.length];
          if ((a[1] > z) !== (b[1] > z) && x < a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1])) inLot = !inLot;
          r = Math.min(r,distance(p,a,b)-1.66);
        }
        if (inLot) return 0;
      }
      return r;
    }
    let state = 1315337023;
    const random = () => ((state = (Math.imul(state,1664525) + 1013904223) >>> 0) / 4294967296);
    const vary = () => random() * 2 - 1;
    const placed: Plan = [];
    // Smooth each tuft around its own centre. The small oblique top
    // ring and offset poles break the silhouette of the tree line.
    const lobes = new Map<Members, [Vec3, number, number, number][]>();
    function tuft(b: Members, x: number, y: number, z: number, r: number, h: number, n: number) {
      const phase = tau * random(), rings: [Vec3,Vec3][] = [];
      const top = at(x + r*.21*vary(),y+h,z + r*.19*vary());
      const foot = at(x,y-h,z);
      for (let i = 0; i < n; i++) {
        const t = phase + tau*(i+.08*vary())/n, s = .91 + .085*vary();
        const u = .698 + .112*vary();
        rings.push([
          at(x + r*s*Math.cos(t),y-h*(.3+.19*vary()),z + r*s*Math.sin(t)),
          at(x + r*u*Math.cos(t+.36),y+h*(.47+.13*vary()),z + r*u*Math.sin(t+.36)),
        ]);
      }
      for (let i = 0; i < n; i++) {
        const [a,b0] = rings[i], [d,c] = rings[(i+1)%n];
        b.triangle(foot,a,d);
        b.quad(a,b0,c,d);
        b.triangle(top,c,b0);
      }
      if (!lobes.has(b)) lobes.set(b,[]);
      lobes.get(b)!.push([at(x,y,z),r,h,n*12]);
    }
    function tree(p: Point, height: number, spread: number, small = false) {
      const [x,z] = p, r = Math.min(spread,clearance(p));
      if (r < 1.35 || placed.some(o => length(p,o) < 3.16)) return;
      placed.push(p);
      const h = Math.min(height, 3.92*r), angle = tau * random();
      const fork = at(x+r*.086*vary(),h*.348,z+r*.081*vary());
      m.bark.strut(at(x,-.218,z),fork,h*.033,4);
      const primary = random() < .29 ? m.high : m.middle;
      for (let i = 0; i < (small ? 1 : 2); i++) {
        const a = angle + i*2.81, eccentric = r*(i ? .41 : .119);
        const u = x + eccentric*Math.cos(a), v = z + eccentric*Math.sin(a);
        const cy = h*(i ? .605 : .74);
        m.bark.strut(fork,at(u,cy,v),h*(i ? .014 : .021),3);
        tuft(i ? m.deep : primary,u,cy,v,r*(i ? .587 : .872),h*(i ? .214 : .265),i ? 5 : 6);
      }
      for (let i = 0; i < (small ? 3 : 5); i++) {
        const a = angle + i*2.4, dx = Math.cos(a), dz = Math.sin(a);
        const y = h*(.655 + vary()*.092);
        const leaf = (side: number, end: number) =>
          at(x + r*((.55+.34*end)*dx-.269*side*dz),y + h*.17*end,z + r*((.55+.34*end)*dz+.269*side*dx));
        m.twigs.quad(leaf(-1,0),leaf(-1,1),leaf(1,1),leaf(1,0),.002,.995,.445,.005);
      }
      if (!small && placed.length % 3 !== 0) {
        const b = .38 + .22*random();
        tuft(placed.length % 5 ? m.deep : m.middle,x + r*.14*Math.cos(angle),b*.66,z + r*.14*Math.sin(angle),r*.64,b,5);
      }
    }
    for (const p of opposite) tree(p,10.38 + 2.38*vary(),5.2 + vary());
    for (const p of garden) tree(p,9.18 + 2.4*vary(),4.78 + .86*vary());
    for (const p of grove) tree(p,11.61 + 2.53*vary(),5.82 + 1.016*vary());
    for (const p of inner) tree(p,9.61 + 1.64*vary(),4.37 + .54*vary());
    for (const p of outer) tree(p,5.02 + .736*vary(),2.08 + .25*vary(),true);

    // The clipped row and low rail follow footway 1315337023. Stop west
    // of the forecourt drive and keep the outer side of the walk free.
    const verge = (x: number, offset: number): Point => [x,9101.5 - .67*(x+2486) + offset];
    for (let x = -2570; x < -2490; x += 7) tree(verge(x,7.45),8.44 + 1.39*vary(),4.24 + .36*vary());
    const rail = (x: number, y: number) => {
      const [u,v] = verge(x,4.71);
      return at(u,y,v);
    };
    for (const [a,b] of [[-2572,-2547],[-2541,-2527],[-2517,-2498]]) {
      const count = Math.ceil((b-a)/2.36);
      for (let j = 0; j <= count; j++) {
        const x = a + j*(b-a)/count;
        m.bronze.strut(rail(x,-.17),rail(x,1.035),.094);
      }
      for (const y of [.355,.978]) m.bronze.strut(rail(a,y),rail(b,y),.091);
    }
    function lamp(p: Point, h: number) {
      if (clearance(p) < .54 || placed.some(v => length(p,v) < 1.14)) return;
      const [x,z] = p;
      box(m.curb,at,x,.083,z,.426,.47,.426);
      m.bronze.strut(at(x,.27,z),at(x,h,z),.106);
      box(m.light,at,x,h+.19,z,.278,.411,.278);
      box(m.bronze,at,x,h+.441,z,.413,.097,.413);
    }
    for (let x = -2571; x < -2493; x += 13) lamp(verge(x,3.52),3.115);
    // Offset the light row into the planting on the inside of the
    // 196.5 m north-south footway segment, clear of the pedestrian line.
    for (let z = 9089; z < 9180; z += 14.9) {
      lamp([-2395.3 + (z-9058.7)*69.9/196.5 - 3.38, z],2.486);
    }
    for (const b of Object.values(m)) {
      const tufts = lobes.get(b);
      if (!tufts) { b.flush(); continue; }
      b.flush(geo => {
        const {position:p,normal:n} = geo.attributes;
        let k = 0;
        for (const [[x,y,z],r,h,count] of tufts) {
          for (let i = 0; i < count; i++,k++) {
            const dx = (p.getX(k)-x)/r + .195*n.getX(k), dy = (p.getY(k)-y)/h + .195*n.getY(k);
            const dz = (p.getZ(k)-z)/r + .195*n.getZ(k), len = Math.hypot(dx,dy,dz);
            n.setXYZ(k,dx/len,dy/len,dz/len);
          }
        }
      });
    }
    return group();
  },
};
