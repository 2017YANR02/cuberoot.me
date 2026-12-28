import * as THREE from 'three';
import { front, length, onFace, ribbon, type Face, type Point } from './space-shanghai-block';
import { bundWalkFinish } from './space-bund-bundwalk-finish';
import { across, at, grade, type Nissin } from './space-bund-nissin-kit';
import type { Vec3 } from './space-state';

// The red prohibition plate beside the clipped corner is separate from
// the pedestrian signals on the Bund. See the two street views in
// www.meipian.cn/5217lfun, looking west along Guangdong Road.
function motorVehicleSign(k: Nissin, wall: Face) {
  const {g,m,round,box,sheet} = k;
  const f = across(wall,[-.124,.484],[.124,-.484]);
  const y = grade+2.227;
  round(f(0,grade+1.187,-.059),.041,2.389,m.zinc,10);
  round(f(0,grade+.043,-.059),.076,.091,m.zinc,9);
  for (const h of [-.143,.123]) box(f,0,y+h,-.054,.155,.038,.084,m.zinc);
  const plate = new THREE.CylinderGeometry(.316,.316,.034,28).rotateX(Math.PI/2);
  onFace(g,f,plate.translate(0,y,0),m.red);
  onFace(g,f,new THREE.CircleGeometry(.311,28).rotateY(Math.PI).translate(0,y,-.019),m.zinc);
  onFace(g,f,new THREE.CircleGeometry(.255,28).translate(0,y,.019),m.shaft);
  // The plate shows the front of a car, including the clear windscreen,
  // headlights and two openings in the grille.
  const icon = at(f,0,.023);
  sheet(icon,[[-.178,y-.091],[-.169,y-.146],[-.136,y-.146],[-.132,y-.097],
    [.132,y-.097],[.136,y-.146],[.169,y-.146],[.178,y-.091],[.178,y+.018],
    [.153,y+.042],[.132,y+.127],[.112,y+.145],[0,y+.151],[-.112,y+.145],
    [-.132,y+.127],[-.153,y+.042],[-.178,y+.018]],0,m.iron,[
    [[-.138,y+.044],[.138,y+.044],[.114,y+.123],[0,y+.129],[-.114,y+.123]],
    [[-.113,y+.011],[.113,y+.011],[.096,y-.019],[-.096,y-.019]],
    [[-.105,y-.041],[.105,y-.041],[.096,y-.054],[-.096,y-.054]],
  ]);
  for (const x of [-.143,.143])
    onFace(g,f,new THREE.CircleGeometry(.017,9).translate(x,y-.001,.026),m.shaft);
  sheet(icon,[[-.209,y+.177],[.177,y-.209],[.209,y-.177],[-.177,y+.209]],.008,m.red);
}

// The short return of the Bund sidewalk terminates at this joint.
// Carry its 205 mm kerb, 18 mm bevel and exact heights to the west end
// of the building. The north edge of road 178441747 is not parallel to
// the facade. The walk is 2.61 m wide at the west and 1.65 m at the east.
export function guangdongWalk(k: Nissin, anchor: Point, west: Point, east: Point) {
  const {g,m,finish} = k;
  const paving = bundWalkFinish(finish('Guangdong flagstones',0xabadab,.021,.86,.055),'flag');
  const curb = bundWalkFinish(finish('Guangdong unpainted kerb',0x949596,.021,.83,.055),'kerb');
  const corner: Point = [-1204.7829-anchor[0],1897.8768-anchor[1]];
  const width = Math.hypot(159.9,59.8);
  const nx = 59.8/width, nz = 159.9/width;
  const depth = (corner[0]-west[0])*nx + (corner[1]-west[1])*nz;
  const row = ([x,z]: Point, out: number): Vec3[] => {
    const p = (d: number,y: number): Vec3 => [x+(out-d)*nx,y,z+(out-d)*nz];
    return [p(.205,grade),p(.018,grade),p(0,grade-.016),p(0,.008)];
  };
  const a: Vec3[] = [[west[0],grade,west[1]],...row(west,depth)];
  const b: Vec3[] = [[east[0],grade,east[1]],...row(corner,0)];
  for (let i=0;i<4;i++) {
    ribbon(g,[a[i],b[i]],[a[i+1],b[i+1]],i ? curb : paving,(u,v)=>{
      const [x,y,z] = (u ? b : a)[i+v];
      const along = (x-corner[0])*nz-(z-corner[1])*nx;
      const d = (corner[0]-x)*nx+(corner[1]-z)*nz;
      return [along,i ? d+y-grade : d-.205];
    });
  }
  // Close the exposed west end. The east edge is a shared seam.
  const top = a.slice(0,4);
  ribbon(g,top,top.map(([x,,z])=>[x,-.425,z]),m.jamb);
  motorVehicleSign(k,at(front(east,west),length(west,east)/2-.916,1.196));
}
