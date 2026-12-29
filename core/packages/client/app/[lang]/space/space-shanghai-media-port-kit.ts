import { CylinderGeometry, DoubleSide, ShapeUtils, Vector2, type Material } from 'three';
import { block, counterclockwise, front, length, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { Members } from './space-shanghai-tower-members';
import { curtain } from './space-shanghai-curtain';
import { regentGlass } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import {mediaOrigin} from './space-shanghai-media-port-plan';
import {mediaPortStone} from './space-shanghai-media-port-light';
export {cinema, northOffice, riverOffice, pavement, upper} from './space-shanghai-media-port-plan';

// CMG Media Port, East precinct. The shared local frame keeps the surveyed
// concavities and the distance to the existing hotel on Longtai Road.

export function makeMediaPort(name:string, lots:Lot, material:MaterialFactory, plazaLights=false) {
  const {g, finish, outline, group} = block('Media Port '+name,mediaOrigin,lots,material);
  const batch=(m:Material, both=false) => {
    if (both) m.side=DoubleSide;
    return new Members(g,m);
  };
  const stone=finish('Flamed paving',0xbabbb9,.08,.76,plazaLights?.026:.069);
  const m={
    hull:batch(exteriorFinish(finish('Pearl rainscreen',0xe3e6e7,.18,.47,.12),'aluminium')),
    sill:batch(finish('Silver returns',0xc3ced5,.54,.36,.096)),
    reveal:batch(finish('Glazing pockets',0x18232d,.35,.42,.016)),
    rib:batch(finish('White frit',0xe4e4e0,.12,.45,.16)),
    dark:batch(finish('Black anodised fins',0x1b212a,.31,.38,.021)),
    office:batch(curtain(finish('Smoke glass',0x52677d,.33,.22,.001),'ifc')),
    shop:batch(curtain(finish('Display windows',0x484f5a,.32,.22,.001),'entrance')),
    arcade:batch(curtain(finish('Gallery lanterns',0x5e7284,.29,.204,.001),'gallery')),
    chalk:batch(finish('Gallery card',0xe7ddca,.06,.61,.46)),
    copper:batch(finish('Brushed accents',0x987452,.49,.32,.096)),
    timber:batch(finish('Oiled beech',0x886047,.063,.71,.115)),
    sign:batch(finish('Backlit acrylic',0xfff0db,.061,.47,1.06)),
    glass:batch(regentGlass(finish('Edge glazing',0x9cbbc6,.12,.14,.001)),true),
    vent:batch(exteriorFinish(finish('Plant room louvre',0x697177,.41,.47,.05),'louvre')),
    granite:batch(plazaLights?mediaPortStone(stone):exteriorFinish(stone,'terrace')),
    base:batch(finish('Shadow joints',0x525861,.08,.67,.034)),
    light:batch(finish('Underlit edges',0xffdb9b,.15,.3,1.83)),
    cold:batch(finish('LED white',0xc0defa,.1,.27,1.12)),
  };
  const slab=(mat:Members, ring:Plan, lo:number, hi:number, holes?:Plan[])=>{
    g.extrude({points:counterclockwise(ring),holes:holes?.map(h=>counterclockwise(h).slice().reverse())},lo,hi-lo,mat.material);
  };
  const drum=(mat:Members,[x,z]:Point,low:number,high:number,r:number,n=12)=>{
    g.add(new CylinderGeometry(r,r,high-low,n),mat.material,[x,(low+high)/2,z]);
  };
  // The local right/up normal points out of the street elevation. Keep
  // signs, narrow light lines, glazing and metal fins in this same frame.
  function strip(mat:Members,f:Face,left:number,right:number,bottom:number,top:number,d=0,u=0,v=0,w=1,h=1) {
    mat.quad(f(right,bottom,d),f(right,top,d),f(left,top,d),f(left,bottom,d),u+w,v,u,v+h);
  }
  function rim(mat:Members,a:Point,b:Point,bottom:number,top:number,out=0) {
    const half=length(a,b)/2;
    strip(mat,front(a,b),-half,half,bottom,top,out,0,bottom,half*2,top-bottom);
  }
  function cap(mat:Members,plan:Plan,heights:number[],up=true) {
    const points=plan.map(([x,z],i):Vec3=>[x,heights[i],z]);
    for (const [a,b,c] of ShapeUtils.triangulateShape(plan.map(([x,z])=>new Vector2(x,z)),[])) {
      const p=points[a],q=points[up?c:b],r=points[up?b:c];
      mat.triangle(p,q,r,p[0],p[2],q[0],q[2],r[0],r[2]);
    }
  }
  function barrier(plan:Plan,y:number) {
    for (let i=1;i<plan.length;i++) {
      const a=plan[i-1],b=plan[i],count=Math.ceil(length(a,b)/1.64);
      const f=front(a,b),half=length(a,b)/2;
      strip(m.glass,f,-half,half,y+.095,y+1.13);
      for (let j=0;j<count;j++) {
        const u=half-2*half*j/count;
        m.dark.strut(f(u,y),f(u,y+1.17),.041);
      }
      for (const dy of [.087,1.16]) m.sill.strut(f(-half,y+dy),f(half,y+dy),.062);
    }
  }
  function complete() {
    for (const part of Object.values(m)) part.flush();
    return group();
  }
  return {g, m, outline, batch, finish, slab, drum, strip, rim, cap, barrier, complete};
}
export type MediaPortKit=ReturnType<typeof makeMediaPort>;
