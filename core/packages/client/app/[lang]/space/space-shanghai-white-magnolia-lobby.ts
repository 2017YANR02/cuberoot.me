import * as THREE from 'three';
import {
  between, localFace, panel, ribbon, roundedPlan, scaled, wall,
  type Plan, type Point,
} from './space-shanghai-block';
import { atHeight, bays, both, ground, loop, plate, printFace, soffit, type Magnolia } from './space-shanghai-white-magnolia-kit';
import type { Vec3 } from './space-state';

function entrySign({ g, m, font }: Magnolia, x: number, z: number) {
  const sign = localFace(x, z, 0);
  g.add(printFace(font, 'SINAR MAS PLAZA', 1.38, .089), m.gold, sign(0, 1.78, .026));
  g.add(printFace(font, '上海白玉兰广场', 1.105, .116), m.gold, sign(0, 1.634, .026));
  for (let i = 0; i < 4; i++) {
    const rotate = (u: number, v: number) => {
      const a = i * Math.PI / 2;
      return sign(u * Math.cos(a) - v * Math.sin(a), 2.22 + u * Math.sin(a) + v * Math.cos(a), .042);
    };
    const corner = [rotate(-.118, .231), rotate(-.178, .249), rotate(-.218, .235), rotate(-.247, .191),
      rotate(-.246, .162), rotate(-.222, .101), rotate(-.197, 0), rotate(-.231, -.118)];
    for (let j = 1; j < corner.length; j++) g.beam(corner[j-1], corner[j], .035, m.gold);
  }
}

