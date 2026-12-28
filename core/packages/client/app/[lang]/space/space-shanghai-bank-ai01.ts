import { block, between, front, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import { box } from './space-shanghai-huangpu-street-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Jingbin Apartments, parcel 10-2, between blocks 1 and 4.
// https://m.thepaper.cn/newsDetail_forward_20726287 (housing authority plan)
// https://imagepphcloud.thepaper.cn/pph/image/225/203/111.jpg (walks and west planting strip)
// https://www.shzjy.com/Project/Info/10198 (photo 6, stone paths, timber seats, staked trees and bollards)
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439048
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214329/439047
// The west boundary follows Yaolong Road 985390938. Set the limits back
// from the road and pavement and cut holes around both surveyed podiums,
// including the clipped R05 west wing and the existing beds at R10.
const origin: Point = [-2730, 9335];
const local = ([x,z]: Point): Point => [x - origin[0], z - origin[1]];
const at = (x: number, y: number, z: number): Vec3 => [x - origin[0], y, z - origin[1]];
const lawn: Plan = [
  [-2779,9291], [-2772,9282], [-2759,9280.6], [-2709,9280.6],
  [-2709,9290], [-2675,9290], [-2675,9346], [-2687,9346],
  [-2687,9389.6], [-2758,9389.6], [-2764,9358],
];
const beds: Plan[] = [
  [[-2756.4,9293.1], [-2756.4,9315.5], [-2715.2,9315.5], [-2715.2,9293.1]],
  [[-2747.5,9349.7], [-2747.5,9383.2], [-2690.9,9383.2], [-2690.9,9357.4],
    [-2724,9357.4], [-2724,9349.7]],
];
const turf = .075, turn = Math.PI * 2;

// Two passes through the waypoints round the forks without moving either
// endpoint. Both paths on the east seam continue into the eastern garden.
function curve(points: Plan): Plan {
  for (let k = 0; k < 2; k++) {
    const path: Plan = [points[0]];
    for (let i = 1; i < points.length; i++) {
      for (const t of [.25, .75]) path.push(between(points[i-1], points[i], t));
    }
    path.push(points[points.length-1]);
    points = path;
  }
  // Suppress almost straight subdivisions before building the two kerbs.
  const line: Plan = [points[0]];
  for (let i=1; i<points.length-1; i++) {
    const [a,b] = line[line.length-1], [x,z] = points[i], [u,v] = points[i+1];
    const d = Math.abs((x-a)*(v-b) - (z-b)*(u-a)) / Math.hypot(u-a,v-b);
    if (d >= .113 || (i === 1 && points[0][0] === -2675)) line.push(points[i]);
  }
  line.push(points[points.length-1]);
  return line;
}
const paths: [Plan, number, number][] = [
  [curve([[-2762,9287],[-2765.4,9297],[-2764.5,9309],[-2757,9319.6],[-2735,9319.4],
    [-2727,9324],[-2719,9342],[-2708,9348],[-2693,9349.8]]), 3.64, .122],
  [curve([[-2675,9299],[-2682,9299],[-2697,9297],[-2711,9313.8],[-2715,9318.7],[-2722,9320],[-2734,9319.5]]), 2.8, .115],
  [curve([[-2675,9325],[-2681,9325],[-2689,9328],[-2692,9318],[-2702,9314],[-2712,9312]]), 2.8, .115],
  [curve([[-2764,9308],[-2758,9328],[-2756,9349],[-2752,9367],[-2751,9385]]), 2.28, .109],
  [curve([[-2727,9325],[-2722,9328],[-2718,9339],[-2707,9341],[-2693,9334],[-2689,9326]]), 1.93, .102],
  [curve([[-2763,9289],[-2752,9289],[-2731,9288],[-2713,9289],[-2713,9304],[-2711,9312]]), 2.06, .101],
];

export const bankAI01: ShanghaiSite = {
  key: 'bankAI01', ways: [],
  build(lots, material) {
    const {g, finish, group} = block('Jingbin west courtyard', origin, lots, material);
    const dark = new Members(g, bedding(finish('Deep evergreen', 0x204130, .007, .92, .023)));
    const green = new Members(g, bedding(finish('New canopy', 0x456e3b, .009, .906, .031)));
    const light = new Members(g, bedding(finish('Sunlit crown', 0x839949, .009, .896, .046)));
    const grass = new Members(g, bedding(finish('Mown grass', 0x536e3c, .009, .95, .026)));
    const leaves = new Members(g, plantMaterial(finish('Twig ends', 0xd1e4ad, .016, .88, .021)));
    const wood = new Members(g, exteriorFinish(finish('Bark and wood slats', 0x845738, .05, .77, .043), 'timber'));
    const stone = new Members(g, exteriorFinish(finish('Pale aggregate', 0xd2d1c9, .04, .74, .083), 'court'));
    const metal = new Members(g, finish('Graphite landscape fittings', 0x343c3b, .34, .52, .031));
    const opal = new Members(g, finish('Amber diffusers', 0xffdb9c, .095, .27, 2.12));
    g.extrude({points: lawn.map(local), holes: beds.map(p => p.map(local))}, -.485, turf + .485, grass.material);
    for (const [path, width, y] of paths) {
      const edge = (i: number, side: number, low = false): Vec3 => {
        const [x,z] = offsetPoint(path, i, width * side / 2);
        return at(x, low ? .03 : y + (path === paths[2][0] && x < -2698 ? .003 : 0), z);
      };
      for (let j = 1; j < path.length; j++) {
        const a = edge(j-1,1), b = edge(j,1), c = edge(j,-1), d = edge(j-1,-1);
        stone.quad(a,b,c,d);
        stone.quad(a,edge(j-1,1,true),edge(j,1,true),b);
        stone.quad(d,c,edge(j,-1,true),edge(j-1,-1,true));
        if (j === 1 && path[0][0] !== -2675) stone.quad(d,edge(0,-1,true),edge(0,1,true),a);
        if (j === path.length-1) stone.quad(b,edge(j,1,true),edge(j,-1,true),c);
      }
    }

    let seed = 1269024704;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const signed = () => random() * 2 - 1;
    const shapes = new Map<Members, [Vec3, number, number, number][]>();
    for (const batch of [dark, green, light]) shapes.set(batch, []);

    // A scalloped silhouette is built up from overlapping crowns. The
    // lowest lobes turn towards the shade and the top catches the sky.
    function crown(batch: Members, x: number, z: number, y: number, r: number, h: number, count: number) {
      shapes.get(batch)!.push([at(x,y,z), r, h, count * 12]);
      const phase = turn * random(), low: Vec3[] = [], high: Vec3[] = [];
      const tip = at(x + .17*r*signed(),y+h,z+.12*r*signed()), bottom = at(x,y-h,z);
      for (let j = 0; j < count; j++) {
        const a = phase + turn * j / count, b = a + .25;
        const u = r * (.897 + .094 * signed()), v = r * (.78 + .19 * signed());
        low.push(at(x + u*Math.cos(a), y-h*(.35+.18*signed()), z + u*Math.sin(a)));
        high.push(at(x + v*Math.cos(b), y+h*(.48+.21*signed()), z + v*Math.sin(b)));
      }
      for (let j = 0; j < count; j++) {
        const next = (j+1) % count;
        batch.triangle(bottom, low[j], low[next]);
        batch.quad(low[j], high[j], high[next], low[next]);
        batch.triangle(tip, high[next], high[j]);
      }
    }
    function tree(x: number, z: number, scale: number, young: boolean) {
      const phase = random()*turn, h = scale * (young ? 1.9 : 2.35) + 1.17;
      const fork = at(x+.195*signed(), h*.325, z+.195*signed());
      wood.strut(at(x,-.04,z),fork, young ? .169 : .238,5);
      const main = random() < .35 ? light : green;
      crown(main, x, z, h*.766, scale*.804, h*.252, 7);
      for (let i = 0; i < 2; i++) {
        const a = phase + i*2.75, d = scale*(.39+.13*random());
        const u = x + d*Math.cos(a), v = z + d*Math.sin(a), y = h*(.53+.137*random());
        wood.strut(fork,at(u,y,v),young ? .101 : .149);
        crown(i ? dark : main === light ? green : dark, u, v, y, scale*.615, h*.211, 5);
      }
      // Leaf cards use the normalised branch region of the city atlas.
      for (let j = 0; j < 8; j++) {
        const a = phase + j*2.4, dx = Math.cos(a), dz = Math.sin(a);
        const y = h*(.5+random()*.34), w = scale*.31, r = scale*(1.04-.37*y/h);
        const twig = (s: number, t: number) => at(x + dx*(r+t*w*.65) - dz*s*w,
          y + t*h*.144, z + dz*(r+t*w*.65) + dx*s*w);
        leaves.quad(twig(-1,-1), twig(-1,1), twig(1,1), twig(1,-1), .002,.995,.445,.005);
      }
      if (young) {
        for (let i=0; i<3; i++) {
          const a = phase + turn*i/3;
          wood.strut(at(x+1.08*Math.cos(a),turf,z+1.08*Math.sin(a)), fork, .069);
        }
      }
      crown(dark,x,z,.369,scale*.425,.339,4);
    }

    // The line of taller trees follows the bend of Yaolong Road. The
    // narrower return flanks the internal walk rather than the road.
    for (let i = 0; i < 15; i++) {
      const z = 9292.9 + i * 6.5;
      tree(-2774.7 + .211*(z-9292.9) + .42*signed(), z, 3.04 + .5*random(), false);
    }
    for (const [x,z,r] of [
      [-2770,9286,2.9],[-2760,9284,2.36],[-2753,9284,2.62],[-2747,9284,2.41],
      [-2740,9284,2.5],[-2731,9284,2.52],[-2725,9284,2.5],[-2717,9284,2.4],
      [-2770,9297,2.4],[-2769,9305,2.29],[-2765,9317,2.88],[-2763,9324,2.74],
      [-2762.4,9330,2.55],[-2761.4,9336,2.84],[-2760.4,9345,2.54],[-2759.4,9353,2.4],
      [-2758,9359,2.53],[-2757,9366,2.58],[-2756,9374,2.04],[-2755,9381,1.9],
      [-2710,9295,1.99],[-2705,9301,2.12],[-2692,9293.5,2.34],[-2682,9293.4,2.22],
      [-2701,9308,2.2],[-2688,9307,2.74],[-2680,9313,2.71],[-2684,9331.8,2.27],
      [-2681,9339,2.9],[-2694,9342,2.76],[-2704,9353,2.24],[-2716,9350,2.26],
    ]) tree(x,z,r,false);
    for (const [x,z,r] of [
      [-2753,9325.7,2.78],[-2743.4,9326,3.18],[-2733,9330,2.99],[-2749,9341,2.58],
      [-2738,9344,2.57],[-2726,9343,2.82],[-2718,9324,2.76],[-2706,9323,3.12],
      [-2697,9329,2.48],[-2713,9337,2.27],
    ]) tree(x,z,r,true);

    // Low shrubs and the limestone bench wall face the open grass oval.
    for (let j = 0; j < 18; j++) {
      const x = -2754.4 + j*1.38;
      crown(j%3 ? dark : green, x, 9323.57+.21*signed(), .67, .99+.26*random(), .76, 5);
    }
    for (const [x,z] of [[-2748.8,9322.78],[-2737.7,9322.78],[-2705,9336.88]]) {
      const f = front(local([x+2,z]),local([x-2,z]));
      box(stone, f, 0, .272, 0, 5.12, .447, .811);
      for (let j = 0; j < 4; j++) box(wood,f,0,.534,(j-1.5)*.162,3.64,.099,.145);
      box(wood,f,0,.759,.313,3.64,.391,.102);
      box(opal,f,0,.376,-.414,2.73,.053,.048);
    }
    // Flush opal heads stay visible under the canopy, even in the
    // oblique river view where the paving disappears behind the curb.
    for (const [x,z] of [
      [-2767.8,9296],[-2766.9,9309],[-2759,9319.4],[-2752.1,9322.6],[-2743.1,9322.6],
      [-2733,9323.1],[-2721.9,9327],[-2714.6,9341.6],[-2705.8,9345.7],[-2695,9347.1],
      [-2759.3,9337],[-2758,9351],[-2754.7,9367],[-2753.1,9381.2],
      [-2716,9312.8],[-2706.5,9315.2],[-2691.8,9324.8],[-2680.2,9322.8],
    ]) {
      const f = front(local([x+1,z]),local([x-1,z]));
      metal.strut(f(0,.038), f(0,.711), .245);
      opal.strut(f(0,.711), f(0,1.016), .245);
      box(metal,f,0,1.043,0,.296,.054,.296);
    }
    // Blend the normals around each lobe without smoothing the branch
    // cards, bollards or cut stone. This keeps the dark side continuous.
    for (const [batch, lobes] of shapes) {
      batch.flush(geo => {
        const {position, normal} = geo.attributes;
        let k = 0;
        for (const [[x,y,z], radius, height, vertices] of lobes) {
          for (let i=0; i<vertices; i++, k++) {
            const a = (position.getX(k) - x) / radius + normal.getX(k) * .21;
            const b = (position.getY(k) - y) / height + normal.getY(k) * .21;
            const c = (position.getZ(k) - z) / radius + normal.getZ(k) * .21;
            const d = Math.hypot(a,b,c);
            normal.setXYZ(k, a/d, b/d, c/d);
          }
        }
      });
    }
    for (const m of [leaves,wood,stone,metal,opal]) m.flush();
    return group();
  },
};
