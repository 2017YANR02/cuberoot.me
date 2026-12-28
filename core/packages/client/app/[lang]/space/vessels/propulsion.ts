import * as THREE from 'three';
import { box, mesh, ring, rod, type ShipKit, type XYZ } from './kit';
import { vesselSpecs, type VesselKind } from './specs';

// Shaft centreline and screw clearances are coordinated with hull-lines.
// The drive layouts illustrate a twin-screw passenger boat and a single
// direct-drive bulker. Blade rake, skew, pitch and rudder sections are estimates.
export function drive(kind:VesselKind,side:number) {
  const slow=kind==='antonis';
  const x=slow ? 0 : side*2.75, y=slow ? -5.32 : -.85;
  const z=slow ? 102.8 : 20.65, radius=slow ? 3.33 : .66;
  const hand=slow ? -1 : -side;
  const name=slow ? 'main' : side===1 ? 'starboard' : 'port';
  const zh=slow ? '' : side===1 ? '右舷' : '左舷';
  const en=slow ? '' : side===1 ? 'Starboard ' : 'Port ';
  const spec=vesselSpecs[kind];
  const part=(kit:ShipKit,id:string,cn:string,english:string,offset:XYZ)=>
    kit.part(name+'-'+id,'machinery',zh+cn,en+english,offset);
  return {x,y,z,radius,hand,side,slow,part,spec};
}
export type Drive=ReturnType<typeof drive>;

export function pivot(parent:THREE.Group,x:number,y:number,z:number) {
  const node=new THREE.Group();
  node.position.set(x,y,z);
  parent.add(node);
  return node;
}

function blade(radius:number,hand:number,detail:boolean) {
  const span=detail ? 24 : 6, samples=detail ? 16 : 5;
  const positions:number[]=[], indices:number[]=[];
  for(let i=0;i<=span;i++) {
    const t=i/span, r=.157+.843*t;
    const chord=(.355+.354*Math.sin(t*2.77))*Math.sqrt(1-.999*t**4);
    const pitch=Math.atan(.82/(Math.PI*r));
    for(let j=0;j<samples;j++) {
      const a=2*Math.PI*j/samples;
      const s=chord*Math.cos(a)*.5;
      const thickness=chord*(.13-.095*t)*Math.sin(a)*(1-.29*Math.cos(a));
      const sweep=.338*t*t-.065*t;
      const theta=(sweep+s*Math.cos(pitch)-thickness*Math.sin(pitch))/r;
      const z=.096*t*t+s*Math.sin(pitch)+thickness*Math.cos(pitch);
      positions.push(hand*radius*r*Math.sin(theta),radius*r*Math.cos(theta),z*radius);
      const v=i*samples+j, next=i*samples+(j+1)%samples;
      if(i<span) indices.push(v,v+samples,next,next,v+samples,next+samples);
    }
  }
  for(let i=1;i<samples-1;i++) {
    const end=span*samples;
    indices.push(0,i,i+1,end,end+i+1,end+i);
  }
  if(hand<0) indices.reverse();
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function propeller(kit:ShipKit,d:Drive) {
  const {x,y,z,radius:r,hand,side,slow,part,spec}=d;
  const bronze=kit.paint(0xc68e4d,.31,.56),gold=kit.paint(0xe2b171,.26,.58);
  const assembly=part(kit,'screw','四叶螺旋桨','Four-blade propeller',[side*r*1.4,-r*2.7,r*3.1]);
  const rotor=pivot(assembly,x,y,z);
  kit.motion(rotor,'shaft',hand);
  const foil=blade(r,hand,kit.detail);
  for(let i=0;i<spec.blades;i++) mesh(rotor,bronze,foil).rotation.z=i*2*Math.PI/spec.blades;
  const nose=slow ? .43 : .49;
  rod(rotor,bronze,[0,0,-r*.33],[0,0,r*.235],r*.212,kit.detail ? 32 : 8,r*.19);
  rod(rotor,bronze,[0,0,r*.235],[0,0,r*nose],r*.19,kit.detail ? 32 : 8,r*.069);
  if(!kit.detail || kit.ride) return;
  ring(rotor,gold,[0,0,.233*r],.186*r,.012*r);
  rod(rotor,gold,[0,0,-.336*r],[0,0,-.286*r],.228*r,24);
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4,bx=r*.167*Math.cos(angle),by=r*.167*Math.sin(angle);
    rod(rotor,bronze,[bx,by,-.35*r],[bx,by,-.335*r],.023*r,6);
  }
}