function entrance(k: Magnolia, ring: Plan) {
  const { g, m, rod, line } = k;
  const half = -ring[6][0], outer = ring[6][1], z = outer + .76;
  const lintel = 3.73;
  const fixed = ring.slice(6, bays - 5);
  wall(g, fixed, ground, lintel, m.clear, fixed, false);
  wall(g, ring, lintel, soffit, m.clear);
  for (let i = 0; i < bays; i += 2) {
    const a = ring[i], b = ring[(i + 2) % bays];
    const cut = i < 6 || i >= bays - 6;
    g.beam(atHeight(a, i < 6 || i > bays - 6 ? lintel : ground), atHeight(a, soffit), .112, m.frame);
    for (const y of [.381, 3.718, 5.105, 7.388, 9.41]) {
      if (cut && y < lintel) continue;
      g.beam(atHeight(a, y), atHeight(b, y), y === 5.105 ? .207 : .087, m.frame);
    }
  }
  // Two glazed drums flank a 3.1 m clear pair of held-open door leaves.
  // The gap continues through the glass, sill, threshold and interior mats.
  g.box([2 * half + .17, .26, 2.1], [0, lintel, z - .49], m.plaster);
  g.box([2 * half, .044, 1.86], [0, lintel - .145, z - .49], m.frame);
  g.box([2 * half - .28, .021, .054], [0, lintel - .172, z + .296], m.tube);
  g.box([2 * half + .15, .037, 3.63], [0, ground + .01, z - 1.078], m.charcoal);
  // One continuous shallow ramp meets the mat and the paved forecourt.
  const ramp = (s: number): Vec3[] => [[s * 2.1, .211, z + 2.55], [s * 2.1, ground + .0285, z + .737]];
  ribbon(g, ramp(-1), ramp(1), m.stone);
  for (const side of both) {
    const [start, end] = ramp(side);
    g.beam(start, end, .034, m.rail);
    const x = 5.18 * side;
    g.box([.14, 3.43, 1.52], [side * half, 1.99, z - .076], m.rail);
    for (const u of [1.62, 3.51, 6.85]) g.box([.082, 3.35, .138], [u * side, 1.96, z], m.frame);
    g.box([1.84, 3.31, .15], [2.57 * side, 1.967, z], m.metal);
    g.box([.59, 3.31, .045], [7.155 * side, 1.966, z], m.clear);
    const pivot = localFace(1.608 * side, z, -side * Math.PI / 2);
    panel(g, pivot, [1.55, 3.17, .038], [.78 * side, 1.97, 0], m.clear);
    for (const u of [0, 1.55]) panel(g, pivot, [.04, 3.19, .057], [u * side, 1.97, 0], m.rail);
    for (const y of [.413, 3.525]) panel(g, pivot, [1.56, .059, .061], [.78 * side, y, 0], m.rail);
    for (const dz of [-.086, .086]) {
      line(pivot(1.34 * side, .65, dz), pivot(1.34 * side, 2.46, dz), .036, m.rail);
    }
    for (const y of [.79, 2.31]) line(pivot(1.34 * side, y, -.086), pivot(1.34 * side, y, .086), .026, m.rail);
    const axis = z - .812;
    rod(x, axis, ground + .016, 3.52, .065, m.frame);
    rod(x, axis, 3.48, 3.604, 1.68, m.frame, 36);
    for (let n = 0; n < 3; n++) {
      const face = localFace(x, axis, n * Math.PI * 2 / 3 + .34);
      panel(g, face, [1.565, 3.098, .03], [.81, 1.924, 0], m.clear);
      for (const y of [.399, 3.438]) panel(g, face, [1.56, .057, .058], [.805, y, 0], m.rail);
      panel(g, face, [.045, 3.14, .064], [1.574, 1.928, 0], m.frame);
      panel(g, face, [1.56, .083, .042], [.805, 1.42, 0], m.gold);
    }
    for (const flip of both) {
      const arc: Plan = Array.from({ length: 13 }, (_, i) => {
        const a = (i - 6) * Math.PI / 20;
        return [x + flip * 1.647 * Math.cos(a), axis + 1.647 * Math.sin(a)];
      });
      wall(g, arc, .309, 3.493, m.clear, arc, false);
      for (const p of [arc[0], arc[12]]) g.beam(atHeight(p, .32), atHeight(p, 3.506), .06, m.frame);
      for (let i = 1; i < arc.length; i++)
        g.beam(atHeight(arc[i-1], .36), atHeight(arc[i], .36), .075, m.rail);
    }
  }
  entrySign(k, 2.57, z + .071);
  g.box([.94, 1.46, .086], [-2.57, 1.84, z + .116], m.frame);
  g.box([.885, 1.35, .023], [-2.57, 1.84, z + .165], m.fabric);
  for (let i = 0; i < 9; i++) {
    g.box([i % 3 === 0 ? .54 : .36, .018, .016], [-2.65, 2.29 - .114 * i, z + .18], m.tube);
  }
  // Glass rain canopy with a bowed nose, ladder framing, and two pairs
  // of ties returning to the spandrel above the double-height lobby.
  const edge: Vec3[] = [], back: Vec3[] = [];
  for (let i = -12; i <= 12; i++) {
    const u = i / 12, a: Vec3 = [14.55 * u, 5.15, 19.022 + 1.005 * u * u];
    const b: Vec3 = [15.08 * u, 4.83, 20.22 + 9.85 * (1 - u * u) ** 1.53];
    back.push(a); edge.push(b);
    g.beam(a, b, .107, m.frame, .18);
    if (i > -12) {
      const q = edge[edge.length - 2];
      g.beam(q, b, .166, m.rail, .201);
      g.beam([q[0], q[1] - .077, q[2]], [b[0], b[1] - .077, b[2]], .05, m.tube);
    }
  }
  ribbon(g, back, edge, m.canopy);
  for (const t of [.32, .665]) {
    const point = (j: number): Vec3 => [0,1,2].map(i => back[j][i] + t * (edge[j][i] - back[j][i])) as Vec3;
    for (let j = 1; j < edge.length; j++) g.beam(point(j-1), point(j), .075, m.rail);
  }
  for (const s of both) for (const arm of both) {
    const x = 4.25 * s;
    const a: Vec3 = [x, 9.21, 19.42], b = edge[12 + s * 3 + arm * 2];
    line(a, b, .098, m.rail);
    if (arm === 1) line([a[0], a[1] + .138, a[2]], [a[0], a[1] - .21, a[2]], .262, m.rail);
  }
}

