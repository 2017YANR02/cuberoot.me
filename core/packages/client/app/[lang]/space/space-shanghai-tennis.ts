import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { panel, planPoint, ribbon, wall, type Face, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

// Filter the fine mesh in metres so the enclosure and net remain see-through
// from the guest rooms, without flashing over a large area at a distance.
export function wireNet(m: THREE.Material) {
  m.side=THREE.DoubleSide;
  m.transparent=true;
  m.depthWrite=false;
  m.userData.spaceShaderKey='pudong-netting-v1';
  const compile=m.onBeforeCompile;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.vertexShader='varying vec2 wireST;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwireST=uv;');
    shader.fragmentShader=`
      varying vec2 wireST;
      float wire(float u) {
        float fw=max(.001,fwidth(u));
        float v=min(.069/fw,clamp(.5+(.0345-abs(fract(u+.5)-.5))/fw,0.,1.));
        return mix(v,.069,smoothstep(.31,.92,fw));
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float warp=wire(wireST.x*17.);
      float weft=wire(wireST.y*17.);
      diffuseColor.a=.93*(warp+weft-warp*weft);
    `);
  };
  m.customProgramCacheKey=()=>'pudong-netting-v1';
  return m;
}

type SportKit = Record<'net'|'posts'|'white'|'green'|'blue'|'lamps'|'bench',THREE.Material>;

export function tennisCourt(g: CityGeometry, face: Face, base: number, kit: SportKit) {
  const { net,posts,white,green,blue,lamps,bench }=kit;
  const floor=base+.123;
  panel(g,face,[18.58,.104,36.63],[0,base+.043,0],green);
  panel(g,face,[10.97,.068,23.77],[0,floor-.028,0],blue);
  const line=(u:number,d:number,w:number,h:number) => panel(g,face,[w,.021,h],[u,floor+.026,d],white);
  for (const sign of [-1,1]) {
    line(0,sign*11.851,10.97,.068);
    line(0,sign*6.376,8.23,.048);
    line(0,sign*11.772,.051,.106);
    for(const u of [4.089,5.459])line(sign*u,0,.052,23.65);
    panel(g,face,[.1,1.107,.1],[sign*6.399,floor+.553,0],posts);
    panel(g,face,[.19,.094,.185],[sign*6.399,floor+.047,0],posts);
  }
  line(0,0,.051,12.706);
  const tape:Vec3[]=[], foot:Vec3[]=[];
  for(let i=-12;i<=12;i++) {
    const u=6.399*i/12, h=.914+.156*(i/12)**2;
    tape.push(face(u,floor+h-.027,0));
    foot.push(face(u,floor+.03,0));
    if(i> -12) g.beam(tape[tape.length-2],tape[tape.length-1],.061,white,.014);
  }
  ribbon(g,tape,foot,net);
  panel(g,face,[.049,.906,.055],[0,floor+.456,0],white);
  const fence:Plan=[[-9.11,-18.15],[9.11,-18.15],[9.11,18.15],[-9.11,18.15]]
    .map(([u,d])=>planPoint(face,u,d));
  wall(g,fence,base+.11,base+3.9,net);
  for(const sign of [-1,1]) {
    for(let i=-6;i<=6;i++) {
      panel(g,face,[.078,3.93,.078],[sign*9.11,base+1.978,i*3.025],posts);
      if(i>-3&&i<3) panel(g,face,[.078,3.93,.078],[i*3.036,base+1.978,sign*18.15],posts);
    }
    for(const y of [.215,1.348,3.912]){
      panel(g,face,[.071,.069,36.36],[sign*9.11,base+y,0],posts);
      panel(g,face,[18.25,.069,.071],[0,base+y,sign*18.15],posts);
    }
    if (sign < 0) for (const d of [-11.7,-3.96,3.96,11.7]) {
      const x=9.41*sign;
      g.add(new THREE.CylinderGeometry(.066,.132,7.58,10),posts,face(x,base+3.89,d));
      panel(g,face,[.31,.157,1.65],[x,base+7.51,d],posts);
      for(const k of [-1,1]) {
        panel(g,face,[.42,.403,.622],[x-.18*sign,base+7.64,d+k*.432],posts);
        panel(g,face,[.061,.287,.535],[x-.395*sign,base+7.631,d+k*.432],lamps);
        panel(g,face,[.35,.071,.53],[x-.209*sign,base+7.423,d+k*.432],lamps);
      }
    }
    const x=-8.25;
    panel(g,face,[.71,.123,2.31],[x,base+.577,2.1*sign],bench);
    panel(g,face,[.09,.58,2.31],[x-.34,base+.848,2.1*sign],bench);
    for (const d of [1.32,2.88]) {
      panel(g,face,[.092,1.96,.083],[x-.38,base+1.079,d*sign],posts);
      panel(g,face,[.081,.492,.093],[x+.25,base+.338,d*sign],posts);
    }
    panel(g,face,[1.5,.114,2.54],[x+.04,base+2.081,2.1*sign],white);
  }
}
