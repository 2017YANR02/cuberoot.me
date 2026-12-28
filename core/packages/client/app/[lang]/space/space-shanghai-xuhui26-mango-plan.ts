import type { Plan, Point } from './space-shanghai-block';

// The street collision index is available before the office meshes load.
// Keep its survey transform and solid frontages in the same frame as the
// glass. Both original 12 m building footprints remain in the index.
export type MangoPlan = [west: number, north: number, east: number, south: number];
export const mangoWays = [863990740, 863990739];
export const mangoOrigin: Point = [-3877.4, 10059.6];
export const mangoBearing = Math.atan2(-5.6, 35.9);
export const mangoA: MangoPlan = [-.105, -.09, 36.422, 48.349];
export const mangoB: MangoPlan = [71.157, -.991, 144.717, 41.846];

// Across and out are measured on the west front of B, toward the south
// and west respectively. Share the actual facets of the outer door leaf.
export const mangoEntry = {
  start: 1.13,
  jambs: [2.81, 9.02],
  jambHalf: .102,
  jambDepth: .231,
  panels: [11.57, 12.719, 13.868, 15.017],
  panelHalf: .556,
  panelDepth: .083,
  arc: Array.from({ length: 13 }, (_, i): Point => {
    const u = i / 6 - 1;
    return [5.894 + u * 5.867 / 2, .086 + .331 * (1 - u*u)];
  }),
};

function outline([l,n,r,s]: MangoPlan, front: Plan = []): Plan {
  const c = Math.cos(mangoBearing), d = Math.sin(mangoBearing);
  const ring: Plan = [[l,n], [r,n], [r,s], [l,s]];
  for (const [u,out] of front) ring.push([l - out, n + mangoEntry.start + u]);
  return ring.map(([x,z]): Point => [mangoOrigin[0] + x*c - z*d, mangoOrigin[1] + z*c + x*d]);
}

function entry(): Plan {
  const { jambs, jambHalf, jambDepth, arc, panels, panelHalf, panelDepth } = mangoEntry;
  const edge: Plan = [];
  function box(u: number, half: number, depth: number) {
    edge.push([u-half,0], [u-half,depth], [u+half,depth], [u+half,0]);
  }
  box(jambs[0], jambHalf, jambDepth);
  edge.push([arc[0][0],0], ...arc, [arc[arc.length-1][0],0]);
  box(jambs[1], jambHalf, jambDepth);
  for (const u of panels) box(u, panelHalf, panelDepth);
  return edge.reverse();
}

// No collision at the basin, under the canopy or beneath the skybridge.
export const xuhuiMangoGround: [Plan[], Plan[]] = [[outline(mangoA)], [outline(mangoB, entry())]];
