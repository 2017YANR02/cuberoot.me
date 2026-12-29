import { Vector3 } from 'three';
import { between, type Point } from './space-shanghai-block';
import { courses, hall, level, pairs, point, portSite, spring, type Port } from './space-shanghai-bund-port-kit';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';

// HS&A, Port Authority Shanghai: the two curved skins stand apart above a
// tension-supported glass podium. Use the existing SIPG survey and grid.
// https://hsfacade.com/projects/commercial/port-authority-shanghai/
function riverBelts({ m, river, sash }: Port) {
  for (let n = 3; n < courses; n += 3) {
    const y = level(n);
    // Fold the edge of the belt below the existing luminous strip. The
    // cover ends short of the two blue-glass returns, where the gap closes.
    for (let i = 2; i < sash.length - 3; i++) {
      const a = point(river(i, .646), y - .093);
      const b = point(river(i + 1, .646), y - .093);
      const c = point(river(i + 1, .664), y - .182);
      const d = point(river(i, .664), y - .182);
      m.silver.quad(a, b, c, d);
      m.edge.quad(d, c, point(sash[i + 1], y - .234), point(sash[i], y - .234));
    }
    // The main diagonals converge on alternate six-bay centres every
    // third floor. A V-shaped pair of cleats carries each node back to
    // the inner spandrel. Keep all steel on the cavity side of the glass.
    for (let i = n % 6 || 6; i < sash.length - 2; i += 6) {
      const nose = point(river(i, .27), y - .22);
      for (const side of pairs) {
        const foot = between(sash[i], sash[i + side], .31);
        m.edge.strut(point(foot, y - .57), nose, .125, 4, .138);
      }
      m.slate.strut(point(river(i, .177), y - .24), point(river(i, .57), y - .24), .308, 4, .241);
    }
  }
}

// Two fine horizontal seams are visible on the unbranched stems in the
// CTBUH base photograph. Spacing is estimated. Align all eight flats with
// the existing 493 mm members and taper the returns into the steel.
// https://images.skyscrapercenter.com/building/sipg-building_ext_base_%28c%29terrimeyerboake.jpg
function stemJoints({ edge, slate }: Port['m'], a: Vec3, b: Vec3) {
  const foot = new Vector3(...a), head = new Vector3(...b);
  const axis = head.clone().sub(foot).normalize();
  const u = new Vector3(1, 0, 0).cross(axis).normalize();
  const v = axis.clone().cross(u);
  for (const t of [1 / 3, 2 / 3]) {
    const centre = foot.clone().lerp(head, t);
    const section = (i: number) => {
      const angle = i * Math.PI / 4;
      const radial = u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle));
      const at = (s: number, r: number): Vec3 => {
        const p = centre.clone().addScaledVector(axis, s).addScaledVector(radial, r);
        return [p.x, p.y, p.z];
      };
      return [at(-.019, .244), at(-.01, .251), at(.01, .251), at(.019, .244)];
    };
    let p = section(0);
    for (let i = 1; i <= 8; i++) {
      const q = section(i % 8);
      edge.quad(p[0], q[0], q[1], p[1]);
      slate.quad(p[1], q[1], q[2], p[2]);
      edge.quad(p[2], q[2], q[3], p[3]);
      p = q;
    }
  }
}

