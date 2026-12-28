import { block, type Plan } from './space-shanghai-block';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Houtan Park. The first reach keeps the low tidal bank, mature willows,
// reed margin and the timber walk on the separate inner treatment channel.
// https://www.turenscape.com/news/detail/1164.html
// https://academy.turenscape.com/project/detail/443.html
// OSM 71118319, 406951617. Two wider waterside landings and the breaks
// in the tree canopy were traced from the north and south halves of:
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214311/439037
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214312/439036
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214312/439037
// Ground slopes, deck rise, cable spacing and individual trees are estimates.
const left = (z: number) => -3462.4 - (z - 8137.6) * 21.7 / 95.9;
const pond: Plan = [[-3427.1,8144.6],[-3441.1,8189.6],[-3442.6,8211.6],[-3439.9,8214],[-3435.6,8227.1]];
const walk: Plan = [[-3430.7,8150],[-3435.1,8164],[-3441,8183],[-3442.38,8190],
  [-3443.09,8201],[-3443.76,8211],[-3442.21,8216],[-3441.8,8220]];
const width: Plan = [[9.16,8150],[8.8,8159],[4.01,8164],[3.91,8183],
  [6.31,8187],[8.8,8193],[8.8,8199],[5.22,8206],[3.8,8211],[3.8,8220]];
