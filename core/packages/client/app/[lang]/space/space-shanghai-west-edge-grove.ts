import { DoubleSide } from 'three';
import { block, front } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Members } from './space-shanghai-tower-members';
import { anchor, point } from './space-shanghai-west-grove-survey';
import type { Vec3 } from './space-state';

// The Paper, 18 April 2024, Xuhui waterfront north of Longhua Creek.
// https://m.thepaper.cn/newsDetail_forward_27077674
// https://imagecloud.thepaper.cn/thepaper/image/301/43/631.jpg
// https://imagecloud.thepaper.cn/thepaper/image/301/43/630.jpg
// Spring planting study. Estimate rose heights, silver edging and sagging
// cord from the photographed kerb and visitors. The exact planting layout
// on this return is inferred. Keep the existing lawn, kerb and tree canopy.
const turf = .304;
const edge = front(point(206.5, 27.37), point(211.49, 32.44));
const turn = Math.PI * 2;
const golden = 2.399963;

function leaf(batch: Members, root: Vec3, angle: number, length: number, lift: number) {
  const [x, y, z] = root, c = Math.cos(angle), s = Math.sin(angle);
  const at = (u: number, v: number, h: number): Vec3 =>
    [x + length * (u*c - v*s), y + h, z + length * (u*s + v*c)];
  const tip = at(1, 0, lift), crease = at(.49, 0, lift*.58 + .024);
  for (const side of [-1, 1]) {
    const rim = at(.46, side*.216, lift*.54 + .006);
    if (side > 0) batch.quad(rim, tip, crease, root);
    else batch.quad(rim, root, crease, tip);
  }
}

// Two offset whorls. Tilt the calyx and fold the inner petals upwards.
function rose(petals: Members, pollen: Members, [x,y,z]: Vec3, phase: number, size: number) {
  const tilt = .65 + .4*Math.cos(phase), c = Math.cos(tilt), s = Math.sin(tilt);
  const yaw = .35 + 1.32*Math.sin(phase), dx = Math.cos(yaw), dz = Math.sin(yaw);
  const at = (a: number, r: number, h: number): Vec3 => {
    const u = size*r*Math.cos(a), v = size*r*Math.sin(a);
    const depth = s*h*size + c*v;
    return [x + u*dx + depth*dz, y + c*h*size - s*v, z + depth*dx - u*dz];
  };
  for (let i = 0; i < 6; i++) {
    const a = phase + i*turn/6;
    const left = at(a,.21,.26), right = at(a+turn/6,.21,.26);
    pollen.triangle(at(0,0,.52), right, left);
    pollen.triangle(at(0,0,0), left, right);
    for (const ring of [0,1]) {
      const b = a + ring*.52, r = 1 - ring*.42, h = .39 + ring*.31;
      const root = at(b,0,0), middle = at(b,r*.61,h*.57), tip = at(b,r,h);
      for (const sign of [-1,1]) {
        const rim = at(b + sign*.64, r*.82, h+.06);
        if (sign > 0) petals.quad(rim, tip, middle, root);
        else petals.quad(rim, root, middle, tip);
      }
    }
  }
}

export const westEdgeGrove: ShanghaiSite = {
  key: 'westGroveRoseBorder',
  // Same park survey as westGrove. 694647240 is a park, not a building lot.
  ways: [],
  build(lots, material) {
    const { g, finish, group } = block('Longhua north rose border', anchor, lots, material);
    const parts: Members[] = [];
    function paint(name: string, color: number) {
      const surface = finish(name, color, 0, .81, .048);
      surface.side = DoubleSide;
      const batch = new Members(g, surface);
      parts.push(batch);
      return batch;
    }
    const stem = paint('Rose foliage', 0x335530), light = paint('Leaf tips', 0x648335);
    const silver = paint('Silver edging', 0xabbd97), timber = paint('Cane, cord and stamens', 0xc4975e);
    const pink = paint('Blush', 0xf5979d), crimson = paint('Carmine', 0xbd2445);
    const cream = paint('Ivory', 0xfff1db);
    const blooms = [crimson, crimson, pink, cream, cream, pink, crimson, pink];
    for (let j = 0; j < blooms.length; j++) {
      const x = -.77 + j*.41, d = -1.06 - Math.sin(j*1.57)*.135;
      const h = .74 + .17*Math.sin(j*1.83);
      for (let i = 0; i < 8; i++) {
        const a = i*golden + j, r = .098 + .209*Math.sqrt(i/7);
        const y = turf + h + .129*Math.cos(2*a) - .22*r;
        const at = (t: number) => edge(x+r*t*Math.cos(a), turf-.018 + (y-turf+.018)*t,
          d+r*t*Math.sin(a));
        const crown = at(1);
        stem.strut(at(0), crown, .009, 4);
        // The conical calyx meets the stem walls below the petal roots.
        const sepal = (k: number): Vec3 => [
          crown[0]+.014*Math.cos(k*turn/6), y-.01, crown[2]+.014*Math.sin(k*turn/6),
        ];
        for (let k = 0; k < 6; k++) stem.triangle(crown, sepal(k+1), sepal(k));
        for (let k = 0; k < 12; k++) {
          const b = a + k*golden;
          leaf(k%3 === 0 ? light : stem, at(.16+.071*k), b, .124+.041*Math.cos(b), .04*Math.sin(b));
        }
        rose(i === 6 ? pink : blooms[j], timber, crown, a, .053+.014*Math.sin(a));
      }
    }
    for (let j = 0; j < 20; j++) {
      const base = edge(-1.18+j*.19, turf-.009, -.495+.032*Math.cos(j));
      for (let i = 0; i < 14; i++) {
        leaf(silver, base, j+i*golden, .073+i*.009, .241-i*.013);
      }
    }
    // The low cord follows the inside of the lip, clear of the paved fork.
    for (let i = 0; i < 4; i++) {
      const x = -2.23 + i*1.69;
      g.box([.042,.446,.042], edge(x,turf+.211,-.22), timber.material);
      if (!i) continue;
      const rope = Array.from({length: 13}, (_,k) => {
        const t = k/12;
        return edge(x-1.69*t, turf+.386-.39*t*(1-t), -.22);
      });
      timber.chain(rope, .012, 5);
    }
    for (const part of parts) part.flush();
    return group();
  },
};
