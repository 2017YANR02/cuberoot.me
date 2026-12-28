import * as THREE from 'three';
import { pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;

// The desk, dining chairs and breakfast islands share thin reveal strips.
// Only the broad faces and fabric need a dense grid for the baked light.
export function joinery(k: Studio) {
  const board = (mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number,
    pitch = 0, roll = 0) => {
    const piece = new THREE.BoxGeometry(w, h, d);
    if (pitch) piece.rotateX(pitch);
    if (roll) piece.rotateZ(roll);
    k.add(mat, piece, x, y, z);
  };
  const face = (mat: Mat, across: number, down: number,
    at: (u: number, v: number) => Vec3) => {
    const geometry = new THREE.PlaneGeometry(1, 1, across, down);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; ++i) p.setXYZ(i, ...at(.5 + p.getX(i), .5 - p.getY(i)));
    geometry.computeVertexNormals();
    k.add(mat, geometry);
  };
  const top = (mat: Mat, x: number, y: number, z: number, radius: number, n = 12) =>
    k.add(mat, new THREE.CircleGeometry(radius, n).rotateX(-pi / 2), x, y, z);
  return { board, face, top };
}

// Five lobes, with the ridged midrib standing clear of the lower surface.
// A small closed leaf stays visible from either side of the buffet.
function mapleLeaf(size: number, curl: number) {
  const edge = [[-.07, 0], [-.65, .18], [-.34, .3], [-.54, .68], [-.16, .48],
    [0, 1], [.18, .5], [.59, .68], [.31, .28], [.64, .12], [.06, 0]];
  const points = edge.flatMap(([x, z]) => [x * size, (curl * z * z - .12 * Math.abs(x)) * size, size * z]);
  points.push(0, size * .081, size * .28, 0, size * -.041, size * .28);
  const index = edge.flatMap((_, i) => {
    const j = (i + 1) % edge.length;
    return [11, i, j, 12, j, i];
  });
  const geo = new THREE.BufferGeometry();
  geo.setIndex(index);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(points.length * 2 / 3), 2));
  const flat = geo.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

export function mapleTree(k: Studio, x: number, base: number, z: number) {
  const { m, place, add, rod, turn, tone } = k;
  place(x, base, z, 0, () => {
    turn(m.jade, 0, 0, 0, [[.117, 0], [.125, .015], [.154, .28], [.139, .325], [.138, .366],
      [.147, .375], [.134, .383], [.127, .368], [.13, .326]], 1, 16);
    turn(m.gold, 0, 0, 0, [[.128, .034], [.132, .071]], 1, 16);
    joinery(k).top(m.wenge, 0, .328, 0, .132, 16);
    for (let i = 0; i < 12; ++i) {
      const t = i / 11, h = 1.27 - t * .6 + .065 * Math.sin(i * 4.9);
      const r = .09 + .462 * Math.sqrt(t);
      place(0, 0, 0, 2.39996 * i, () => {
        const fork: Vec3 = [.51 * r, .36 + .52 * (h - .36), .038];
        rod(m.walnut, [r * .114, .313, 0], fork, .017, .014, false);
        rod(m.walnut, fork, [r, h, 0], .009, .008, false);
        for (let j = 0; j < 8; j++) {
          const u = j / 7, a = 1.448 * j + i;
          const branch: Vec3 = [fork[0] + u * (r - fork[0]), fork[1] + u * (h - fork[1]), .038 * (1 - u)];
          const tip: Vec3 = [branch[0] + .062 * Math.cos(a), branch[1] + .05, branch[2] + .087 * Math.sin(a)];
          rod(m.walnut, branch, tip, .0045, .004, false);
          const color = [m.ochre, m.cabernet, m.ochre, m.petal, m.garnet][(3 * i + j) % 5];
          const leaf = mapleLeaf(.093 + .031 * Math.sin(i * 7 + a), .32 * Math.cos(a));
          tone(.9 + .098 * Math.sin(i + a), () =>
            add(color, leaf.rotateX(-.58 - .68 * Math.cos(a)).rotateY(a + .53), ...tip));
          if (j % 3) {
            const bud = mapleLeaf(.071 + .019 * Math.sin(a), -.24);
            add(j % 2 ? m.petal : m.ochre, bud.rotateX(-.26 - .68 * u).rotateY(-a - .8), ...branch);
          }
        }
      });
    }
  });
}

export function plant(k: Studio, x: number, z: number, scale: number) {
  const { m, rod, place, add, turn, tone } = k;
  place(x, 0, z, 0, () => {
    turn(m.walnut, 0, 0, 0, [[.167, 0], [.196, .035], [.252, .43], [.24, .46], [.209, .45],
      [.207, .41]], 1, 16);
    turn(m.gold, 0, 0, 0, [[.25, .403], [.253, .422]], 1, 16);
    joinery(k).top(m.wenge, 0, .413, 0, .212, 16);
    rod(m.walnut, [0, .392, 0], [.055, .46 + .86 * scale, -.03], .048);
    for (let i = 0; i < 19; ++i) {
      const a = i * 2.4, r = (.27 + .09 * Math.sin(a * 5)) * scale;
      const h = scale * (.48 + .49 * i / 18);
      place(0, 0, 0, a, () => {
        const f = (h - .192) / (.068 + .86 * scale);
        const bx = f * (.055 * Math.cos(a) - .03 * Math.sin(a));
        const bz = f * (-.055 * Math.sin(a) - .03 * Math.cos(a));
        rod(m.walnut, [bx, .2 + h, bz], [r, .408 + h, 0], .014, .012, false);
        for (let j = 0; j < 7; ++j) {
          const t = j * 2.4, u = .36 + .63 * j / 6, tilt = -.14 - .53 * Math.cos(t);
          const leaf = new THREE.SphereGeometry(1, 4, 3).scale(.054 * scale, .017, .112 * scale);
          const dz = .084 * scale * Math.cos(tilt);
          tone(.85 + .15 * Math.sin(t + a), () =>
            add(j % 4 ? m.leaf : m.olive, leaf.rotateX(tilt).rotateY(t),
              bx + (r - bx) * u + dz * Math.sin(t), .2 + h + .208 * u - .084 * scale * Math.sin(tilt),
              bz * (1 - u) + dz * Math.cos(t)));
        }
      });
    }
  });
}

// Brass bud vase with a single stem of yellow ranunculus, as on the
// white tablecloths in the Grand Tower lounge.
export function buds(k: Studio, x: number, y: number, z: number, count = 3) {
  const { m, turn, rod, add, ball } = k;
  turn(m.satin, x, y, z, [[.027, 0], [.035, .011], [.04, .07], [.027, .094], [.026, .109], [.018, .108]], 1, 10);
  turn(m.gold, x, y, z, [[.027, .102], [.027, .11]], 1, 10);
  for (let i = 0; i < count; ++i) {
    const dx = .03 * Math.cos(2.4 * i), dz = .026 * Math.sin(2.4 * i);
    const h = .189 + .026 * Math.cos(i * 4.52);
    rod(m.leaf, [x, y + .089, z], [x + dx, y + h, z + dz], .004, .003, false);
    add(m.leaf, new THREE.OctahedronGeometry(1).scale(.015, .032, .006).rotateZ(.88).rotateY(i * 2.4),
      x + dx, y + .143, z + dz);
    ball(i === 3 ? m.ochre : m.petal, x + dx, y + h, z + dz, .024, .019, .023, 5);
  }
}
