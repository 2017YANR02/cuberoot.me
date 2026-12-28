import * as THREE from 'three';
import { both, pi } from './space-bund-regent-interiors-kit';
import { elevation, sill, type Interior, type Mat } from './space-shanghai-council-explore-kit';

type Bay = [centre: number, span: number, door: boolean];
type Lease = {
  left: number; right: number; top: number; cafe: boolean;
  front: Bay[]; rear: number[];
};

// Front bays and court centre-lines are keyed to space-bund-council-shops
// and space-bund-council-court. Partitions fall inside the existing piers.
const coffee: Lease = {
  left: -24.46, right: -11.102, top: 3.89, cafe: true,
  front: [[-21.971, 3.151, false], [-18.312, 3.064, true], [-13.237, 3.091, true]],
  rear: [8, 9, 10],
};
const tea: Lease = {
  left: 2.712, right: 10.676, top: 3.53, cafe: false,
  front: [[4.724, 3.142, false], [8.995, 3.047, true]],
  rear: [3, 4],
};

// Each door consists of two opening leaves, two *fixed* sidelights on the
// original shell, and the original fanlight and worn granite threshold.
function openLeaves(k: Interior, u: number, w: number, cafe: boolean) {
  const { m, trim, pane, rod, place, disc } = k;
  const height = ((cafe ? 3.654 : 3.425) - sill - .043) * elevation;
  const leaf = w / 4 - .034;
  for (const s of both) {
    place(u + s * (w / 4 - .017), 0, -.303, -pi / 2 - s * .045, () => {
      pane(leaf / 2, height / 2, 0, leaf - .032, height - .175);
      for (const x of [.018, leaf - .018]) trim(m.ink, x, height / 2, 0, .044, height - .03, .056);
      trim(m.ink, leaf / 2, height - .046, 0, leaf - .018, .066, .061);
      trim(m.ink, leaf / 2, .079, 0, leaf - .017, .117, .061);
      trim(m.gold, leaf / 2, .048, 0, leaf - .041, .048, .064);
      for (const y of [.23, 1.194, height - .22]) disc(m.gold, -.004, y, .012, .021, .112);
      const handle = leaf - .117;
      for (const t of both) {
        rod(m.gold, [handle, .743, t * .097], [handle, 1.509, t * .097], .031);
        for (const y of [.782, 1.469]) {
          rod(m.gold, [handle, y, t * .007], [handle, y, t * .101], .019);
        }
      }
    });
  }
  trim(m.gold, u, .004, -.324, w / 2 - .034, .009, .063);
  trim(m.ink, u, height + .017, -.428, w / 2 - .021, .092, .214);
  for (const s of both) {
    trim(m.gold, u + s * (leaf - .095), height - .025, -.48, .172, .048, .036);
  }
}

// The west wall is not parallel to the street. Carry the exact sloping
// boundary through the subfloor, walking surface, ceiling and side rails.
function deck(k: Interior, spec: Lease, y: number, mat: Mat) {
  const { left, right } = spec;
  const up = y === 0;
  const grid = new THREE.PlaneGeometry(1, 1, Math.ceil((right - left) / .431), 39);
  grid.rotateX(up ? -pi / 2 : pi / 2);
  const p = grid.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = left + (p.getX(i) + .5) * (right - left);
    const near = up ? -.26 : -.435;
    const z = near + (k.rear(x, .302) - near) * (.5 - p.getZ(i));
    p.setXYZ(i, x, y, z);
  }
  k.add(mat, grid);
  if (up) k.slab(k.m.ink, [[left, -.28], [right, -.28],
    [right, k.rear(right,.305)], [left, k.rear(left,.305)]], -.126, .115);
}

// Recessed threshold backing and perimeter returns. These stop behind the
// extant cut stone, leaving all original street relief and shop signs visible.
function envelope(k: Interior, spec: Lease) {
  const { left, right, top, cafe, front, rear } = spec;
  const { m, trim, rear: west, board } = k;
  const wall = cafe ? m.plaster : m.wenge;
  deck(k, spec, 0, cafe ? m.smoke : m.oak);
  deck(k, spec, top, m.plaster);

  for (const s of both) {
    const x = s < 0 ? left : right;
    const back = west(x, .364);
    const z = (back - .456) / 2, span = -.456 - back;
    board(cafe ? m.plaster : m.walnut, x, top / 2 - .035, z, .174, top + .097, span);
    trim(m.wenge, x - s * .096, .05, z, .036, .111, span + .014);
    trim(m.ink, x - s * .104, .105, z, .029, .008, span - .009);
    if (cafe) {
      trim(m.shale, x - s * .141, top - .162, z, .146, .346, span + .021);
      trim(m.silver, x - s * .18, top - .344, z, .074, .046, span);
    } else {
      trim(m.wenge, x - s * .142, top - .149, z, .293, .324, span + .042);
      trim(m.gold, x - s * .293, top - .273, z, .021, .036, span);
      trim(m.glow, x - s * .282, top - .317, z, .052, .018, span - .022);
    }
  }

  let last = left;
  function pier(x0: number, x1: number) {
    const u = (x0 + x1) / 2;
    board(wall, u, 1.504, -.492, x1 - x0 + .014, 3.104, .178);
    trim(cafe ? m.shale : m.walnut, u, .077, -.585, x1 - x0 - .018, .163, .036);
    for (const s of both) {
      trim(m.ink, u + s * ((x1 - x0) / 2 - .028), 1.472, -.537, .04, 2.979, .176);
    }
  }
  for (const [x, width, opens] of front) {
    pier(last, x - width / 2);
    if (opens) openLeaves(k, x, width, cafe);
    last = x + width / 2;
  }
  pier(last, right);

  const width = right - left, u = (left + right) / 2;
  // Existing undersides of the five canopies remain. A common concealed
  // header seals the recesses above, including the gaps between lintels.
  const underside = 3.001;
  board(wall, u, (top + underside) / 2, -1.414, width, top - underside + .048, 2.026);
  trim(cafe ? m.smoke : m.walnut, u, 3.048, -2.418, width - .029, .119, .125);
  trim(cafe ? m.silver : m.gold, u, 3.111, -2.486, width - .037, .017, .038);

  k.courtyard(station => {
    const a = station(right), b = station(left), h = (3.629 - sill) * elevation;
    let previous = a;
    function lining(x0: number, x1: number) {
      const x = (x0 + x1) / 2;
      board(wall, x, (h + .02) / 2, -.478, x1 - x0 + .012, h + .045, .178);
      for (const s of both) trim(m.ink, x + s * ((x1 - x0) / 2 - .023), h / 2, -.464,
        .063, h, .289);
    }
    for (const i of rear) {
      const x = (i - 5) * 4.326;
      lining(previous, x - 1.5365);
      previous = x + 1.5365;
      trim(m.ink, x, .04, -.392, 3.074, .087, .173);
      trim(m.ink, x, h, -.382, 3.085, .077, .161);
      for (const n of [-1, 0, 1]) trim(m.ink, x + n * .74625, h * .5, -.336, .038, h - .069, .043);
      if (!cafe) for (let j = 0; j < 23; j++) {
        trim(m.walnut, x + (j - 11) * .131, h - .19, -.384, .049, .366, .096);
      }
    }
    lining(previous, b);
    board(wall, (a + b) / 2, (top + h) / 2, -.443, b - a, top - h + .026, .147);
    trim(cafe ? m.silver : m.gold, (a + b) / 2, h + .065, -.522, b - a, .027, .035);
  });
}

export function storefronts(k: Interior) {
  envelope(k, coffee);
  envelope(k, tea);
}