function gallery(k: Magnolia) {
  const { g, m, line } = k;
  const top = 4.83, z = 7.46, end = z - 27 * .33, x = -14.57;
  const rise = (top - ground) / 27;
  for (const s of both) {
    const u = x + .824 * s;
    for (let i = 0; i < 27; i++) {
      const y = ground + (i + 1) * rise, station = z - (i + .5) * .33;
      g.box([1.272, .223, .337], [u, y - .1115, station], m.charcoal);
      g.box([1.234, .009, .017], [u, y + .003, station + .141], m.gold);
    }
    g.box([1.321, .056, 1.12], [u, ground + .01, z + .572], m.frame);
    for (const sign of both) {
      const v = u + sign * .702;
      const path = (dh: number): Vec3[] => [[v, ground + dh, z + 1.09], [v, ground + dh, z],
        [v, top + dh, end], [v, top + dh, end - .96]];
      ribbon(g, path(.02), path(1.054), m.clear);
      const rail = path(1.061), skirt = path(.119);
      for (let i = 1; i < rail.length; i++) {
        line(rail[i-1], rail[i], .083, m.charcoal);
        g.beam(skirt[i-1], skirt[i], .114, m.rail, .17);
      }
      for (const p of [rail[0], rail[3]]) line(p, [p[0], p[1] - .988, p[2]], .086, m.charcoal);
    }
  }
  // Continuous sloping steel soffits carry both runs back to the slab.
  for (const offset of [-1.513, 0, 1.513]) {
    g.beam([x + offset, ground - .058, z - .16], [x + offset, top - .36, end], .144, m.frame, .346);
  }
  // The upper landing stops short of the outer curtain and is fully floored.
  g.box([8.37, .368, 12.62], [-14.425, top - .184, end - 6.31], m.plaster);
  for (const [a, b] of [
    [[-18.61,end], [-16.17,end]], [[-12.97,end], [-10.24,end]],
    [[-18.61,end-12.62], [-18.61,end]], [[-10.24,end-12.62], [-18.61,end-12.62]],
    [[-10.24,end-9], [-10.24,end-12.62]],
  ] as [Point, Point][]) {
    wall(g, [a,b], top, top + 1.1, m.clear, [a,b], false);
    line(atHeight(a, top + 1.11), atHeight(b, top + 1.11), .06, m.rail);
  }
  g.box([.14, 3.11, 3.5], [-10.674, top + 1.55, -5], m.frame);
  for (const s of both) g.box([.099, 3, 1.58], [-10.764, top + 1.5, -5 + .802 * s], m.rail);
}

