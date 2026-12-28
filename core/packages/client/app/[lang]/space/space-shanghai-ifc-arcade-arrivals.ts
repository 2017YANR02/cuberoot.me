import * as THREE from 'three';
import { front, localFace, panel, planPoint, ribbon, wall, type Face, type Point } from './space-shanghai-block';
import { inscription, section, strip, type Arcade } from './space-shanghai-ifc-arcade-kit';
import { axis, L1, L2, L3, type ArcadePlan } from './space-shanghai-ifc-arcade-plan';
import type { Vec3 } from './space-state';
import { ifcDoors } from './space-shanghai-ifc-arcade-portals';

// Inside returns of the six original door bays. The original bronze pair
// in the chosen bay has been turned towards the lobby on floor pivots.
function vestibule(s: Arcade, face: Face, key: keyof typeof ifcDoors) {
  const { g, m } = s;
  const { pitch, bay, height, sill } = ifcDoors[key];
  const head = sill + height - .047, ceiling = (key === 'west' ? L3 : L2) - 1.088;
  for (let j = 0; j < 6; j++) {
    const a = (j - 3) * pitch;
    const f = front(planPoint(face, a + pitch, -.188), planPoint(face, a, -.188));
    panel(g, f, [pitch + .016, .193, .245], [0, head, -.049], m.bronze);
    panel(g, f, [pitch, .043, .09], [0, head - .083, -.181], m.warm);
    const clear = [planPoint(f, -pitch / 2), planPoint(f, pitch / 2)];
    wall(g, clear, head, ceiling, m.glass, undefined, false);
    if (j === bay) {
      for (const hand of [-1, 1]) {
        const span = pitch * .5 - .094;
        const pivot = planPoint(f, hand * (pitch / 2 - .117), -.061);
        const tip = planPoint(f, hand * (pitch / 2 - .254), -.061 - span);
        const flap = front(tip, pivot);
        const h = head - .154 - L1;
        wall(g, [pivot, tip], L1 + .062, head - .149, m.glass, undefined, false);
        for (const sign of [-1, 1]) {
          panel(g, flap, [.068, h, .083], [sign * (span / 2 - .024), L1 + h / 2 + .031, 0], m.nickel);
          panel(g, flap, [span, sign > 0 ? .091 : .157, .084], [0, sign > 0 ? head - .181 : L1 + .115, 0], m.bronze);
          const u = span / 2 - .177;
          g.beam(flap(u, L1 + .63, sign * .112), flap(u, L1 + 1.983, sign * .112), .041, m.brass, .041, true);
          for (const y of [.768, 1.845]) g.beam(flap(u, L1 + y), flap(u, L1 + y, sign * .115), .032, m.nickel);
        }
        panel(g, flap, [span, .027, .039], [0, L1 + 1.22, 0], m.nickel);
      }
      panel(g, f, [pitch - .164, .023, .258], [0, L1 + .002, -.048], m.nickel);
    } else {
      // These rear kickplates and pulls face the concourse. The original
      // closed leaves remain on the outward side of the curtain wall.
      panel(g, f, [pitch - .067, .132, .058], [0, L1 + .086, -.04], m.nickel);
      panel(g, f, [.058, head - L1, .072], [0, (head + L1) / 2, -.043], m.bronze);
      for (const hand of [-1, 1]) {
        panel(g, f, [.041, 1.22, .073], [hand * .141, L1 + 1.172, -.112], m.brass);
      }
      wall(g, clear, L1, head, m.glass, undefined, false);
    }
  }
  for (let j = -3; j <= 3; j++) {
    panel(g, face, [.154, ceiling - L1, .21], [pitch * j, (ceiling + L1) / 2, -.206], m.nickel);
  }
  // A recessed ribbed mat is segmented along the curved sill.
  for (let j = -2; j < 2; j++) {
    const x = pitch * (j + .5);
    panel(g, face, [pitch - .015, .015, 1.94], [x, L1 + .003, -1.979], m.inlay);
    for (let i = 0; i < 9; i++) {
      panel(g, face, [pitch - .01, .009, .03], [x, L1 + .012, -1.136 - i * .21], m.nickel);
    }
  }
  // A deep transom shields the inside of the entrance from the sign above it.
  const y = key === 'west' ? 6.632 : ceiling - .19;
  for (const shift of [-1, 1]) {
    const u = shift * pitch * 1.5;
    panel(g, face, [3 * pitch, .187, .45], [u, y, -.292], m.ivory);
    panel(g, face, [3 * pitch, .056, .128], [u, y - .108, -.413], m.warm);
  }
  if (key === 'east') {
    const rear = front(planPoint(face, -7.725, -.16), planPoint(face, 7.725, -.16));
    panel(g, rear, [15.45, 4.216, .166], [0, L2 + 2.107, .043], m.soffit);
    panel(g, rear, [15.45, .149, .285], [0, L2 + .112, .119], m.bronze);
    for (let k = -7; k <= 7; k++) {
      const y = L2 + 2.032 + .443 * Math.sin(.7 * k);
      panel(g, rear, [.389, 1.746 - .09 * Math.abs(k), .059], [k * .84, y, .16], k % 3 ? m.brass : m.nickel);
    }
  }
}

