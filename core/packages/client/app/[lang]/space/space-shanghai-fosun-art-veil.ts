import * as THREE from 'three';
import { length, ribbon, wall, type Plan, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { type FosunKit } from './space-shanghai-fosun-art-kit';

// N5 mobile curtain system: three independent closed tracks, 675 pendants.
// Sampling by chainage keeps the pitch through the chamfer facing the Bund.
// The counts on each individual track and the frozen phases are estimates.
// https://heatherwick.com/project/bund-finance-centre/
// https://www.agapetech.com.cn/blogs/n5-mobile-curtain-system-of-bund/
const tracks = [
  { count:230, inset:.76,  head:20.64, phase:.098,  short:3.83, long:15.65, r:.185, joints:3 },
  { count:225, inset:1.43, head:19.83, phase:.033,  short:2.10, long:15.47, r:.168, joints:2 },
  { count:220, inset:2.10, head:19.02, phase:-.051, short:3.47, long:16.00, r:.153, joints:3 },
];

function chain(ring: Plan) {
  const station = [0];
  ring.forEach((p,i) => station.push(station[i]+length(p,ring[(i+1)%ring.length])));
  const perimeter = station[ring.length];
  function point(t: number): Point {
    const s = (t-Math.floor(t))*perimeter;
    let i = 0;
    while (station[i+1]<s) i++;
    const [x,z] = ring[i], [a,b] = ring[(i+1)%ring.length];
    const f = (s-station[i])/(station[i+1]-station[i]);
    return [x+(a-x)*f,z+(b-z)*f];
  }
  return {perimeter,point};
}

// Generate the narrow tube surfaces in bulk, preserving smooth cylindrical
// normals independently of the inclined opening and the dark damping rings.
function batch() {
  const positions: number[] = [], normals: number[] = [], uv: number[] = [];
  function vertex(p: Vec3, n: Vec3, u: number, v: number) {
    positions.push(...p); normals.push(...n); uv.push(u,v);
  }
  function geo() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    return geometry;
  }
  return { vertex,geo };
}

export function movingVeil({ g,m,plan,strip }: FosunKit) {
  const collars = batch(), lacquer = batch();
  tracks.forEach(({ count,inset,head,phase,short,long,r,joints },layer) => {
    const track = plan(inset), { point,perimeter } = chain(track);
    const outer = plan(inset-.206), inner = plan(inset+.206);
    strip(inner,outer,head,m.dark);
    wall(g,outer,head,head+.116,m.dark);
    wall(g,inner.slice().reverse(),head,head+.116,m.dark);
    const sleeves = batch(), n = layer === 0 ? 8 : 7;
    const swing = (long-short)/2;
    for (let i=0; i<count; i++) {
      const t = (i+layer*.373)/count;
      const angle = (t-phase)*4*Math.PI;
      const drop = short+swing*(1-Math.cos(angle));
      const y = head-drop, [x,z] = point(t);
      const [ax,az] = point(t+.0006), [bx,bz] = point(t-.0006);
      const slope = -4*Math.PI*swing*Math.sin(angle)/(perimeter*Math.hypot(ax-bx,az-bz));
      const dx = slope*(ax-bx), dz = slope*(az-bz);
      const radius = r+.012*Math.sin(i*2.72)+.007*Math.cos(3*angle);
      const lip = new THREE.Vector3(dx,-1,dz).normalize().toArray();
      const da = Math.PI*2/n, pitch = radius*da;
      // Use the existing heritage wall-wash UVs. Centre each beam on the
      // generator of each tube and let it spread down from its rail.
      const direction = Math.atan2(bx-ax,az-bz)+.169;
      const across = (a: number) => 256+2.23*Math.sin(.5*(a-direction));
      if (layer===0) {
        const [u,v] = point(t+.5/count);
        g.add(new THREE.PlaneGeometry(.091,.084).rotateX(Math.PI/2),m.light,[u,head-.008,v]);
      }
      // The small restraint wires span the gaps only within a single
      // track. A wire always clears the higher of two adjacent cut ends.
      const [cx,cz] = point(t+1/count);
      const next = short+swing*(1-Math.cos(angle+4*Math.PI/count));
      const common = Math.min(next,drop);
      for (const lift of common>11 ? [.91,6.26] : [.91]) {
        const h = head-common+lift;
        ribbon(g,[[x,h,z],[cx,h,cz]],[[x,h+.009,z],[cx,h+.009,cz]],m.coupler);
      }
      for (let side=0; side<n; side++) {
        const a = side*da, b = a+da;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        const u = side*pitch, v = u+pitch;
        const lowA = y+radius*(dx*ca+dz*sa), lowB = y+radius*(dx*cb+dz*sb);
        const bottomA: Vec3 = [x+radius*ca,lowA,z+radius*sa];
        const bottomB: Vec3 = [x+radius*cb,lowB,z+radius*sb];
        const topA: Vec3 = [bottomA[0],head+.006,bottomA[2]];
        const topB: Vec3 = [bottomB[0],head+.006,bottomB[2]];
        const na: Vec3 = [ca,0,sa], nb: Vec3 = [cb,0,sb];
        const beamA = across(a), beamB = across(b), down = 255.839-drop*.247;
        sleeves.vertex(bottomA,na,beamA,down); sleeves.vertex(topA,na,beamA,255.839); sleeves.vertex(bottomB,nb,beamB,down);
        sleeves.vertex(bottomB,nb,beamB,down); sleeves.vertex(topA,na,beamA,255.839); sleeves.vertex(topB,nb,beamB,255.839);
        // The vermilion paint wraps the lip and the recessed underside.
        const bore = radius-.021;
        const ia: Vec3 = [x+bore*ca,lowA+.024,z+bore*sa];
        const ib: Vec3 = [x+bore*cb,lowB+.024,z+bore*sb];
        lacquer.vertex(ia,lip,u,2); lacquer.vertex(bottomA,lip,u,1.97); lacquer.vertex(ib,lip,v,2);
        lacquer.vertex(ib,lip,v,2); lacquer.vertex(bottomA,lip,u,1.97); lacquer.vertex(bottomB,lip,v,1.97);
        lacquer.vertex([x,y+.041,z],lip,0,0);
        lacquer.vertex(ia,lip,bore*ca,bore*sa); lacquer.vertex(ib,lip,bore*cb,bore*sb);
        for (let k=1; k<=joints; k++) {
          const h = head-drop*k/(joints+1);
          const ra = radius+.043, rb = radius-.002;
          const p: Vec3 = [x+ra*ca,h-.041,z+ra*sa], q: Vec3 = [x+ra*cb,h-.041,z+ra*sb];
          const s: Vec3 = [x+rb*ca,h+.055,z+rb*sa], w: Vec3 = [x+rb*cb,h+.055,z+rb*sb];
          const aN: Vec3 = [ca*12/13,5/13,sa*12/13], bN: Vec3 = [cb*12/13,5/13,sb*12/13];
          collars.vertex(p,aN,u,0); collars.vertex(s,aN,u,.104); collars.vertex(q,bN,v,0);
          collars.vertex(q,bN,v,0); collars.vertex(s,aN,u,.104); collars.vertex(w,bN,v,.104);
        }
      }
    }
    g.add(sleeves.geo(),m.sleeves[layer]);
  });
  g.add(collars.geo(),m.coupler);
  g.add(lacquer.geo(),m.lacquer);
}
