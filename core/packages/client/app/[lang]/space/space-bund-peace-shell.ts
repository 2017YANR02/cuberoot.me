import * as THREE from 'three';
import type { CityGeometry, MaterialFactory, ShanghaiPolygon } from './space-shanghai-geometry';
import { edges } from './space-shanghai-facades';
import type { Vec3 } from './space-state';

// The light web scene reconstructs the original shell, while the full
// Blender scene has the same apertures cut in its original artist meshes.
// Only the upper floors retain the three courtyard walls.
const southX = -1385.997435897436, southZ = 1395.0294871794872;
const c = .9794396133, s = .201737562;
type Point = [number,number];
const south = (u: number, y: number, d: number): Vec3 =>
  [southX + c * u + s * d, y, southZ - s * u + c * d];

function opening(a: Point, b: Point): [number, number, number] | undefined {
  if (a[0] < southX && southX < b[0] && a[1] > 1400) {
    const d = Math.hypot(southX - a[0], southZ - a[1]);
    return [d - 2.7, d + 2.7, 8.46];
  }
  if (a[1] > 1370 && b[1] < 1364 && a[0] > -1313) {
    const ratio = Math.hypot(a[0] - b[0], a[1] - b[1]) / (a[1] - b[1]);
    return [(a[1] - 1370.08) * ratio, (a[1] - 1363.92) * ratio, 8.705];
  }
}

export function overPeaceEntrance(a: Point, b: Point, distance: number, halfWidth: number) {
  const gap = opening(a, b);
  return gap && distance + halfWidth > gap[0] && distance - halfWidth < gap[1];
}

export function peaceGroundFloor(g: CityGeometry, outline: ShanghaiPolygon, granite: THREE.Material,
  trim: THREE.Material, bronze: THREE.Material, material: MaterialFactory) {
  const ceiling = 11.1;
  g.extrude(outline, ceiling, 37.85 - ceiling, granite);
  const light = material(0xffdb9c, .25, .36, 2.2);
  edges(outline, (a, b, span) => {
    const dx = (b[0]-a[0])/span, dz = (b[1]-a[1])/span;
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), -Math.atan2(dz, dx));
    const wall = (start: number, end: number, base: number) => {
      const d = (start+end)/2, x = a[0]+d*dx, z = a[1]+d*dz;
      g.add(new THREE.BoxGeometry(end-start, ceiling-base, .092), granite,
        [x + dz*.046, (ceiling+base)/2, z - dx*.046], rotation);
      if (base < 5) g.add(new THREE.BoxGeometry(end-start,.65,.65), trim, [x,5.2,z], rotation);
    };
    const gap = opening(a,b);
    if (!gap) return wall(0,span,-.65);
    wall(0,gap[0],-.65);
    wall(gap[0],gap[1],gap[2]);
    wall(gap[1],span,-.65);
  });
  const gold = material(0xd5b774, .65, .32, .3);
  for (const side of [-1, 1]) {
    g.beam(south(side*3.77,6.28,.55), south(side*3.77,4.17,3.2), .045, bronze, .045, true);
    g.beam(south(-4.135,4.005+side*.195,3.325), south(4.135,4.005+side*.195,3.325), .019, light);
    g.box([.055,.438,1.062],[-1311.999,.342,1367+side*1.835],bronze);
    const z = 1367+side*1.54;
    g.beam([-1311.883,1.03,z],[-1311.883,1.71,z],.036,gold,.036,true);
    for (const y of [1.08,1.66]) g.beam([-1312,y,z],[-1311.883,y,z],.025,gold,.025,true);
  }
  g.group.userData.spacePeacePassages = true;
}
