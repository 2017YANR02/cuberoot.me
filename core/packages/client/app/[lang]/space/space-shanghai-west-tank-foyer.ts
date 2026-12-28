import * as THREE from 'three';
import type { Plan } from './space-shanghai-block';
import { facade, type Facade } from './space-xuhui-elements';
import { plot, type Plot } from './space-xuhui-plot';
import { bearing, plaza, right, ease } from './space-xuhui-survey';
import { finishes, pair } from './space-shanghai-west-tank-kit';
import { third, fourth, foyerFloor as floor, lobbyGlass } from './space-shanghai-west-tank-plan';
import { threeRamp, fourRamp } from './space-shanghai-west-tank-ramps';
import { concourse, supports } from './space-shanghai-west-tank-concourse';

function threshold(p:Plot) {
  for(const {x,z,turn,pitch,door,from,to} of lobbyGlass) {
    const {box,pole,at}=facade(p,x,z,turn), origin=turn?z:x;
    const start=from-origin, length=to-from, u=pitch*door;
    // Retain the transom, the canopy, the sill track and both curtain walls.
    // Both leaves sit in the adjacent pockets, clear of the central passage.
    box('resin',start+length/2,floor-.061,.423,length,.122,.846);
    box('milk',start+length/2,3.889,.307,length,.254,1.157);
    box('nickel',start+length/2,3.768,.671,length,.059,.147);
    box('track',start+length/2,plaza+.066,.723,length,.074,.046);
    box('carbon',u,plaza+2.729,.653,pitch*4+.08,.187,.322);
    box('opal',u,plaza+2.705,.483,.586,.189,.017);
    box('track',u,plaza+2.622,.677,pitch*4,.036,.126);
    for(const sign of pair){
      const c=u+sign*(pitch*1.5-.096);
      for(const s of pair){
        box('nickel',c+s*(pitch/2-.024),plaza+1.346,.633,.053,2.564,.076);
        box('nickel',c,plaza+1.346+s*1.236,.633,pitch,.092,.077);
        box('joint',c+s*(pitch/2-.065),plaza+1.346,.635,.019,2.399,.035);
      }
      const a=c-pitch/2+.054,b=c+pitch/2-.054;
      p.quad('museum glass',at(a,plaza+.143,.634),at(b,plaza+.143,.634),
        at(b,plaza+2.548,.634),at(a,plaza+2.548,.634));
      const pull=c-sign*(pitch*.5-.137);
      for(const v of [-1,1]){
        pole('nickel',pull,.634+v*.092,plaza+.771,plaza+1.578,.034,8);
        for(const y of [.822,1.525])box('nickel',pull,plaza+y,.634+v*.05,.024,.028,.103);
      }
      for(let j=0;j<5;j++)box('milk',a+.145+j*.263,1.064,.628,.115,.023,.021);
    }
    box('joint',u,floor+.003,-.871,3.236,.006,1.762);
    for(let j=0;j<25;j++)box('track',u,floor+.006,-.052-j*.068,3.17,.009,.014);
    for(const side of pair)box('nickel',u+side*1.615,floor+.006,-.87,.033,.009,1.756);
  }
}

// The two Chinese letters on the desk are cut-metal strokes. Neither glyph
// is present in the existing limited sign font. Coordinates run down the sign.
function lettering(f:Facade) {
  const glyphs:Plan[][]=[
    [
      [[0,3],[3,3]],[[1.63,.46],[1.63,9.04],[.58,9.42]],[[.05,6.89],[3.15,5.44]],
      [[6.01,.21],[6.49,1.38]],[[3.66,1.85],[9.17,1.85]],[[4.66,2.48],[5.23,3.72]],
      [[8.13,2.47],[7.4,3.79]],[[3.18,4.13],[9.68,4.13]],[[3.27,5.83],[9.61,5.83]],
      [[6.09,4.54],[4.42,7.42],[8.87,9.59]],[[8.24,5.81],[7.52,7.43],[6.31,8.55],[3.34,9.52]],
    ],
    [
      [[2.78,.26],[1.54,1.78],[.19,2.8]],[[2.89,2.81],[1.51,4.59],[.05,5.77]],
      [[1.82,4.17],[1.82,9.72]],[[3.94,1.72],[8.92,1.72]],[[6.42,.22],[6.42,3.62]],
      [[3.3,3.71],[9.65,3.71]],[[3.22,5.73],[9.67,5.73]],[[7.73,4.02],[7.73,9.09],[6.32,9.41]],
      [[4.14,6.62],[5.35,8.13]],
    ],
  ];
  glyphs.forEach((paths,i)=>{
    const point=([x,y]:[number,number]):[number,number,number]=>[1.28+i*.578+x*.049,3.387-y*.049,.195];
    for(const path of paths)for(let j=1;j<path.length;j++)f.beam('milk',point(path[j-1]),point(path[j]),.043,4,.034);
  });
  f.label('milk','RECEPTION',2.905,2.518,.179,3.295,.443,.03);
}