function rudderFoil(r:number,detail:boolean) {
  const chord=1.364*r,h=2.0*r,n=detail ? 20 : 5;
  const positions:number[]=[],indices:number[]=[];
  // A rounded leading edge and tapered trailing edge, with the stock aft of
  // the leading edge. Station spacing is concentrated at the nose.
  for(const [u,size] of [[0,.78],[.08,.88],[.74,1],[1,.97]]) {
    for(let j=0;j<2*n;j++) {
      const t=(1-Math.cos(j*Math.PI/n))*.5;
      const half=.9*(.2969*Math.sqrt(t)-.126*t-.3516*t*t+.2843*t**3-.1036*t**4);
      positions.push((j<=n ? half : -half)*chord*size,(u-.5)*h,(t-.235)*chord*size);
    }
  }
  const m=2*n;
  for(let i=0;i<3;i++) for(let j=0;j<m;j++) {
    const a=i*m+j,b=i*m+(j+1)%m;
    indices.push(a,a+m,b,b,a+m,b+m);
  }
  for(let i=1;i<m-1;i++) indices.push(0,i,i+1,3*m,3*m+i+1,3*m+i);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function rudder(kit:ShipKit,d:Drive) {
  const {x,radius:r,side,slow,part}=d;
  const y=slow ? -5.05 : -.848,z=slow ? 107 : 22.1;
  const steel=kit.paint(0x9da6a5,.32,.61),red=kit.paint(0x883a2d,.62);
  const assembly=part(kit,'rudder','平衡舵与舵杆','Balanced rudder and stock',[side*2*r,-r,r*5.7]);
  const stock=pivot(assembly,x,y,z);
  kit.motion(stock,'rudder');
  mesh(stock,red,rudderFoil(r,kit.detail));
  const top=(slow ? 2.8 : .87)-y;
  rod(stock,steel,[0,.98*r,0],[0,top,0],.086*r,kit.detail ? 16 : 6);
  if(!kit.detail || kit.ride) return;
  for(const a of [-1,1]) for(const level of [-.61,.47]) {
    box(stock,steel,[a*.116*r,level*r,.079*r],[.014*r,.073*r,.138*r]);
  }
  const gear=part(kit,'steering','液压舵机','Hydraulic steering gear',[side*2*r,2.2*r,4*r]);
  const room=pivot(gear,x,top+y,z);
  const body=kit.paint(0x30776e,.45,.26),line=kit.paint(0xcb8c45,.35,.52);
  box(room,body,[0,-.34*r,0],[1.04*r,.08*r,.92*r]);
  rod(room,body,[0,-.31*r,0],[0,-.05*r,0],.41*r,24);
  rod(room,steel,[0,-.05*r,0],[0,-.018*r,0],.44*r,24);
  rod(stock,steel,[0,top-.026*r,0],[0,top+.035*r,0],.198*r,16);
  box(stock,line,[0,top+.041*r,.11*r],[.052*r,.036*r,.31*r]);
  for(let j=0;j<12;j++) {
    const a=j*Math.PI/6,sx=Math.cos(a)*.37*r,sz=Math.sin(a)*.37*r;
    rod(room,body,[sx,-.018*r,sz],[sx,.01*r,sz],.021*r,6);
  }
  for(const s of [-1,1]) {
    box(room,body,[s*.68*r,-.17*r,0],[.28*r,.33*r,.79*r]);
    for(const a of [-1,1]) rod(room,line,[s*.35*r,-.16*r,a*.172*r],[s*.67*r,-.16*r,a*.172*r],.032*r);
  }
}

export function buildPropulsion(kit:ShipKit,d:Drive) {
  propeller(kit,d);
  rudder(kit,d);
}
