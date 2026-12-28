import * as THREE from 'three';
import { localFace, planPoint, roundedPlan, onFace, type Face } from './space-shanghai-block';
import type { Store, Surface } from './space-shanghai-lujiazui-flagship-kit';
import { bay, ceiling, hall, storeFace } from './space-shanghai-lujiazui-flagship-plan';
import type { Vec3 } from './space-state';

function annulus(k:Store,f:Face,diameter:number,width:number,y:number,h:number,m:Surface) {
  const outer=diameter/2,inside=outer-width;
  k.g.extrude({points:roundedPlan(f,outer,outer,2,60),holes:[roundedPlan(f,inside,inside,2,60)]},y,h,m);
}

// A circular suspended soffit marks the dark-finished retail area beyond
// the central display. Both surfaces of the aperture are visible from below.
function aperture(k:Store) {
  const {m,board}=k;
  const f=bay(.47,-3.32);
  annulus(k,f,6.043,.472,4.066,.638,m.graphite);
  annulus(k,f,6.098,.53,4.037,.047,m.brass);
  annulus(k,f,6.126,.568,4.685,.055,m.indigo);
  annulus(k,f,6.071,.048,4.158,.079,m.strip);
  annulus(k,f,5.719,.179,4.011,.034,m.opal);
  annulus(k,f,5.117,.062,4.373,.124,m.sky);
  for(let j=0;j<16;j++) {
    const angle=j*Math.PI/8;
    const p=localFace(...planPoint(f,2.817*Math.cos(angle),2.817*Math.sin(angle)),angle+Math.PI*.5);
    if(j%2===0) {
      board(p,0,5.788,0,.019,2.136,.019,m.graphite);
      board(p,0,6.805,0,.258,.065,.261,m.graphite);
    }
    board(p,0,4.431,.211,.044,.358,.018,m.brass);
  }
}

// The hanging balloon fittings retain their fabric gores and suspension.
// Only the architectural parts are modelled, with plain two-tone covers.
function balloon(k:Store,u:number,v:number,y:number,scale:number,colour:Surface,contrast:Surface) {
  const {g,m,drum}=k;
  const f=bay(u,v);
  const station=(t:number,h:number,r:number)=>f(r*scale*Math.sin(t),y+scale*h,r*scale*Math.cos(t));
  const section=[[0,.218],[.234,.351],[.635,.652],[1.086,.859],[1.391,.924],
    [1.71,.883],[1.984,.749],[2.189,.513],[2.321,.251],[2.363,.053]];
  const radii=section.map(([h,r])=>new THREE.Vector2(r*scale,h*scale));
  for(let j=0;j<12;j++) {
    const angle=j*Math.PI/6;
    const panel=new THREE.LatheGeometry(radii,3,angle,Math.PI/6);
    g.add(panel,j%2?colour:contrast,f(0,y));
    // Slender brass gores stop at the collar, above the basket.
    if(j%2)continue;
    for(let i=1;i<section.length;i++) {
      const [h,r]=section[i-1],[hh,rr]=section[i];
      g.beam(station(angle,h,r),station(angle,hh,rr),.016,m.brass);
    }
    g.beam(station(angle,-.351,.264),station(angle,.041,.216),.018,m.brass);
  }
  drum(f(0,y+2.36*scale),.137*scale,.094,m.brass,12);
  g.beam(f(0,y+2.37*scale),f(0,ceiling),.016,m.graphite);
  drum(f(0,y),.479*scale,.091*scale,m.brass,16);
  drum(f(0,y-.441*scale),.416*scale,.207*scale,m.timber,12,.538*scale);
  drum(f(0,y-.346*scale),.568*scale,.039*scale,m.brass,12);
  drum(f(0,y-.551*scale),.321*scale,.036*scale,m.opal,12);
}