export function guide(s: Arcade, face: Face, y: number, level: string, direction: number) {
  const { g, m } = s;
  const h = y - .679;
  for (const post of [-1, 1]) panel(g, face, [.039, .48, .048], [post * 1.033, y - .23, 0], m.nickel);
  panel(g, face, [2.797, .551, .114], [0, h, 0], m.black);
  panel(g, face, [2.8, .023, .128], [0, h - .28, 0], m.brass);
  const reverse = front(planPoint(face, -1), planPoint(face, 1));
  for (const [f, sign] of [[face, direction], [reverse, -direction]] as const) {
    inscription(s, f, level, [-.893, h, .067], .56, .283, m.white);
    panel(g, f, [.019, .407, .013], [-.407, h, .062], m.grey);
    const icon = (u: number, v: number) => f(.093 + u, h + v, .079);
    g.beam(icon(-.21, -.119), icon(-.111, -.119), .047, m.white);
    g.beam(icon(-.111, -.119), icon(.115, .119), .047, m.white);
    g.beam(icon(.115, .119), icon(.211, .119), .047, m.white);
    g.beam(icon(-.081, .002), icon(-.081, .11), .032, m.white);
    g.add(new THREE.IcosahedronGeometry(.041), m.white, icon(-.081, .161));
    g.beam(f(.701, h, .076), f(1.12, h, .076), .046, m.white);
    for (const d of [-.126, .126]) {
      g.beam(f(.911 + .207 * sign, h, .076), f(.911 + .061 * sign, h + d, .076), .041, m.white);
    }
  }
}

// The long oval is the outline of the recessed ceiling. The suspended
// artwork sweeps across it in twisting gilded folds and faceted drops.
function chandelier({ g, m }: Arcade) {
  const f = axis(-158.63, 1630.44, .842), top = L3 - 1.096;
  const rim = Array.from({ length: 48 }, (_, i): Point => {
    const a = i * Math.PI / 24;
    return planPoint(f, 13.04 * Math.cos(a), 3.73 * Math.sin(a));
  });
  section(g, rim, [[.0, top + .008], [.0, top - .338], [-.35, top - .488], [-.46, top - .405], [-.46, top]], m.ivory, true);
  strip(g, rim, top - .096, top, .018, m.warm, true);
  strip(g, rim, top - .341, top - .281, .014, m.brass, true);
  for (const lane of [-1, 0, 1]) {
    const edge: Vec3[] = [], other: Vec3[] = [], hem: Vec3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, phase = 2 * Math.PI * t, bow = Math.sin(Math.PI * t);
      const across = 1.969 * Math.sin(phase + .21) * Math.sqrt(bow) + lane * (.627 + .313 * Math.cos(phase));
      const y = top - .492 - bow * (2.924 - .766 * Math.cos(phase + lane * .946)) + lane * .198;
      const angle = phase * 1.321 + lane * .48 - .301;
      const radius = .08 + (.322 + .153 * Math.sin(phase) ** 2) * bow;
      const at = (r: number) => f((t - .5) * 23.64, y + r * Math.sin(angle), across + r * Math.cos(angle));
      edge.push(at(-radius));
      other.push(at(radius));
      hem.push(at(radius + .029));
      if (i % 6 === 0) {
        const [x, , z] = at(0);
        g.beam(at(0), [x, top + .021, z], .021, m.nickel);
      }
      if (i === 0 || i === 48 || (lane === 0 && i % 2)) continue;
      const [x, h, z] = at(i % 2 ? radius : -radius);
      const drop = (.215 + .079 * Math.cos(i * .811)) * (.678 + .613 * bow);
      const gem = new THREE.OctahedronGeometry(1).scale(.089, drop, .086).rotateY(i * .65);
      g.add(gem, (i + lane) % 6 ? m.crystal : m.white, [x, h - drop + .011, z]);
    }
    ribbon(g, edge, other, m.silk);
    ribbon(g, other, hem, m.warm);
  }
}

export function arrivals(s: Arcade, plan: ArcadePlan) {
  vestibule(s, plan.west, 'west');
  vestibule(s, plan.east, 'east');
  chandelier(s);
  guide(s, axis(-111.98, 1677.32, -.682), L2 - 1.088, 'L1', -1);
  guide(s, axis(-70.33, 1680.72, .401), L3 - 1.088, 'L2', 1);
  guide(s, localFace(...planPoint(plan.east, 1.12, -6.8), .946), L2 - 1.088, 'L1', -1);
}
