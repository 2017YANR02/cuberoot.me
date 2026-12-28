import * as THREE from 'three';
import { panel } from './space-shanghai-block';
import { at, circle, polar } from './space-shanghai-tower-layout';
import { bay, rad, upper, type DamperKit } from './space-shanghai-sh-tower-damper-kit';

// Zhou et al., fig. 2 and section 3.1. Retain the tower's single moving mass,
// its four groups of three cables and the 9.1 m plinth. Below it the old
// model leaves 680 mm from structural floor to the underside of the mass.
export function magneticBrake(k: DamperKit) {
  const { g, m, lines, pin, disc } = k;
  const axle = (r: number, y: number, h: number, metal: THREE.Material, n = 64) =>
    pin([0, y, 0], [0, y + h, 0], r, metal, n);
  const rim = (r: number, inside: number, y: number, h: number, metal: THREE.Material, n = 64) =>
    g.extrude({ points: circle(r, n), holes: [circle(inside, n)] }, y, h, metal);
  // Aluminium support grid under the conductor. Centre plate 8 mm,
  // outer plate 30 mm, nominal centre and rim air gaps 22.5 and 6.5 mm.
  for (let i = -12; i <= 12; i++) {
    const dx = .31 * i, span = Math.sqrt(3.94 ** 2 - dx * dx);
    g.box([2 * span, .08, .08], [0, .045, dx], m.basalt);
    g.box([.08, .08, 2 * span], [dx, .122, 0], m.iron);
  }
  axle(2.35, .168, .008, m.copper);
  rim(4, 2.35, .162, .03, m.copper);
  // The 1,800 permanent magnets are represented by their common backing
  // and exposed perimeter. The actual blocks are hidden in the 22.5 mm gap.
  axle(2, .1985, .059, m.basalt);
  axle(1.91, .257, .049, m.iron);
  axle(.5, .305, .385, m.basalt, 32);
  rim(2.205, 2, .347, .205, m.iron);
  rim(2.247, 1.991, .337, .021, m.steel);
  rim(2.247, 1.995, .546, .023, m.steel);
  // Eight radial viscous restraints. Pivot eyes, sliding pistons, tie
  // rods, boots and separate outer stools are fixed to the building.
  for (let i = 0; i < 8; i++) {
    const f = bay(45 * i, 0, false);
    const rod = (u: number, y: number, a: number, b: number, diameter: number, metal: THREE.Material) =>
      lines(metal).strut(f(u, y, a), f(u, y, b), diameter, 10);
    panel(g, f, [.56, .06, .75], [0, .036, 4.835], m.basalt);
    panel(g, f, [.35, .402, .335], [0, .244, 4.882], m.iron);
    panel(g, f, [.475, .066, .488], [0, .387, 4.86], m.steel);
    for (const side of [-1, 1]) {
      panel(g, f, [.054, .229, .365], [.112 * side, .478, 4.84], m.iron);
      for (const dz of [-.26, .26])
        pin(f(.208 * side, .066, 4.835 + dz), f(.208 * side, .1, 4.835 + dz), .035, m.steel, 6);
    }
    rod(0, .45, 2.137, 3.188, .119, m.steel);
    rod(0, .45, 3.07, 4.447, .268, m.bronze);
    for (const z of [3.084, 4.398]) {
      pin(f(0, .45, z - .033), f(0, .45, z + .033), .16, m.iron);
    }
    for (const u of [-.09, .09]) rod(u, .55, 3.047, 4.44, .024, m.steel);
    rod(0, .45, 4.421, 4.835, .125, m.steel);
    pin(f(-.192, .468, 4.834), f(.192, .468, 4.834), .066, m.basalt);
    const sensor = bay(45 * i + 9, 5.134);
    panel(g, sensor, [.235, .042, .232], [0, .024, 0], m.iron);
    panel(g, sensor, [.075, .514, .078], [0, .29, 0], m.basalt);
    panel(g, sensor, [.203, .133, .233], [0, .593, 0], m.iron);
    disc(sensor, 0, .593, .118, .05, m.black, 10);
    disc(sensor, 0, .593, .121, .018, m.aqua, 8);
    const p = polar(5.134, rad(45 * i + 9));
    lines(m.black).chain([[p[0], .534, p[1]], sensor(.097, .461, -.19),
      sensor(.161, .083, -.37), sensor(.13, .012, -.51), at(rad(45 * i + 12), .014, 6.72)], .021, 6);
  }
  // Horizontal welds and bolted end plates finish the existing cylinder.
  // Keep the shadow gap between that mass and the stationary viewing deck.
  for (const y of [.735, 1.31, 3.84, 4.332]) {
    rim(4.601, 4.54, y, .052, m.basalt, 80);
    rim(4.613, 4.542, y + .04, .021, m.iron, 80);
  }
  for (let i = 0; i < 32; i++) {
    const f = bay(360 * (i + .5) / 32, 4.559, false);
    panel(g, f, [.052, 3.57, .034], [0, 2.556, 0], m.basalt);
    for (const y of [.889, 1.431, 3.777, 4.218]) disc(f, 0, y, .019, .018, m.iron, 6);
  }
  // One thin turned edge over the 126F plinth. The inherited dark
  // cylinder and brass cap have exactly the same radius at their joint.
  rim(4.566, 4.539, upper - .232, .231, m.gold, 96);
  // Four bristling cable shoes are visible from the 126F balustrade.
  // Keep them inside the 5.97 m floor opening. The base cable centres
  // and steel sleeves already belong to space-shanghai-tower-eye.
  for (let i = 0; i < 4; i++) {
    const f = bay(45 + i * 90, 4.339, false);
    panel(g, f, [1.335, 2.81, .655], [0, 2.91, .48], m.basalt);
    panel(g, f, [1.433, .171, .887], [0, 1.505, .395], m.iron);
    panel(g, f, [1.438, .125, .703], [0, 4.355, .492], m.iron);
    for (const side of [-1, 1]) {
      const u = .681 * side;
      panel(g, f, [.065, 2.654, .654], [u, 2.882, .488], m.iron);
      for (let j = 0; j < 8; j++) disc(f, .575 * side, 1.752 + .32 * j, .81, .039, m.steel, 6);
    }
    for (const col of [-1, 0, 1]) {
      const u = .391 * col, d = col ? -.003 : .014;
      panel(g, f, [.357, .106, .646], [u, upper + .074, d + .184], m.basalt);
      pin(f(u, upper + .116, d), f(u, upper + .234, d), .114, m.iron, 10, .079);
      panel(g, f, [.074, 2.69, .086], [u, 2.939, .826], m.black);
      lines(m.iron).strut(f(u, 4.342, .8), f(u, 4.717, .446), .103);
    }
  }
}
