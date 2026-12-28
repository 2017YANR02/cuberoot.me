import * as THREE from 'three';

// All axes are parallel to X. A section is measured from +Y towards +Z.
export const tau = Math.PI * 2;
type Section = [number, number];

// Revolve an axial profile, retaining sharp creases at the shoulders. A partial
// revolution leaves a service section open over the windings and the oil sump.
export function turn(profile: Section[], steps: number, start = 0, span = tau) {
  const positions: number[] = [], normals: number[] = [], uv: number[] = [], indices: number[] = [];
  for (let j = 1; j < profile.length; ++j) {
    const [x0, r0] = profile[j-1], [x1, r1] = profile[j];
    const dx = x1 - x0, dr = r1 - r0;
    const length = Math.hypot(dx, dr);
    if (!length) continue;
    for (let i = 0; i <= steps; ++i) {
      const theta = start + span*i/steps, c = Math.cos(theta), s = Math.sin(theta);
      const index = positions.length / 3;
      positions.push(x0, r0*c, r0*s, x1, r1*c, r1*s);
      const nx = -dr / length, ny = dx*c / length, nz = dx*s / length;
      normals.push(nx,ny,nz, nx,ny,nz);
      uv.push(i/steps,0, i/steps,1);
      if (i === steps) continue;
      if (r0 > 0) indices.push(index,index+2,index+1);
      if (r1 > 0) indices.push(index+2,index+3,index+1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  return geometry;
}

// An illustrative 20 degree involute tooth. Both stages use the same module.
// The pitch circles determine both the axle spacing and the angular speed.
export const pitch = (teeth:number) => teeth * .0014;
export function gear(teeth:number, depth:number, bore:number, phase:number) {
  const r=pitch(teeth), base=r*Math.cos(Math.PI/9);
  const root=r-.00342, tip=r+.00272;
  const involute=(radius:number) => {
    const a=Math.acos(Math.min(1,base/radius));
    return Math.tan(a)-a;
  };
  // Allow backlash and the radial stock added by the bevel operation.
  const half=(radius:number) => .424*Math.PI/teeth + involute(r)-involute(radius);
  const outline=new THREE.Shape();
  for (let i=0;i<teeth;i++) {
    const theta=phase+i*tau/teeth;
    const point=(radius:number, offset:number) => {
      const y=radius*Math.cos(theta+offset), z=radius*Math.sin(theta+offset);
      if (!i && offset===-Math.PI/teeth) outline.moveTo(y,z);
      else outline.lineTo(y,z);
    };
    const flank=Math.max(root+.0003,base);
    point(root,-Math.PI/teeth);
    point(root,-half(flank)-.00035/r);
    for (const radius of [flank,r,tip]) point(radius,-half(radius));
    for (const radius of [tip,r,flank]) point(radius,half(radius));
    point(root,half(flank)+.00035/r);
  }
  outline.closePath();
  const hole=(y:number,z:number,radius:number) => {
    const path=new THREE.Path();
    path.absarc(y,z,radius,0,tau,true);
    outline.holes.push(path);
  };
  hole(0,0,bore);
  if (teeth>20) for (let i=0;i<8;i++) {
    // Stagger the relief windows so the carrier bolts bear on solid webs.
    const a=(i+.5)*tau/8 + .5*Math.PI/teeth;
    hole(.687*r*Math.cos(a),.687*r*Math.sin(a),.138*r);
  }
  // ExtrudeGeometry uses the XY plane and +Z. A cyclic basis permutation
  // carries these into the vehicle's YZ plane with a +X shaft.
  const geometry=new THREE.ExtrudeGeometry(outline,{
    depth:depth-.00072,steps:1,curveSegments:7,
    bevelEnabled:true,bevelSegments:1,bevelSize:.00015,bevelThickness:.00036,
  });
  return geometry.translate(0,0,-depth/2+.00036).applyMatrix4(
    new THREE.Matrix4().makeBasis(new THREE.Vector3(0,1,0),new THREE.Vector3(0,0,1),new THREE.Vector3(1,0,0))
  );
}

// Racetrack winding with long straight runs down the two slots of a tooth.
// Shared across the poles, with individual layers stepped out to the yoke.
export function hairpin() {
  const shape=new THREE.Shape(), hole=new THREE.Path(), h=.117;
  const loop=(path:THREE.Path,w:number,bend:number) => {
    path.moveTo(-h,w);
    path.lineTo(h,w);
    path.bezierCurveTo(h+bend,w,h+bend,-w,h,-w);
    path.lineTo(-h,-w);
    path.bezierCurveTo(-h-bend,-w,-h-bend,w,-h,w);
    path.closePath();
  };
  loop(shape,.0088,.016);
  loop(hole,-.0044,.010);
  shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape,{
    depth:.0048,steps:1,curveSegments:5,
    bevelEnabled:true,bevelSegments:1,bevelSize:.00032,bevelThickness:.00032,
  }).translate(0,0,-.0024).rotateX(Math.PI/2);
}
