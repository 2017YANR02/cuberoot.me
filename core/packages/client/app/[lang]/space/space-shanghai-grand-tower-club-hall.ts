import type { Vec3 } from './space-state';
import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { between, offsetPoint, type Point } from './space-shanghai-block';
import { clubFloor, clubHead, clubSill, type ClubPlan } from './space-shanghai-grand-tower-club-plan';
import { joinery } from './space-shanghai-grand-tower-club-detail';

// Rectangular fan in three marbles. Every wedge shares its edge with its
// neighbour and the adjacent carpet, rather than sitting on top of it.
function radialInlay(k: Studio) {
  const { m } = k, { face } = joinery(k);
  const x = 9.12, z = 4.90, a = 4.65, d = 2.04;
  const perimeter: Point[] = [];
  for (let i = 0; i < 8; ++i) perimeter.push([-a + 2 * a * i / 8, -d]);
  for (let i = 0; i < 4; ++i) perimeter.push([a, -d + 2 * d * i / 4]);
  for (let i = 0; i < 8; ++i) perimeter.push([a - 2 * a * i / 8, d]);
  for (let i = 0; i < 4; ++i) perimeter.push([-a, d - 2 * d * i / 4]);
  function wedge(p: Point, q: Point, mat: THREE.Material) {
    face(mat, 11, 2, (u, v) => {
      const f = .18 + .82 * u, [dx, dz] = between(p, q, v);
      return [x + f * dx, 0, z + f * dz];
    });
  }
  perimeter.forEach((p, i) => {
    const q = perimeter[(i + 1) % perimeter.length];
    if (i % 2) wedge(p, q, m.shale);
    else {
      const mid = between(p, q, .48);
      wedge(p, mid, m.shell);
      wedge(mid, q, m.terrazzo);
    }
  });
  k.add(m.shale, new THREE.PlaneGeometry(a * .36, d * .36, 4, 2).rotateX(-pi / 2), x, 0, z);
}

