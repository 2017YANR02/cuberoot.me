import * as THREE from 'three';
import { mould, place } from '../cybercab/interior-forms';
import type { specs, XYZ } from './kit';
export { rod as pin } from '../vessels/kit';

export const sides = [-1, 1] as const;
export type Node = THREE.Object3D;
export type Axle = typeof specs.u9x.axles[number];
export const lower = { x:.465, y:.181, span:.206 };
export const upper = { x:.506, y:.527, span:.097 };
export const tower = { x:.538, y:.662 };
export const rack = { x:.424, y:.341, span:.235 };
type Section = [number, number];

export function mount(parent: Node, at: XYZ) {
  const child = new THREE.Group();
  child.position.set(...at);
  parent.add(child);
  return child;
}

// Drive all copies of a moving part from a single profile.
// Their transforms are relative to the same removable part as the sample.
export function movingCopies(sample: THREE.Mesh, count: number) {
  sample.updateMatrix();
  const bars = new THREE.InstancedMesh(sample.geometry, sample.material, count);
  sample.parent!.add(bars);
  sample.removeFromParent();
  bars.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bars.count = 0;
  const matrix = new THREE.Matrix4();
  return (size: XYZ) => {
    const i = bars.count++;
    const shape = new THREE.Matrix4().makeScale(...size).multiply(sample.matrix);
    return (pose: Node) => {
      pose.updateMatrix();
      bars.setMatrixAt(i, matrix.multiplyMatrices(pose.matrix, shape));
      bars.instanceMatrix.needsUpdate = true;
      // The first assembly pose is straight ahead. Include travel and lock.
      if (i===count-1 && !bars.boundingSphere) {
        bars.computeBoundingSphere();
        bars.boundingSphere!.radius += .16;
      }
    };
  };
}

// Extruded rails have a flat web, narrow chamfers and a tapered end. Keep
// their cross section upright through the changes in direction at a casting.
export function rail(parent: Node, m: THREE.Material, a: XYZ, b: XYZ, w: number, h: number, end = 1) {
  const z = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const depth = z.length();
  z.normalize();
  const x = Math.abs(z.y) > .98 ? new THREE.Vector3(z.y, -z.x, 0) : new THREE.Vector3(z.z, 0, -z.x);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const u=w/2, v=h/2, t=Math.min(u,v)*.34;
  const shape = outline([[-u+t,-v],[u-t,-v],[u,-v+t],[u,v-t],[u-t,v],[-u+t,v],[-u,v-t],[-u,-v+t]]);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled:false });
  if (end !== 1) {
    const p = geo.getAttribute('position');
    for (let i=0; i<p.count; i++) if (p.getZ(i)>0) p.setXY(i, p.getX(i)*end, p.getY(i)*end);
    geo.computeVertexNormals();
  }
  const beam = place(parent, m, geo, a);
  beam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
  return beam;
}

export function outline(points: Section[], apertures: Section[][] = []) {
  const shape = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
  shape.closePath();
  for (const aperture of apertures) {
    const cut = new THREE.Path(aperture.map(([x,y])=>new THREE.Vector2(x,y)));
    cut.closePath();
    shape.holes.push(cut);
  }
  return shape;
}

// Section coordinates are longitudinal position and height. The skin is
// centred on the specified station so that both sides share the same tools.
export function web(parent: Node, material: THREE.Material, x: number, z: number,
  shape: THREE.Shape, thickness: number, lip = .002) {
  const part = mould(parent, material, shape, [x-thickness/2,0,z], thickness, lip);
  part.rotation.y = -Math.PI/2;
  return part;
}