// KIN LONG Hardware Project Collection, p. 2, shows a tension rod and
// strut assembly. Joint profiles and locations are inferred from the
// three existing transoms and the forks of the ground-floor structure.
function podiumTies({ m, river, drum }: Port) {
  const forkY = 7.67;
  // The floor stops at the outer skin. Keep the cast shoes inside its
  // edge and return each bevel into the post without stacked end caps.
  function shoe(foot: Point, axis: Point, rise: number, radius: number, bore: number) {
    const top = between(foot, axis, .23 / (rise - hall));
    const rim = ([x, z]: Point, angle: number, h: number, r: number) =>
      point([x + r * Math.cos(angle), z + r * Math.sin(angle)], hall + h);
    for (let j = 0; j < 8; j++) {
      const a = Math.PI * j / 4, b = Math.PI * (j + 1) / 4;
      const left = rim(foot, a, .132, radius), right = rim(foot, b, .132, radius);
      m.slate.quad(rim(foot, a, 0, radius), left, right, rim(foot, b, 0, radius));
      m.silver.quad(left, rim(top, a, .23, bore), rim(top, b, .23, bore), right);
    }
  }
  for (let i = 5; i <= 59; i += 6) {
    const at = (y: number, out: number) => point(river(i, out), y);
    shoe(river(i, -.36), river(i, .12), forkY, .345, .219);
    // A saddle under each fork connects the outer post to the glass.
    // Skip the tapered ends of the skin by staying on the ten post axes.
    const fork = at(forkY, .12);
    stemJoints(m, at(hall, -.36), fork);
    const node = at(6.63, -1.75);
    m.edge.strut(node, fork, .122, 6);
    m.silver.strut(at(6.63, -.01), node, .089, 6);
    for (const y of [3.52, 6.63, 9.71]) {
      m.slate.strut(at(y, -1.759), at(y, -1.645), .161, 6);
      m.silver.strut(at(y, -1.648), at(y, -1.567), .112, 6);
    }
    const heel = at(3.52, -1.75), crown = at(9.71, -1.75);
    m.silver.strut(heel, at(3.52, -.15), .069, 6);
    m.edge.strut(crown, fork, .022);
    m.edge.strut(heel, fork, .022);
    for (const side of pairs) {
      const j = i + 3 * side;
      if ((i + 1) % 18 === 0) shoe(river(j, -.38), river(i, .24), spring, .371, .272);
      const sleeve = between(river(i, .12), river(j, .28), .084);
      m.slate.strut(fork, point(sleeve, fork[1] + (spring - fork[1]) * .084), .398, 8);
    }
    drum(m.silver, at(7.64, .12), .349, .41, .359, 8);
  }
}

// Inset the light in a sloping recess under each fork's existing soffit.
// Face the lens downward so it does not become a second bright skyline.
function recessedLights({ m, river }: Port) {
  m.cyan.material.opacity = .52;
  for (let i = 5; i <= 59; i += 6) {
    for (let j = i - 2; j < i + 2; j++) {
      const a = (d: number, h: number) => point(river(j, d), spring - h);
      const b = (d: number, h: number) => point(river(j + 1, d), spring - h);
      m.edge.quad(a(-.38, .19), b(-.38, .19), b(-.51, .329), a(-.51, .329));
      m.slate.quad(a(-.51, .329), b(-.51, .329), b(-.59, .287), a(-.59, .287));
      m.silver.quad(a(-.59, .287), b(-.59, .287), b(-.827, .287), a(-.827, .287));
      m.slate.quad(a(-.827, .287), b(-.827, .287), b(-.943, .329), a(-.943, .329));
      m.silver.quad(a(-.943, .329), b(-.943, .329), b(-1.02, .19), a(-1.02, .19));
      m.cyan.quad(a(-.549, .309), b(-.549, .309), b(-.887, .309), a(-.887, .309));
      if (j === i - 2) m.edge.quad(a(-.38, .19), a(-.51, .329), a(-.943, .329), a(-1.02, .19));
      if (j === i + 1) m.edge.quad(b(-1.02, .19), b(-.943, .329), b(-.51, .329), b(-.38, .19));
    }
  }
}

export const port26: ShanghaiSite = {
  key: 'north26Port', ways: [], requires: [177714724, 177714739],
  build(lots, material, font) {
    const port = portSite(lots, material, font);
    port.m.silver.material.name = 'SIPG | folded aluminium and bearing collars';
    port.m.edge.material.name = 'SIPG | tension trusses and belt soffits';
    port.m.slate.material.name = 'SIPG | fork sockets and base plates';
    port.m.cyan.material.name = 'SIPG | recessed podium lenses';
    riverBelts(port);
    podiumTies(port);
    recessedLights(port);
    const group = port.build();
    group.name = 'SIPG Tower | river curtain wall supports';
    return group;
  },
};
