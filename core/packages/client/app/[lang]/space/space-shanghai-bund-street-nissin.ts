import * as THREE from 'three';
import { across, at, grade, hands, nissinKit, rect, type Nissin } from './space-bund-nissin-kit';
import { block, front, length, onFace, type Face, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';

// Guangdong Road entrance, ShanghaiNavi /miru/428 and SmartShanghai venue
// 7218. Scale the fittings against the existing 2.15 m flight and 540 mm
// column bases. The timber stand sits beside the steps in the 2015 view.
function hostStand({ box, g, m, relief }: Nissin, f: Face) {
  // Fit a shallow stand between the 147 mm plinth projection and the
  // innermost 490 mm walking line, allowing 175 mm for the body at this yaw.
  const stand = at(f, -1.416, .229);
  for (const side of hands) {
    for (const end of hands) {
      const x = side * .225, z = end * .056;
      box(stand, x, grade + .018, z, .035, .036, .03, m.bronze);
      box(stand, x, .746, z, .024, 1.021, .02, m.copper);
    }
    box(stand, side * .216, .81, 0, .019, .838, .113, m.wood);
  }
  box(stand, 0, .361, 0, .459, .065, .126, m.bronze);
  box(stand, 0, .809, .049, .431, .861, .02, m.wood);
  for (const x of [-.144, -.072, 0, .072, .144])
    box(stand, x, .802, .06, .005, .835, .004, m.bronze);
  box(stand, 0, 1.24, 0, .495, .038, .15, m.wood);
  box(stand, 0, 1.24, .074, .481, .018, .008, m.copper);
  // Rounded backboard and a rolled rim over the writing surface.
  relief(stand, [[-.227,1.233],[.227,1.233],[.227,1.473],[.214,1.495],
    [.196,1.501],[-.196,1.501],[-.214,1.495],[-.227,1.473]], -.073, .022, m.bronze);
  const rim = new THREE.CylinderGeometry(.012, .012, .415, 8).rotateZ(Math.PI / 2);
  onFace(g, stand, rim.translate(0, 1.5, -.061), m.copper);
}

// Both grille leaves are held against the reveals. Their lower rails clear
// the climbing interior flight, and the original landing stays unobstructed.
function grille({ box, g, m, bar, round }: Nissin, f: Face, side: number) {
  const x = side * 1.087;
  const leaf = across(f, [x, -1.346 - side*.54], [x, -1.346 + side*.54]);
  for (const s of hands) {
    box(leaf, s*.513, 2.069, 0, .058, 1.938, .048, m.bronze);
    const y = s < 0 ? 1.178 : 2.948;
    round(leaf(side*.52, y, .017), .025, .131, m.copper, 8);
    box(leaf, 0, y, .005, 1.005, .064, .045, m.bronze);
    for (const u of [.178,.351]) {
      box(leaf, s*u, 2.059, .008, .028, 1.736, .032, m.bronze);
      for (const h of [1.43, 2.475])
        box(leaf, s*u, h, .021, .063, .055, .043, m.copper);
    }
    bar(leaf(s*.49, 1.196, .015), leaf(0, 1.491, .015), .023, m.copper);
    bar(leaf(s*.49, 2.915, .027), leaf(0, 2.509, .027), .021, m.bronze);
  }
  for (const y of [1.497, 2.5]) box(leaf, 0, y, .001, .983, .033, .042, m.bronze);
  const ring = new THREE.TorusGeometry(.177, .021, 5, 20).scale(1, 1.18, 1);
  onFace(g, leaf, ring.translate(0, 2.712, .032), m.copper);
  box(leaf, 0, 2.503, .026, .041, .268, .052, m.copper);
  const drop = new THREE.OctahedronGeometry(.058).scale(1, 1.63, .64);
  onFace(g, leaf, drop.translate(0, 2.368, .029), m.copper);
}

function transom({ box, m, relief }: Nissin, f: Face) {
  // Nested bronze angles follow the head of the existing glass. Keep the
  // illuminated pendant and the lower edge behind the glass canopy visible.
  for (const [w, top, out] of [[.956, 5.006, -.696], [.842, 4.918, -.658], [.728, 4.819, -.624]]) {
    const t = .024;
    const frame: Plan = [[-w,4.133],[-w,top],[w,top],[w,4.133],[w-t,4.133],
      [w-t,top-t],[t-w,top-t],[t-w,4.133]];
    relief(f, frame, out, .043, m.bronze);
    for (const side of hands) {
      const u = side * (w-t/2);
      relief(f, [[u-.05,top-.012],[u,top-.062],[u+.05,top-.012],[u,top+.038]],
        out+.031, .027, m.copper);
      box(f, u, 4.156, out-.036, .047, .053, .126, m.copper);
    }
  }
  for (const side of hands)
    box(f, side*.194, 4.939, -.685, .028, .274, .116, m.bronze);
}

// Paired Hengfeng Bank portals on the Bund. Recessed mouldings and the
// short returns on the dentil course in the close-up at meipian.cn/5217lfun.
function bankJoinery({ relief, m }: Nissin, f: Face) {
  for (const side of hands) {
    for (const [offset, w] of [[.461, .254], [.82, .347]]) {
      const x = side*offset;
      relief(f, rect(x, w-.024, 3.596, 4.009), -.702, .028, m.bronze,
        [rect(x, w-.082, 3.636, 3.972)]);
    }
  }
  for (let i = -8; i <= 8; i++) {
    const bay = at(f, i*.13);
    relief(bay, [[-.044,3.432],[-.044,3.5],[.044,3.5],[.044,3.432],
      [.023,3.432],[.023,3.48],[-.023,3.48],[-.023,3.432]], -.644, .033, m.copper);
  }
}

const way = 178408821;
export const nissinStreet: ShanghaiSite = {
  key: 'nissinStreet',
  ways: [],
  requires: [way],
  build(lots, material, font) {
    const site = block('Bund 5 street joinery', [-1209.25, 1882.75], lots, material);
    const k = nissinKit(site, font);
    const p = site.outline(way);
    const lobby = front(p[4], p[1]), river = front(p[7], p[6]);
    const end = (length(p[7], p[6]) - 6.598) / 2;
    hostStand(k, lobby);
    transom(k, lobby);
    for (const side of hands) {
      grille(k, lobby, side);
      bankJoinery(k, at(river, end*side));
    }
    return site.group();
  },
};