function finishes(k: Studio, plan: ClubPlan) {
  // The opaque spandrel continues below the clear glass. Recess the
  // slab edge by 24 mm, including the two mitres at the northern end.
  const floor = plan.floor.map((_, i) => offsetPoint(plan.floor, i, .024));
  const depth = floor[3][1];
  const { m, add, strip } = k, { board, face } = joinery(k);
  const widthAt = (z: number) => {
    const n = z <= floor[2][1] ? 1 : 2;
    const [x1, z1] = floor[n], [x2, z2] = floor[n + 1];
    return x1 + (x2 - x1) * (z - z1) / (z2 - z1);
  };
  const zone = (mat: THREE.Material, start: number, end: number, left: number, right?: number) => {
    const across = Math.ceil(((right ?? widthAt(start)) - left) / .31), down = Math.ceil((end - start) / .31);
    face(mat, across, down, (u, v) => {
      const z = start + v * (end - start);
      return [left + u * ((right ?? widthAt(z)) - left), 0, z];
    });
  };
  // The finish zones form the top of a single closed floor plate.
  const plate = new THREE.Shape(floor.map(([x, z]) => new THREE.Vector2(x, z)));
  add(m.wenge, new THREE.ShapeGeometry(plate).rotateX(pi / 2), 0, -.172, 0);
  floor.forEach((a, i) => strip(m.wenge, 1, (u, high) => {
    const [x, z] = u ? a : floor[(i + 1) % floor.length];
    return [x, high ? 0 : -.172, z];
  }));
  zone(m.pearl, floor[0][1], 2.86, 0);
  zone(m.pearl, 2.86, 6.94, 0, 4.47);
  radialInlay(k);
  zone(m.pearl, 2.86, floor[2][1], 13.77);
  zone(m.pearl, floor[2][1], 6.94, 13.77);
  zone(m.oak, 6.94, depth, 0);
  for (const z of [2.86, 6.94]) {
    const w = z === 2.86 ? 9.3 : widthAt(z) - .06;
    board(m.gold, z === 2.86 ? 9.12 : w / 2, .001, z, w, .003, .021);
  }
  for (const x of [4.47, 13.77]) board(m.gold, x, .001, 4.9, .016, .003, 4.06);
  for (const z of [2.68, 2.757]) board(m.linen, 9.12, .001, z, 9.28, .003, .018);
  // Two rows of tapering scrolls woven into the window carpet.
  for (let i = 0; i < 14; ++i) {
    const x = .78 + 1.246 * i;
    for (const s of both) strip(s > 0 ? m.grey : m.ochre, 26, (t, high) => {
      const a = t * 7.04 + (i % 2 ? .75 : 2.56);
      const r = .041 + .217 * t + (high ? .007 + .029 * Math.sin(t * pi) : 0);
      return [x + 1.32 * r * Math.cos(a), .001, 1.517 + .821 * s + r * Math.sin(a)];
    });
  }
  // The broad ceiling is continuous across the oblique north return.
  for (const [a, b] of [[floor[0][1], floor[2][1]], [floor[2][1], depth]]) {
    face(m.plaster, 43, 13, (u, v) => {
      const z = b - v * (b - a);
      return [u * widthAt(z), 2.966, z];
    });
  }
  for (const [z, d] of [[.345, .148], [2.665, .24], [4.435, .26], [6.475, .286], [9.26, .232]]) {
    const w = widthAt(z) - .256;
    board(m.glow, w * .5, 2.926, z, w, .077, d);
  }
  // Long, offset plaster blades with recessed amber coves and a narrow
  // return slot down each bay, matching the dining room photograph.
  for (const [a, b, y] of [[.372, 2.56, 2.815], [2.77, 4.32, 2.761], [4.55, 6.35, 2.805], [6.6, 9.19, 2.746]]) {
    const w = Math.min(widthAt(a), widthAt(b)) - .339;
    const z = (a + b) / 2, d = b - a;
    add(m.plaster, new THREE.PlaneGeometry(w, d, 43, 6).rotateX(pi / 2), w * .5, y, z);
    for (const sign of both) {
      board(m.plaster, w * .5, y + .034, z + sign * (d / 2 - .021), w, .072, .043);
      board(m.glow, w * .5, y + .078, z + sign * (d / 2 - .027), w, .014, .027);
    }
    board(m.plaster, w - .013, y + .033, z, .026, .068, d - .086);
    board(m.grey, w * .5, y - .002, z + .162, w, .006, .023);
    board(m.plaster, w * .5, y - .014, z + .195, w, .028, .038);
    for (let x = 1.2; x < w - .2; x += 2.49) {
      k.disc(m.gold, x, y - .006, z - .243, .055, .011, .055, 1, 10);
      k.disc(m.wick, x, y - .012, z - .243, .037, .006, .037, 1, 10);
    }
  }
}

