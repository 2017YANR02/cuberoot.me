import * as THREE from 'three';
import { between, length, planPoint, ribbon, type Plan, type Point } from './space-shanghai-block';
import { bundWalkFinish } from './space-bund-bundwalk-finish';
import { pavementRail } from './space-bund-bundwalk-rail';
import { bevel, centre, inset, plinth, type Yard } from './space-bund-asia-masonry';
import type { Vec3 } from './space-state';

// The main walk ends at the old, square corner of the lot. Continue its
// yellow kerb along the northern edges of Yan'an East Road and the slip
// road (160151207, 1327579127, 473523870). Keep the corner passable up
// to the actual chamfer and carry the level surface into both door bays.
export function forecourt(k: Yard) {
  const {g,finish,m,east,south} = k;
  const flags = bundWalkFinish(finish('flamed paving',0xabadab,.021,.86,.055),'flag');
  const paint = bundWalkFinish(finish('yellow kerb',0xe0aa3d,.021,.73,.055),'enamel');
  const rail=pavementRail({
    road:[
      [-1145.448,2026.2217],[-1152.5594,2028.74506],[-1157.405,2030.66311],
      [-1167.77745,2034.50807,2.27],[-1169.95907,2034.21439],[-1173.83212,2033.79569],
      [-1179.17729,2034.00949],[-1182.31996,2034.76807],[-1184.210925,2035.330249],
    ],
    frontage:[], openings:[],
  });
  const local=([x,z]:Point):Point=>[x-g.group.position.x,z-g.group.position.z];
  const se=planPoint(east.f,-east.half-bevel), sw=planPoint(south.f,-south.half);
  const seam=local([-1145.51655739,2026.02850351]);
  const at=(s:number,d:number):Point=>{
    if (s===0 && d>=.205) return between(seam,se,(d-.205)/length(seam,se));
    if (s===0 && d===.018) return local([-1145.45401967,2026.20473641]);
    if (s===rail.end) {
      const p=local(rail.at(s,0));
      return between(p,sw,d/length(p,sw));
    }
    return local(rail.at(s,d));
  };
  const path=(d:number,h=0):Vec3[]=>rail.axis.map(s=>{
    const [x,z]=at(s,d);
    return [x,h,z];
  });
  const edge=path(0,-.016), base=path(0,-.202), bevelled=path(.018), back=path(.205);
  ribbon(g,base,edge,paint);
  ribbon(g,edge,bevelled,paint);
  ribbon(g,bevelled,back,paint);
  ribbon(g,back,path(.221),m.joint);
  ribbon(g,path(.221),path(.51),m.roof);

  function paving(plan:Plan, a:Point, b:Point) {
    const shape=new THREE.Shape(plan.map(([x,z])=>new THREE.Vector2(x,-z)));
    const geo=new THREE.ShapeGeometry(shape).rotateX(-Math.PI/2);
    const {position:p,uv}=geo.attributes;
    const span=length(a,b), dx=(b[0]-a[0])/span, dz=(b[1]-a[1])/span;
    for (let i=0;i<p.count;i++) {
      const x=p.getX(i)-a[0], z=p.getZ(i)-a[1];
      uv.setXY(i,dx*x+dz*z,dx*z-dz*x);
    }
    g.add(geo,flags);
  }
  const e=planPoint(east.f,-east.half), s=planPoint(south.f,south.half);
  const landing: Plan=rail.axis.map(t=>at(t,.51));
  // A fan preserves all five points of the straight frontage. Both door
  // jambs and the cut corner share their exact edge with the forecourt.
  landing.push(sw,planPoint(south.f,-centre),planPoint(south.f,centre),s,se);
  const hub=planPoint(south.f,0,6.15);
  for (const [i,p] of landing.entries()) paving([hub,p,landing[(i+1)%landing.length]],se,sw);
  paving([s,e,se],se,sw);
  for (const {f} of [east,south]) {
    const [from,to]=f===east.f?[e,se]:[se,sw];
    paving([planPoint(f,-centre),planPoint(f,-centre,inset-.089),
      planPoint(f,centre,inset-.089),planPoint(f,centre)],from,to);
  }

  // Only the west end is exposed. The eastern section abuts the last
  // Bund paving run, including the 16 mm chamfer above its painted face.
  const end=[edge.at(-1)!,bevelled.at(-1)!,south.f(-south.half,0,plinth)];
  ribbon(g,end.map(([x,,z]):Vec3=>[x,-.202,z]),end,m.limestone);
}
