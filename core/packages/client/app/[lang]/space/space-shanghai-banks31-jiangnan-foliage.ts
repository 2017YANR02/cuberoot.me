import { BufferGeometry, Float32BufferAttribute, Vector3, type Material } from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import type { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// packedFoliage amplifies the shaded branch atlas by (5.15, 5.32, 3.15)
// in linear space. Match the Shiliupu / Tangqiao trees under that same
// pass, with a cooler tint in the understory and on the camphors.
export const foliage = {
  sun: 0x6a6184, hedge: 0x625b7e, light: .013,
} as const;

function cards(g: CityGeometry, leaves: Material, p: number[], n: number[], uv: number[]) {
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(p, 3));
  geo.setAttribute('normal', new Float32BufferAttribute(n, 3));
  geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.add(geo, plantMaterial(leaves));
}

// Maintain a continuous bole from the flared root through two staggered
// forks, then to the leader. Each branch carries its own cutouts. In
// particular, every stem passes through the last segment of real wood,
// including the low drooping sprays visible from the river walk.
export function broadleaf(g: CityGeometry, wood: Members, leaves: Material, [x, y, z]: Vec3,
  h: number, radius: number, compactTwigs = false) {
  let state = Math.round(x * 473 + z * 3271 + h * 797);
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  const heading = random() * Math.PI * 2;
  const girth = h * (.0144 + .0057 * random());
  const fork = .277 + .096 * random();
  const point = (t: number, dist: number, a: number): Vec3 =>
    [x + radius * dist * Math.cos(a), y + h * t, z + radius * dist * Math.sin(a)];
  const knee = point(.071, .028, heading);
  const mid = point(fork, .131, heading + .758);
  const high = point(fork + .158, .142, heading - .258);
  function taper(a: Vec3, b: Vec3, low: number, top: number, sides: number) {
    const at = ([u, v, w]: Vec3, r: number, i: number): Vec3 => {
      const t = heading + i * Math.PI * 2 / sides;
      return [u + girth * r * Math.cos(t), v, w + girth * r * Math.sin(t)];
    };
    for (let i = 0; i < sides; i++) {
      const u = at(a, low, i), v = at(a, low, i + 1);
      if (top) wood.quad(u, at(b, top, i), at(b, top, i + 1), v);
      else wood.triangle(u, b, v);
    }
  }
  taper([x, y - .164, z], knee, 1.694, 1.05, 5);
  taper(knee, mid, 1.05, .777, 5);
  taper(mid, high, .777, .456, 5);
  const p: number[] = [], n: number[] = [], uv: number[] = [];
  for (let j = 0; j < 5; j++) {
    const yaw = heading + j * 2.4 + random() * .51;
    const level = j === 4 ? .731 : .486 + j * .044 + .053 * random();
    const reach = j === 4 ? .078 : .362 + .105 * random();
    const join = j < 2 ? mid : high;
    const end = point(level, reach, yaw);
    // For dense rows, run the four thin upper twigs directly to the
    // same leaf roots. The two trunk forks and all card poses survive.
    if (j < 4 && compactTwigs) taper(join, end, .519, 0, 3);
    else if (j < 4) {
      const bend = point(.48 * (join[1] - y) / h + .52 * level, reach * .681, yaw + .318);
      taper(join, bend, .519, .299, 3);
      taper(bend, end, .299, 0, 3);
    } else taper(join, end, .456, 0, 5);
    for (let i = 0; i < 6; i++) {
      const a = yaw + 2.398 * i + .356 * random(), c = Math.cos(a), s = Math.sin(a);
      const lift = (i + random()) / 6;
      const size = (.487 + .144 * random()) * radius;
      const along = size * Math.sqrt(1 - lift * lift);
      const up = (.418 * lift - .16) * h;
      const tilt = size * (.54 * random() - .27);
      const normal = new Vector3(end[0] - x + .67 * along * c, end[1] - y - h * .523 + up,
        end[2] - z + .67 * along * s).normalize();
      const corner = (u: number, tip: boolean) => {
        const t = tip ? 1 : -.313;
        p.push(end[0] + c * t * along - u * s * size * .532, end[1] + t * up + u * tilt,
          end[2] + s * t * along + u * c * size * .532);
        n.push(normal.x, normal.y, normal.z);
        uv.push(u < 0 ? .002 : .445, tip ? .005 : .995);
      };
      corner(-1, false); corner(1, false); corner(1, true);
      corner(-1, false); corner(1, true); corner(-1, true);
    }
  }
  cards(g, leaves, p, n, uv);
  return mid;
}

// The city already packs the CC0 tree_small_02 cutout. Its branch occupies
// U=.002..445 with the stem at V=.995. Send each card a normal pointing
// out of its crown, so opposite faces retain a coherent canopy in daylight.
// Seven leaves per cluster keep the existing 14-triangle shrub budget.
export function sprays(g: CityGeometry, leaves: Material, x: number, y: number, z: number,
  r: number, rise: number, count = 7) {
  let seed = Math.round(x * 991 + z * 3131 + y * 131);
  const sample = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const p: number[] = [], uv: number[] = [], n: number[] = [];
  const phase = sample() * Math.PI * 2;
  for (let i = 0; i < count; i++) {
    const lift = (i + sample() * .73) / count;
    const a = phase + i * 2.399963, c = Math.cos(a), s = Math.sin(a);
    const breadth = .384 + sample() * .138;
    const reach = .752 - .517 * lift * lift;
    const bottom = -.848 + .216 * lift, top = .317 + .631 * lift;
    const dir = new Vector3(c * reach, (lift + .22) * .724, s * reach).normalize();
    const corner = (side: number, end: boolean) => {
      const along = end ? reach + .173 : .283;
      const h = (end ? top : bottom) + .157 * side * Math.sin(2 * a);
      const span = breadth * (end ? .972 : 1.154);
      p.push(x + (c * along - s * side * span) * r, y + h * rise, z + (s * along + c * side * span) * r);
      n.push(dir.x, dir.y, dir.z);
      uv.push(side < 0 ? .002 : .445, end ? .005 : .995);
    };
    corner(-1, false); corner(1, false); corner(-1, true);
    corner(-1, true); corner(1, false); corner(1, true);
  }
  cards(g, leaves, p, n, uv);
}
