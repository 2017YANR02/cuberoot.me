import { front, length, type Face, type Point, type Plan } from './space-shanghai-block';
import { ring } from './space-bund-three-kit';
import { threeBays } from './space-bund-three';
import { windows, type Bay } from './space-bund-three-facades';
import { galleryPane, gallerySouth, galleryStreetDatum, galleryWest } from './space-shanghai-bund03-cut';
import { ax, az, ceiling, pair, type Kit } from './space-shanghai-bund03-kit';

const inset = .736;
export const eastWall = 4.25;
export const foyerEnd = 5.37;
export const liftEnd = 11.25;
const sill = 12.911 - galleryStreetDatum, head = 16.036 - galleryStreetDatum;
const crossbar = head - .877;
const mid = (s: number, e: number) => (s + e) * .5;

export function riverWall(plan: Plan, depth = inset) {
  const inner = ring(plan, -depth);
  const [a, b] = [inner[3], inner[2]];
  const wallX = (z: number) => a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0]);
  return { inner, wallX };
}

function jamb(k: Kit, face: Face, u: number, w: number, reception: boolean) {
  const { m, quad, panel } = k;
  const left = u - w / 2, right = u + w / 2, glass = .384;
  const frame = reception ? m.white : m.iron;
  const at = (x: number, y: number) => face(x, y, glass);
  const rim = (x: number, y: number) => face(x, y, inset);
  quad(m.chalk, rim(left, sill), at(left, sill), at(left, head), rim(left, head));
  quad(m.chalk, at(right, sill), rim(right, sill), rim(right, head), at(right, head));
  quad(m.bone, at(left, head), at(right, head), rim(right, head), rim(left, head));
  // Leave all the original external bars in place. The interior sash is
  // behind the single clear sheet and aligned to those same mullions.
  for (const s of pair) {
    panel(frame, face, u + s * (w / 2 - .034), mid(sill, head), .421, .068, head - sill, .074);
    panel(frame, face, u, s < 0 ? sill + .034 : head - .034, .42, w - .136, .068, .072);
    if (w > 1.09) panel(frame, face, u + s * w / 4, mid(crossbar, head), .401, .033, .867, .034);
  }
  panel(m.travertine, face, u, sill - .019, .59, w + .079, .041, .412);
  if (w > 1.09) panel(frame, face, u, mid(sill, head), .428, .081, head - sill - .133, .088);
  panel(frame, face, u, crossbar, .437, w - .117, .078, .061);
  panel(frame, face, u, mid(crossbar, head), .406, w - .124, .043, .044);
  if (w > 1.09) {
    panel(m.brass, face, u + .062, sill + .93, .477, .034, .141, .029);
    panel(m.iron, face, u + .105, sill + .972, .51, .119, .024, .032);
  }
  if (reception) {
    const radius = Math.min(.357, w * .298), y = mid(crossbar, head);
    for (let j = 0; j < 24; ++j) {
      const p = (index: number, r: number) => face(u + r * Math.cos(index * Math.PI / 12),
        y + r * Math.sin(index * Math.PI / 12), .484);
      quad(m.bone, p(j, radius), p(j, radius + .019), p(j + 1, radius + .019), p(j + 1, radius));
      if (j % 6 === 3) k.rod(m.bone, face(u, y, .481), p(j, radius), .01, 4);
    }
  }
}

// Return an inward-facing basis for each side. A change to a street bay
// then changes the corresponding opening on every occupied level.
export function publicWindows(plan: Plan, depth: number, row: number, west: number,
  south: number, pane: typeof galleryPane) {
  const interior = ring(plan, -depth);
  const { northBays, riverBays } = threeBays(length(plan[2], plan[3]), length(plan[4], plan[0]));
  return [2, 3, 4].map(side => {
    const j = (side + 1) % 5;
    const face = front(plan[side], plan[j]);
    const [cx,,cz] = face(0, 0, depth), [ux,,uz] = face(1, 0, depth);
    const across = ([x, z]: Point) => (x - cx) * (ux - cx) + (z - cz) * (uz - cz);
    const start = side === 4 ? (west - cx) / (ux - cx) : across(interior[j]);
    const end = side === 2 ? (south - cz) / (uz - cz) : across(interior[side]);
    const bays: Bay[] = side === 2 ? riverBays : side === 4 ? northBays : [{ x: 0, kind: 'centre' }];
    const panes = bays.flatMap(b => windows(b, row, side === 3))
      .filter((_, index) => pane(side, row, index)).reverse();
    return { side, face, start, end, panes };
  });
}