// Fixed overhead tracery seen over the wood islands. Each spray is folded
// sheet on separate ribs, with a painted upper surface and white underside.
function canopy(k:Store,u:number,v:number,scale:number,twist:number) {
  const {g,m,drum}=k, p=bay(u,v,twist);
  const anchor=p(0,4.85,0);
  g.beam(p(0,4.52),p(0,ceiling),.052,m.graphite,.052,true);
  drum(p(0,4.82),.365,.311,m.bone,12,.517);
  drum(p(0,4.637),.299,.078,m.opal,12);
  for(let j=0;j<7;j++) {
    const angle=j*Math.PI*2/7+twist;
    const f=localFace(anchor[0],anchor[2],angle);
    const y=4.46+.19*Math.cos(j*2.313);
    const spine=[f(.066,4.755),f(.513*scale,y-.121),f(1.153*scale,y+.187),f(1.65*scale,y+.681)];
    for(let i=1;i<spine.length;i++)g.beam(spine[i-1],spine[i],.045,m.bone);
    if(j%2===1) {
      const [x,,z]=spine[2];
      g.beam(spine[2],[x,ceiling,z],.012,m.graphite);
    }
    for(let i=1;i<=3;i++)for(const s of [-1,1]) {
      const [x,level,z]=spine[i];
      const h=localFace(x,z,angle+s*(.724+.166*i));
      const span=scale*(.578+.081*Math.sin(j*9+i+s));
      // Cut a small opening through each tilted blade. The outline is
      // visible from the shop floor as well as from the display gallery.
      const blade=new THREE.Shape([[0,0],[.18,-.11],[.46,-.14],[.69,-.057],[.96,.231],
        [.63,.304],[.31,.212]].map(([a,b])=>new THREE.Vector2(a*span,b*span)));
      blade.holes.push(new THREE.Path([[.238,.017],[.403,.075],[.694,.129],[.462,.014]]
        .map(([a,b])=>new THREE.Vector2(a*span,b*span))));
      const leaf=new THREE.ExtrudeGeometry(blade,{depth:.025,bevelEnabled:false});
      leaf.rotateZ(.17+.19*Math.sin(2.13*j+i)).translate(0,level,-.0125);
      onFace(g,h,leaf,i===2&&j%2===0?m.opal:m.bone);
    }
  }
}

// Luminaires are actual mounted fittings. The selected ceiling locations
// also provide the fixed origin of the room's single runtime light.
function spot(k:Store,stem:Vec3,dx:number,dz:number) {
  const {m,g,drum}=k;
  const [x,y,z]=stem;
  const a:Vec3=[x,y-.137,z],b:Vec3=[x+dx,y-.396,z+dz];
  drum([x,y-.065,z],.061,.141,m.graphite,8);
  g.beam(a,b,.178,m.graphite,.178,true);
  const tip:Vec3=[b[0]+dx*.056,b[1]-.014,b[2]+dz*.056];
  g.beam(b,tip,.135,m.lamp,.135,true);
  k.glow.push(tip);
}

export function overhead(k:Store) {
  const {m,board,drum}=k;
  aperture(k);
  balloon(k,-4.055,3.241,3.642,.978,m.teal,m.sky);
  balloon(k,-1.383,7.514,3.552,.865,m.crimson,m.gold);
  balloon(k,6.062,.025,4.122,.741,m.violet,m.bone);
  canopy(k,-3.96,9.045,.883,.212);
  canopy(k,10.822,-6.13,1.039,.31);
  // Rail ends stop at the curved soffit of the existing display gallery.
  for(const [u,lo,hi,n] of [
    [-8.69,-10.91,17.23,9],[-5.21,-11.65,17.47,9],[-1.32,-11.97,17.282,10],
    [2.44,-11.56,9.12,7],[6.86,-11.41,2.65,5],[10.92,-11.45,-1.47,4],
  ]) {
    board(hall,u,6.529,(lo+hi)*.5,.118,.101,hi-lo,m.indigo);
    for(let j=0;j<=n;j++) {
      const v=lo+(hi-lo)*j/n;
      if(j===0||j===n||j%3===0)board(hall,u,6.703,v,.038,.291,.049,m.graphite);
      const [x,,z]=hall(u,0,v);
      const unit=(j%2)?.117:-.097;
      const target=hall(u+unit,0,v+.017);
      spot(k,[x,6.489,z],target[0]-x,target[2]-z);
    }
  }
  for(let j=-3;j<=3;j++) {
    const f=storeFace(j*.12,27.004);
    board(f,0,5.412,2.81,.218,.042,5.593,m.graphite);
    for(let l=0;l<4;l++) {
      const d=.652+l*1.574;
      drum(f(0,5.376,d),.296,.062,m.brass,12);
      drum(f(0,5.34,d),.221,.019,m.lamp,12);
    }
  }
  // Linear air slots in the original 5.419 m ceiling on each side.
  for(const side of [-1,1]) {
    const f=storeFace(side*.303,24.032);
    board(f,0,5.403,0,.456,.036,2.621,m.graphite);
    for(let j=-2;j<=2;j++)board(f,j*.074,5.38,0,.022,.019,2.546,m.brass);
  }
}
