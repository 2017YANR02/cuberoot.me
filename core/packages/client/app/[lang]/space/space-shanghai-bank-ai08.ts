import { between, block, front, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import { box, drum } from './space-shanghai-bund-cssc-kit';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jiming Road between Youcheng Road and the two Yaohua carriageways.
// The open site west of Jiming is grass and exposed fill with a single
// pale access apron. Trees are concentrated on the residential side.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439048
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439049
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214326/439050
// https://www.shzjy.com/Project/Info/10198
// https://www.shanghai.gov.cn/gwk/search/content/37a7720948944fd0a14568dffd1a80c0
// Tree heights, fence posts, lamps and the paths under the canopy are estimates.
const anchor: Point = [-2662, 9115];
const at = (x: number, y: number, z = 0): Vec3 => [x - anchor[0], y, z - anchor[1]];
const local = ([x, z]: Point): Point => [x - anchor[0], z - anchor[1]];
const tau = 2 * Math.PI;
const field: Plan = [
  [-2784.5,9116.4], [-2684.3,9081.1], [-2676.9,9079.8], [-2670.5,9083.3],
  [-2667.2,9089.4], [-2651.8,9132.1], [-2652.1,9140.8], [-2656.7,9146.9],
  [-2701.1,9174.3], [-2784.5,9174.3],
];
const buffer: Plan = [
  [-2614.2,9120.6], [-2602.1,9114.1], [-2575.5,9097.6], [-2575.5,9115.9],
  [-2604.3,9134.2], [-2610.8,9136.8], [-2614.8,9133.4],
];

export const bankAI08: ShanghaiSite = {
  key: 'bankAI08', ways: [], requires: [862247014, 862247011, 862247013],
  build(lots, material, _font, roads) {
    const { g, finish, group } = block('Yaohua II Jiming corner', anchor, lots, material);
    const m = {
      pine: new Members(g, bedding(finish('Deep laurel', 0x214c37, .01, .92, .014))),
      green: new Members(g, bedding(finish('Camphor', 0x517842, .01, .88, .022))),
      gold: new Members(g, bedding(finish('New leaves', 0x91a656, .01, .87, .021))),
      sprays: new Members(g, plantMaterial(finish('Outer sprays', 0xcadfb5, .01, .93, .019))),
      grass: new Members(g, bedding(finish('Dry meadow', 0x858356, .006, .98, .019))),
      bark: new Members(g, finish('Cambium and fill', 0x766553, .023, .87, .028)),
      stone: new Members(g, exteriorFinish(finish('Grey entrance aprons', 0xa59e8f, .057, .76, .039), 'court')),
      steel: new Members(g, finish('Green metalwork', 0x383f3a, .37, .6, .019)),
      glow: new Members(g, finish('Under canopy lamps', 0xffdb9f, .05, .31, 2.04)),
    };
    let seed = 169120743;
    const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const jitter = () => random() * 2 - 1;

    // All offsets are checked against the road axes in the runtime map.
    // Include both divided carriageways, the station footpath and X01's
    // separate two-storey arcade, which has no standalone OSM polygon.
    const segments: [Point, Point, number][] = [];
    for (const road of roads) {
      for (let i = 1; i < road.points.length; i++) {
        const a = road.points[i - 1], b = road.points[i];
        if (Math.min(a[0], b[0]) > -2554 || Math.max(a[0], b[0]) < -2806 ||
          Math.min(a[1], b[1]) > 9196 || Math.max(a[1], b[1]) < 9029) continue;
        const pavement = road.kind === 'footway' ? .86 : road.kind === 'secondary' ? 3.6 : 3.2;
        segments.push([a, b, road.width / 2 + pavement]);
      }
    }
    const tower = lots.get('way/862247014')!.points;
    const adjacent = lots.get('way/862247011')!.points;
    const gallery = front(tower[2], adjacent[0]), span = length(tower[2], adjacent[0]) / 2;
    const arcade: Plan = [
      planPoint(gallery, -span), planPoint(gallery, span),
      planPoint(gallery, span, 13.3), planPoint(gallery, -span, 13.3),
    ];
    const occupied = [tower, adjacent, arcade, lots.get('way/862247013')!.points];
    for (const plan of occupied) {
      for (let i = 0; i < plan.length; i++) segments.push([plan[i], plan[(i + 1) % plan.length], 1.07]);
    }
    function room(x: number, z: number) {
      let radius = Math.min(x + 2785, -2575 - x, z - 9050, 9175 - z);
      for (const plan of occupied) {
        let inside = false;
        for (let i = 0; i < plan.length; i++) {
          const [a,b] = plan[i], [c,d] = plan[(i + 1) % plan.length];
          if ((z > b) !== (z > d) && x < a + (c - a) * (z - b) / (d - b)) inside = !inside;
        }
        if (inside) return 0;
      }
      for (const [[a,b],[c,d],pad] of segments) {
        const u = c - a, v = d - b;
        const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u*u + v*v || 1)));
        radius = Math.min(radius, Math.hypot(x - a - u*t, z - b - v*t) - pad);
      }
      return radius;
    }
    function plot(mat: Members, points: Plan, top: number) {
      g.extrude({ points: points.map(local) }, -.195, .195 + top, mat.material);
    }
    plot(m.grass, field, .039);
    plot(m.pine, buffer, .106);
    plot(m.green, [[-2618.3,9052.2],[-2590.6,9052.5],[-2576.5,9054.1],
      [-2577.9,9061.2],[-2593.2,9060.7],[-2617.8,9060.1]], .084);
    plot(m.pine, [[-2687.9,9174.2],[-2683.5,9168.4],[-2652.3,9149.7],
      [-2646.2,9151.9],[-2648.2,9158.6],[-2673.2,9174.2]], .092);
    // The shop apron follows the X01 arcade beyond the tree pits. Keep
    // its raised edge inside the parcel, clear of the public footpath.
    plot(m.stone, [[-2645.9,9052.6],[-2643.6,9051.8],[-2625.2,9099.1],[-2627.5,9100]], .081);
    plot(m.stone, [[-2712.8,9129.3],[-2707.5,9123.8],[-2663.8,9107.1],
      [-2659.6,9119.3],[-2700.9,9134.7],[-2711.5,9135.1]], .061);
    // Tapered swathes of fallow ground leave the middle clear, as seen
    // across the junction. The temporary edge stops at the access gap.
    for (const [x,z,w,d] of [[-2740,9121,32,6],[-2718,9107,21,4],[-2759,9154,18,6],
      [-2699,9147,27,4],[-2730,9163,23,3],[-2679,9098,8,4]]) {
      const a = at(x,.052,z);
      const rim = Array.from({length: 15}, (_, i) => {
        const u = w * Math.cos(tau*i/15) * (.86 + .13 * jitter());
        return at(x + u, .045, z - u*.35 + d * Math.sin(tau*i/15) * (1 + jitter()*.33));
      });
      for (let i = 0; i < rim.length; i++) m.bark.triangle(a, rim[(i+1)%rim.length], rim[i]);
    }
    function fence(path: Plan, high: number) {
      for (let i = 1; i < path.length; i++) {
        const a = path[i-1], b = path[i], n = Math.ceil(length(a,b) / 4.42);
        for (let j = 0; j < n; j++) {
          const [x,z] = between(a,b,j/n);
          m.steel.strut(at(x,-.12,z), at(x,high+.064,z), .129);
        }
        for (const h of [.27, high]) m.steel.strut(at(a[0],h,a[1]), at(b[0],h,b[1]), .087);
        m.steel.strut(at(a[0],.076,a[1]), at(b[0],.076,b[1]), .265, 4, .285);
      }
      const [x,z] = path[path.length - 1];
      m.steel.strut(at(x,-.12,z), at(x,high+.064,z), .129);
    }
    fence([...field.slice(0,5), [-2661.8,9104.4]], 1.72);
    fence([[-2655.6,9121.9], ...field.slice(5,9)], 1.72);
    fence([[-2613.6,9120.9], [-2601.8,9114.5], [-2576,9098.1]], 1.21);

    // The windward edge is lower and more yellow. Split crowns have
    // independent normals so the narrow strip reads as distinct trees
    // from the far bank without losing its dark continuous understorey.
    type Crown = { centre: Vec3; r: number; h: number; vertices: number };
    const forms = new Map<Members,Crown[]>([[m.pine,[]],[m.green,[]],[m.gold,[]]]);
    function crown(mat: Members, x: number, y: number, z: number, r: number, h: number, n = 6) {
      const a = random()*tau, top = at(x + r*jitter()*.23, y+h, z + r*jitter()*.23);
      const bottom = at(x,y-h,z), lower: Vec3[] = [], upper: Vec3[] = [];
      for (let j = 0; j < n; j++) {
        const angle = a + tau * (j + jitter()*.094) / n;
        const u = r*Math.cos(angle), v = r*Math.sin(angle);
        const s = .82 + .139*jitter(), t = .72 + .179*jitter();
        lower.push(at(x+s*u, y-h*(.27 + jitter()*.168), z+s*v));
        upper.push(at(x+t*u-.24*v, y+h*(.46 + jitter()*.224), z+t*v+.24*u));
      }
      for (let j = 0; j < n; j++) {
        const k = (j+1)%n;
        mat.triangle(bottom,lower[j],lower[k]);
        mat.quad(lower[j],upper[j],upper[k],lower[k]);
        mat.triangle(top,upper[k],upper[j]);
      }
      forms.get(mat)!.push({ centre: at(x,y,z), r, h, vertices: n*12 });
    }
    const trees: Point[] = [];
    function tree(x: number, z: number, h: number, size: number, narrow = false) {
      const r = Math.min(size, room(x,z) / 1.29);
      if (r < 1.36 || trees.some(p => length(p,[x,z]) < 3.63)) return;
      trees.push([x,z]);
      const angle = random()*tau, u = Math.cos(angle)*r, v = Math.sin(angle)*r;
      const fork = at(x+.11*u,.361*h,z+.11*v);
      m.bark.strut(at(x,-.185,z),fork,h*.04,4);
      const secondary = random() < .32 ? m.gold : m.green;
      crown(narrow ? m.pine : m.green,x+.06*u,h*.72,z+.06*v,r*.84,h*.281,5);
      for (const k of [-1,1]) {
        const dx = k*.566*u + .101*v, dz = k*.566*v - .101*u;
        const height = h * (.607 + k*.049 + .021*jitter());
        m.bark.strut(fork, at(x+dx,height,z+dz), .019*h);
        crown(k < 0 ? m.pine : secondary,x+dx,height,z+dz,r*.57,h*.219,5);
      }
      for (let i = 0; i < 6; i++) {
        const a = angle + i * 2.398, dx = Math.cos(a), dz = Math.sin(a);
        const y = h * (.662 + .132 * jitter());
        const shoot = (s: number, k: number) => at(x + r*(dx*(.786+k*.259)-dz*s*.271),
          y + k*h*.152, z + r*(dz*(.786+k*.259)+dx*s*.271));
        m.sprays.quad(shoot(-1,-1),shoot(-1,1),shoot(1,1),shoot(1,-1),.002,.995,.445,.005);
      }
      crown(m.pine,x,.32,z,r*.753,.473,4);
      if (!narrow && trees.length % 3 === 0)
        crown(secondary,x-.68*u,.524,z-.68*v,r*.543,.623,4);
    }
    // Rows are discontinuous at driveways. SK's existing forecourt owns
    // the north side of Youcheng Road. Its circular drop-off stays clear.
    function row(a: Point, b: Point, count: number, height: number, width: number, narrow = false) {
      for (let i = 0; i < count; i++) {
        const [x,z] = between(a,b,i/(count-1));
        tree(x + .62*jitter(), z + .77*jitter(), height + jitter()*1.39, width + jitter()*.42, narrow);
      }
    }
    row([-2644.4,9061.5], [-2627.7,9108.9], 8, 7.2, 3.01, true);
    row([-2661.4,9077.3], [-2643.1,9129.9], 9, 6.3, 2.46, true);
    row([-2686.6,9170.2], [-2651.7,9150.6], 7, 8.91, 4.13);
    row([-2671.7,9170.5], [-2649.1,9157.5], 4, 6.24, 2.92);
    row([-2608.9,9130.4], [-2579.8,9111.3], 7, 10.1, 4.81);
    row([-2610.4,9124.2], [-2579.6,9104.3], 7, 8.34, 3.87);
    row([-2606.2,9114.7], [-2580.2,9100.3], 5, 6.67, 2.9);
    row([-2618.9,9056.1], [-2581.6,9058.2], 7, 9.76, 4.08);
    row([-2611.9,9069.9], [-2581.6,9073.6], 6, 8.49, 3.75);
    for (const [x,z] of [[-2621.5,9128.3],[-2625.1,9121.5],[-2630.3,9108.9],
      [-2623.4,9073.5],[-2597.5,9064.7],[-2585.2,9067],[-2608.6,9080.3]])
      tree(x,z,7.23 + 1.39*random(),3.24);
    // Low path lights carry a luminous rim and a smaller illuminated
    // underside, so both pedestrian and aerial night views catch them.
    for (const [x,z] of [[-2643.5,9064.9],[-2638.1,9084.1],[-2631.6,9102.9],
      [-2623.4,9126.5],[-2606.3,9134.5],[-2593.9,9126.6],[-2580.3,9117.5],
      [-2651.7,9162.9],[-2670.1,9172.3],[-2616.9,9067.3],[-2591.7,9062.7]]) {
      if (room(x,z) < .92 || trees.some(p => length(p,[x,z]) < .96)) continue;
      const h = z < 9073 ? 1.46 : 3.76;
      drum(m.steel, at, x,z,-.12,h,.114,.077,5,false,false);
      drum(m.glow, at, x,z,h,h+.216,.264,.317,7,true,false);
      drum(m.steel, at, x,z,h+.216,h+.327,.351,.206,7);
      box(m.glow, at, x,h-.274,z,.199,.109,.199);
    }
    for (const mat of Object.values(m)) {
      const shapes = forms.get(mat);
      if (!shapes) { mat.flush(); continue; }
      mat.flush(geo => {
        const p = geo.attributes.position, normal = geo.attributes.normal;
        let i = 0;
        for (const {centre:[x,y,z],r,h,vertices} of shapes) {
          for (let j = 0; j < vertices; j++, i++) {
            const nx = (p.getX(i) - x)/r + .23*normal.getX(i);
            const ny = (p.getY(i) - y)/h + .23*normal.getY(i);
            const nz = (p.getZ(i) - z)/r + .23*normal.getZ(i);
            const s = Math.hypot(nx,ny,nz);
            normal.setXYZ(i,nx/s,ny/s,nz/s);
          }
        }
      });
    }
    return group();
  },
};
