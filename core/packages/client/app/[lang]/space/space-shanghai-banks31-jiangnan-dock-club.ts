import { ShapeGeometry } from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { counterclockwise, front, length, wall, type Face, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape } from './space-shanghai-geometry';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import { arcadeBays, arcadeCrown, arcadeRear, arcadeSpan, arcadeWall, dockArcade } from './space-shanghai-banks31-jiangnan-dock-plan';
import { footing, signs, type Yard } from './space-shanghai-banks31-jiangnan-kit';

type Surfaces = Record<'arch'|'cable'|'support'|'back'|'screen'|'slab'|'spot',Members>;

// Curved shopfront, blue-grey service wings and narrow stair tower windows.
// https://www.thepaper.cn/newsDetail_forward_21100183
// https://m.thepaper.cn/newsDetail_forward_14938785
// https://n.sinaimg.cn/sinakd20121/79/w2048h1231/20220124/4047-77e74bb4df083f0b4ed0dfba167e905b.jpg
export function dockClub(k:Yard, font:Font, m:Surfaces) {
  const {paint,g,box}=k;
  const {arch,cable,support,back,screen,slab,spot}=m;
  const blue=paint('Zinc panels',0x9daebb,.299,.536,.148,'cladding');
  const louvre=paint('Intake screens',0x666c73,.418,.47,.119,'louvre');
  const white=paint('Enamel signs',0xe5e5dd,.198,.533,.396);
  const top=7.861, ledge=3.943;
  const wing=arcadeBays/4;
  // Two storeys above the common game grade. Narrow upper wings sit
  // outside the fabric's low springing points. Keep the roof equipment
  // on the central deck, below the upsweep of the cone.
  const behind=([x,z]:Point):Point=>[x+2.166,z];
  const right=arcadeWall.slice(-wing-1).reverse().map(behind);
  const left=arcadeWall.slice(0,wing+1).reverse().map(behind);
  const upstairs:Plan=[...arcadeWall,...right,[arcadeRear,right[wing][1]],
    [arcadeRear,left[0][1]],...left];
  function storey(points:Plan,low:number,high:number) {
    wall(g,counterclockwise(points),low,high,blue.material);
    const lid=new ShapeGeometry(shanghaiShape({points})).rotateX(-Math.PI/2);
    g.add(lid,blue.material,[0,high,0]);
  }
  wall(g,counterclockwise(dockArcade),footing,.356,slab.material);
  storey(dockArcade,.356,ledge);
  storey(upstairs,ledge,top);
  for(const pts of [arcadeWall.slice(0,wing+1),arcadeWall.slice(-wing-1)]) {
    const section:Plan=[...pts,...pts.slice().reverse().map(behind)];
    storey(section,top,arcadeCrown);
  }

  function lights(f:Face,span:number,low:number,high:number,n:number,door=false) {
    const d=span/2,h=(low+high)/2;
    sheet(back,f,low-.087,high+.086,-d-.1,d+.1,.036);
    sheet(screen,f,low,high,-d,d,.059,0,0,span,high-low);
    for(let j=0;j<=n;j++) {
      const u=span*(j/n-.5);
      box(support,u,h,.093,.079,high-low+.117,.123,f);
    }
    for(const y of [low,high])box(arch,0,y,.121,span+.129,.067,.178,f);
    if(door) {
      for(const s of signs)box(cable,s*.127,1.317,.182,.046,1.471,.063,f);
      box(spot,0,high+.159,.152,span-.134,.07,.191,f);
    }
  }

  for(let i=0;i<arcadeBays;i++) {
    const a=arcadeWall[i],b=arcadeWall[i+1];
    const f=front(b,a), w=length(a,b);
    const j=Math.min(i,arcadeBays-1-i),tower=j<wing;
    const h=tower?arcadeCrown:top;
    box(support,0,.363,.102,w+.031,.118,.217,f);
    box(arch,0,h-.064,.031,w+.065,.158,.227,f);
    box(cable,-w/2,h/2,.04,.064,h,.086,f);
    if(tower) {
      const slit=j===2;
      if(slit) {
        lights(f,1.046,.883,9.764,1);
        for(const y of [2.907,5.132,7.357])box(support,0,y,.125,1.062,.083,.107,f);
      } else if(j===3||j===4||j===7) {
        for(const y of [1.194,3.557,5.92,8.283]) {
          if(j===7)lights(f,1.177,y-.192,y+1.267,2);
          else lights(f,w-.339,y,y+.506,4);
        }
      } else if(j===0) {
        sheet(louvre,f,.851,2.859,-w*.337,w*.337,.081);
        for(const y of [.828,2.884])box(cable,0,y,.134,w*.701,.066,.228,f);
      }
      if(j===3||j===4) {
        const word=i===3||i===arcadeBays-5?'DOCK':'ONE';
        printSign(g,f,font,word,[0,10.061,.087],w*.827,.602,white.material,.092);
      }
      for(const y of [2.921,5.236,7.551])
        box(cable,0,y,.014,w-.062,.035,.03,f);
      continue;
    }
    lights(f,w-.167,4.81,6.992,3);
    box(arch,0,7.169,.112,w+.011,.119,.277,f);
    box(support,0,7.717,.053,w+.033,.061,.157,f);
    const entry=[10,15,16,21].includes(i);
    if(entry||j>=11) {
      lights(f,w-.239,entry ? .048 : .63,3.042,2,entry);
      box(arch,0,3.453,.532,w+.123,.167,1.261,f);
      box(spot,0,3.341,.929,w-.292,.059,.107,f);
      box(support,0,3.402,1.146,w+.101,.186,.084,f);
      for(const s of signs)
        cable.strut(f(s*w*.411,3.49,1.075),f(s*w*.411,4.041,.037),.051,5);
    } else {
      sheet(louvre,f,.632,2.929,-w*.367,w*.367,.052);
      for(const s of signs)box(arch,s*w*.367,1.773,.079,.068,2.371,.1,f);
    }
    if(i%2===0)box(white,-w/2,1.847,.112,.195,3.681,.322,f);
  }

  // Keep the through route beside the back elevation. Service doors,
  // louvres and the yellow-lit ceiling strips stop before the cycleway.
  const rear=front([arcadeRear,-arcadeSpan],[arcadeRear,arcadeSpan]);
  for(let i=-8;i<=8;i++) {
    const f:Face=(u,y,d=0)=>rear(i*4.161+u,y,d);
    box(cable,1.968,1.989,.051,.095,3.963,.112,f);
    if(i%4===0) lights(f,2.966,.044,3.178,4,true);
    else if(i%2===0) lights(f,3.657,.762,3.063,4);
    else sheet(louvre,f,1.193,2.938,-1.629,1.629,.044);
    box(arch,0,3.791,.244,4.163,.177,.63,f);
    if(Math.abs(i)<4) {
      lights(f,3.727,4.864,6.847,4);
      box(cable,0,7.723,.074,4.167,.186,.2,f);
      box(spot,0,3.659,.411,3.182,.063,.078,f);
    }
  }
  for(const s of signs) {
    // Shallow caps and plant on the low roof between the two taller
    // end walls. Leave the cone's tension struts free at the corners.
    for(const n of [0,1,2]) {
      const z=s*(3.016+n*3.441);
      box(support,-34.943,8.039,z,3.135,.367,2.107);
      box(louvre,-34.943,8.676,z,2.878,.957,1.937);
      box(arch,-34.943,9.203,z,2.971,.104,1.997);
    }
    for(let i=0;i<6;i++) {
      const z=s*(19.6+i*2.943);
      box(cable,arcadeRear-.195,4.029,z,.096,.128,2.951);
      if(i===5)continue;
      box(cable,arcadeRear-.195,4.457,z,.061,1.054,.067);
      box(cable,arcadeRear-.195,4.947,z+1.469*s,.074,.076,2.943);
    }
  }
}
