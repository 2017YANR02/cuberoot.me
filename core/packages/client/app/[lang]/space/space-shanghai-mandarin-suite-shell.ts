import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import type { Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { cloth, downlight, trim } from './space-shanghai-mandarin-suite-detail';

function curtains(k: Studio, start: number, width: number, z: number, sheer: boolean) {
  const { m } = k;
  const waves = Math.round(width / (sheer ? .047 : .082));
  const amplitude = sheer ? .021 : .053;
  function pleat(u: number, v: number): Vec3 {
    const pitch = 2 * pi * waves * u + .37 * Math.cos(9 * u + 2 * v);
    const flare = .014 * Math.sin(4 * u + v) + .045 * (u - .5) * v;
    return [start + width * u + flare,
      2.702 - v * (2.668 + .008 * Math.sin(3 * pitch)),
      z + amplitude * (Math.sin(pitch) + .16 * Math.cos(2 * pitch)) * (1 + .19 * v)];
  }
  const fabric = sheer ? m.silk : m.grey;
  cloth(k, fabric, waves * 7, 7, pleat);
  // A separate back face is visible from the promenade and adjacent bays.
  cloth(k, fabric, waves * 7, 3, (u, v) => {
    const [a, y, b] = pleat(1 - u, v);
    return [a, y, b - .004];
  });
  k.strip(sheer ? m.linen : m.wenge, waves * 7, (u, high) => {
    const [a, y, b] = pleat(u, high ? .979 : .984);
    return [a, y, b + .002];
  });
}

function fenestration(k: Studio, stations: Plan, span: number) {
  const { m, pane, box } = k;
  // Each glass leaf lies on the exact loft chord. The aluminium fins,
  // spandrel and external cover strips remain part of the tower mesh.
  for (let i = 1; i < stations.length; ++i) {
    k.span(stations[i - 1], stations[i], w => {
      pane(0, span * .5 - .112, 0, w, span);
      trim(k, m.plaster, 0, .082, .137, w + .003, .388, .248);
      trim(k, m.smoke, 0, .082, .009, w + .002, .386, .006);
      trim(k, m.shale, 0, .293, .144, w + .002, .036, .269);
      trim(k, m.wenge, 0, .039, .266, w, .079, .014);
      trim(k, m.bronze, 0, .319, .029, w, .018, .048);
      trim(k, m.wenge, 0, 3.063, .153, w + .004, .488, .282);
      trim(k, m.bronze, 0, 2.812, .029, w, .025, .046);
    });
  }
  stations.forEach(([x, z], index) => {
    const major = index === 2 || index === 4;
    trim(k, m.wenge, x, 1.576, z + .039, major ? .119 : .039, 2.537, .071);
    trim(k, m.bronze, x, 1.576, z + .077, major ? .097 : .019, 2.536, .007);
  });
  box(m.plaster, 3.905, 2.789, 1.14, 7.817, .25, 1.61);
  trim(k, m.wenge, 3.905, 2.791, .236, 7.812, .027, .094);
  trim(k, m.wenge, 3.905, 2.704, .324, 7.812, .024, .047);
  trim(k, m.plaster, 3.905, 2.785, .432, 7.817, .292, .082);
  for (const x of [.9, 2.03, 4.48, 5.83, 7.14]) downlight(k, x, 2.664, 1.24);
  // Pulled back on both sides of the main window. The narrower bay above
  // the round bath has a second track with deeper privacy curtains.
  curtains(k, .087, .41, .35, false);
  curtains(k, .385, .255, .277, true);
  curtains(k, 4.597, .28, .279, true);
  curtains(k, 4.767, .376, .35, false);
  curtains(k, 5.365, .464, .353, false);
  curtains(k, 7.102, .596, .376, false);
  box(m.walnut, 5.21, 1.335, .272, .236, 2.674, .551);
  trim(k, m.bronze, 5.205, 1.336, .553, .246, 2.672, .013);
}

export function envelope(k: Studio, stations: Plan, span: number) {
  const { m, box } = k;
  const depth = 7.764;
  // A continuous subfloor crosses both doorways. The tile and timber end
  // flush, with their edge hidden by a single brass threshold.
  trim(k, m.wenge, 3.905, -.081, 3.939, 7.81, .062, 7.65);
  k.add(m.oak, new THREE.PlaneGeometry(5.16, 7.65, 28, 41).rotateX(-pi / 2), 2.58, 0, 3.94);
  k.add(m.shell, new THREE.PlaneGeometry(2.65, 7.65, 14, 41).rotateX(-pi / 2), 6.485, 0, 3.94);
  trim(k, m.gold, 5.16, .001, 3.938, .014, .003, 7.646);
  k.add(m.plaster, new THREE.PlaneGeometry(7.839, 7.835, 31, 31).rotateX(pi / 2), 3.905, 2.913, 3.917);
  box(m.plaster, .009, 1.46, depth / 2, .109, 2.92, depth);
  box(m.plaster, 3.898, 1.46, 7.764, 7.79, 2.92, .102);
  box(m.shell, 7.8, 1.46, depth / 2, .12, 2.92, depth);
  trim(k, m.wenge, .076, .053, 3.993, .031, .107, 7.455);
  trim(k, m.wenge, 7.726, .053, 3.993, .033, .107, 7.455);
  trim(k, m.wenge, 3.905, .047, 7.701, 7.67, .094, .034);
  fenestration(k, stations, span);

  // Return-air slot across the room, with narrow angled blades and a
  // lowered section for the rails above the tub and the seating area.
  box(m.plaster, 3.898, 2.784, 2.014, 7.743, .273, .21);
  trim(k, m.piano, 2.592, 2.768, 2.122, 4.835, .171, .015);
  for (let j = 0; j < 8; ++j) box(m.bronze, 2.59, 2.686 + j * .021, 2.137, 4.83, .008, .026, 0, -.16);
  for (const x of [.36, 4.967]) {
    box(m.plaster, x, 2.817, 4.941, .653, .194, 5.66);
    for (const z of [2.633, 3.632, 4.65, 5.656, 6.741]) downlight(k, x + (x < 1 ? .13 : -.13), 2.72, z);
  }
  for (const z of [3.037, 4.59, 6.209, 7.248]) downlight(k, 5.903, 2.913, z);
  for (const x of [1.422, 2.604, 3.758]) downlight(k, x, 2.913, 6.581);
  // The desk and minibar face away from one another across the vestibule.
  box(m.walnut, 1.124, 1.451, 6.032, 2.142, 2.901, .113);
  for (const s of both) trim(k, m.wenge, 1.124 + .945 * s, 1.41, 5.965, .014, 2.807, .021);
  box(m.walnut, .091, 1.354, 5.599, .073, 2.708, .849);
  trim(k, m.wenge, 5.129, 1.369, 3.95, .153, 2.743, 3.305);
  for (const s of both) {
    const z = 3.95 + 1.648 * s;
    trim(k, m.bronze, 5.13, 1.366, z, .169, 2.732, .039);
    trim(k, m.gold, 5.046, 1.367, z, .012, 2.731, .015);
  }
  box(m.grey, 5.028, 1.321, 3.95, .061, 2.631, 3.237);
  trim(k, m.glow, 5.011, 2.652, 3.95, .038, .035, 3.205);
  box(m.walnut, 5.191, 2.802, 4.973, .156, .224, 5.68);
  trim(k, m.wenge, 5.044, .061, 3.95, .127, .119, 3.246);
}
