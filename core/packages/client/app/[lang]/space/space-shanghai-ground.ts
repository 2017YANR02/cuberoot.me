import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';

// The original plane sits at (-2000,-1,6000), facing up after a -90° X
// rotation. Keep the outer corners, UV convention, shadows and draw order
// when cutting through it for a below-grade courtyard.
export function cityGround(holes: Plan[]) {
  if(!holes.length)return new THREE.PlaneGeometry(200000,200000);
  const edge=100000;
  const shape=new THREE.Shape([
    new THREE.Vector2(-edge,edge),new THREE.Vector2(edge,edge),
    new THREE.Vector2(edge,-edge),new THREE.Vector2(-edge,-edge),
  ]);
  for(const plan of holes) {
    shape.holes.push(new THREE.Path(plan.map(([x,z])=>new THREE.Vector2(x+2000,6000-z))));
  }
  const g=new THREE.ShapeGeometry(shape);
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv');
  for(let i=0;i<pos.count;i++)uv.setXY(i,.5+pos.getX(i)/200000,.5+pos.getY(i)/200000);
  return g;
}
