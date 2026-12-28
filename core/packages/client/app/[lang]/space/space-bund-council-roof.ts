import * as THREE from 'three';
import { planPoint, type Face } from './space-shanghai-block';
import { range, sides, type Mat, type Council } from './space-bund-council-kit';

export function roof(k: Council) {
  const {
    g, plan, east, west, half, joint, wing,
    box, slab, sash, planting,
    stone, lintel, reveals, plinth, ink, pewter, bronze, glass,
  } = k;

  // Project both ends of the oblique rear wall onto the frontage axes.
  // The origin is its street midpoint, so the roof follows the lane.
  const [dx, dz] = planPoint(east, 1);
  const rear = (i: number) => {
    const [x, z] = plan[i];
    return { u: x * dx + z * dz, depth: x * dz - z * dx };
  };
  const a = rear(2), b = rear(3);
  const depth = (x: number) => a.depth + (b.depth - a.depth) * (x - a.u) / (b.u - a.u);
  const terrace = (x0: number, x1: number, edge: number, inset: number, y: number, h: number, m: Mat) => {
    g.extrude({ points: [
      planPoint(east, x0, edge), planPoint(east, x1, edge),
      planPoint(east, x1, -depth(x1) + inset), planPoint(east, x0, -depth(x0) + inset),
    ] }, y, h, m);
  };
  terrace(-half + .014, half - .17, -.23, .046, -.279, .235, plinth);
  // The opaque backing reaches the same 21.905 m datum. Stop it above
  // the two accessible shops, keeping the original full-depth infill
  // behind the neighbouring windows and the central stair.
  terrace(-half + .524, half - .54, -4.853, .513, 5.17, 16.735, ink);
  terrace(-11.102, 2.712, -4.853, .513, -.048, 5.233, ink);
  terrace(10.676, half - .54, -4.853, .513, -.048, 5.233, ink);
  terrace(-half + .058, half - .164, -.401, .125, 21.83, .255, plinth);
  terrace(-half + .415, half - .419, -.44, .294, 6.091, .128, ink);
  for (const s of sides) {
    const x = s * (half + joint) * .5;
    const left = x - wing / 2, right = x + wing / 2;
    terrace(left + .447, right - .451, -.597, .493, 21.775, 4.001, ink);
    terrace(left + .051, right - .154, -.085, .094, 25.731, .194, plinth);
    const d = depth(x) - .132;
    slab(x, 26.508, -.154, wing - .178, 1.196, .292, stone);
    slab(x, 26.036, -d + .096, wing - .337, .719, .309, stone);
    slab(x, 26.446, -d + .096, wing - .271, .102, .387, lintel);
    for (const t of sides) {
      const u = x + t * (wing / 2 - .326);
      const length = depth(u) - .225;
      slab(u, 26.146, -length / 2 - .042, .315, .526, length, stone);
      slab(u, 26.397, -length / 2 - .045, .338, .106, length, pewter);
    }
    // The two end walls step back to the recessed dining level.
    slab(s * (joint + .14), 24.403, -1.541, .314, 4.617, 3.045, stone);
    slab(s * (joint + .14), 26.638, -1.542, .347, .097, 3.072, lintel);
    const roofX = s * (joint + 4.295);
    slab(roofX, 26.346, -11.572, 4.14, .86, 3.29, pewter);
    slab(roofX, 26.824, -11.572, 4.263, .139, 3.443, plinth);
    for (const q of sides) {
      const u = roofX + q * .987;
      const disc = new THREE.CylinderGeometry(.739, .777, .119, 24);
      g.add(disc, ink, east(u, 26.948, -11.66));
      for (const j of range(11)) {
        const offset = (j - 5) * .127;
        slab(u, 27.019, -11.66 + offset, 2 * Math.sqrt(.538 - offset * offset), .033, .046, pewter);
      }
    }
  }

  // The street parapet hides most of this level from pedestrians. Its
  // recessed bank of glass, roof terrace and louvres read from above.
  terrace(-joint - .061, joint + .03, -3.251, .178, 22.077, 4.155, stone);
  const topFace: Face = (x, y, d = 0) => east(x, y, -2.825 + d);
  for (const i of range(7)) {
    const x = (i - 3) * 4.328;
    box(topFace, x, 24.073, -.382, 4.331, 4.013, .166, ink);
    for (const dx of [-.984, .984]) sash(topFace, x + dx, 22.276, 25.216, 1.846, 0,
      glass[(i + (dx < 0 ? 1 : 2)) % 4], 'dining');
    box(topFace, x, 24.019, -.072, .126, 3.784, .319, pewter);
    box(topFace, x, 25.633, -.105, 4.322, .833, .445, plinth);
    box(topFace, x, 22.191, -.211, 4.326, .214, .612, stone);
    if (i !== 6) box(topFace, x + 2.164, 24.026, -.179, .549, 3.869, .577, stone);
    // Set-back service lights, aligned with the roof-level frames.
    box(west, x, 24.467, -.124, 3.676, 1.324, .132, reveals);
    box(west, x, 24.468, -.067, 3.497, 1.219, .061, glass[(i + 2) % 3]);
    for (const dx of [-.874, 0, .874]) box(west, x + dx, 24.475, -.016, .066, 1.222, .079, pewter);
    box(west, x, 23.825, -.059, 3.767, .088, .264, stone);
  }
  slab(0, 26.156, -2.981, 31.125, .269, .713, lintel);
  for (const t of sides) {
    slab(t * 15.183, 24.026, -2.967, .615, 4.069, .56, stone);
    slab(t * 14.116, 22.421, -1.624, 2.287, .683, .622, bronze);
    planting(t * 14.116, 22.856, -1.461, 1.991, t + 113);
  }
  terrace(-joint, joint, -2.945, .022, 26.204, .141, plinth);
  slab(0, 27.966, -9.661, 28.812, 3.327, 9.521, pewter);
  slab(0, 29.701, -9.643, 29.111, .165, 9.87, plinth);
  for (const i of range(7)) {
    const x = (i - 3) * 4.052;
    slab(x, 27.907, -4.867, 3.133, 2.444, .165, glass[i % 3 === 0 ? 3 : 2]);
    for (const t of sides) slab(x + t * .523, 27.907, -4.762, .069, 2.477, .11, pewter);
    slab(x, 29.193, -4.819, 3.355, .159, .245, lintel);
    slab(x, 28.099, -14.456, 3.412, 2.401, .099, ink);
    for (const j of range(13)) slab(x, 27.03 + .174 * j, -14.526, 3.461, .061, .123, pewter);
  }
  for (const t of sides) {
    slab(0, 29.938, -9.668 + t * 4.799, 29.046, .36, .213, stone);
    slab(t * 14.421, 29.951, -9.662, .187, .369, 9.501, stone);
    slab(t * 6.993, 29.87, -8.663, 5.912, .277, 2.86, ink);
    for (const dx of range(6)) {
      const u = t * (4.557 + .969 * dx);
      slab(u, 30.011, -8.668, .861, .093, 2.715, glass[0]);
    }
  }
  for (const t of sides) {
    const a = east(t * 14.366, 27.332, -4.77);
    const b = east(t * 14.366, 27.332, -3.151);
    g.beam(a, b, .061, pewter);
    const z = -3.223;
    g.beam(east(t * 14.366, 26.302, z), east(t * 14.366, 27.345, z), .067, pewter);
  }
  slab(0, 27.32, -3.223, 28.71, .057, .063, pewter);
  for (const i of range(29)) slab((i - 14) * .982, 26.834, -3.223, .042, 1.032, .046, pewter);
}