function lifts({ g, m, font }: Magnolia) {
  const core = roundedPlan(localFace(0, 0, 0), 10.63, 10.84, 6, 96);
  const left = core.slice(27).concat(core.slice(0, 22));
  const full = core.slice(21, 28);
  wall(g, left, ground, soffit, m.plaster, left, false);
  wall(g, full, 3.87, soffit, m.plaster, full, false);
  for (const y of [1.38, 3.16, 4.93, 6.71, 8.53]) {
    const plan = y > 3.87 ? [...core, core[0]] : left;
    const strip = (d: number) => plan.map(([x, z]): Vec3 => [
      x * 1.0025, y + d + .39 * Math.sin(.138 * x - .142 * z), z * 1.0025,
    ]);
    ribbon(g, strip(-.036), strip(.036), m.tube);
  }
  const half = core[21][0];
  g.box([2 * half, .039, 13.929], [0, ground + .004, 3.829], m.stone);
  // Alternating polished black stone cross-bands and narrow champagne joints.
  for (let i = 0; i <= 4; i++) {
    const z = 9.81 - i * 3.11;
    g.box([2 * half - .04, .011, .778], [0, ground + .026, z], m.charcoal);
    for (const t of both) g.box([2 * half - .04, .009, .026], [0, ground + .025, z + .401 * t], m.rail);
  }
  for (const s of both) {
    const x = half * s;
    g.box([.215, 3.61, 14.08], [x, 2.073, 3.8], m.plaster);
    g.box([.18, .16, 14], [x - .087 * s, ground + .081, 3.8], m.frame);
    for (let i = 0; i < 4; i++) {
      const z = 8.27 - i * 3.11;
      g.box([.16, 3.404, 2.33], [x - .135 * s, 1.983, z], m.charcoal);
      for (const t of both) {
        g.box([.039, 3.036, .918], [x - .233 * s, 1.808, z + t * .47], m.frame);
        g.box([.048, 3.299, .057], [x - .245 * s, 1.946, z + t * 1.076], m.rail);
      }
      if (i < 3) {
        g.box([.019, 3.227, .023], [x - .114 * s, 1.964, z - 1.553], m.frame);
        g.box([.042, .294, .111], [x - .139 * s, 1.401, z - 1.736], m.frame);
        for (const y of [1.333, 1.461]) g.box([.016,.038,.039], [x - .168 * s, y, z - 1.736], m.tube);
      }
      g.box([.053, .087, .14], [x - .229 * s, 3.49, z], m.tube);
    }
    g.box([.079, .072, 13.92], [x - .136 * s, .469, 3.814], m.tube);
    g.box([.148, .083, 13.962], [x - .189 * s, 3.635, 3.808], m.tube);
    g.box([.278, 3.57, .18], [x - .017 * s, 2.064, 10.868], m.frame);
    // A pair of small brushed cylinders at the two elevator banks.
    g.add(new THREE.CylinderGeometry(.227, .221, .82, 12), m.gold,
      [s * (half - .417), ground + .424, 6.757]);
    g.add(new THREE.CylinderGeometry(.167, .167, .023, 12), m.charcoal,
      [s * (half - .417), ground + .835, 6.757]);
    g.box([.65, .18, 1.337], [1.69 * s, 1.207, 12.46], m.frame);
    g.box([.42, .9, 1.245], [1.69 * s, .722, 12.46], m.rail);
    g.box([.19, .033, .27], [1.69 * s, 1.31, 12.87], m.stair);
  }
  // Inclined directory on a free-standing plinth beside the entry.
  const u = half - .614;
  g.box([.469, .054, .331], [u, ground + .049, 10.313], m.rail);
  g.box([.042, 1.213, .054], [u, ground + .635, 10.313], m.rail);
  const plaque = (w: number, h: number, z: number, mat: THREE.Material) =>
    g.add(new THREE.BoxGeometry(w, h, .039).translate(0, 0, z).rotateX(-.534).rotateY(-.331),
      mat, [u, 1.539, 10.313]);
  plaque(.588, .707, 0, m.frame);
  plaque(.542, .665, .03, m.plaster);
  g.box([2 * half + .291, .215, .195], [0, 3.79, 10.861], m.frame);
  g.box([2 * half, 3.67, .2], [0, 2.116, -3.24], m.stone);
  g.box([2 * half - .658, 2.965, .082], [0, 1.998, -3.085], m.plaster);
  for (const s of both) g.box([.072, 3.282, .046], [s * (half - .392), 1.998, -3.037], m.tube);
  g.add(printFace(font, '1', .398, .641), m.frame, [0, 2.06, -3.006]);
  g.box([2 * half, .187, 14.06], [0, 3.818, 3.81], m.plaster);
  for (const z of [-1.82, .96, 3.71, 6.46, 9.21]) g.box([2 * half - .52, .042, .17], [0, 3.71, z], m.tube);
  g.box([.031,.106,.022], [3.72, 2.216, 10.853], m.charcoal);
  for (const [number, y] of [['67', 2.386], ['38', 2.056]] as const)
    g.add(printFace(font, number, .345, .217), m.charcoal, [3.72, y, 10.855]);
}

