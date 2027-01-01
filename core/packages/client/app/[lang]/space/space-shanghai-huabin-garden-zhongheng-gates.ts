import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { pingfuPoint as at } from './space-shanghai-huabin-garden-quay-bridge-plan';
import { arm, booths, hallY, northStone, portals, postSize, stopBox } from './space-shanghai-huabin-garden-zhongheng-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

const angle=heading(at(0,0),at(1,0));
export function location(u:number,v:number,y:number):Vec3 {
  const [x,z]=at(u,v);
  return [x,y,z];
}
export function aligned(p:Plot) {
  return (k:string,u:number,v:number,bottom:number,top:number,width:number,depth:number,turn=0)=>{
    p.box(k,...location(u,v,(bottom+top)/2),width,top-bottom,depth,angle+turn);
  };
}

// Cream brick and aluminium quarter lights below a terracotta hip roof.
// Both lodges stand against the north jamb of their own entrance.
function lodge(p:Plot,h:typeof booths[number],south:boolean) {
  const box=aligned(p),{u,v,width:w,depth:d,eave,peak}=h;
  const west=u-w/2,side=v+d/2;
  box('mortar',u,v,-.789,hallY+.135,w+.086,d+.086);
  box('salmon',u,v,hallY+.134,.327,w,d);
  box('sill',u,v,.326,.411,w+.079,d+.079);
  box('pane',u,v,.411,eave-.209,w-.121,d-.121);
  box('salmon',u,v,eave-.211,eave,w,d);
  // Rear wall, masonry returns, corner mullions and the jog of the eaves.
  box('salmon',u,v-d/2+.091,.409,eave-.209,w,.182);
  box('salmon',u+w/2-.093,v-.143,.409,eave-.209,.186,d-.286);
  const southWidth=south?.577:.365;
  box('salmon',west+.087,v-d/2+southWidth/2,.409,eave-.209,.174,southWidth);
  for(const s of [0,.5,1]) {
    const z=v-d/2+southWidth+s*(d-southWidth-.083);
    box('frame',west+.056,z,.406,eave-.202,.082,.075);
    box('frame',west+.083+s*(w-.166),side-.044,.406,eave-.202,.071,.068);
  }
  for(const y of [.464,eave-.499,eave-.248]) {
    box('frame',west+.042,v+southWidth/2,y-.022,y+.022,.055,d-southWidth);
    box('frame',u,side-.041,y-.022,y+.022,w,.069);
  }
  box('mortar',west-.015,v,.353,.382,.082,d+.104);
  box('mortar',u,side+.019,.353,.382,w+.105,.076);
  for(const s of [-1,1]) {
    const z=v+southWidth*.5+s*.086;
    box('iron',west-.011,z,.821,1.094,.025,.021);
    box('frame',west-.033,z,.845,1.074,.024,.028);
  }
  box('iron',u,v,eave-.122,eave-.061,w+.111,d+.111);
  box('sill',u,v,eave-.065,eave+.037,w+.27,d+.27);
  box('tiles',u,v,eave+.036,eave+.171,w+.348,d+.348);
  box('tiles',u,v,eave+.169,eave+.277,w+.259,d+.259);
  const peakPoint=location(u,v,peak);
  const cap=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>location(
    u+x*(w/2+.127),v+z*(d/2+.127),eave+.276));
  cap.forEach((corner,i)=>{
    p.tri('tiles',corner,cap[(i+1)%4],peakPoint);
    p.beam('tiles',corner,peakPoint,.074,5);
  });
  if(south) {
    box('salmon',west-.024,v,eave-.031,eave+.328,.161,d+.123);
    box('mortar',west-.059,v,eave+.326,eave+.367,.164,d+.167);
  }
}

function tower(p:Plot,u:number,v:number) {
  const box=aligned(p),w=postSize;
  box('mortar',u,v,-.794,hallY+.138,w+.085,w+.085);
  box('ashlar',u,v,hallY+.134,1.732,w,w);
  box('sill',u,v,1.724,1.797,w+.116,w+.116);
  box('ashlar',u,v,1.796,1.899,w+.042,w+.042);
  const edge=u-w/2;
  box('iron',edge-.017,v,.761,1.131,.055,.107);
  box('iron',edge-.114,v,.853,.918,.162,.064);
  box('warm',edge-.155,v,.912,1.163,.118,.13);
  for(const h of [.894,1.16])box('iron',edge-.155,v,h,h+.038,.15,.158);
  for(const x of [-.056,.056])for(const z of [-.064,.064])
    box('iron',edge-.155+x,v+z,.923,1.169,.017,.017);
  for(let j=0;j<11;j++){
    const y=hallY+.206+j*.197;
    box('mortar',u,v,y,y+.009,w+.006,w+.006);
  }
}

