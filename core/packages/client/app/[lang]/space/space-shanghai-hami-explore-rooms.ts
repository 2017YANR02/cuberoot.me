import * as THREE from 'three';
import { bay, wings } from './space-bund-hami-kit';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { board, splitStone, spot, stock } from './space-shanghai-hami-explore-craft';
import { pavilionPlatform } from './space-shanghai-hami-explore-pavilion';

const wall = 4.45;
const back = -12.59;
const ceiling = 3.62;

// The south door has a 97 mm oak step beyond the granite. Both rooms
// use the end of their original landing as a datum and share no faces.
export function fitRoom(k: Studio, south: boolean) {
  const { m, place, tone } = k;
  const end = south ? -1.7365 : -1.741;
  const entry = south ? -2.5 : 2.5;
  const height = south ? 2.366 : 2.74;
  const ground = south ? m.shale : m.oak;
  const paint = south ? m.grey : m.washed;
  const depth = end - back, mid = (end + back) / 2;
  // Terminate the kiln bricks at the recessed skirt. A second walkable
  // surface inside the platform would let the visitor start below it.
  const p = pavilionPlatform;
  const x0 = p.x - p.w / 2 + .037, x1 = p.x + p.w / 2 - .037;
  const z0 = p.z - p.d / 2 + .037, z1 = p.z + p.d / 2 - .037;
  const beds = south ? [
    [-wall, x0, back, end], [x1, wall, back, end],
    [x0, x1, back, z0], [x0, x1, z1, end],
  ] : [[-wall, wall, back, end]];
  for (const [a,b,c,d] of beds)
    stock(k, m.wenge, (a + b) / 2, -.057, (c + d) / 2, b - a, .108, d - c);
  // Square kiln tiles in the pavilion, alternating four-board parquet in
  // the study. The 3 mm lower timber bed also supports the narrow joints.
  const cols = south ? 15 : 17, rows = south ? 18 : 21;
  const width = 2 * wall / cols, length = depth / rows;
  for (let i = 0; i < cols; ++i) for (let j = 0; j < rows; ++j) {
    const x = -wall + (i + .5) * width, z = back + (j + .5) * length;
    if (south) {
      for (const [a,b,c,d] of beds) {
        const l = Math.max(a, x - width / 2), r = Math.min(b, x + width / 2);
        const u = Math.max(c, z - length / 2), v = Math.min(d, z + length / 2);
        if (r - l < .004 || v - u < .004) continue;
        tone(.95 + .048 * Math.sin(i * 257 + j * 67), () =>
          board(k, ground, (l + r) / 2, 0, (u + v) / 2, r - l - .0027, v - u - .0027, .31));
      }
    } else {
      const along = (i + j) % 2;
      for (let a = 0; a < 4; a++) {
        const d = (a - 1.5) / 4;
        tone(.89 + .097 * Math.sin(11.03 * i + j ** 2 + a * 1.703), () =>
          board(k, ground, along ? x : x + d * width, 0, along ? z + d * length : z,
            (along ? width : width / 4) - .0017, (along ? length / 4 : length) - .0017));
      }
    }
  }

  // Dry lining stays clear of the old vestibule and of the skew party wall.
  // Only the exposed side needs a dense grid for the baked light. Set
  // the solid backing 3 mm away to leave the visible lining uninterrupted.
  function lining(finish: THREE.Material, x: number, z: number, w: number, a: number, thickness: number) {
    place(x, ceiling / 2, z, a, () => {
      const h = ceiling + .02;
      stock(k, finish, 0, 0, -(thickness + .003) / 2, w, h, thickness - .003);
      k.add(finish, new THREE.PlaneGeometry(w, h, Math.ceil(w / .46), Math.ceil(h / .46)));
    });
  }
  stock(k, m.plaster, 0, ceiling + .067, mid, 2 * wall + .13, .126, depth + .22);
  k.add(m.plaster, new THREE.PlaneGeometry(2 * wall + .08, depth + .22, 19, 23).rotateX(pi / 2), 0, ceiling, mid);
  lining(south ? m.olive : m.walnut, 0, back, wall * 2 + .12, 0, .132);
  for (const s of both) {
    lining(paint, s * wall, mid, depth + .063, s * pi / 2, .116);
    const low = s < 0 ? -wall : entry + .775, high = s < 0 ? entry - .775 : wall;
    lining(paint, (low + high) / 2, end - .1035, high - low + .003, pi, .111);
    stock(k, m.wenge, entry + .754 * s, height / 2, end - .049, .056, height + .014, .127);
    stock(k, m.wenge, s * (wall - .015), .051, mid, .03, .108, depth - .026);
    stock(k, m.wenge, (low + high) / 2, .05, end - .114, high - low - .068, .106, .024);
  }
  stock(k, paint, entry, (ceiling + height) / 2, end - .058, 1.561, ceiling - height + .024, .123);
  stock(k, m.wenge, entry, height - .017, end - .068, 1.523, .044, .126);
  stock(k, m.wenge, 0, .053, back + .0165, 2 * wall - .065, .112, .032);

  // The overhead fittings form two different lighting runs. The centre
  // of the south room is covered by the independent red sloping canopy.
  if (south) {
    for (let j = 0; j < 8; ++j) {
      const z = -2.81 - j * 1.218;
      const x = j === 0 || j === 7 ? 0 : 2.82;
      stock(k, m.washed, x, 3.604, z, x ? 2.96 : 8.51, .034, .038);
      spot(k, 1.976, z, 3.587, -.19);
      spot(k, 3.57, z, 3.587, .37);
      if (!x) {
        spot(k, -1.23, z, 3.587, -.31);
        spot(k, -3.33, z, 3.587, -.14);
      }
    }
    for (const z of [-3.68, -5.855, -8.005, -10.15]) spot(k, -4.075, z, 3.603, -.1);
  } else {
    for (const x of [-3.21, .088, 3.21]) {
      stock(k, m.wenge, x, 3.594, -7.195, .041, .054, 9.64);
      for (let j = 0; j < 5; j++) {
        const z = -3.094 - 1.934 * j;
        spot(k, x, z, 3.567, x * .096);
      }
    }
    for (const s of both) {
      place(s * 4.15, 3.454, -7.364, s * pi / 2, () => {
        stock(k, m.plaster, 0, .043, 0, 10.447, .087, .56, .64);
        stock(k, m.glow, 0, .09, .171, 10.192, .013, .026);
      });
    }
  }
}