function xAt(line: Plan, z: number) {
  const end = line.findIndex((p,i) => i > 0 && p[1] >= z);
  const [x0,z0] = line[end - 1], [x1,z1] = line[end];
  return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
}
const at = (x: number, y: number, z: number): Vec3 => [x + 3450, y, z - 8185];
const deck = (z: number) => .842 - Math.max(0, 8159 - z) * .064;
const rim = (z: number) => xAt(walk, z);
const inside = (z: number) => rim(z) - xAt(width, z);
const mix = (a: Vec3, b: Vec3, t: number): Vec3 =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const bankAH01: ShanghaiSite = {
  key: 'bankAH01',
  ways: [],
  // Restrict replacement to the river margin. The larger green relation
  // also covers the inland lawns and woodland of Shanghai Expo Culture Park.
  replanted: ['relation/18069663:houtan'],
  build(lots, material) {
    const { g, finish, group } = block('Houtan tidal willow belt', [-3450, 8185], lots, material);
    g.group.position.y = -1.002;
    const tea = new Members(g, finish('Weathered boardwalk', 0xb4936d, .014, .815, .091));
    const wood = new Members(g, finish('Willow bark and sleepers', 0x64503d, .012, .885, .052));
    const steel = new Members(g, finish('Satin cable railing', 0xb6b5a6, .54, .363, .16));
    const ochre = new Members(g, bedding(finish('Dry panicles', 0xc5ab61, .007, .925, .081)));
    const fen = new Members(g, bedding(finish('Sedge and reed', 0x829641, .012, .91, .057)));
    const moss = new Members(g, bedding(finish('Shaded willow', 0x2e5b36, .004, .935, .051)));
    const green = new Members(g, bedding(finish('Summer foliage', 0x548446, .004, .93, .068)));
    const lime = new Members(g, bedding(finish('Willow tips', 0x91a94d, .007, .915, .086)));
    const leaf = new Members(g, plantMaterial(finish('Hanging branches', 0xb7d988, .009, .942)));
    let seed = 131079;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const tau = Math.PI * 2;

    // Both shores retain their surveyed bends. The landforms meet the
    // existing grassy base at y=.252 and dip below the water at y=.502.
    const stations = [8150,8153,8156,8159,8161,8164,8167,8170,8174,8178,8180,8183,
      8185,8187,8189.6,8190,8193,8196,8199,8201,8203,8206,8208,8211,8211.6,8214,8216,8218,8220];
    function slope(z: number) {
      const toe = left(z), tip = xAt(pond, z);
      const tide = .56 + .19 * Math.cos(.349 * z), d = 1.28 + .52 * Math.sin(.38 * z);
      return [
        at(toe, .034, z), at(toe + d, tide, z), at(toe + 4.8, .95 + .24 * Math.sin(z * .18), z),
        at(toe + 12.4, .67 + .16 * Math.sin(z * .265), z), at(inside(z) - 2.85, .478, z),
        at(inside(z) - .25, Math.min(deck(z) - .069, .53), z),
        at(rim(z) + .094, Math.min(deck(z) - .165, .456), z), at(tip - .024, .033, z),
      ];
    }
    const colours = [wood, fen, green, moss, fen, wood, fen];
    for (let i = 1; i < stations.length; i++) {
      const z0 = stations[i - 1], z1 = stations[i];
      const a = slope(z0), b = slope(z1);
      for (let j = 0; j < colours.length; j++) colours[j].quad(a[j], b[j], b[j+1], a[j+1]);
      // Boards fan around the turns. Use true seams with a narrow
      // darker timber fillet, including on the wider viewing terraces.
      const n = Math.max(1, Math.round((z1 - z0) / .354));
      const outer = (t: number, y = 0) => at(rim(t), deck(t) - y, t);
      const inner = (t: number, y = 0) => at(inside(t), deck(t) - y, t);
      for (let j = 0; j < n; j++) {
        const t = z0 + (z1 - z0) * j / n, next = z0 + (z1 - z0) * (j + 1) / n;
        const e = next - .018;
        tea.quad(inner(t), inner(e), outer(e), outer(t));
        wood.quad(inner(e), inner(next), outer(next), outer(e));
        tea.quad(inner(t,.72), inner(e,.72), inner(e), inner(t));
        wood.quad(outer(e), outer(next), outer(next,.77), outer(e,.77));
        wood.quad(outer(t), outer(e), outer(e,.77), outer(t,.77));
        tea.quad(inner(e,.72), inner(next,.72), inner(next), inner(e));
      }

    }
    const rail = (z: number, h: number) => at(rim(z) - .17, deck(z) + h, z);
    for (let i = 1; i < walk.length; i++) {
      const a = walk[i - 1][1], b = walk[i][1];
      const steps = Math.ceil((b - a) / 2.5);
      for (let j = 0; j < steps; j++) {
        const z = a + (b - a) * (j + .15) / steps;
        steel.strut(rail(z,-.31),rail(z,1.052),.067);
        if (j % 2 === 0) {
          wood.strut(rail(z, -.893), rail(z, -.038), .223);
          wood.strut(at(inside(z)+.29, -.07, z), at(inside(z)+.29, deck(z)-.027, z), .224);
        }
      }
      const bends = a < 8159 && b > 8159 ? [a,8159,b] : [a,b];
      for (let j = 1; j < bends.length; j++) {
        for (const h of [.308,.613,.825,1.04]) {
          const half = h > 1 ? .0395 : .009;
          const edge = (z: number, n: number) => at(rim(z) - .17 + (n % 4 < 2 ? -half : half),
            deck(z) + h + ((n+3)%4 < 2 ? half : -half),z);
          for (let k=0; k<4; k++) {
            steel.quad(edge(bends[j-1],k),edge(bends[j],k),edge(bends[j],k+1),edge(bends[j-1],k+1));
          }
        }
      }
    }

    // Shaded cluster cores remain readable from the far bank. Irregular
    // shoots on the same scaffold make the fine silhouette at close range.
    const normals = new Map<string,Vec3>();
    const id = (p: Vec3) => p.map(v => Math.round(v * 10000)).join('/');
    const sprays: Vec3[] = [];
    function cluster(root: Vec3, r: number, h: number, phase: number, young: boolean) {
      const lo: Vec3[] = [], hi: Vec3[] = [];
      const top: Vec3 = [root[0] + Math.sin(phase) * r * .28, root[1] + h, root[2] + Math.cos(phase) * r * .21];
      for (let i = 0; i < 7; i++) {
        const a = phase + i * tau / 7, d = r * (.71 + .39 * rand()), e = r * (.46 + .41 * rand());
        lo.push([root[0] + d * Math.cos(a), root[1] + (.19 + .234 * rand()) * h, root[2] + d * Math.sin(a)]);
        hi.push([root[0] + e * Math.cos(a+.36), root[1] + (.609 + .26 * rand()) * h, root[2] + e * Math.sin(a+.36)]);
      }
      for (const v of [...lo,...hi,root,top]) {
        const x=(v[0]-root[0])/r, y=(v[1]-root[1])/h*1.92-.91, z=(v[2]-root[2])/r;
        const length=Math.hypot(x,y,z);
        normals.set(id(v), [x/length,y/length,z/length]);
      }
      for (let i = 0; i < 7; i++) {
        const j = (i+1)%7;
        moss.triangle(root,lo[i],lo[j]);
        (rand() < .27 ? moss : green).quad(lo[i],hi[i],hi[j],lo[j]);
        (young && i !== 2 ? lime : green).triangle(hi[i], top, hi[j]);
        const axis = mix(hi[i], lo[i], rand() * .25);
        const a = phase + i * tau / 7, c = Math.cos(a), s = Math.sin(a);
        // Willow fronds arc out from the bough then fall below the crown.
        const y = axis[1] - h * (.414 + rand() * .43);
        const p = (v: number, u: number): Vec3 => [
          axis[0] + r * (c * v * .332 - s * u), axis[1] * (1-v) + y * v,
          axis[2] + r * (s * v * .332 + c * u),
        ];
        const l = mix(axis,hi[j],.23);
        leaf.quad(hi[i],p(1,-.26),p(1,.24),l,.004,.993,.442,.012);
        sprays.push([c * .935, .355, s * .935]);
      }
    }
    function willow(z: number, d: number, h: number, r: number, young = false) {
      const x = left(z) + d, t = tau * rand();
      const fork = at(x + .413 * Math.cos(t), h * .298, z + .383 * Math.sin(t));
      wood.strut(at(x,-.09,z),fork,.045 * h,6);
      for (let j = 0; j < 4; j++) {
        const a = t + 2.397 * j;
        const reach = j === 3 ? .17 : .56 + .137 * rand();
        const root = at(x + Math.cos(a) * reach * r, h * (.293 + .073 * j), z + Math.sin(a) * reach * r);
        const elbow = mix(fork,root,.468);
        elbow[1] += .854;
        wood.strut(fork,elbow,.0195 * h,4);
        wood.strut(elbow,root,.0139 * h,4);
        cluster(root,r * (.553 + .206 * rand()),h * (.436 + .116 * rand()),a,young || j === 3);
      }
    }
    // Preserve the bright openings at the two landings and the low swale
    // opposite the centre of the pond. Distances are from the river edge.
    const trees = [
      [8156.8,6.8,9.7,4.1],[8157.4,15.7,7.4,3.74],[8163.8,8.4,10.5,4.8],
      [8165.3,21.1,8.2,4.25],[8168.5,14.84,8.62,4.21],[8170.5,5.95,10.34,3.9],
      [8176.1,8.8,8.2,4.18],[8179.8,16.1,6.6,3.5],[8183.4,6.35,8.5,4.31],
      [8190.1,6.8,9.64,4.34],[8194.2,13.8,6.2,3.64],[8198.5,7.6,8.74,4.73],
      [8204.4,5.93,7.42,3.68],[8205.1,18.3,7.6,3.7],[8209.71,10.6,9.63,4.84],
      [8211.3,20.4,9.12,4.3],[8214.44,6.1,7.64,3.23],[8214.6,27.51,7.4,3.64],
    ];
    for (const [z,d,h,r] of trees) willow(z,d,h,r,d > 16);

    // Broken drifts of low shrubs and narrow folded reed blades. Use the
    // damp toe and the inner verge, leaving the timber walk unobstructed.
    for (let j = 0; j < 47; j++) {
      const z = 8152 + 65.8 * j / 46 + rand() * .4;
      const x = j % 3 ? left(z) + 2.68 + rand() * 3.53 : inside(z) - 2.91;
      cluster(at(x, .18, z), 1.542 + .437 * rand(), 1.42 + 1.29 * rand(), rand() * tau, j % 5 === 1);
    }
    for (let i = 0; i < 96; i++) {
      const z = 8150.8 + (i + rand()) * .71;
      const x = i % 4 ? left(z) + 1.17 + 1.62 * rand() : inside(z) - 1.72 - rand();
      const h = .95 + rand() * .95, t = tau * rand();
      for (let j = 0; j < 7; j++) {
        const a = t + j * 2.397, c = Math.cos(a), s = Math.sin(a), y = .87 + h * (.52 + rand() * .41);
        const tip = at(x + .539*c + .12, y, z + .499*s);
        const l = at(x + .227*c + .097*s, .078, z + .216*s - .097*c);
        const r = at(x + .227*c - .097*s, .078, z + .216*s + .097*c);
        const ridge = at(x + .417*c, y*.708, z + .363*s);
        (j % 3 === 0 ? lime : fen).triangle(l,ridge,tip);
        fen.triangle(tip,ridge,r);
        if (j % 2) ochre.triangle(mix(ridge,tip,.75),tip,[tip[0]+.089,y+.241,tip[2]+.043]);
      }
    }
    for (const m of [tea,wood,steel,ochre]) m.flush();
    for (const m of [fen,green,moss,lime]) m.flush(geometry => {
      const {position, normal} = geometry.attributes;
      for (let i=0; i<position.count; i++) {
        const n = normals.get(id([position.getX(i),position.getY(i),position.getZ(i)]));
        if (n) normal.setXYZ(i,...n);
      }
    });
    leaf.flush(geometry => {
      const normal = geometry.attributes.normal;
      for (let i=0; i<normal.count; i++) normal.setXYZ(i,...sprays[Math.floor(i/6)]);
    });
    return group();
  },
};
