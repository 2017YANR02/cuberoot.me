import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { lawn } from './space-shanghai-huabin-garden-paths';
import {
  huabinCanopy, huabinCore, huabinHouses, huabinLobbyDepth, huabinLobbyHalfWidth, huabinRear,
} from './space-shanghai-huabin-homes-plan';
import {
  huabinGateBack, huabinGateFront, huabinGateStation, huabinRoadLevel, huabinStreetLevel, huabinStreetPoint,
} from './space-shanghai-huabin-street-plan';

// Local X follows the shopping street, local Z points back towards it.
// The walking index and the meshes both start at the inscription plane.
export const huabinGateOffset = -18;
export const huabinGatePoint = (x: number, z: number) =>
  huabinStreetPoint(huabinGateStation + x, huabinGateOffset + z);

const rect = (x: number, z: number, w: number, d: number, height: number) => ({ x, z, w, d, height });
const kiosk = { x: 15.6 - huabinGateStation, z: -huabinGateOffset, curve: .45 };

// Join the kerbs to the shopping street in front and the drive behind.
// The east walk steps in at the corner of the southern tower.
const back = huabinGateBack - huabinGateOffset, front = huabinGateFront - huabinGateOffset;
export const huabinGateSlabs = [
  { left: -3.6, right: 3.6, back, front, top: huabinRoadLevel, thickness: .22, finish: 'road' },
  { left: -10.75, right: -3.6, back, front, top: huabinStreetLevel, thickness: .3, finish: 'paving' },
  { left: 3.6, right: 10.1, back, front, top: huabinStreetLevel, thickness: .3, finish: 'paving' },
  { left: 10.1, right: 10.75, back: 2, front, top: huabinStreetLevel, thickness: .3, finish: 'paving' },
  { left: kiosk.x - 1.755, right: kiosk.x + 1.755, back: kiosk.z - .911, front: kiosk.z + .911,
    top: .2605, thickness: .149, finish: 'concrete' },
] as const;

// The two returns narrow into the garden. Bring both tyre tracks down to
// the lawn without leaving a step at the far end of the ramp.
export const huabinGateRamps = [huabinGateSlabs[1], huabinGateSlabs[2]].map(walk => {
  const start = walk.back, run = 3.2, upper = walk.top, lower = lawn + .65;
  const left = walk.left < 0 ? -6.08 : walk.left;
  const right = walk.right > 0 ? 6.08 : walk.right;
  const point = (u: number, t: number): Point => {
    const l = walk.left + t * (left - walk.left), r = walk.right + t * (right - walk.right);
    return [l + u * (r - l), start - run * t];
  };
  const level = (t: number) => upper + t * (lower - upper);
  return { start, run, point, level };
});

export const huabinGateParts = {
  house: rect(-8.207, 0, 4.826, 5.22, 3.82),
  rearWall: rect(-8.207, -2.945, 4.826, .679, 2.06),
  inscription: rect(6.05, -.181, 4.24, .362, 2.486),
  fence: rect(8.527, -.19, .733, .057, 2.199),
  wing: rect(9.492, -.18, 1.216, .347, 2.03),
  returnWall: rect(9.931, -1.413, .332, 2.143, 2.042),
  bed: rect(6.978, -1.483, 5.49, 1.821, .891),
  lamps: [-1, 1].map(side => rect(side * 3.918, .941, .21, .21, 3.454)),
  trees: [-5.036, 7.946].map(x => rect(x, 8.206, 1.317, 1.317, .602)),
  walls: [-1, 1].map(side => rect(kiosk.x - .126, kiosk.z + side * 5.674, .781, 2.07, 1.681)),
  kiosk,
};

// Use the arc of the waist rail. The wider canopy and shallow kerb below
// are deliberately outside the ground-level collision geometry.
export function huabinKioskOutline(radius: number): Plan {
  const p = (dx: number, dz: number): Point => [kiosk.x + dx, kiosk.z + dz];
  const points = [p(-kiosk.curve - radius, -radius)];
  for (let i = 0; i <= 20; i++) {
    const a = (i / 20 - .5) * Math.PI;
    points.push(p(kiosk.curve + radius * Math.cos(a), radius * Math.sin(a)));
  }
  points.push(p(-kiosk.curve - radius, radius));
  return points;
}

function obstacle(id: string, plan: Plan, height: number): ShanghaiPolygon {
  const points = plan.map(([x, z]) => huabinGatePoint(x, z));
  return { id: 'huabinGate/' + id, kind: 'building', height, points: [...points, points[0]] };
}

function solid(id: string, { x, z, w, d, height }: ReturnType<typeof rect>, point = huabinGatePoint): ShanghaiPolygon {
  const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2;
  return { id, kind: 'building', height, points: [point(a, c), point(b, c), point(b, e), point(a, e), point(a, c)] };
}

const parts = huabinGateParts;
const gate = (id: string, part: typeof parts.house) => solid('huabinGate/' + id, part);
export const huabinGateFootprints: ShanghaiPolygon[] = [
  gate('house', parts.house), gate('rearWall', parts.rearWall),
  gate('inscription', parts.inscription), gate('fence', parts.fence),
  gate('wing', parts.wing), gate('return', parts.returnWall), gate('bed', parts.bed),
  ...parts.lamps.map((p, i) => gate('lamp/' + i, p)),
  ...parts.trees.map((p, i) => gate('treeBox/' + i, p)),
  ...parts.walls.map((p, i) => gate('wall/' + i, p)),
  obstacle('kiosk', huabinKioskOutline(.807), 2.722),
];

// Face the northern doors from outside the block. Here positive depth
// points out into the garden, and the entrance steps remain walkable.
export const huabinEntries = huabinHouses.flatMap(house => {
  const angle = Math.PI - house.angle * Math.PI / 180;
  const c = Math.cos(angle), s = Math.sin(angle);
  return huabinRear(house).flatMap(([left, right, z], i) => {
    if (!huabinCore(house, i)) return [];
    const u = (left + right) / 2;
    const x0 = house.x - u * c + z * s;
    const z0 = house.z - u * s - z * c;
    const point = (x: number, d: number): Point => [x0 + x * c - d * s, z0 + x * s + d * c];
    const half = huabinLobbyHalfWidth(right - left);
    // The two point towers have a solid return to the east. Keep the
    // recess there clear and plant only on the open side.
    const sides = house.kind === 'point' ? [1] : [-1, 1];
    const beds = sides.map(side => {
      const length = house.kind === 'lane' ? 1.57 : side === 1 ? 2.9 : 2.16;
      return rect(side * (half + .35 + length / 2), 1.24, length, 1.98, .87);
    });
    // Short banks of cycle stands on the central and southern aprons.
    const racks = house.kind === 'point' || i === 3 ? [] :
      [0, 1, 2].map(j => rect(-half - 3.09 - j * .86, 1.45, .056, 1.14, .825));
    return [{ house, i, angle, point, half, beds, racks }];
  });
});

export const huabinEntryFootprints: ShanghaiPolygon[] = huabinEntries.flatMap(entry => {
  const { house, i, point, half, beds, racks } = entry;
  const key = 'huabinEntrance/' + house.way + '/' + i;
  return [
    solid(key, rect(0, huabinLobbyDepth / 2, half * 2, huabinLobbyDepth, huabinCanopy.top), point),
    ...beds.map((p, j) => solid(key + '/bed/' + j, p, point)),
    ...racks.map((p, j) => solid(key + '/stand/' + j, p, point)),
  ];
});