function reception(p:Plot) {
  const f=facade(p,98.679,30.94,right), {box,beam}=f;
  const height=3.98-floor;
  box('joint',0,floor+height/2,.056,13.614,height,.143);
  for(let j=0;j<10;j++) {
    const u=(j-4.5)*1.36;
    for(let i=0;i<3;i++){
      if(i===1&&j>=1&&j<=4)continue;
      const low=[floor,.803,2.017][i],high=[.803,2.017,3.98][i];
      box((j+i)%3?'carbon':'slag',u,(high+low)/2,.148,1.351,high-low-.009,.064);
    }
  }
  box('track',-.34,floor+.447,.195,12.91,.881,.046);
  box('resin',-2.72,.794,.446,5.673,.103,.863);
  box('track',-2.72,2.014,.283,5.545,.073,.314);
  box('opal',-2.72,1.967,.251,5.42,.022,.106);
  for(const u of [-5.436,-.004]){
    box('nickel',u,1.41,.241,.061,1.19,.252);
    beam('nickel',[u,.778,.838],[u,1.025,.193],.037,5);
  }
  for(const u of [-4.023,-1.409]){
    box('track',u,.857,.33,.331,.041,.254);
    box('nickel',u,.958,.328,.059,.227,.056);
    box('carbon',u,1.177,.356,.516,.342,.043);
    box('ink',u,1.177,.382,.473,.302,.015);
    for(let i=0;i<3;i++)box('paper',u-.097,1.222-i*.037,.395,.161,.011,.009);
    box('nickel',u+.472,.884,.528,.205,.082,.252);
    box('carbon',u+.472,.935,.528,.167,.028,.199);
  }
  lettering(f);
}

const origin:[number,number]=[68,16];
const foyer=plot('TANK 3-4 foyer',origin,p=>{
  finishes(p);
  concourse(p);
  threshold(p);
  reception(p);
  threeRamp(p);
  fourRamp(p);
  supports(p);
});

// Store the shallow falloff at the reveals on the same UV channels as both
// galleries. The city lighting system selects one real source per lens.
export function westBundTankFoyer(...args:Parameters<typeof foyer>) {
  const group=foyer(...args), s=Math.sin(bearing),c=Math.cos(bearing);
  for(const mesh of group.children)if(mesh instanceof THREE.Mesh){
    if(mesh.material.transparent || mesh.material.name==='opal')mesh.castShadow=false;
    if(mesh.material.userData.spaceShaderKey!=='bund-regent-solid-v1')continue;
    const {position,uv}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const px=position.getX(i),pz=position.getZ(i),h=position.getY(i);
      const x=origin[0]+c*px+s*pz,z=origin[1]-s*px+c*pz;
      const lip=(d:typeof third|typeof fourth)=>Math.hypot(x-d.x,z-d.z)-d.r;
      const gap=Math.min(lip(third),lip(fourth));
      const glass=x<82?Math.abs(z-24):Math.hypot(x-82,Math.min(0,z-24));
      const occlusion=.908-.316*Math.exp(-Math.abs(h-floor)*6);
      const bounce=.035+.159*ease(7.8,0,glass)+.157*ease(2.54,0,gap)*ease(2,5.2,h);
      uv.setXY(i,occlusion,bounce);
    }
  }
  return group;
}
