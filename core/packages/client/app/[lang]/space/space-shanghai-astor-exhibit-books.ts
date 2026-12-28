import * as THREE from 'three';
import { lobby, pair, seq, shift, type Mat } from './space-bund-astor-kit';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { banker } from './space-shanghai-astor-exhibit-light';
import { balance, bridgePrint, flowerJar, tribute } from './space-shanghai-astor-exhibit-objects';
import { barCenter, displayX, displayZ, room } from './space-shanghai-astor-exhibit-plan';
import type { ReadingKit } from './space-shanghai-astor-exhibit-kit';

// Dense shelves need the spine, page block and the side of each book
// visible from the aisle. Build the exposed faces together by finish.
function volumes(k: ReadingKit, f: Face, w: number, seed: number, archive = false) {
  const {m,box}=k;
  const batch=new Map<Mat,number[]>();
  const faces=(mat:Mat,a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>{
    let data=batch.get(mat);
    if (!data) {data=[];batch.set(mat,data);}
    data.push(...a,...b,...c,...a,...c,...d);
  };
  const n=Math.floor(w/(archive?.036:.037));
  const colours=archive?[m.pine,m.ink,m.wood,m.red,m.blue,m.cool]:[m.ink,m.red,m.white,m.wood,m.sky,
    m.ivory,m.white,m.pine,m.blue,m.white,m.russet,m.leather,m.white,m.red,m.mist,m.ink,m.ivory];
  box(f,0,.082,-.119,w,.161,.152,m.dark);
  const lean=.012*Math.sin(5.125*seed);
  const boundary=(i:number)=>w*(i/n-.5)+(i===0||i===n?0:.007*Math.sin(i*1.941+seed));
  for(const i of seq(n)) {
    const a=boundary(i)+.0013, b=boundary(i+1)-.0013;
    const h=archive?.204+.022*((seed+Math.floor(i/8))%3):.221+.035*Math.sin(2.943*seed+i*.41)+.019*Math.cos(2.127*i);
    const row=archive?Math.floor(i/8):i;
    const z=.012*Math.sin(.518*row+seed)+.008*Math.sin(3.01*row);
    const j=(seed*19+i*11+Math.floor(i/4)*7)%colours.length;
    const cover=colours[archive?Math.floor(i/11+seed)%colours.length:j];
    const q=(u:number,y:number,v=0)=>f(u+lean*y/h,y,z+v);
    const bl=q(a,0),br=q(b,0),tr=q(b,h),tl=q(a,h);
    faces(cover,bl,br,tr,tl);
    // Uniform bound volumes have a continuous page block behind the
    // glass. Preserve a separate top on each open-shelf book.
    const start=archive?i%8===0:true, end=archive?i%8===7:i%3===2;
    if(start) {
      const last=archive?Math.min(n,i+8):i+1, right=boundary(last)-.0013;
      faces(m.cloth,tl,q(right,h),q(right,h,-.163),q(a,h,-.163));
    }
    if(end || i===n-1) faces(cover,br,q(b,0,-.161),q(b,h,-.161),tr);
    if(i===0 || (archive&&start)) faces(cover,q(a,0,-.166),bl,tl,q(a,h,-.166));
    const label=cover===m.white||cover===m.ivory||cover===m.mist?m.ink:m.cloth;
    const u=(a+b)*.5, dx=.24*(b-a), y=archive?.045:.038+.106*((j*7)%11)/10;
    const dy=archive?.022:Math.min(h-y-.011,.013+.024*(i%4));
    faces(label,q(u-dx,y,.003),q(u+dx,y,.003),q(u+dx,y+dy,.003),q(u-dx,y+dy,.003));
  }
  for(const [mat,coords] of batch) {
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(2*coords.length/3),2));
    geo.computeVertexNormals();
    k.g.add(geo,mat);
  }
}

// A narrow book can lean back on a sloping rack or on a table easel.
export function cover(k: ReadingKit, base: Face, w: number, h: number, id: number, legal = false) {
  const {m,box,print}=k;
  const f:Face=(u,y,v=0)=>base(u,.976*y+.2178*v,.976*v-.2178*y);
  const tones=[m.red,m.ink,m.white,m.sky,m.pine,m.mist,m.wood,m.russet,m.blue];
  const tone=legal?m.red:tones[id%tones.length];
  const ink=tone===m.white||tone===m.mist?m.ink:legal?m.gilt:m.ivory;
  box(f,0,h/2,0,w,h,.026,tone);
  print(f,-w*.432,h*.497,.014,.007,h*.928,ink);
  print(f,0,h*.756,.015,w*.69,h*.051,ink);
  print(f,.003,h*.674,.016,w*.458,h*.031,ink);
  if (legal) {
    print(f,0,h*.263,.016,w*.606,.011,m.gilt);
  } else if(id%3===1) {
    k.cutout(f,[[-.39*w,.282*h],[-.136*w,h*.578],[.042*w,.429*h],[.246*w,.548*h],[.413*w,.282*h]],.015,ink);
  } else {
    print(f,0,h*.358,.016,w*.674,.219*h,ink);
    print(f,0,h*.369,.018,w*.391,.154*h,tone);
  }
}

