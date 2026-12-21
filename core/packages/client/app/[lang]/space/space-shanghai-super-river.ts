import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry } from './space-shanghai-geometry';
import {
  between,front,length,lettering,localFace,panel,planPoint,wall,wordmark,
  type Face,type Plan,type Point,
} from './space-shanghai-block';
import { eave,superBadge,type BrandKit } from './space-shanghai-super-cladding';
import { guardRail,entrance } from './space-shanghai-retail';
import { apron } from './space-shanghai-plaza';
import names from './space-shanghai-inscriptions.json';

const deg=Math.PI/180,radius=34.936,edge=37.28;
const sectors=96;
const circle=(centre:Point,r:number,n=sectors):Plan=>Array.from({length:n},(_,j)=>{
  const a=j*Math.PI*2/n;
  return [centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a)];
});
const drum=(c:Point,r:number,angle:number):Face=>(u,y,d=0)=>{
  const t=angle*deg-u/r;
  return [c[0]+(r+d)*Math.cos(t),y,c[1]+(r+d)*Math.sin(t)];
};

export function superRiver(g:CityGeometry,ring:Plan,c:Point,font:Font,kit:BrandKit) {
  const {dark,redStone,bronze,gold,bay,steel,warm,metal,stone,glass,blue,lamps,cream}=kit;
  // The projecting red-banded volume stops at p17. A recessed gold
  // segment under the sign follows the big drum. The long blue wing
  // beyond p21 is planar and has two separate rhythms of horizontal lines.
  for(let i=10;i<21;i++){
    const a=ring[i],b=ring[i+1],w=length(a,b),face=front(b,a);
    const out=i<17?redStone:gold;
    const h=i<17?9.68:14.69;
    wall(g,[b,a],.033,h+.115,i<17?glass:bay,undefined,false);
    for(let j=0;j<Math.round(w/1.662);j++){
      const u=w*(j/Math.round(w/1.662)-.5);
      panel(g,face,[.092,h,.213],[u,h/2,.067],metal);
    }
    for(const y of [4.885,8.815])panel(g,face,[w+.068,.381,.375],[0,y,.078],bronze);
    if(i<17){
      const n=Math.max(1,Math.round(w/2.8));
      for(let j=0;j<n;j++){
        const u=w*((j+.5)/n-.5);
        panel(g,face,[.348,h-.024,.527],[u,h*.5,.225],bronze);
        for(const d of [-.11,.11])panel(g,face,[.039,h-.087,.101],[u+d,h*.5,.495],warm);
      }
    }
    const base=i<17?9.322:14.513;
    wall(g,[b,a],base,edge+.257,bay,undefined,false,
      i<17? (i-10)*5.731:(i-17)*8.663);
    for(let j=0;j<6;j++){
      const y=10.299+j*5.136;
      if(y<base)continue;
      panel(g,face,[w+.025,2.535,.521],[0,y,.19],out);
      panel(g,face,[w+.049,.116,.596],[0,y+1.221,.227],bronze);
      panel(g,face,[w+.031,.1,.532],[0,y-1.202,.217],dark);
    }
    if(i>=17&&i<20){
      const [x,z]=between(a,b,[.029,.434,.761][i-17]);
      g.add(new THREE.CylinderGeometry(1.062,1.093,15.473,20),bronze,[x,7.683,z]);
    }
  }
  const a=ring[21],b=ring[22],face=front(b,a),w=length(a,b);
  wall(g,[b,a],.041,15.321,bay,undefined,false);
  for(let j=0;j<6;j++){
    const u=w*(j/5-.5);
    g.add(new THREE.CylinderGeometry(1.123,1.132,15.909,20),bronze,face(u,7.893,.361));
    panel(g,face,[.637,13.367,.463],[u,7.591,.199],gold);
    panel(g,face,[.111,4.728,.149],[u,12.792,1.479],warm);
  }
  for(let j=0;j<3;j++){
    const y=4.513+j*5.173;
    panel(g,face,[w+.013,1.097,1.123],[0,y,.216],gold);
    panel(g,face,[w+.083,.122,1.221],[0,y-.523,.266],warm);
  }
  const width=w+.273;
  wall(g,[planPoint(face,width/2,1.38),planPoint(face,-width/2,1.38)],14.948,41.28,blue,undefined,false);
  for(const u of [-w/2,w/2]){
    panel(g,face,[.147,26.171,1.902],[u,28.162,.569],steel);
    panel(g,face,[.179,26.383,.289],[u,28.119,1.418],dark);
  }
  for(let j=0;j<=20;j++){
    const y=15.379+j*1.275,framed=j>=4&&j<19;
    panel(g,face,[width,.072,.123],[0,y,1.423],steel);
    if(framed)panel(g,face,[width-6.28,.054,.147],[0,y+.1,1.479],metal);
  }
  for(const u of [-w/2+3.14,w/2-3.14]){
    panel(g,face,[.116,18.047,.136],[u,29.496,1.527],metal);
  }
  panel(g,face,[w,1.038,1.879],[0,41.16,.714],steel);
  panel(g,face,[w,.286,1.925],[0,41.609,.691],metal);
  guardRail(g,face,w,41.697,kit.clear,steel,.907,1.065);
  apron(g,face,kit.paving,-w*.5,w*.5,-.848,4.489,.045,9.23,.8,2.62);
  // The skybridge over Fucheng Road reaches level 2 at p19.
  const portal=localFace(...ring[19],Math.atan2(32.1,13.6));
  panel(g,portal,[6.191,4.514,.634],[0,7.228,-.337],dark);
  entrance(g,(u,y,d=0)=>portal(u,y,d+.453),5.005,4.887,2,3.382,2.3,kit,bronze);
  for(const u of [-2.838,2.838]){
    panel(g,portal,[.219,4.364,.571],[u,7.194,.719],cream);
    panel(g,portal,[.052,4.069,.047],[u,7.218,1.003],lamps);
  }
  panel(g,portal,[5.246,.414,1.621],[0,4.779,.347],stone);
  restaurants(g,c,font,kit);
}

