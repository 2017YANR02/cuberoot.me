import * as THREE from 'three';
import { both, pi, type Studio } from './space-bund-regent-interiors-kit';
import { buds, joinery } from './space-shanghai-grand-tower-club-detail';

// Each medallion is canted back. The timber cross is visible on the
// outside only. A fan of champagne stripes is set into the blue fronts.
function medallion(k: Studio, design: number) {
  const { m, add, rod, strip } = k;
  const color = design === 1 ? m.aqua : design === 2 ? m.ochre : m.linen;
  const centre = .774;
  const lean = -.137;
  const panel = (mat: THREE.Material, geo: THREE.BufferGeometry, out: number) =>
    add(mat, geo.translate(0, 0, out).rotateX(lean), 0, centre, -.207);
  panel(m.walnut, new THREE.CylinderGeometry(.214, .214, .035, 28).rotateX(pi / 2), 0);
  panel(m.linen, new THREE.CircleGeometry(.192, 28).rotateY(pi), -.018);
  panel(color, new THREE.CircleGeometry(.195, 28), .019);
  for (const sign of both) {
    rod(m.walnut, [-.128 * sign, centre - .157, -.212], [.128 * sign, centre + .157, -.254], .028, .017, false);
    rod(m.walnut, [.177 * sign, .378, -.162], [.141 * sign, .63, -.188], .041, .035, false);
  }
  if (design !== 1) return;
  for (let i = -6; i <= 6; ++i) {
    const a = i * .252, x1 = .19 * Math.sin(a), y1 = .19 * Math.cos(a);
    strip(m.gold, 5, (t, side) => {
      const dx = (side ? -1 : 1) * (.001 + .005 * t);
      const x = x1 * t * t + dx, y = -.172 + (y1 + .172) * t;
      return [x, centre + y * Math.cos(lean) - .021 * Math.sin(lean),
        -.207 + y * Math.sin(lean) + .021 * Math.cos(lean)];
    });
  }
}

function chair(k: Studio, design: number) {
  const { m, rod, turn, disc, tube } = k;
  for (const s of both) {
    for (const t of both) {
      const a = .207 * s, z = .18 * t;
      rod(m.walnut, [a, .038, z], [.166 * s, .395, .151 * t], .035, .034, false);
      disc(m.bronze, a, .023, z, .023, .046, .021, .85, 6);
    }
    rod(m.walnut, [.218 * s, .404, .142], [.237 * s, .592, .169], .031, .036, false);
    tube(m.walnut, [[.236 * s, .578, .165], [.241 * s, .609, .17], [.243 * s, .622, -.018],
      [.226 * s, .633, -.138], [.157 * s, .647, -.19]], .019, 6);
  }
  disc(m.walnut, 0, .385, 0, .236, .064, .212, 1.027, 14);
  turn(m.linen, 0, .41, 0, [[.222, 0], [.244, .016], [.239, .057], [.218, .069], [.108, .074]], .904, 16);
  k.add(m.linen, new THREE.CircleGeometry(.108, 16).rotateX(-pi / 2).scale(1, 1, .904), 0, .484, 0);
  medallion(k, design);
}

function tablecloth(k: Studio) {
  const { m, place, disc, box } = k, { board, face } = joinery(k);
  disc(m.bronze, 0, .018, 0, .283, .036, .283, .935, 16);
  disc(m.gold, 0, .045, 0, .158, .023, .158, .7, 14);
  disc(m.wenge, 0, .38, 0, .093, .662, .093, .81, 10);
  board(m.walnut, 0, .715, 0, 1.039, .071, .897);
  box(m.silk, 0, .75, 0, 1.06, .018, .92);
  for (let j = 0; j < 4; ++j) {
    const a = j % 2 ? .46 : .53, b = j % 2 ? .53 : .46;
    place(0, 0, 0, j * pi / 2, () => {
      face(m.silk, 24, 6, (u, v) => {
        const p = 2 * u - 1, edge = p ** 8;
        const flare = (.021 + .096 * edge) * v;
        const pleat = (.014 + .037 * edge) * v * Math.sin(12 * pi * u) * Math.cos(p * 5.12 + .37 * v);
        return [p * (a + flare), .759 - v * (.309 + .178 * edge - .008 * Math.sin(2 * pi * u)),
          b + flare + pleat];
      });
    });
  }
}

export function porcelain(k: Studio, x: number, y: number, z: number, coffee = false) {
  const { m, tube, turn, disc } = k;
  disc(m.satin, x, y + .006, z, .061, .012, .061, 1.2, 10);
  turn(m.satin, x, y + .012, z, [[.026, 0], [.041, .026], [.044, .069], [.04, .069], [.038, .057]], 1, 10);
  joinery(k).top(coffee ? m.wenge : m.walnut, x, y + .069, z, .038, 10);
  tube(m.satin, [[x + .04, y + .069, z], [x + .063, y + .067, z],
    [x + .066, y + .046, z], [x + .039, y + .036, z]], .005, 5);
}

function setting(k: Studio, d: number, hot: boolean) {
  const { m, turn, add } = k, { board, top } = joinery(k);
  const y = .759, z = -d + .15;
  turn(m.satin, 0, y, z, [[.069, 0], [.114, .015], [.113, .019], [.073, .009]], 1, 12);
  top(m.satin, 0, y + .009, z, .073);
  board(m.silk, 0, y + .022, z, .142, .012, .061);
  board(m.linen, -.017, y + .028, z, .01, .003, .062);
  for (const s of both) {
    board(m.silver, s * .142, y + .004, z - .045, .014, .007, .132);
    if (s > 0) {
      add(m.silver, new THREE.OctahedronGeometry(1).scale(.018, .006, .031), .142, y + .007, z + .033);
      board(m.silver, .173, y + .005, z - .013, .01, .008, .191);
    } else {
      for (const dx of [-.009, 0, .009]) board(m.silver, -.142 + dx, y + .008, z + .041, .005, .004, .045, -.1);
    }
  }
  if (hot) porcelain(k, .132, y, -.154, true);
}

export function dining(k: Studio) {
  // Groupings leave a continuous aisle between the carpet and the island.
  // One place is pulled out for the window view and is still walkable.
  const groups = [
    { x: 6.24, z: 1.587, angle: .066, places: [2, 1, 0, 3] },
    { x: 9.824, z: 1.577, angle: -.039, places: [1, 3] },
    { x: 12.635, z: 1.77, angle: -.153, places: [0, 1, 3, 2] },
    { x: 16.04, z: 1.589, angle: .097, places: [0, 1, 3] },
    { x: 5.697, z: 4.756, angle: .026, places: [0, 2] },
  ];
  groups.forEach(({ x, z, angle, places }, n) => k.place(x, 0, z, angle, () => {
    tablecloth(k);
    for (const i of places) k.place(0, 0, 0, i * pi / 2, () => {
      const d = i % 2 ? .53 : .46;
      const pulled = n === 2 && i === 1;
      k.place(0, 0, -d - (pulled ? .417 : .277), pulled ? .287 : .049 * Math.sin(i + n * 12), () =>
        chair(k, i === 0 || n === 1 && i === 3 ? 1 : (i + n) % 2 ? 2 : 0));
      setting(k, d, i === 0 || i === 2 || n === 1);
    });
    buds(k, -.017, .759, .008, n === 2 ? 5 : 3);
    for (const j of both) {
      k.disc(j < 0 ? k.m.satin : k.m.wenge, -.124, .794, .034 * j, .024, .07, .024, .8, 8);
      k.disc(k.m.silver, -.124, .837, .034 * j, .019, .016, .019, .78, 8);
    }
  }));
}
