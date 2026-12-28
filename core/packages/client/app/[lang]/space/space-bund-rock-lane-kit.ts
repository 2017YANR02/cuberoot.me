import * as THREE from 'three';
import { block, localFace, onFace, panel, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { plantMaterial } from './space-shanghai-planting';
import { consulateFinish } from './space-bund-consulate-finish';
import { heritageFinish } from './space-bund-heritage-finish';
import { rockLaneFinish } from './space-bund-rock-lane-finish';
import { anchor } from './space-bund-rock-lane-plan';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Lane = ReturnType<typeof laneKit>;
export const sides = [-1, 1];
export const local = (x: number, z: number): Point => [x - anchor[0], z - anchor[1]];
export const point = (x: number, y: number, z: number): Vec3 => [x - anchor[0], y, z - anchor[1]];
export const site = (x: number, z: number, yaw = 0) => localFace(...local(x, z), yaw);

export function laneKit(lots: Lot, material: MaterialFactory) {
  const {g, finish, group} = block('Rockbund Yuanmingyuan Road', anchor, lots, material);
  g.group.position.y = -.44;
  const m = {
    street: rockLaneFinish(finish('split blue granite', 0x737475, .027, .72, .056), 'setts'),
    pavement: rockLaneFinish(finish('pale granite setts', 0x99978f, .029, .78, .069), 'setts'),
    gutter: rockLaneFinish(finish('dressed channels', 0x94928f, .04, .62, .057), 'channel'),
    alley: heritageFinish(finish('stone alley', 0x9b998f, .028, .83, .08), 'paving'),
    stone: heritageFinish(finish('flamed curb stone', 0x9b988f, .026, .79, .047), 'granite'),
    coping: heritageFinish(finish('charcoal coping', 0x5e5e5c, .046, .72, .052), 'granite'),
    steel: heritageFinish(finish('brushed steel', 0xa2a7ad, .48, .45, .083), 'bronze'),
    iron: heritageFinish(finish('cast iron', 0x3d3b38, .49, .486, .036), 'bronze'),
    copper: heritageFinish(finish('hammered copper', 0xa06c41, .55, .459, .072), 'bronze'),
    oak: heritageFinish(finish('oiled slats', 0xb47b42, .037, .643, .039), 'wood'),
    dark: finish('black enamel', 0x27262a, .23, .493, .069),
    white: finish('white enamel', 0xe9e5d8, .104, .555, .296),
    blue: finish('traffic blue', 0x1556a4, .066, .497, .171),
    red: finish('signal vermilion', 0xb42b22, .159, .481, .169),
    glass: finish('opal light', 0xd6bd8c, .09, .34, 3.68),
    wine: finish('plum canvas', 0x755563, .006, .91, .105),
    orange: finish('cinnamon powder coat', 0xb75c2a, .235, .475, .144),
    bark: rockLaneFinish(finish('tulip tree bark', 0x807463, .011, .917, .054), 'bark'),
    branch: plantMaterial(finish('leaf sprays', 0x667439, .013, .87, .008)),
    mulch: heritageFinish(finish('netted tree gravel', 0x635548, .013, .97, .035), 'granite'),
    hedge: consulateFinish(finish('evergreen borders', 0x3e5d32, .02, .94, .076), 'hedge'),
    green: consulateFinish(finish('fresh shoots', 0x799044, .012, .95, .052), 'hedge'),
  };
  const box = (f: Face, at: Vec3, size: Vec3, mat: Mat) => panel(g, f, size, at, mat);
  const rod = (f: Face, a: Vec3, b: Vec3, width: number, mat: Mat, depth = width) =>
    g.beam(f(...a), f(...b), width, mat, depth);
  // Single continuous turn, including the rolled profile at the head of
  // each bollard. A nonzero last radius keeps the welded crown manifold.
  function turn(at: Vec3, profile: Point[], mat: Mat, n = 10, cap = true) {
    const rings = profile.map(([r, y]) => new THREE.Vector2(r,y));
    g.add(new THREE.LatheGeometry(rings,n),mat,at);
    if (cap) {
      const [r,y] = profile[profile.length - 1];
      g.add(new THREE.CircleGeometry(r,n,-Math.PI / 2).rotateX(-Math.PI / 2),mat,
        [at[0], at[1] + y, at[2]]);
    }
  }
  function plank(f: Face, at: Vec3, size: Vec3) {
    const plank = new THREE.BoxGeometry(...size);
    const pos = plank.getAttribute('position'), uv = plank.getAttribute('uv');
    for (let i = 0; i < pos.count; i++)
      uv.setXY(i, pos.getX(i) + at[0], pos.getZ(i) + pos.getY(i) + at[2]);
    onFace(g, f, plank.translate(...at), m.oak);
  }
  return {g, m, box, rod, turn, plank, finish, group};
}