// The southern gate was closed in the photograph. Its shallow arch and
// side wicket are visible through the open lattice under the name board.
function ironwork(p:Plot) {
  const box=aligned(p),{u,start:a,end:b}=portals[1],mid=(a+b)/2;
  const base=hallY+.086,half=(b-a-postSize)/2;
  for(const s of [-1,1]) {
    const edge=mid+s*half;
    const rim=(t:number)=>location(u,mid+s*t*half,1.651-.321*t*t);
    for(let i=0;i<8;i++)p.beam('iron',rim(i/8),rim((i+1)/8),.069,4);
    // The two arch halves share the central upright.
    for(let i=s<0?0:1;i<=11;i++){
      const [x,y,z]=rim(i/11);
      p.beam('iron',[x,base,z],[x,y+.064,z],i===0||i===11?.071:.03,4);
    }
    for(const y of [base+.031,base+.194,.712,1.259])
      box('iron',u,(mid+edge)/2,y-.021,y+.021,.063,half);
    for(const h of [base+.317,1.021])
      box('iron',u-.041,edge,h,h+.098,.114,.163);
    box('iron',u-.051,mid+s*.062,.446,.811,.104,.067);
    box('frame',u-.118,mid+s*.074,.634,.674,.037,.09);
  }
  const wicketFront=booths[1].v+booths[1].depth/2,wicketBack=a-postSize/2;
  for(const y of [base+.023,.725,1.25])box('iron',u,(wicketFront+wicketBack)/2,y-.021,y+.021,.06,wicketBack-wicketFront);
  for(let i=0;i<=7;i++)box('iron',u,wicketFront+(wicketBack-wicketFront)*i/7,base,1.37,.031,.031);
  // Square frames carry the braced silver gantry. A real gap separates
  // the ironwork below from the underside of the sign.
  const beamAt=(u:number,v:number,h:number,s:number,t:number,y:number,d=.041)=>
    p.beam('frame',location(u,v,h),location(s,t,y),d,5);
  for(const v of [a,b]){
    for(const x of [u-.144,u+.144]){
      for(const w of [v-.149,v+.149])beamAt(x,w,1.89,x,w,3.828,.057);
      for(const g of [1.907,2.823]){
        beamAt(x,v-.149,g,x,v+.149,g+.917);
        beamAt(x,v+.149,g,x,v-.149,g+.917);
        beamAt(x,v-.149,g,x,v+.149,g);
      }
    }
    for(const w of [v-.149,v+.149])beamAt(u-.144,w,2.79,u+.144,w,2.79);
  }
  for(const x of [u-.144,u+.144]){
    for(const y of [3.714,4.099])beamAt(x,a-.345,y,x,b+.345,y,.058);
    for(let i=0;i<7;i++){
      const z=a-.345+i*(b-a+.69)/7,t=z+(b-a+.69)/7;
      beamAt(x,z,3.714,x,t,4.099);
      beamAt(x,z,4.099,x,t,3.714);
    }
  }
  for(const v of [a-.345,a,b,b+.345])for(const y of [3.714,4.099])
    beamAt(u-.144,v,y,u+.144,v,y);
  for(const v of [a-.345,b+.345])for(const x of [u-.144,u+.144])
    beamAt(x,v,3.71,x,v,4.101);
}

function armAssembly(p:Plot) {
  const box=aligned(p),{u,v,width,depth}=stopBox;
  box('iron',u,v,hallY-.019,hallY+.079,width+.113,depth+.126);
  box('yellow',u,v,hallY+.069,hallY+1.022,width,depth);
  box('iron',u,v,hallY+.956,hallY+1.046,width+.01,depth+.009);
  for(const s of [-1,1])box('iron',u-width/2,v+s*(depth/2-.023),hallY+.07,hallY+.972,.022,.039);
  const center=(arm.start+arm.end)/2,y=(arm.top+arm.bottom)/2;
  box('mark',u,center,arm.bottom,arm.top,arm.width,arm.end-arm.start);
  for(let i=0;i<4;i++){
    const z=arm.start+.16+i*.506;
    for(const x of [u-.052,u+.052])box('red',x,z,arm.bottom+.004,arm.top-.004,.009,.221);
  }
  const disk=(key:string,x:number,r:number,front:boolean)=>{
    const point=(i:number)=>location(x,center+r*Math.cos(i*Math.PI/5),y+r*Math.sin(i*Math.PI/5));
    for(let i=0;i<10;i++){
      const a=point(i),b=point(i+1);
      p.tri(key,location(x,center,y),front?a:b,front?b:a);
    }
  };
  p.beam('iron',location(u-.079,center,y),location(u+.079,center,y),.242,10);
  disk('iron',u-.079, .121,true);
  disk('iron',u+.079,.121,false);
  disk('mark',u-.083,.094,true);
  box('iron',u-.087,center,y-.031,y+.031,.012,.137);
  box('yellow',u,v-.024,hallY+1.043,hallY+1.128,.204,.218);
  for(const s of [-1,1])box('yellow',u-.261,v+s*.138,hallY+.016,hallY+.076,.013,.088);
}

export function zhonghengGates(p:Plot,font:Font) {
  const box=aligned(p);
  const ink=p.paint('red',0x982c35,.193,.61,.091);
  for(const [i,h] of booths.entries())lodge(p,h,i===1);
  for(const gate of portals)for(const v of [gate.start,gate.end])tower(p,gate.u,v);
  ironwork(p);
  armAssembly(p);
  // The public name is printed on pale stone at the open entrance and
  // as three separate metal-backed glyphs above the second gate.
  function name(text:string,u:number,v:number,y:number,w:number,h:number) {
    printSign(p.g,(s,height,d=0)=>p.point(...location(u-d,v+s,height)),font,text,[0,y,0],w,h,ink);
  }
  const {u,v,width,depth}=northStone;
  box('mortar',u,v,-.796,hallY+.174,width+.092,depth);
  box('limestone',u,v,hallY+.168,1.34,width,depth);
  box('sill',u,v,1.339,1.414,width+.081,depth+.031);
  box('mortar',u-width/2,v+.57,hallY+.193,1.321,.017,.028);
  name('中恒苑',u-width/2-.016,v-.405,.828,1.826,.49);
  name('上中路483弄',u-width/2-.016,v-.405,.331,1.231,.177);
  const south=portals[1];
  for(const [i,c] of [...'中恒苑'].entries()){
    const z=(south.start+south.end)/2+(i-1)*1.154;
    box('sill',south.u-.188,z,3.52,4.28,.074,.749);
    name(c,south.u-.231,z,3.907,.633,.654);
  }
}
