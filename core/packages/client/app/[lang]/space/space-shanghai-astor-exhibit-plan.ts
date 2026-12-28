import { doorX, lobby, lobbyY, pitch, radius, shift } from './space-bund-astor-kit';
import { localFace, panel, wall, type Face, type Plan } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Material } from 'three';

// Coordinates before the existing Astor rotation. The three corner bays
// belong to the turret. The other windows follow the two old street grids.
export const angle = Math.atan2(10.2, 56.7);
const westSpan = (17.46 - radius) / 4;
const turnOffset = radius * Math.cos(Math.PI / 12);
export const southLight = radius + 1.5 * pitch;
export const westLights = [1.5, 2.5].map(i => -17.46 + i * westSpan);
export const cornerBay = (i: number) => {
  const t = (i + .5) * Math.PI / 6;
  return localFace(radius - turnOffset * Math.cos(t), -radius + turnOffset * Math.sin(t), Math.PI / 2 - t);
};
export const sideLights = [cornerBay(0), cornerBay(2)];
export const windowFaces = [
  ...westLights.map(z => localFace(0, z, Math.PI / 2)), localFace(southLight, 0, 0), ...sideLights,
];
export const gateFace = cornerBay(1);
export const rotunda = 3.625;
export const radiusIn = 2.46;
export const outsideDepth = turnOffset - Math.SQRT2 * (radius - rotunda);
export const axis = lobby(rotunda, -rotunda, Math.PI / 4);
export const ringFace = (angle: number, r: number, inward = true) =>
  shift(axis, r * Math.sin(angle), 0, r * Math.cos(angle), (inward ? Math.PI : 0) - angle);
export const floorY = lobbyY;
export const room = { left: .86, right: 14.12, front: -.86, rear: -16.53, bar: -13.94, top: 5.36 };
export const displayX = [4.91, 10.07];
export const displayZ = -8.52;
export const barCenter = (room.left + room.right) / 2;

// Keep all sill and fanlight carpentry. Only omit the original opaque
// sheets whose new clear counterparts are in the reading room group.
export function readingRoomPane(face: Face, sill: number) {
  if (Math.abs(sill - 1.124) > .0001) return false;
  const [x, , z] = face(0, 0);
  return windowFaces.some(f => {
    const [a, , b] = f(0, 0);
    return Math.abs(x - a) + Math.abs(z - b) < .0001;
  });
}

// The old opaque backing includes a single two-storey wall from Daming
// Road to the turning bays, and a slab reaching almost to the main door.
// Retain every return and the full second storey, including the same
// material and local coordinates as the uncut parts of the shell.
export function readingRoomBacking(g: CityGeometry, path: Plan, stone: Material) {
  const west = path.findIndex(([x, z]) => x === .56 && z === -radius);
  if (west !== 8 || path[west + 1][0] !== .56) throw Error('Astor corner backing geometry changed');
  const head = 4.76, sill = 1.114, half = .708, end = doorX - 1.084;
  const slab = (a: number, b: number, lo: number, hi: number) =>
    panel(g, localFace(0, 0, 0), [b - a, hi - lo, .056], [(a + b) / 2, (lo + hi) / 2, -.588], stone);
  slab(radius, end, head, 11.2);
  slab(radius, end, .088, sill);
  slab(radius, southLight - half, sill, head);
  slab(southLight + half, end, sill, head);
  wall(g, path.slice(0, west + 2), head, 11.2, stone, undefined, false);
  wall(g, path.slice(west + 1), .088, 11.2, stone, undefined, false);
  const back = (a: number, b: number, lo: number, hi: number) =>
    wall(g, [[.56, a], [.56, b]], lo, hi, stone, undefined, false);
  back(-radius, path[west + 1][1], .088, sill);
  const [north, south] = westLights;
  back(-radius, south + half, sill, head);
  back(south - half, north + half, sill, head);
  back(north - half, path[west + 1][1], sill, head);
}