function restaurants(g:CityGeometry,c:Point,font:Font,kit:BrandKit) {
  const {cream,dark,gold,bay,bronze,metal,brass,logo}=kit;
  const base=circle(c,radius);
  g.extrude({points:base},edge-.321,.418,metal);
  wall(g,circle(c,27.81),edge+.024,40.611,bay);
  g.extrude({points:circle(c,28.76)},40.408,.358,gold);
  g.extrude({points:circle(c,32.36)},40.749,1.357,gold);
  g.extrude({points:circle(c,32.47)},40.641,.211,bronze);
  const clerestory=circle(c,31.963);
  wall(g,clerestory,42.05,45.364,bay);
  for(let i=0;i<sectors;i++){
    const x=clerestory[i],a=base[i];
    g.add(new THREE.CylinderGeometry(.092,.094,3.293,7),metal,[x[0],43.694,x[1]]);
    if(i%2===0){
      const f=front(a,base[(i+1)%sectors]);
      panel(g,f,[.203,3.232,.294],[0,38.995,-6.867],bronze);
    }
  }
  // The gold ring projects slightly over its strip of dark windows.
  g.extrude({points:circle(c,32.793)},45.311,eave-45.311,gold);
  g.extrude({points:circle(c,32.88)},eave-.18,.194,cream);
  g.extrude({points:circle(c,32.821)},45.282,.151,brass);
  g.extrude({points:circle(c,31.931)},eave-.037,.079,metal);
  for(let k=0;k<64;k++){
    const f=drum(c,32.795,k*360/64);
    panel(g,f,[.048,4.479,.073],[0,47.561,.009],bronze);
  }
  const letters=drum(c,32.792,160.9);
  superBadge(g,letters,-10.442,47.568,.364,3.888,logo);
  lettering(g,letters,font,names.superBrand,[2.18,47.588,.398],20.434,3.625,logo,.341);
  const english=drum(c,32.45,160.8);
  for(let j=-6;j<=6;j++){
    const s=j*2.079;
    g.beam(english(s,40.957,-.1),english(s,41.879,.191),.076,dark);
  }
  wordmark(g,english,font,names.superBrandEn,[0,41.321,.294],25.426,1.758,logo,{weight:.018,depth:.263,spacing:.064});
  deck(g,c,kit);
}

function deck(g:CityGeometry,c:Point,kit:BrandKit) {
  const {dark,clear,metal,warm,white,bronze,tuft}=kit;
  const T=37.433,r=34.765;
  // Timber boards underfoot, with a transparent windbreak above the rail.
  const a0=116,a1=223;
  for(let i=0;i<12;i++){
    const r0=r-i*.519;
    const band:Plan=[];
    for(const side of [0,1])for(let j=0;j<=49;j++){
      const t=(a0+(a1-a0)*(side?1-j/49:j/49))*deg;
      band.push([c[0]+(r0-.507*side)*Math.cos(t),c[1]+(r0-.507*side)*Math.sin(t)]);
    }
    g.extrude({points:band},T-.082,.084,metal);
  }
  const ring=circle(c,r);
  for(let j=0;j<ring.length;j++){
    const a=ring[j],b=ring[(j+1)%ring.length],face=front(a,b),w=length(a,b);
    const windy=j>=30&&j<=59,h=windy?2.117:1.147;
    wall(g,[a,b],edge+.08,T+h,clear,undefined,false);
    panel(g,face,[w+.026,.079,.112],[0,T+1.078,-.012],dark);
    panel(g,face,[.102,1.147,.128],[w*.5,T+.513,-.012],dark);
    if(windy){
      panel(g,face,[w+.02,.155,.133],[0,T+.058,-.014],bronze);
      if(j%3===0)panel(g,face,[.29,.143,.122],[0,T+.156,-.091],warm);
    }else if(j%4===0){
      panel(g,face,[1.91,.593,.869],[0,T+.218,-.97],tuft);
    }
  }
  for(const angle of [121,132,143,155,167,178,190,202,213]){
    const f=drum(c,31.407,angle);
    g.add(new THREE.CylinderGeometry(.575,.585,.079,16),white,f(0,T+.723,.505));
    g.add(new THREE.CylinderGeometry(.089,.115,.682,10),dark,f(0,T+.341,.505));
    for(const side of [-1,1]){
      panel(g,f,[.696,.358,.786],[side*1.012,T+.251,.569],bronze);
      panel(g,f,[.716,.155,.813],[side*1.012,T+.469,.569],white);
      panel(g,f,[.126,.62,.8],[side*1.34,T+.525,.569],white);
    }
  }
}