function magazinePier(k: ReadingKit, x: number, n: number) {
  const {m,box,g}=k;
  const f=lobby(x,displayZ);
  box(f,0,.127,0,1.711,.254,1.691,m.tan);
  box(f,0,.022,0,1.727,.042,1.714,m.wood);
  for(const q of [-1,0,1]) box(f,.418*q,.14,.847,.007,.209,.011,m.wood);
  const geo=new THREE.CylinderGeometry(.53*Math.SQRT2,.791*Math.SQRT2,1.332,4,1,false,Math.PI/4);
  g.add(geo,m.tan,f(0,.904,0));
  for(const i of seq(4)) {
    const r=.812-i*.064, y=.268+.336*i;
    box(f,0,y,0,2*r+.096,.032,2*r+.096,m.tan);
    for(const side of pair) {
      const front=shift(f,0,y+.018,side*(r+.011),side>0?0:Math.PI);
      const count=Math.floor((r*2-.039)/.187);
      const pitch=(2*r-.084)/count;
      for(const j of seq(count)) {
        cover(k,shift(front,(j-(count-1)*.5)*pitch,0,0),pitch-.011,
          .262+.019*Math.cos(.764*(j+i)),n*131+i*7+j+(side+1)*4);
      }
    }
  }
  box(f,0,1.614,0,1.12,.077,1.12,m.tan);
  box(f,0,1.679,0,1.167,.063,1.167,m.wood);
  box(f,0,1.722,0,1.217,.03,1.217,m.oak);
  for(const j of seq(4)) {
    const side=shift(f,0,0,0,j*Math.PI/2);
    for(const i of seq(11)) box(side,(i-5)*.097,1.64,.571,.046,.073,.051,m.wood);
  }
}

function shelf(k: ReadingKit, f: Face, width: number, seed: number, archive=false, low=false) {
  const {m,box}=k;
  const n=Math.round(width/.918),w=width/n;
  const levels=archive?6:low?2:3;
  const y0=archive?.383:low?.39:.098;
  const step=archive?.336:low?.361:.338;
  const h=y0+levels*step+.031, wood=archive?m.wood:m.tan;
  const d=archive?.376:.344;
  box(f,0,y0/2,d/2,width,y0,d,wood);
  box(f,0,h/2,.026,width,h,.027,archive?m.dark:m.leather);
  for(const j of seq(levels+1)) box(f,0,y0+j*step,d/2,width,.024,d,wood);
  for(const i of seq(n+1)) {
    box(f,-width/2+w*i,h/2,d/2,.034,h,d+.014,wood);
  }
  box(f,0,h,d/2,width+.056,.046,d+.077,archive?m.leather:m.tan);
  for (const i of seq(n)) {
    const x=(i-(n-1)/2)*w;
    for(const j of seq(levels)) volumes(k,shift(f,x,y0+j*step+.013,d-.045),w-.058,
      seed*103+17*i+3*j,archive);
    if(archive) {
      k.sheet(f,x,h*.5+.161,d+.012,w-.04,h-.399);
      box(f,x,.201,d+.018,w-.101,.268,.037,m.oak);
      box(f,x,.248,d+.044,.113,.028,.039,m.bronze);
    } else if(low) {
      box(f,x,.209,d+.06,w-.008,.356,.124,m.tan);
      for(const t of pair) {
        const at=shift(f,x+t*w*.244,.413,d-.02);
        box(at,0,0,0,.228,.019,.271,m.leather);
        box(at,0,.017,0,.221,.018,.263,m.white);
        box(at,0,.032,0,.228,.013,.271,(i+t)%2?m.ink:m.pine);
      }
    }
  }
  return shift(f,0,h+.023,d*.54);
}

export function readingStacks(k: ReadingKit) {
  const {m,box}=k;
  displayX.forEach((x,i)=>magazinePier(k,x,i));
  const south=shelf(k,lobby(9.985,room.front-.012,Math.PI),6.362,1,false,true);
  const east=shelf(k,lobby(room.right-.014,-3.759,Math.PI/2),4.092,2);
  const north=shelf(k,lobby(room.right-.016,-12.327,Math.PI/2),2.345,3);
  const end=shelf(k,lobby(2.356,-6.3,Math.PI),2.087,4);
  banker(k,shift(south,-2.602,0,.02));
  for (const [i,x] of [-2,-1.18,-.62,.66,1.23,2.631].entries()) cover(k,shift(south,x,0,.06),.193,.241,i+4);
  bridgePrint(k,shift(south,.083,.108,0),.315);
  flowerJar(k,shift(south,2.116,0,0),true);
  banker(k,shift(east,-1.694,0,.018));
  balance(k,shift(east,-1.186,0,.017));
  cover(k,shift(east,-.653,0,.019),.167,.235,8);
  flowerJar(k,shift(east,.311,0,.012),true);
  bridgePrint(k,shift(east,1.316,.151,0),.449);
  tribute(k,shift(north,.309,0,.04));
  bridgePrint(k,shift(north,-.391,.148,.012),.43);
  flowerJar(k,shift(north,.958,0,.017),true);
  box(end,0,.015,0,.681,.028,.158,m.leather);
  bridgePrint(k,shift(end,0,.193,0),.486);
  for (const [i,x] of [barCenter-4.569,barCenter,barCenter+4.569].entries()) {
    shelf(k,lobby(x,room.rear+.01),i===1?3.131:2.462,7+i,true);
  }
}
