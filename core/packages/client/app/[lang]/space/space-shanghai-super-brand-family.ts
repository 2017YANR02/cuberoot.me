import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import type { Atrium } from './space-shanghai-super-brand-kit';
import { deck, familyEnd, levels, neck } from './space-shanghai-super-brand-plan';
import type { Vec3 } from './space-state';

const y=levels[1],ceiling=levels[2]-deck-.112;
const midZ=(neck+familyEnd)/2;

// 100architects' 1,800 m² family concourse is laid out from nine columns.
// The grid spacing, floor trail and placements are photo-based estimates.
function road({m}:Atrium) {
  const route=[[-6.73,-13.82],[-6.18,-17.43],[-2.55,-18.4],[4.92,-18.02],[6.43,-15.03],
    [6.27,-6.37],[11.57,-5.82],[16.5,-3.75],[16.34,3.71],[11.18,5.69],
    [7.38,6.82],[6.22,16.03],[2.02,18.12],[-5.25,17.61],[-6.41,13.81],
    [-5.67,6.16],[-14.7,5.13],[-17.96,2.26],[-17.7,-3.31],[-9.69,-5.56],[-6.54,-7.84]];
  const loop=new THREE.CatmullRomCurve3(route.map(([x,z])=>new THREE.Vector3(x,y,midZ+z)),true);
  const at=(j:number,off:number,h:number):Vec3=>{
    const p=loop.getPointAt(j/96),d=loop.getTangentAt(j/96);
    return [p.x-d.z*off,y+h,p.z+d.x*off];
  };
  for(let j=0;j<96;j++){
    const strip=(mat:typeof m.paint,a:number,b:number,h:number)=>{
      mat.quad(at(j,a,h),at(j,b,h),at(j+1,b,h),at(j+1,a,h));
    };
    strip(m.tread,-1.19,1.19,.018);
    strip(m.paint,-1.137,-1.066,.023);
    strip(m.paint,1.066,1.137,.023);
    if(!(j%2))strip(m.warm,-.037,.037,.024);
  }
}

export function family(k:Atrium){
  const {m,box,drum,circle,label,inlay}=k;
  const colors=[m.saffron,m.plum,m.blue,m.red,m.sage,m.taupe,m.blue,m.saffron,m.plum];
  // Stripes and medallions are separate, millimetre-high floor inlays.
  for(let row=0;row<3;row++)for(let col=0;col<3;col++){
    const id=row*3+col,x=(col-1)*12.27,z=midZ+(row-1)*12.19,colour=colors[id];
    const flip=id%2===1;
    for(let n=-1;n<=1;n++){
      const u=n*.847;
      inlay(colour,[x+(flip?u:0),y+.007,z+(flip?0:u)],flip?.46:10.153,flip?10.58:.46);
    }
    circle(colour,x,z,y+.012,3.22,.366,28);
    circle(colour,x,z,y+.013,2.38,1.83,28);
    drum(colour,x,z,y+.013,ceiling-y-.069,.683,.683,16,true);
    drum(m.lamp,x,z,ceiling-.268,.231,.724,.734,16,true);
    drum(colour,x,z,ceiling-.165,.14,2.661,2.66,24);
    drum(m.lamp,x,z,ceiling-.203,.034,2.598,2.598,24);
    drum(colour,x,z,ceiling-.238,.034,2.061,2.061,24);
    if(id%2===0){
      drum(m.timber,x,z,y+.015,.313,1.233,1.283,16);
      drum(colour,x,z,y+.328,.128,1.356,1.322,16);
      drum(m.paint,x,z,y+.443,.314,.826,.794,16,true);
    }else {
      drum(m.metal,x,z,y+.013,.228,.87,.735,16,true);
    }
    box(colour,[x,ceiling-.367,z+3.611],[1.617,.203,.636]);
    inlay(m.lamp,[x,ceiling-.481,z+3.611],1.53,.533);
    for(const s of [-1,1])m.metal.strut([x+s*.603,ceiling-.333,z+3.611],[x+s*.603,ceiling,z+3.611],.035);
  }
  road(k);
  // Two ends of the play lane have thick freestanding letters. Set them
  // beside the painted route and leave the middle of the entrance open.
  label(m.saffron,localFace(-10.677,26.28,Math.PI),'KIDS',[0,y+1.372,.028],10.01,2.72,.91);
  label(m.blue,localFace(10.03,63.677,0),'KIDS',[0,y+1.372,.028],10.01,2.72,.91);
  for(let j=-3;j<=3;j++){
    box(m.tread,[j*5.84,ceiling-.162,midZ],[.18,.321,familyEnd-neck-.6]);
    inlay(m.lamp,[j*5.84,ceiling-.331,midZ],.089,familyEnd-neck-.72);
  }
  for(let j=-2;j<=2;j++){
    const x=12.35+j*.73;
    box([m.red,m.sage,m.sky,m.saffron,m.blue][j+2],[x,y+.28,26.42], [.638,.55,.638]);
  }
}