// Narrow folded sheets are mounted behind the original north glass.
// The existing brand plaque and its clear perimeter remain legible.
// https://socialbeta.oss-cn-hangzhou.aliyuncs.com/upload/198147-1710398276.jpg
function bookWindow(k: Studio) {
  const { m, add, place } = k;
  place(bay, 1.44, -.363, 0, () => {
    stock(k, m.washed, 0, -.024, -.019, 2.731, .048, .358);
    stock(k, m.washed, 0, .268, -.15, 2.728, .531, .075);
    stock(k, m.silk, 0, .533, -.034, 2.754, .024, .326);
    for (const s of both) stock(k, m.glow, s * .717, .512, .115, 1.319, .014, .013);
    for (const [i, x] of [-1.056, -.715, -.322, .07, .472, .903].entries()) {
      for (const level of [0, 1]) {
        const u = x + level * .091;
        const amount = 5 + ((i * 7 + 2 * level) % 6), y = level * .545;
        for (let n = 0; n < amount; ++n) {
          const a = 2.81 * n + .93 * i + 1.81 * level;
          place(u + .018 * Math.cos(a), y + .0145 + n * .029, .047 + .016 * Math.sin(a), .073 * Math.sin(a), () => {
            stock(k, n % 4 ? m.silk : m.washed, 0, 0, 0, .292 + .017 * Math.sin(a * 2), .029, .195);
            if (n % 2) stock(k, m.maple, 0, .011, .099, .288, .0021, .006);
          });
        }
      }
    }
    const paper = new THREE.PlaneGeometry(.285, .196, 7, 2);
    const pos = paper.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i), v = pos.getY(i);
      pos.setXYZ(i, u, v, Math.sin(u * 16 + 4 * v) * .028 + .011 * Math.sin(15 * v));
    }
    paper.computeVertexNormals();
    for (const [i, [x, y, a]] of [[-1.061,1.837,-.58],[-.856,1.417,-.27],[-.693,1.065,.17],
      [.77,1.171,-.36],[1.164,1.534,.64]].entries()) {
      add(m.silk, paper.clone().rotateX(.42 + .21 * i).rotateZ(a), x, y, -.025);
      k.rod(m.bronze, [x, y, -.037], [x, 2.532, -.037], .0026, .0022, false);
    }
    paper.dispose();
    for (const [x, y] of [[-1.265,.584],[1.263,.584],[1.226,.039]]) {
      add(m.washed, new THREE.CylinderGeometry(.039, .039, .212, 10).rotateX(pi / 2), x, y, .045);
      add(m.walnut, new THREE.CircleGeometry(.019, 9), x, y, .152);
    }
    k.disc(m.silk, .566, .7755, .068, .044, .171, .044, 1, 10);
    for (let i = 0; i < 4; ++i)
      k.rod(m.piano, [.566, .85, .063], [.527 + i * .024, 1.104 + i * .011, .073], .0054, .0041, false);
  });
}

export function entranceDetails(k: Studio) {
  const { m } = k;
  bookWindow(k);
  // Use the surviving illuminated pedestal. Its stone top is 1.1765 m
  // above the street at the left jamb of the Songmont entrance.
  splitStone(k, m.shell, -wings - .498, 1.1765, -1.232, .296, .195, .252, 10);
  splitStone(k, m.washed, -wings - .506, 1.3715, -1.218, .212, .171, .161, 8, 2);
  // Recessed ceiling mouldings around the five original pendant rods.
  // https://socialbeta.oss-cn-hangzhou.aliyuncs.com/upload/198246-1708244752.jpg
  for (const [i, z] of [-.782, -1.995, -3.561, -5.173, -6.951].entries()) {
    const w = i < 2 ? 2.244 : 2.696, d = [1.025, 1.181, 1.471, 1.46, .634][i];
    for (let j = 0; j < 2; j++) {
      const a = w - j * .137, b = d - j * .137, y = 3.817 - j * .007;
      for (const s of both) {
        stock(k, m.washed, s * a / 2, y, z, .031, .033 + j * .018, b + .031);
        stock(k, m.washed, 0, y, z + s * b / 2, a - .033, .033 + j * .018, .031);
      }
    }
    k.disc(m.bronze, 0, 3.819, z, .062, .024, .062, .94, 12);
  }
}