function openings(k: Kit) {
  const { plan, m, sheet, panel } = k;
  const faces = publicWindows(plan, inset, 1, galleryWest, gallerySouth, galleryPane);
  for (const { side, face, start, end, panes } of faces) {
    let last = start;
    for (const { x, w } of panes) {
      const u = -x, l = u - w * .5, r = u + w * .5;
      if (l <= last || r >= end) throw Error('SGA window outside the public gallery');
      sheet(m.chalk, face, mid(last, l), ceiling / 2, inset, l - last, ceiling, 2, 5);
      sheet(m.chalk, face, u, sill / 2, inset, w, sill, 2, 2);
      sheet(m.chalk, face, u, mid(head, ceiling), inset, w, ceiling - head, 2, 1);
      jamb(k, face, u, w, side === 4 && u < eastWall);
      last = r;
    }
    sheet(m.chalk, face, mid(last, end), ceiling / 2, inset, end - last, ceiling, 2, 5);
    panel(m.bone, face, mid(start, end), .052, inset + .012, end - start, .104, .025);
  }
}

// Lay out the public part of sheet 22 only. The room beyond the back door,
// store, offices and west wing do not take up any of the public walk mesh.
export function envelope(k: Kit) {
  const { m, plan, g, box, quad } = k;
  const { inner, wallX }=riverWall(plan, .602);
  const a=inner[3];
  const edge = wallX(gallerySouth);
  const planEast: Point[] = [[eastWall,.601], inner[4], a, [edge, gallerySouth], [eastWall, gallerySouth]];
  const atrium: Point[] = [[ax-7.35,az-2.085],[ax+7.35,az-2.085],[ax+7.35,az+2.085],[ax-7.35,az+2.085]];
  g.extrude({ points: planEast, holes: [atrium] }, ceiling, .147, m.bone);
  // Solid slab below the screed. Grid the top face in metres for the existing
  // vertex light channel. The angled last row meets the chamfer exactly.
  g.extrude({ points: planEast }, -.175, .114, m.bone);
  const floor = (lo: number, hi: number, x0: number, x1: number) => {
    const nx = Math.ceil((Math.max(x0, x1) - eastWall) / 1.16), nz = Math.ceil((hi - lo) / 1.12);
    const p = (i: number, j: number): [number,number,number] =>
      [eastWall + i / nx * (x0 + (x1 - x0) * j / nz - eastWall), 0, lo + (hi - lo) * j / nz];
    for (let j = 0; j < nz; ++j) for (let i = 0; i < nx; ++i)
      quad(m.deck, p(i,j), p(i,j+1), p(i+1,j+1), p(i+1,j));
  };
  floor(.601, a[1], inner[4][0], a[0]);
  floor(a[1], gallerySouth, a[0], edge);
  openings(k);
  box(m.basalt, mid(galleryWest, eastWall), -.052, mid(.607, foyerEnd), eastWall - galleryWest, .104, foyerEnd - .607);
  box(m.travertine, 0, -.041, mid(foyerEnd, liftEnd), 3.39, .082, liftEnd - foyerEnd);
  box(m.chalk, mid(galleryWest,eastWall), ceiling + .072, mid(.614, foyerEnd), eastWall - galleryWest, .144, foyerEnd - .614);
  box(m.chalk,0,ceiling+.057,mid(foyerEnd,liftEnd),3.39,.114,liftEnd-foyerEnd);
  const back = edge - eastWall;
  box(m.chalk, eastWall + back / 2, ceiling / 2, gallerySouth + .069, back, ceiling, .138);
  box(m.bone, eastWall + back / 2, .048, gallerySouth - .021, back, .096, .041);
  box(m.chalk, galleryWest - .086, ceiling / 2, 2.982, .172, ceiling, 4.815);
  // Leave the pair of doors from the reception and the lift lobby unobstructed.
  for (const [lo, hi] of [[.682,1.64],[3.57,gallerySouth]]) {
    box(m.chalk, eastWall, ceiling / 2, mid(lo,hi), .193, ceiling, hi - lo);
  }
  box(m.chalk,eastWall,(ceiling + 2.663) / 2,2.605,.193,ceiling - 2.663,1.93);
  for (const side of pair) {
    box(m.chalk,side*2.605,ceiling/2,foyerEnd,3.25,ceiling,.183);
    box(m.travertine,side*1.756,ceiling/2,mid(foyerEnd,liftEnd),.161,ceiling,liftEnd-foyerEnd);
  }
  box(m.chalk,0,mid(2.545,ceiling),foyerEnd,1.96,ceiling-2.545,.183);
  box(m.travertine,0,ceiling/2,liftEnd+.075,3.55,ceiling,.15);
}
