import * as THREE from 'three';
import { buildDiesel } from './diesel';
import { box, mesh, ring, rod, type ShipKit } from './kit';
import { buildPropulsion, drive, pivot, type Drive } from './propulsion';
import type { VesselKind } from './specs';

// Analogue for machinery, not a confirmed IMO match for the ship in Shanghai:
// Antonis I. Angelicoussis, Ship Science 43/6, p.13. Five cylinders, 83 rpm,
// direct drive, four blades. No engine-room drawings available for either ship.
// https://zousen-shiryoukan.jasnaoe.or.jp/wp/wp-content/uploads/item/funenokagaku/funenokagaku-vol43-06.pdf#page=15
// Shanghai Star: 1,310 kW total per the trial notice in specs.ts. Twin sixes,
// reduction, shaft alignment and the steering machines are illustrative.

function gear(kit:ShipKit,d:Drive,parent:THREE.Group,z:number,input:boolean) {
  const ratio=d.spec.reduction;
  const teeth=input ? 12 : 12*ratio;
  const r=.47/(1+ratio)*(input ? 1 : ratio);
  const group=pivot(parent,d.x,d.y+(input ? .47 : 0),z);
  const steel=kit.paint(0x93a4ab,.26,.55),brass=kit.paint(0xc2904c,.25,.64);
  const profile=new THREE.Shape();
  for(let i=0;i<teeth;i++) {
    for(const [span,dr] of [[-.5,-.016],[-.326,-.016],[-.153,.013],[.153,.013],[.326,-.016]]) {
      const a=(i+span)*Math.PI*2/teeth+(input ? 0 : Math.PI/teeth);
      const x=(r+dr)*Math.cos(a),y=(r+dr)*Math.sin(a);
      if(!i && span===-.5) profile.moveTo(x,y);
      else profile.lineTo(x,y);
    }
  }
  if(!input) for(let i=0;i<6;i++) {
    const a=i*Math.PI/3,hole=new THREE.Path();
    hole.absarc(.21*Math.cos(a),.21*Math.sin(a),.067,0,Math.PI*2,false);
    profile.holes.push(hole);
  }
  const geo=new THREE.ExtrudeGeometry(profile,{depth:.152,bevelEnabled:false,curveSegments:6});
  mesh(group,input ? brass : steel,geo).position.z=-.076;
  rod(group,brass,[0,0,-.105],[0,0,.105],input ? .053 : .118,16);
  kit.motion(group,'shaft',d.hand*(input ? -ratio : 1));
}

function shafts(kit:ShipKit,d:Drive,end:number) {
  const {x,y,z,radius:r,slow,hand,side,part}=d;
  const steel=kit.paint(0xb6bdbb,.29,.61),black=kit.paint(0x253032,.48,.22);
  const copper=kit.paint(0xc89763,.3,.5),green=kit.paint(0x407769);
  let start=end+.5;
  if(!slow) {
    const gears=part(kit,'reduction','减速齿轮','Reduction gears',[side*1.31,.2,2]);
    start=end+.571;
    gear(kit,d,gears,start,true);
    gear(kit,d,gears,start,false);
    rod(gears,steel,[x,y+.47,end+.083],[x,y+.47,start],.054,12);
  }
  const bed=part(kit,'bearings','推力轴承与艉管','Thrust bearing and stern tube',[side*1.45*r,-1.141*r,1.3*r]);
  const shaft=part(kit,'shaft','中间轴与艉轴','Intermediate and tail shafts',[0,-2.72*r,1.33*r]);
  const spin=pivot(shaft,x,y,start);
  kit.motion(spin,'shaft',hand);
  const length=z-.332*r-start;
  const exit=slow ? 99.3 : 18.2;
  rod(spin,steel,[0,0,0],[0,0,length],.095*r,20);
  for(const t of [.123,.471,.843]) {
    const u=t*length;
    rod(spin,black,[0,0,u-.083*r],[0,0,u+.083*r],.172*r,24);
    ring(spin,steel,[0,0,u],.17*r,.012*r);
    for(let k=0;k<8;k++) {
      const a=k*Math.PI/4,dx=.133*r*Math.cos(a),dy=.133*r*Math.sin(a);
      rod(spin,copper,[dx,dy,u-.104*r],[dx,dy,u+.105*r],.017*r,6);
    }
  }
  rod(bed,green,[x,y,exit-r*.362],[x,y,exit+r*.385],.195*r,20);
  for(const a of [-1,1]) ring(bed,copper,[x,y,exit+a*.367*r],.177*r,.029*r);
  const journal=slow ? 91.55 : 16.47;
  rod(bed,green,[x,y,journal-.301*r],[x,y,journal+.301*r],.246*r,20);
  for(const s of [-1,1]) {
    ring(bed,steel,[x,y,journal+s*.289*r],.211*r,.038*r);
    box(bed,black,[x+s*.235*r,y-.265*r,journal],[.182*r,.436*r,.636*r]);
  }
  if(!slow) {
    const bearingZ=z-r*.884;
    for(const s of [-1,1]) rod(bed,steel,[x,y,bearingZ],[x+s*.364,-.058,bearingZ-.198],.046);
    rod(bed,green,[x,y,bearingZ-.118],[x,y,bearingZ+.118],.102,16);
  }
}

function catwalks(kit:ShipKit) {
  const deck=kit.part('engine-platform','machinery','机舱检修平台','Engine access platforms',[17,3.5,0]);
  const green=kit.paint(0x49655c),edge=kit.paint(0xdca344),steel=kit.paint(0x899b98,.43,.41);
  for(const y of [-4.2,1.62]) for(const s of [-1,1]) {
    box(deck,green,[s*3.346,y,81.69],[1.91,.172,11.19]);
    for(const h of [.53,1.076]) box(deck,edge,[s*4.235,y+h,81.69],[.055,.064,11.19]);
    for(let j=0;j<8;j++) {
      const z=76.193+j*1.566;
      box(deck,edge,[s*4.235,y+.561,z],[.057,1.088,.057]);
      box(deck,steel,[s*3.34,y-.149,z],[1.91,.127,.084]);
      if(y>0) rod(deck,green,[s*4.235,-4.15,z],[s*4.235,y,z],.058);
    }
    if(y>0) continue;
    for(const a of [-1,1]) rod(deck,steel,[s*3.33+a*.41,y,76.15],[s*3.33+a*.41,2.7,76.15],.043);
    for(let j=0;j<18;j++) rod(deck,edge,[s*3.33-.39,y+.196+j*.321,76.15],[s*3.33+.39,y+.196+j*.321,76.15],.026);
  }
}

export function buildMachinery(kit:ShipKit,kind:VesselKind) {
  if(kit.detail && !kit.ride && kind==='antonis') catwalks(kit);
  for(const side of kind==='antonis' ? [1] : [-1,1]) {
    const d=drive(kind,side);
    if(kit.detail && !kit.ride) shafts(kit,d,buildDiesel(kit,d));
    else {
      const exit=d.slow ? 99.3 : 18.2;
      const stem=d.part(kit,'shaft','艉轴','Tail shaft',[0,-d.radius,0]);
      rod(stem,kit.paint(0x818b8a),[d.x,d.y,exit],[d.x,d.y,d.z],d.radius*.124,6);
    }
    buildPropulsion(kit,d);
  }
}
