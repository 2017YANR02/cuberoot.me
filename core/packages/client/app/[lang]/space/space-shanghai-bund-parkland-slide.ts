import * as THREE from 'three';
import { seq, signs, tau } from './space-shanghai-bund-parkland-kit';
import { top, type Tower } from './space-shanghai-bund-parkland-tower';
import type { Vec3 } from './space-state';

const shaft=20.313;
function helix(radius:number) {
  const control=[
    new THREE.Vector3(16.083,top+.716,.173),
    new THREE.Vector3(17.193,top+.613,.058),
    new THREE.Vector3(18.512,16.235,-radius*.718),
  ];
  for(let j=0;j<=32;j++) {
    const u=j/32,angle=(2.043*u-.25)*tau;
    control.push(new THREE.Vector3(shaft+radius*Math.cos(angle),15.562-11.768*u,radius*Math.sin(angle)));
  }
  control.push(new THREE.Vector3(23.12,2.942,-1.127),new THREE.Vector3(24.506,1.742,.768),
    new THREE.Vector3(24.303,1.041,2.961),new THREE.Vector3(23.828,.967,4.37));
  const track=new THREE.CatmullRomCurve3(control);
  track.arcLengthDivisions=640;
  return track;
}

// A fixed-length 40 m flume. Keep the clear half on top rather than
// letting a Frenet frame roll it around the tube on the spiral.
function flume() {
  let lo=1.74,hi=2.631;
  for(let j=0;j<13;j++) {
    const mid=(lo+hi)/2;
    if(helix(mid).getLength()>40)hi=mid;
    else lo=mid;
  }
  return helix((lo+hi)/2);
}

export function slide(t:Tower) {
  const {m,brace,rod,post}=t;
  const track=flume(),segments=128,sides=18,radius=.617;
  const rings=seq(segments+1).map(i=>{
    const u=i/segments,center=track.getPointAt(u);
    const tangent=track.getTangentAt(u);
    // This handedness keeps high.y positive and the first half ring above
    // the centre. At the run-out only the second (steel) half remains.
    const right=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
    const high=right.clone().cross(tangent).normalize();
    const normal=(j:number)=>{
      const angle=tau*j/sides;
      return right.clone().multiplyScalar(Math.cos(angle)).addScaledVector(high,Math.sin(angle));
    };
    const point=(j:number,r=radius):Vec3=>center.clone().addScaledVector(normal(j),r).toArray();
    return {center,point,normal};
  });
  m.silver.side=THREE.DoubleSide;
  const shell=(glass:boolean)=>{
    const xyz:number[]=[],normal:number[]=[],uv:number[]=[],index:number[]=[];
    const width=sides/2;
    for(let i=0;i<=segments;i++)for(let l=0;l<=width;l++) {
      const j=glass?l:l+width,ring=rings[i];
      xyz.push(...ring.point(j));
      normal.push(...ring.normal(j).toArray());
      uv.push(i/segments,l/width);
      if(i&&l&&(!glass||i<segments-6)) {
        const a=i*(width+1)+l,b=a-width-1;
        index.push(b-1,a-1,a,b-1,a,b);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(index);
    t.g.add(geo,glass?m.glass:m.silver);
  };
  shell(true);
  shell(false);
  for(let i=0;i<=segments;i+=8) {
    const ring=rings[i];
    const collar=seq(sides+1).map(j=>ring.point(j,radius+.018));
    t.batch(m.alloy).chain(i===segments?collar.slice(sides/2):collar,.052);
  }
  for(const i of [0,sides/2])t.batch(m.alloy).chain(rings.map(r=>r.point(i)),.041);
  post(shaft,.054,0,.416,.349,m.ink,.384,12);
  post(shaft,.347,0,.193,14.845,m.steel,.181,12);
  post(shaft,15.132,0,.228,.125,m.alloy,.216,10);
  for(let i=16;i<segments-14;i+=12) {
    const ring=rings[i],h=ring.center.y;
    const under=ring.point(13.5,.654);
    post(shaft,h-.792,0,.236,.194,m.alloy,.234,10);
    brace([shaft,h-.694,0],under,.095,m.steel,.132);
    brace([shaft,h-1.602,0],under,.083);
  }
  for(const i of [4,8,120,126]) {
    const {point,center}=rings[i];
    const foot:Vec3=i<10?[16,top-1.493,0]:[center.x,.097,center.z];
    rod(foot,point(13.5),.116,m.steel,6);
  }
  t.box(15.834,top+.069,.19,1.47,.138,1.472,m.saffron);
  for(const s of signs) {
    t.box(16.104,top+.698,.167+s*.691,.296,1.413,.128,m.steel);
    t.box(15.417,top+.594,.167+s*.69,1.348,.082,.078,m.alloy);
    t.box(14.752,top+.329,.167+s*.689,.083,.659,.083,m.alloy);
  }
  t.box(16.118,top+1.433,.168,.26,.16,1.532,m.nylon);
  t.box(23.686,.172,4.846,2.215,.166,2.419,m.black,.304);
}
