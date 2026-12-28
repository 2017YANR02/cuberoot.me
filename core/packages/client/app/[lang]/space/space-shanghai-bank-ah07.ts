import { block, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The reed fringe stops abruptly just north of Wangjiang Station No. 15.
// On the orthophoto the last 15 m turn in on themselves. There is a gap
// in the trees above the inlet and a pale, straight bank runs on south.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214318/439037
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214318/439038
// https://www.51ldb.com/shsldb/xf/content/0189396b1ceec0010000df844d7e124a.html
// https://ghzyj.sh.gov.cn/yp/20231128/e518435cf3f843009b49bc9f7a4298ab.html
// OSM contributors, ODbL. Bank 71118319, cycle route 441860473 and
// footpath 1038601340. Estimate the slope, plants, kerbs and rail sections.
const origin: Point = [-3390, 8600];
const at = (x: number, y: number, z: number): Vec3 => [x - origin[0], y, z - origin[1]];
const bank = (z: number) => -3429.6 + (z - 8554.5) * 29.1 / 74.9;
const wall = (z: number) => -3385.3 + (z - 8626.1) * 35.5 / 129.8;
const cycle: Point[] = [
  [-3392.7,8541.8], [-3385.1,8577.1], [-3380.5,8598], [-3373.8,8618.1],
  [-3361.9,8635], [-3360.4,8637.3], [-3344.2,8663.4],
];
function path(z: number) {
  const i = cycle.findIndex(p => p[1] >= z);
  const [x0, z0] = cycle[i - 1], [x1, z1] = cycle[i];
  return x0 + (x1 - x0) * (z - z0) / (z1 - z0);
}

export const bankAH07: ShanghaiSite = {
  key: 'bankAH07', ways: [],
  build(lots, material) {
    const { g, group, finish } = block('Houtan reed point', origin, lots, material);
    const foliage = (label: string, color: number) =>
      new Members(g, bedding(finish(label, color, .004, .93, .027)));
    const shade = foliage('Hollow canopy shade', 0x264c39);
    const willow = foliage('Blue green branches', 0x4d7b48);
    const fresh = foliage('Sunlit reed blades', 0x8eaa50);
    const dry = foliage('Seed plumes', 0xceae70);
    const leaves = new Members(g, plantMaterial(finish('Pendant sprays', 0xc9dd88, .005, .9, .027)));
    const bark = new Members(g, finish('Bark and damp soil', 0x574735, .013, .94, .021));
    const stone = new Members(g, exteriorFinish(finish('Floodwall granite', 0xbeb8a9, .025, .83, .039), 'terrace'));
    const iron = new Members(g, finish('Galvanized guardrail', 0x616868, .48, .4, .056));
    const red = new Members(g, exteriorFinish(finish('Running surface', 0xa05a4e, .01, .91, .031), 'tarmac'));
    let seed = 85708640;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const vary = () => 2 * rand() - 1;
    const turn = 2 * Math.PI;
    const floor = -.397;

    // Join homologous sections, cutting all ribbons on the same two Z planes.
    function ribbon(sections: Vec3[][], finishes: Members[]) {
      for (let i = 1; i < sections.length; i++) {
        const a = sections[i - 1], b = sections[i];
        finishes.forEach((m, j) => m.quad(a[j], b[j], b[j + 1], a[j + 1]));
      }
    }

    // Natural foreshore. Water is at local +.15. Carry the green sill
    // just above it, grading down into pasture below the bicycle route.
    const section = (z: number) => {
      const x = bank(z), rack = path(z) - 4.43;
      const tip = Math.max(0, z - 8617) / 10;
      const end = Math.min(rack, x + 30 - tip * 24.3);
      const width = end - x;
      const wave = Math.sin((z - 8570) * .63) * .068;
      const samples = [
        at(x + .034, floor, z), at(x + .084, .175, z),
        at(x + .65 + wave, .221, z), at(x + Math.min(2.83, width * .39), .31 + wave, z),
        at(x + Math.min(10.6 + wave * 12, width * .62), .172 + wave, z),
        at(x + width * .84, -.142 + wave, z), at(end, -.26, z), at(end + .13, floor, z),
      ];
      if (z === 8570) for (const p of samples) p[1] = -.356;
      return samples;
    };
    ribbon(Array.from({ length: 39 }, (_, i) => section(8570 + i * 1.5)),
      [bark, bark, willow, willow, fresh, willow, bark]);
    const last = section(8627);
    // Close the exposed south slope before the channel cuts back inland.
    for (let i = 1; i < last.length - 1; i++) {
      const a = last[i], b = last[i + 1];
      const foot = (p: Vec3): Vec3 => [p[0] + .26, floor + .012, p[2] + .58];
      bark.quad(a, foot(a), foot(b), b);
    }

    // Jogging surface alongside the old cycleway. The path connection
    // crosses it diagonally at the south seam, so draw the lane inwards.
    const lane = (z: number) => {
      const x = path(z), edge = z >= 8618 ? 1.36 : 1.17;
      const e = z >= 8639.87 ? wall(z) + 21.42 : x - edge;
      const w = z >= 8639.87 ? wall(z) + 19.45 : e - (z >= 8618 ? 2.48 : 2.21);
      return [at(w, floor,z), at(w,.058,z), at(w+.086,.058,z), at(e-.076,.058,z), at(e,.058,z), at(e,floor,z)];
    };
    for (const band of [[8576, 8577.1, 8598, 8618.1, 8635, 8636], [8639.87, 8640]]) {
      const strips = band.map(lane);
      ribbon(strips, [bark, stone, red, stone, bark]);
      for (const row of [strips[0], strips[strips.length-1]]) {
        const [a,b] = row === strips[0] ? [row[2],row[3]] : [row[3],row[2]];
        red.quad([a[0],floor,a[2]],a,b,[b[0],floor,b[2]]);
      }
    }

    // Paved head of the concrete quay and the return beside the reed point.
    const apron = [8622.7, 8626.1, 8630.6, 8635.3, 8640];
    ribbon(apron.map(z => {
      const p = (u: number,h: number) => at(wall(z) + u, h, z);
      return [
        p(.176,floor), p(.176,.207), p(.16,.207), p(.16,.46), p(.85,.46), p(.85,.006),
        p(1.16,.006), p(4.22,.006), p(4.6,.006), p(4.6,floor),
      ];
    }), [iron, stone, stone, stone, stone, stone, stone, stone, stone]);
    {
      const z = 8622.7;
      const p = (u: number,h: number) => at(wall(z) + u,h,z);
      stone.quad(p(.176,floor), p(.176,.207), p(.85,.207), p(.85,floor));
      stone.quad(p(.16,.207), p(.16,.46), p(.85,.46), p(.85,.207));
      stone.quad(p(.85,floor), p(.85,.006), p(4.6,.006), p(4.6,floor));
    }
    for (let i = 0; i < 11; i++) {
      const z = 8622.9 + 1.701 * i, x = wall(z) + .424;
      iron.strut(at(x,.414,z), at(x,1.394,z), .064, 6);
      if (i % 2 === 0) iron.strut(at(x,.442,z), at(x,.536,z), .143, 6);
    }
    for (const h of [.742,1.049,1.39]) {
      const a = 8622.87, b = 8639.989;
      iron.strut(at(wall(a)+.424,h,a), at(wall(b)+.424,h,b), h > 1.3 ? .072 : .026, 6);
    }
    ribbon([8623,8626.1,8630,8634,8637,8640].map(z => {
      const e = z === 8640 ? wall(z)+15.25 : Math.min(path(z)-4.11, wall(z)+15.25), x = wall(z)+4.57;
      return [at(x,floor,z), at(x,-.233,z), at(e-.25,-.28,z), at(e,floor,z)];
    }), [bark, fresh, bark]);

    // Slender reed blades bend together towards the land. Vary their
    // inflorescence and height by patch rather than by a regular row.
    function reeds(x: number, z: number, h: number, bloom: boolean) {
      const lift = .63 + .34 * rand(), sweep = .11 + rand() * .34;
      for (let i = 0; i < 6; i++) {
        const a = i * 2.4 + rand() * .8, c = Math.cos(a), s = Math.sin(a);
        const height = h * (.68 + .43 * rand());
        const reach = .47 + rand() * .58;
        const pos = (t: number, y: number, b: number) =>
          at(x + c * t + sweep * y - s * b, y * height + .03, z + s * t + c * b);
        const leaf = i < 2 ? shade : i === 2 || rand() < .38 ? willow : fresh;
        const l = pos(.38 * reach, lift, -.096), r = pos(.38 * reach, lift, .096);
        leaf.quad(pos(.12,0,-.051), pos(.12,0,.051), r,l);
        leaf.triangle(l,r,pos(reach,1,0));
      }
      if (bloom) {
        const tip = at(x+sweep, h*1.08,z+.15);
        fresh.triangle(at(x-.034,.16,z-.01),at(x+.034,.16,z+.01),tip);
        const end = at(x+sweep+.24, h*1.08+.34,z+.09);
        const tufts = [
          at(x+sweep+.22,h*1.08+.15,z+.15),
          at(x+sweep+.086,h*1.08+.206,z+.231),
          at(x+sweep+.025,h*1.08+.143,z+.064),
        ];
        for (let i = 0; i < 3; i++) {
          const a = tufts[i], b = tufts[(i+1)%3];
          dry.triangle(tip,a,b);
          dry.triangle(b,a,end);
        }
      }
    }
    for (let i = 0; i < 47; i++) {
      const z = 8571.45 + 1.154 * i + .19 * vary();
      const run = 1.97 + .31 * Math.sin(i*.78) + .14 * vary();
      for (let j = 0; j < 4; j++) {
        if (j === 3 && i > 42) continue;
        const q = z + .28 * vary(), d = 1.43 + j * (1.9 + .24 * vary());
        reeds(bank(q)+d, q, run * (.77 + .116*j + .106*vary()), rand() > .59);
      }
    }

    // A creased two-tier mass with a lifted, off-centre leader. Use the
    // same scaffold for hummocks and branch tips, varying aspect and lean.
    function tuft(x: number, y: number, z: number, w: number, h: number,
      depth: number, low: Members, high: Members, sprigs: boolean) {
      const root = at(x,y,z);
      const angle = rand()*turn, off = vary() * w * .28;
      const leader = at(x+off,y+h,z+depth*.24*vary());
      const rim: Vec3[] = [], top: Vec3[] = [];
      for (let j = 0; j < 5; j++) {
        const t = angle + turn*j/5, r = .86 + .25*rand();
        rim.push(at(x + w*r*Math.cos(t), y + h*(.27+.18*rand()), z+depth*r*Math.sin(t)));
        top.push(at(x+off+w*.71*Math.cos(t+.215), y+h*(.63+.21*rand()), z+.71*depth*Math.sin(t+.215)));
      }
      for (let i = 0; i < 5; i++) {
        const j = (i+1)%5;
        low.triangle(root,rim[i],rim[j]);
        (i===2 ? high : low).quad(rim[i],top[i],top[j],rim[j]);
        high.triangle(top[i],leader,top[j]);
        if (!sprigs || i % 2 === 0) continue;
        const [u,v,p] = top[i];
        const t = angle + turn*i/5;
        const leaf = (k: number, rise: number): Vec3 => [
          u - k*.267*Math.sin(t) + rise*.537*Math.cos(t),
          v + rise, p + k*.267*Math.cos(t) + rise*.537*Math.sin(t),
        ];
        leaves.quad(leaf(-1,-.26),leaf(-1,.84),leaf(1,.84),leaf(1,-.26),0,0,.445,1);
      }
    }

    // Dense waist-high scrub behind the rushes, with the pale opening
    // at 8604 left clear. Extend a lower bank towards the inland buildings.
    for (let i = 0; i < 25; i++) {
      const z = 8572.51 + i * 2.09;
      for (let j = 0; j < 4; j++) {
        const q = z + .46 * vary(), x = bank(q) + 5.32 + j*3.59 + vary();
        if (j >= 2 && (i > 21 || q > 8598 && q < 8608)) continue;
        const h = 1.97 + .77 * rand() + (j === 1 ? 1.05 : .08);
        tuft(x,floor,q,2.46+.75*rand(),h,1.62+.22*rand(),j===0 ? willow : shade,
          j === 0 && rand() > .45 ? fresh : willow, false);
      }
    }

    // Branched riparian groups, keeping the view from Station 15 open.
    // A lower fork carries the waterside boughs and their hanging sprays.
    function tree(x: number, z: number, h: number, r: number, droop: boolean) {
      const bias = vary()*.38, fork = at(x+bias,h*.31,z-.21);
      bark.strut(at(x,floor,z),at(x+bias,h*.367,z-.21),h*.052,7);
      const heading = turn * rand();
      for (let j = 0; j < 7; j++) {
        const t = heading + j * 2.392;
        const height = h * (.646 + .046*j + .036*vary());
        const dist = r * (1 - j*.132);
        const branch = (k: number,y: number) =>
          at(x+bias + k*dist*Math.cos(t), y, z-.21 + k*dist*Math.sin(t));
        const elbow = branch(.54,h*(.426+.039*j));
        const end = branch(1,height-h*.178);
        bark.strut(fork,branch(.597,h*(.448+.039*j)),h*.023,4);
        bark.strut(elbow,end,h*.012,4);
        const radius = r * (.61 + rand() * .28);
        tuft(x+bias + dist*Math.cos(t), height-h*.294, z-.21+dist*Math.sin(t),
          radius,h*(.329+.06*rand()),radius*.93,j < 4 ? shade : willow,
          j < 4 || !droop ? willow : fresh,true);
        if (droop && j < 5) {
          for (let i = -2; i <= 2; i++) {
            const a = t+i*.43, fall = h*(.146 + .237*rand());
            const curtain = (s: number,v: number): Vec3 => [
              end[0] + Math.cos(a)*radius*(.34+.66*v) - s*.217*Math.sin(a),
              end[1] + h*.073 - v*fall,
              end[2] + Math.sin(a)*radius*(.34+.66*v) + s*.217*Math.cos(a),
            ];
            leaves.quad(curtain(-1,0),curtain(-1,1),curtain(1,1),curtain(1,0),0,0,.445,1);
          }
        }
      }
    }
    for (const [z,d,h,r,pendant] of [
      [8576,14,8.16,2.66,1], [8575,27,10.72,2.24,0], [8581,21,7.56,3.11,0],
      [8583,10,7.92,2.44,1], [8587,28,9.9,2.83,0], [8590,17,11.4,3.41,0],
      [8594,8.7,6.53,2.29,1], [8596,23.7,7.67,2.22,0], [8602,8.34,8.19,2.51,1],
      [8609,10,7.34,2.14,0], [8613,19,9.23,2.67,0], [8617,11.64,6.42,2.18,1],
    ]) tree(bank(z)+d,z,h,r,!!pendant);
    for (const [x,z,h,r] of [
      [-3374,8582,9.95,2.38], [-3365.4,8582.8,11.4,2.93], [-3363.25,8594,7.63,1.78],
      [-3367.8,8616,8.93,2.21], [-3357.4,8618.3,7.82,1.91],
    ]) tree(x,z,h,r,false);
    for (let j = 0; j < 7; j++) {
      const z = 8624+j*2.11;
      tuft(wall(z)+6.26, floor, z, 1.23, 1.37+rand()*.61,1.56,shade,willow,true);
    }

    for (const m of [shade, willow, fresh, dry, leaves, bark, stone, iron, red]) m.flush();
    return group();
  },
};