function atrium(k: Magnolia) {
  const { g, m, rod, planter } = k;
  // The cove, floor inlay and lift hall share a curved return at the corner.
  const ring = (r: number, y: number) => loop(roundedPlan(localFace(0, 0, 0), r, r + .28, 5.1, 96)
    .map(p => atHeight(p, y)));
  ribbon(g, ring(13.09, ground + .008), ring(10.66, ground + .008), m.stone);
  for (const r of [11.54, 12.9, 14.26, 15.62]) {
    const y = soffit - .127 + .018 * (r - 11.54);
    ribbon(g, ring(r, y), ring(r + .182, y), m.tube);
    ribbon(g, ring(r + .181, y), ring(r + .181, soffit + .02), m.plaster);
  }
  for (const s of both) {
    for (const u of [-15.1, -9.1, -2.96, 2.96, 9.1, 15.1]) {
      const depth = 17.17 + .0048 * u * u;
      for (const [x, z] of [[u, s * depth], [s * depth, u]]) {
        rod(x, z, ground, soffit + .035, .761, m.rail, 20, true);
        rod(x, z, ground, ground + .121, .79, m.frame);
        rod(x, z, soffit - .157, soffit + .014, .841, m.gold);
      }
    }
  }
  for (const p of roundedPlan(localFace(0, 0, 0), 17.59, 17.59, 5, 48))
    g.add(new THREE.CircleGeometry(.093, 8).rotateX(Math.PI / 2), m.tube, [p[0], soffit - .023, p[1]]);
  // A satin stone counter with a recessed toe and brass reveal.
  g.box([5.7, .14, .79], [8.76, .348, 13.44], m.charcoal);
  g.box([5.92, .88, .97], [8.76, .82, 13.44], m.stone);
  g.box([6.03, .078, 1.062], [8.76, 1.266, 13.44], m.plaster);
  g.box([5.97, .031, 1.01], [8.76, .445, 13.44], m.tube);
  for (const x of [7.54, 10.04]) {
    g.box([.083, .199, .14], [x, 1.38, 13.1], m.frame);
    g.box([.644, .397, .048], [x, 1.593, 13.1], m.frame);
  }
  planter(12.62, 13.33, ground, 1.28);
  planter(-10.41, 13.57, ground, 1.25);
  for (const z of [-11.68, 1.3, 5.9]) {
    g.box([1.05, .304, 3.47], [13.88, ground + .156, z], m.walnut);
    g.box([1.1, .171, 3.51], [13.88, ground + .378, z], m.fabric);
    g.box([.223, .57, 3.54], [14.322, ground + .668, z], m.fabric);
  }
}

export function magnoliaLobby(k: Magnolia, outline: Plan) {
  const { g, m } = k;
  // Only the tongue at the drop-off leaves the southern survey edge.
  const forecourt: Plan = [];
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i];
    if (z < 30 || Math.abs(x) > 8) { forecourt.push([x,z]); continue; }
    const meet = (a: Point, u: number) => between([x,z], a, (u - x) / (a[0] - x));
    const west = outline[(i + outline.length - 1) % outline.length], east = outline[(i + 1) % outline.length];
    forecourt.push(meet(west, -8.9), [-8.9,38.6], [8.9,38.6], meet(east, 8.9));
  }
  g.extrude({ points: forecourt }, -.026, .236, m.paving);
  const ring = plate(soffit);
  g.extrude({ points: scaled(ring, 1.005) }, .19, ground - .19, m.travertine);
  g.extrude({ points: ring }, soffit, .142, m.plaster);
  entrance(k, ring);
  gallery(k);
  lifts(k);
  atrium(k);
}
