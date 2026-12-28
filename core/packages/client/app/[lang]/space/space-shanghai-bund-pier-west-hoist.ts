import * as THREE from 'three';
import { panel, type Face } from './space-shanghai-block';
import { boarding, pairs, quay, type West } from './space-shanghai-bund-pier-west-kit';
import type { Vec3 } from './space-state';

function wheel(k: West, frame: Face, u: number, z: number) {
  const {m,g} = k;
  const axle = new THREE.Vector3(...frame(u,0,z+1)).sub(new THREE.Vector3(...frame(u,0,z))).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axle);
  const y=quay+.362;
  const disc=(r:number,w:number,v:number,mat:THREE.Material) =>
    g.add(new THREE.CylinderGeometry(r,r,w,16),mat,frame(u,y,v),q);
  disc(.367,.346,z,m.rubber);
  disc(.242,.381,z,m.truss);
  disc(.118,.428,z,m.nickel);
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    const at=frame(u+.174*Math.cos(a),y+.174*Math.sin(a),z+.202*Math.sign(z));
    g.add(new THREE.CylinderGeometry(.023,.023,.031,6),m.machinery,at,q);
  }
}

function airHandler(k: West,f: Face) {
  const {g,m,strut} = k;
  const u=19.453, v=1.633;
  panel(g,f,[.879,1.678,.413],[u,boarding+1.124,v],m.enamel);
  for (const y of [boarding+.744,boarding+1.492]) {
    g.beam(f(u,y,v+.186),f(u,y,v+.24),.639,m.machinery,.639,true);
    for (let j=-4;j<=4;j++) {
      const dy=.061*j, width=Math.sqrt(.307**2-dy*dy);
      strut(f(u-width,y+dy,v+.257),f(u+width,y+dy,v+.257),.021,m.satin);
    }
    g.beam(f(u,y,v+.235),f(u,y,v+.268),.129,m.satin,.129,true);
  }
  for (const side of pairs) {
    const x=u+side*.326;
    strut(f(x,boarding+.256,v+.255),f(x,boarding+.256,1.22),.071,m.machinery);
    strut(f(x,boarding+.242,v+.196),f(x,boarding-.197,1.256),.048,m.truss);
  }
  const tubes: Vec3[] = [f(u-.41,boarding+.464,v),f(u-.65,boarding+.464,v),
    f(u-.71,boarding+.379,v),f(u-.71,boarding-.295,v),f(u-.683,boarding-.402,1.506),
    f(u-.628,boarding-.443,1.145),f(u-2.268,boarding-.443,1.145)];
  k.lines(m.rubber).chain(tubes,.054,6);
}

export function hoist(k: West, f: Face, end: number) {
  const {g,m,strut,lines} = k;
  const u=16.706, head=boarding+6.187;
  const plate = (x: number,y: number,z: number,w: number,h: number,d: number,mat: THREE.Material) =>
    panel(g,f,[w,h,d],[u+x,y,z],mat);
  for (const side of pairs) {
    const v=side*1.701;
    for (const x of [-1.74,-1.07,1.07,1.74]) wheel(k,f,u+x,v);
    plate(0,quay+.846,v,4.322,.36,.536,m.satin);
    plate(0,quay+1.096,v,4.088,.14,.471,m.truss);
    for (const x of [-1.903,1.903]) {
      plate(x,quay+.89,v,.326,.423,.558,m.amber);
      strut(f(u+x,quay+1.091,v),f(u+.07*Math.sign(x),quay+3.551,v),.172,m.enamel,.189);
    }
    plate(0,quay+1.55,v,.844,1.237,.697,m.enamel);
    const low=quay+1.426;
    plate(0,(head+low)/2,v,.338,head-low,.458,m.satin);
    plate(0,head+.855,v,.271,1.827,.301,m.truss);
    plate(0,head+1.792,v,.32,.069,.344,m.nickel);
    // Fixed racks run outside the moving carriage, above the glazing.
    plate(.223,(head+low)/2,v,.123,head-low-.3,.231,m.machinery);
    for (let j=0;j<22;j++) {
      plate(.257,boarding+2.953+j*.126,v,.149,.044,.263,m.nickel);
    }
    plate(0,boarding+.113,v,.556,1.118,.566,m.enamel);
    plate(.017,boarding+.108,v,.348,.598,.653,m.truss);
    plate(.047,boarding-.415,v,.663,.143,.604,m.machinery);
    const offset = side*.322;
    strut(f(u,quay+1.983,v+offset),f(u,boarding-.221,v+offset),.117,m.nickel,.117,8);
    strut(f(u,quay+2.047,v+offset),f(u,quay+2.995,v+offset),.18,m.truss,.18,8);
    plate(0,head,v,.661,.371,.59,m.machinery);
    plate(0,head+.246,v,.226,.211,.236,m.amber);
    plate(-.35,quay+1.675,v,.274,.584,.559,m.truss);
    const wire = (x:number,h:number) => f(u+x,boarding+h,.883*side);
    const path=[wire(-4.68,-.28),wire(-4.022,-.364),wire(-3.681,-1.272),
      wire(-3.358,-1.472),wire(-3.164,-1.415),wire(-2.879,-.382),wire(-2.494,-.306)];
    lines(m.rubber).chain(path,.071,8);
    for (const x of [-4.331,-2.66]) plate(x,boarding-.273,side*.886,.247,.166,.245,m.satin);
  }
  plate(0,head,0,.356,.401,3.699,m.truss);
  plate(0,head-.156,0,.376,.105,3.234,m.satin);
  plate(0,quay+1.01,0,.432,.416,3.54,m.truss);
  plate(0,boarding-.348,0,.543,.273,3.502,m.satin);
  for (const side of pairs) {
    strut(f(u-1.556,quay+1.177,1.69*side),f(u,quay+1.177,.265*side),.124,m.machinery);
    strut(f(u+1.556,quay+1.177,1.69*side),f(u,quay+1.177,.265*side),.124,m.machinery);
  }
  // Cable tray and silver telescopic runners can be seen from below.
  for (const z of [-.426,.426]) {
    const span=end-1.713;
    plate(.5*span+1.713-u,boarding-.284,z,span,.131,.124,m.machinery);
    plate(.5*span+1.713-u,boarding-.359,z,span,.053,.131,m.nickel);
  }
  airHandler(k,f);
}
