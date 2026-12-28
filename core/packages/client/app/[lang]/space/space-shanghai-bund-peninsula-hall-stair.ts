import * as THREE from 'three';
import { shanghaiShape } from './space-shanghai-geometry';
import type { Plan } from './space-shanghai-block';
import { aisle, gallery, pi, sides, type Hall } from './space-shanghai-bund-peninsula-hall-kit';

const foot = -42;
const run = 5.344;
const turn = foot - run;
const westWall = -50.786;
const count = 16;
const riser = gallery / (2 * count);

// The wide flight pinches in towards the sculpture. Two side flights
// return above the reception room. The same stations drive the steps,
// skirt, string course and handrail so they meet without a triangular gap.
function flight(h: Hall, branch: number) {
  const { main, m } = h;
  const station = (t: number) => ({
    x: branch ? turn + run * t : foot - run * t,
    z: aisle + branch * (2.927 + 1.088 * t * t + .083 * Math.sin(pi * t)),
    r: branch ? 1.019 : 1.66 + 1.003 * (1 - t) ** 2.2,
    y: gallery * .5 * ((branch ? 1 : 0) + t),
  });

  for (const s of sides) {
    const cheek = new THREE.BoxGeometry(run, 1, .176, count, 1, 1);
    const p = cheek.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const t = .5 + (branch ? 1 : -1) * p.getX(k) / run;
      const a = station(Math.max(0, Math.min(1, t)));
      p.setXYZ(k, a.x, p.getY(k) > 0 ? a.y + 1.012 : -.047, a.z + s * a.r + p.getZ(k));
    }
    cheek.computeVertexNormals();
    main.add(m.cream, cheek);
  }

  for (let i = 0; i < count; i++) {
    const a = station(i / count), b = station((i + 1) / count);
    const strip = (inset: number): Plan => [[a.x, a.z - a.r + inset], [a.x, a.z + a.r - inset],
      [b.x, b.z + b.r - inset], [b.x, b.z - b.r + inset]];
    main.add(m.black, new THREE.ShapeGeometry(shanghaiShape({ points: strip(.023) })).rotateX(-pi / 2), 0, b.y, 0);
    main.add(m.ash, new THREE.ShapeGeometry(shanghaiShape({ points: strip(.361) })).rotateX(-pi / 2), 0, b.y + .008, 0);
    const face = main.at(a.x, b.y, a.z, branch ? pi / 2 : -pi / 2);
    face.sheet(m.black, 0, -riser / 2, 0, a.r * 2 - .098, riser);
    face.sheet(m.ash, 0, -riser / 2, .004, a.r * 2 - .722, riser);
    face.box(m.gold, 0, -.009, .009, a.r * 2 - .23, .022, .022);
    for (const s of sides) {
      const az = a.z + s * a.r, bz = b.z + s * b.r;
      main.bar(m.gold, [a.x, a.y + 1.042, az], [b.x, b.y + 1.042, bz], .103, .164);
      for (const y of [.382, .857]) {
        main.bar(m.mould, [a.x, a.y + y, az - s * .094], [b.x, b.y + y, bz - s * .094], .051);
      }
      if (i % 3 === 0) main.box(m.mould, a.x, a.y + .622, az - s * .094, .042, .468, .029);
      else main.box(m.column, a.x, a.y + .621, az - s * .086, .035, .413, .021);
    }
  }
}

export function staircase(h: Hall) {
  const { main, m } = h;
  const width = foot - westWall;
  main.box(m.cream, westWall - .106, 4.382, aisle, .221, 8.764, 11.313);
  // Seal the pockets under the upper returns on both sides. Their ends
  // abut the ground-floor lobby directly above and beside the first step.
  for (const s of sides) {
    main.box(m.cream, foot - .094, gallery / 2, aisle + s * 4.173, .191, gallery, 2.821);
    main.box(m.mould, foot + .017, 2.387, aisle + s * 4.191, .058, 4.714, 2.268);
    for (let k = -4; k <= 4; k++)
      main.box(m.column, foot + .036, 2.323, aisle + s * 4.191 + k * .203, .048, 4.236, .091);
    main.tile(m.black, (foot + turn) / 2, -.001, aisle + s * 4.082, run, 3.142);
  }
  main.tile(m.cream, westWall + width / 2, 8.704, aisle, width, 11.295, 1.1, true);
  const landing = (turn + westWall) / 2, band = turn - westWall;
  main.box(m.black, landing, gallery / 2 - .126, aisle, band, .252, 10.881);
  main.box(m.cream, turn - .126, 1.147, aisle, .242, 2.304, 10.877);
  for (const s of sides) {
    main.box(m.cream, westWall + width / 2, 4.337, aisle + s * 5.611, width, 8.754, .219);
    main.tile(m.gold, landing, gallery / 2 + .008, aisle + 5.059 * s, band - .053, .035);
    for (let i = 0; i < 5; i++) {
      const f = main.at(-49.754 + 1.683 * i, 0, aisle + s * 5.49, s < 0 ? 0 : pi);
      f.box(m.mould, 0, 6.134, 0, 1.518, 4.147, .109);
      f.sheet(m.curtain, 0, 6.127, .059, 1.352, 3.883);
      f.box(m.gold, 0, 7.967, .077, 1.219, .032, .041);
      for (let j = -3; j <= 3; j++) f.box(m.cream, .184 * j, 6.096, .081, .068, 3.659, .059);
    }
  }
  for (const branch of [0, ...sides]) flight(h, branch);
  for (const s of sides) {
    // Both rails terminate at one stone newel on the landing.
    const post = main.at(turn, gallery / 2, aisle + s * 1.784);
    post.box(m.mould, 0, .514, 0, .237, 1.056, .439);
    post.box(m.gold, 0, 1.057, 0, .267, .098, .471);
    post.box(m.cream, 0, .084, 0, .269, .187, .464);
  }

  const upper = main.at(foot, gallery, aisle, -pi / 2);
  upper.box(m.mould, 0, .492, .045, 5.827, .994, .176);
  upper.box(m.gold, 0, 1.025, .042, 5.861, .065, .182);
  for (let i = -9; i <= 9; i++) upper.box(m.cream, i * .289, .477, .154, .116, .742, .048);

  const wall = main.at(westWall + .076, gallery / 2, aisle, -pi / 2);
  wall.sheet(m.curtain, 0, 3.304, .035, 4.675, 4.894);
  for (const s of sides) {
    wall.box(m.gold, s * 2.322, 3.302, .097, .044, 4.847, .04);
    wall.box(m.opal, s * 2.713, 2.261, .077, .193, 2.732, .195);
  }
  // A small pierced bronze on the axial landing, on a black stone plinth.
  wall.box(m.black, 0, .423, .595, 1.179, .848, 1.04);
  wall.box(m.gold, 0, .844, .595, 1.188, .048, 1.049);
  for (let i = 0; i < 3; i++) {
    const geo = new THREE.TorusGeometry(.505, .094, 7, 26);
    geo.scale(1, 1.372, 1).rotateZ(.863 * i - .83).rotateY(.119 * i - .17);
    wall.add(i === 0 ? m.bronze : m.gold, geo, 0, 1.562, .591 + i * .141);
  }
  h.lamps.push(wall.point(0, 3.096, .902));
  main.box(m.opal, -45.611, 8.652, aisle, 6.92, .123, 2.419);
  for (const s of sides) main.box(m.mould, -45.611, 8.503, aisle + 1.264 * s, 7.163, .367, .18);
}
