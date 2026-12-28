import type { Group, Mesh, BufferGeometry } from 'three';
import { deg, drums, world } from './space-xuhui-survey';

// Tank survey, metres above the same datum as the existing Xuhui planted roof.
// A single opening schedule is shared by both sides of the steel plates.
export const third = drums[2], fourth = drums[3];
export const terraceSoffit = fourth.eave - 2.25 - .4;
export const threeFloor = third.base + .08;
export const fourFloors = [fourth.base + 1.16, 8.34, 12.79] as const;
export const threeDoor = { t: 173 * deg, width: 1.55, h: 2.7, y: third.base };
export const fourDoor = { t: 162 * deg, width: 1.48, h: 2.64, y: fourth.base + 1.08 };

// The openings on the public side land on existing 2.5 degree plate seams.
// Keep the little northern doors separate from these larger gallery portals.
export const threeFront = { half:10*deg, y:threeFloor, head:threeFloor+2.76 };
export const fourFront = { half:7.5*deg, y:fourFloors[0], head:fourFloors[0]+2.69 };

// The plaza façade turns a right angle. The museum's mullions and the
// half-metre retaining wall grid use different pitches. Keep the end piers.
export const lobbyGlass = [
  { x:20.1, z:24, turn:0, pitch:61/42, door:21, first:3, last:42, from:24.5, to:81 },
  { x:82, z:24.93, turn:Math.PI/2, pitch:55.07/38, door:5, first:0, last:9, from:25, to:38 },
] as const;
export const foyerFloor = -.279;

// Horizontal developed lengths on the OUTER sheet. The top four portholes
// look onto the existing roof terrace, above our upper ceiling.
export const fourthWindows = [
  [-34, 12.4, 5.9, 1.32], [-117, 11.74, 5.35, 1.32], [73, 7.5, 6.36, 1.32],
  [124, 12.1, 5.52, 1.32], [-6, 6.44, 5.37, 1.32],
  ...[[12, 13.5], [34, 9.16], [40, 12.6], [48, 8.1], [57, 6.1], [58, 11.49],
    [65, 13.6], [84, 11.3], [108, 9.2], [123, 5.9], [151, 8.7], [-73, 8.43],
    [-64, 13.95], [-143, 6.48], [-7, 14.86], [8, 10.6], [16, 9.1], [24, 6.62],
    [27, 11.3]].map(([a,y]) => [a,y,.59,.59]),
];

// The original landscaping stretches under the closed drums. Keep the exact
// outside triangles, UVs and normals, including those crossing the footprint.
// A 12 mm inset protects the chords of the 144-sided original steel shell.
export function openTankFloors(group: Group) {
  const mesh = group.getObjectByName('TANK planted roof verge') as Mesh<BufferGeometry>;
  if (!mesh?.isMesh || mesh.geometry.index) throw Error('Review TANK planted roof batching');
  const p = mesh.geometry.getAttribute('position');
  const keep: number[] = [];
  const holes = [third, fourth].map(d => {
    const [x,z] = world(d.x, d.z);
    return { x:x-group.position.x, z:z-group.position.z, rr:(d.r-.012)**2 };
  });
  const inside = (i:number, {x,z,rr}:typeof holes[number]) =>
    (p.getX(i)-x)**2 + (p.getZ(i)-z)**2 < rr;
  for (let i=0; i<p.count; i+=3) {
    if (!holes.some(d => inside(i,d) && inside(i+1,d) && inside(i+2,d))) keep.push(i,i+1,i+2);
  }
  mesh.geometry.setIndex(keep);
  return group;
}
