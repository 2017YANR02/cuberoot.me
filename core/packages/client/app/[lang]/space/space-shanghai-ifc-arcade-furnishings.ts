import * as THREE from 'three';
import {
  front, length, localFace, panel, planPoint, ribbon, type Face, type Plan, type Point,
} from './space-shanghai-block';
import {
  course, pedestal, type Arcade, type Mat,
} from './space-shanghai-ifc-arcade-kit';
import {
  axis, courts, L1, L2, L3, local, westEnd, westReturn, xyz, type ArcadePlan,
} from './space-shanghai-ifc-arcade-plan';
import type { Vec3 } from './space-state';

export function lamp({ g, m }: Arcade, p: Point, top: number) {
  const disc = (r: number, y: number, mat: Mat) =>
    g.add(new THREE.CircleGeometry(r, 8).rotateX(Math.PI / 2), mat, xyz(p, top - y));
  disc(.149, .008, m.bronze);
  disc(.086, .025, m.white);
}

// Take the orientation and height from the actual shopfronts. Leave the
// open wells and the oval ceiling of the long gallery clear of downlights.
function soffitLights(s: Arcade, path: Plan, north: boolean) {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i], b = path[i + 1], span = length(a, b);
    if (span < 5.3) continue;
    const high = north ? i < westEnd : i >= westReturn;
    const f = front(b, a);
    if (!high) lamp(s, planPoint(f, 0, 1.811), L2 - 1.088);
    if (north && i === 2) lamp(s, local(-156.38, 1625.95), L3 - 1.088);
    else lamp(s, planPoint(f, 0, high ? 1.92 : 1.581), L3 - 1.088);
  }
}

// Small radial stone joints at the main gallery curves. The strip
// follows the soffit line so it turns at the opening of each escalator.
function paving({ g, m }: Arcade) {
  for (const { rim } of courts) {
    course(g, rim, L1 + .004, 2.106, 2.135, m.inlay, true);
    for (const y of [L1, L2]) {
      course(g, rim, y + .004, -1.947, -1.929, m.inlay, true);
      for (let i = 1; i < rim.length; i++) {
        const a = rim[i - 1], b = rim[i];
        const f = front(b, a);
        const at = (u: number) => [f(u, y + .005, -1.925), f(u, y + .005, -1.053)];
        ribbon(g, at(.008), at(-.008), m.inlay);
      }
    }
  }
}

export function orchid({ g, m }: Arcade, centre: Vec3, phase: number, show: boolean) {
  const [x, y, z] = centre;
  // Staggered volumes, a thin rim and a planted inner bowl.
  pedestal(g, centre, [
    [.289, .004], [.271, .116], [.431, .672], [.414, .743], [.352, .746], [.343, .667],
  ], 12, m.ivory);
  pedestal(g, centre, [[.424, .653], [.436, .677], [.432, .709]], 12, m.brass);
  g.add(new THREE.CircleGeometry(.367, 12).rotateX(-Math.PI / 2), m.inlay, [x, y + .684, z]);
  for (let j = 0; j < 9; j++) {
    const f = localFace(x, z, j * 2.399963 + phase);
    const long = .613 + .181 * Math.sin(j * 7.19);
    const spread = (k: number) => [
      f(.016, y + .658, k * .041), f(long * .406, y + .991, k * .149),
      f(long * .746, y + .953, k * .116), f(long, y + .713, k * .009),
    ];
    const spine = spread(0);
    spine[1][1] += .041;
    spine[2][1] += .029;
    ribbon(g, spread(-1), spine, m.leaf);
    ribbon(g, spine, spread(1), m.leaf);
  }
  for (let j = 0; j < (show ? 4 : 2); j++) {
    const direction = j * 2.51 + phase;
    const f = localFace(x, z, direction);
    const h = y + 1.487 + Math.cos(j * 2.2 + phase) * .194;
    const stem = (k: number) => [
      f(.112, y + .674, k), f(.123, h - .266, k), f(.29, h, k),
      f(.481, h + .091, k), f(.698, h + .048, k),
    ];
    ribbon(g, stem(-.011), stem(.011), m.leaf);
    for (let i = 0; i < 3; i++) {
      const u = .291 + .203 * i;
      const at = f(u, h + [0, .091, .048][i], .003 * i);
      const petals = new THREE.CircleGeometry(.111, 10);
      const pos = petals.getAttribute('position');
      for (let k = 1; k < pos.count; k++) {
        const r = k % 2 ? 1 : .553;
        pos.setXYZ(k, r * pos.getX(k), r * pos.getY(k), k % 2 ? .047 : .016);
      }
      petals.computeVertexNormals();
      petals.rotateZ(i * .61).rotateX(-.36).rotateY(-direction);
      const bloom = (i + j) % 5 === 0 ? m.fabric : m.ivory;
      g.add(petals, bloom, at);
      g.add(new THREE.OctahedronGeometry(.045).scale(1.11, .931, .81), bloom, f(u, at[1], -.018));
      if (show) g.add(new THREE.OctahedronGeometry(.031), m.cognac, f(u, at[1], .04));
    }
  }
}