// The raised fabric is gathered into three Roman folds above the view.
// Place every pane on the original facade plane and retain all outer fins.
function bay(k: Studio, start: Point, end: Point, count: number, module: number) {
  const { m, span, pane } = k, { board, face } = joinery(k);
  const sill = clubSill - clubFloor, head = clubHead - clubFloor;
  span(start, end, width => {
    const pitch = width / count;
    for (let i = 0; i < count; ++i) {
      const x = (i + .5) * pitch - width / 2;
      pane(x, (sill + head) * .5, 0, pitch, head - sill);
      board(m.wenge, x, .036, .105, pitch, .31, .194);
      board(m.walnut, x, .093, .201, pitch, .185, .028);
      board(m.gold, x, .053, .217, pitch, .012, .011);
      board(m.shell, x, .205, .134, pitch, .029, .254);
      board(m.wenge, x, 2.889, .119, pitch, .221, .208);
      board(m.bronze, x, head - .025, .047, pitch, .056, .073);
    }
    for (let j = 0; j <= count; ++j) {
      const x = j * pitch - width / 2;
      board(m.wenge, x, 1.496, .052, .082, 2.57, .092);
      board(m.gold, x, 1.491, .093, .017, 2.56, .012);
      if (j % module) continue;
      board(m.walnut, x, 1.484, .18, .243, 2.96, .343);
      board(m.washed, x, 1.477, .326, .308, 2.946, .192);
      board(m.wenge, x, .047, .42, .309, .094, .048);
      for (const y of [.485, 1.025, 1.565, 2.105, 2.645]) {
        board(m.grey, x, y, .424, .305, .005, .006);
      }
      if (j === count) continue;
      const w = pitch * module - .255;
      const drop = .245 + .066 * Math.sin(3.02 * j + .48);
      board(m.walnut, x + module * pitch / 2, 2.748, .186, w, .112, .236);
      board(m.grey, x + module * pitch / 2, 2.718 - drop / 2, .15, w, drop + .018, .012);
      for (let i = 0; i < 3; ++i) {
        const fold = (u: number, v: number): Vec3 => [
          x + .1275 + u * w,
          2.711 - (i + 1.165 * v) * drop / 3 - .021 * Math.sin(pi * u) ** 2 + .011 * Math.cos(6 * pi * u),
          .185 + (2 - i) * .019 + .043 * Math.sin(v * 2.21)];
        face(m.grey, 16, 4, fold);
        face(m.linen, 8, 2, (u, v) => {
          const [a, y, z] = fold(1 - u, v);
          return [a, y, z - .005];
        });
      }
      const u = x + .136;
      board(m.gold, u, 2.275, .274, .006, .862, .006);
      k.disc(m.gold, u, 1.824, .274, .013, .041, .013, .59, 7);
    }
  });
}

function column(k: Studio, x: number, z: number) {
  const { m } = k, { board, face } = joinery(k);
  board(m.wenge, x, 1.476, z, .709, 2.95, .709);
  for (let n = 0; n < 4; ++n) k.place(x, 0, z, n * pi / 2, () => {
    face(m.washed, 4, 11, (u, v) => [(u - .5) * .736, 2.96 - 2.866 * v, .368]);
    for (let j = 1; j < 6; ++j) board(m.grey, 0, .094 + j * .456, .369, .736, .005, .003);
    board(m.shale, 0, .047, .362, .739, .094, .024);
    board(m.gold, 0, .094, .369, .738, .008, .011);
  });
}

export function clubHall(k: Studio, plan: ClubPlan) {
  const { floor } = plan, depth = floor[3][1];
  const { m } = k, { face, board } = joinery(k);
  finishes(k, plan);
  bay(k, floor[0], floor[1], plan.riverBays, 3);
  bay(k, floor[2], floor[3], plan.pearlBays, 2);
  // The three opaque returns face the room. The north tip remains
  // behind the diagonal art wall, clear of the original granite pier.
  for (const n of [1, 3, 4]) k.span(floor[n], floor[(n + 1) % floor.length], length => {
    const w = length - .094;
    board(m.wenge, 0, 1.475, .035, w, 3.08, .076);
    face(n === 1 ? m.linen : m.washed, Math.ceil(w / .3), 10,
      (u, v) => [w * (u - .5), 2.966 * (1 - v), .075]);
    for (let x = .91; x < w; x += .91) board(m.grey, x - w / 2, 1.474, .077, .006, 2.94, .005);
    board(m.walnut, 0, .059, .089, w, .118, .033);
    board(m.gold, 0, .12, .103, w, .011, .01);
    board(m.walnut, 0, 2.796, .111, w, .338, .099);
    board(m.gold, 0, 2.626, .137, w, .019, .063);
  });
  for (const x of [6.52, 11.77]) column(k, x, 6.85);
  for (const s of both) board(m.walnut, 9.12 + 2.17 * s, 1.417, depth - .104, .091, 2.828, .092);
}