// The continuous padded seat curls around the planter. A recessed toe
// lets it read as furniture rather than a weight-bearing column.
export function ottoman({ g, m }: Arcade, p: Vec3, colour: Mat) {
  pedestal(g, p, [[1.039, .005], [1.039, .116], [1.121, .127], [1.121, .286]], 16, m.wood);
  pedestal(g, p, [[1.116, .23], [1.142, .247], [1.127, .283]], 16, m.brass);
  pedestal(g, p, [
    [1.129, .267], [1.175, .302], [1.183, .402], [1.119, .454], [.489, .454], [.451, .443],
  ], 16, colour);
  pedestal(g, p, [[.456, .419], [.498, .612], [.435, .663], [.386, .663]], 16, m.fabric);
}

export function settee({ g, m }: Arcade, f: Face, level: number) {
  panel(g, f, [2.148, .221, .629], [0, level + .116, 0], m.wood);
  panel(g, f, [2.263, .042, .689], [0, level + .244, 0], m.brass);
  for (const k of [-1, 0, 1]) {
    const top = level + .474;
    const curve = (u: number) => [
      f(u, level + .258, .348), f(u, top - .061, .387),
      f(u, top, .311), f(u, top, -.311), f(u, top - .061, -.387), f(u, level + .258, -.348),
    ];
    const right = k * .784 + .387, left = k * .784 - .387;
    const a = curve(left), b = curve(right);
    ribbon(g, a, b, m.claret);
    const end = (c: Vec3[], flip: boolean) => {
      const outside = [c[0], c[1], c[2]], inside = [c[5], c[4], c[3]];
      if (flip) ribbon(g, inside, outside, m.claret);
      else ribbon(g, outside, inside, m.claret);
    };
    end(a, true);
    end(b, false);
  }
}

export function furnishings(s: Arcade, plan: ArcadePlan) {
  const { m } = s;
  m.leaf.side = THREE.DoubleSide;
  soffitLights(s, plan.north, true);
  soffitLights(s, plan.south, false);
  paving(s);
  // Keep the central event spaces, all four comb plates and the route
  // through the two public entrances unobstructed.
  for (const [x, z, level, angle, round] of [
    [-160.82, 1634.67, L1, .811, false], [-141.4, 1663, L1, .49, true],
    [-92.17, 1693.05, L1, -.721, true], [-50.6, 1726.7, L1, .594, false],
    [-109.45, 1684.89, L2, .678, true], [-49.1, 1657.92, L2, -1.151, false],
  ] as const) {
    const f = axis(x, z, angle);
    const centre = f(0, level);
    orchid(s, centre, angle, round);
    if (round) ottoman(s, centre, x < -100 ? m.fabric : m.claret);
    else settee(s, localFace(...planPoint(f, 2.088), angle), level);
  }
}
