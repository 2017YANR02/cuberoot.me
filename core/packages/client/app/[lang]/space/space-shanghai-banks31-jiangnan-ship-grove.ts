import { localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Members } from './space-shanghai-tower-members';
import { drinkingPoint } from './space-shanghai-banks31-jiangnan-dock-services';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { landscape, type Landscape } from './space-shanghai-banks31-jiangnan-landscape';
import { shipAngle, shipCycle, shipGroveKey, shipOrigin, shipRun, shipShelters,
  waterPoint } from './space-shanghai-banks31-jiangnan-ship-plan';

// Two light grey roof outlines appear in both aerial views. There is no
// building polygon or reliable evidence of an enclosed room, so retain
// a clear line on foot between the riverside walk and the cycleway.
// https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/19/214284/439072
// https://mt1.google.com/vt/lyrs=s&x=439073&y=214284&z=19
function structures(k:Landscape,roof:Members) {
  const {paving,steel,granite,box,light,bark,foundation}=k;
  for (const {x,z,w,d,h,angle,ridge} of shipShelters) {
    const f=localFace(x,z,angle);
    const eave=h-.632;
    const r=ridge ? w : d, length=ridge ? d : w;
    const g=localFace(x,z,angle+(ridge ? 0 : Math.PI/2));
    const slope:Face=(u,y,v=0)=>g(u,y-.632*Math.abs(2*u/r),v);
    foundation(granite,0,-.024,.03,w+.133,d+.11,f);
    box(paving,0,.013,0,w-.121,.081,d-.188,f);
    box(steel,0,eave-.179,0,w-.542,.272,d-.653,f);
    box(granite,0,eave-.319,0,w-.643,.085,d-.831,f);
    box(steel,0,h+.101,0,.348,.167,length+.149,g);
    box(roof,0,h+.174,0,.516,.067,length+.26,g);
    for (const s of signs) {
      box(roof,s*r/4,h,0,r/2,.135,length,slope);
      box(steel,s*r/2,eave-.073,0,.169,.277,length+.119,g);
      const p=s*(w/2-.842);
      for (let j=1;j<10;j++) box(roof,s*r*j/20,h+.092,0,.067,.073,length,slope);
      for (const t of signs) {
        const v=t*(length/2-.092);
        box(roof,s*r/4,h-.117,v,r/2,.276,.179,slope);
        box(steel,s*r/4,eave-.038,v,r/2,.228,.231,g);
        if (s===t) steel.triangle(g(-s*r/2,eave,v),g(s*r/2,eave,v),g(0,h-.04,v));
      }
      for (const t of [-1,0,1]) {
        const v=t*(d/2-.882);
        foundation(granite,p,.416,v,.487,.533,f);
        box(steel,p,eave/2,v,.274,eave,.337,f);
        box(roof,p,(eave+.402)/2,v,.281,eave-.404,.194,f);
        steel.strut(f(p,eave-1.173,v),f(p-1.154*s,eave-.367,v),.117);
        if (t) steel.strut(f(p,eave-1.356,v),f(p,eave-.362,v-1.072*t),.114);
        if (s===1) {
          box(steel,0,eave-.407,v,w-.921,.196,.338,f);
          box(light,0,eave-.511,v,3.373,.049,.135,f);
        }
      }
      for (let j=0;j<2;j++) {
        const u=p-s*.763,v=(j-.5)*(d/2-.841);
        box(granite,u,.203,v,.477,.386,3.701,f);
        for (let q=-2;q<=2;q++) box(bark,u+q*.117,.439,v,.106,.137,3.865,f);
        for (let q=0;q<3;q++) box(bark,u+.32*s,.609+.134*q,v,.092,.111,3.865,f);
        for (const t of signs) box(steel,u+.377*s,.529,v+1.583*t,.076,.993,.091,f);
      }
    }
  }
}

function depth(path: Plan,x: number) {
  const j=path.findIndex(([u])=>u>x);
  if (j===0||j===-1) return path[j===0 ? 0 : path.length-1][1];
  const [a,m]=path[j-1],[b,n]=path[j];
  return m+(n-m)*(x-a)/(b-a);
}

// Leave paths to the drinking point, roof bays, and the five openings
// in the planted edge of the long riverside deck. The construction
// fence recorded in June 2025 is on the opposite side of the cycleway.
// https://www.shobserver.com/wx/detail.do?id=934622
function grove(k: Landscape) {
  const {granite,paving,fill,strip,pad,alley,lawn,shrubs,box,steel,light}=k;
  const interior=(x:number)=>depth(shipCycle,x);
  const river=(x:number)=>depth(shipRun,x);
  const curb:Plan=[[1.145,interior(1.145)-3.7],...shipCycle.slice(1),...shipRun.slice(0,-1).reverse()];
  pad(granite,curb,-.071);
  strip(paving,shipCycle.slice(1),5.781,-.046);
  strip(paving,[[1.078,interior(1.078)],shipCycle[1]],5.739,-.046);
  for (const s of signs) strip(granite,shipCycle.slice(1),.124,-.031,2.57*s);

  for (const [left,right] of [[9.181,26.729],[51.674,60.779],[72.431,81.627],[108.217,126.923],
    [138.976,178.436],[191.71,216.419],[226.814,265.25],[271.372,309.292],[319.058,358.726],
    [364.717,394.731],[399.51,417.53]]) {
    const a=(u:number):Point=>[u,interior(u)+4.032];
    const b=(u:number):Point=>[u,river(u)-4.611];
    const nodes=[left,...[104.02,185.25,233.17,321.034,358.05,372.7,383.5,395.23]
      .filter(x=>x>left&&x<right),right];
    fill(lawn,[...nodes.map(a),...nodes.slice().reverse().map(b)],.051);
    const x=(left+right)/2;
    const rows=Math.max(1,Math.round((b(x)[1]-a(x)[1])/6.745));
    const n=Math.max(1,Math.round((right-left)/6.612));
    for (let j=0;j<rows;j++) {
      const p=(u:number):Point=>[u,a(u)[1]+(j+.5)*(b(u)[1]-a(u)[1])/rows];
      alley(p(left),p(right),n,j===0 ? 7.21 : 8.732,1.141);
    }
    if (right-left>12) shrubs([left+1.105,a(left)[1]+1.398],[right-1.105,a(right)[1]+1.418],1.925);
  }
  // Grey line of paving and regularly spaced grates on the inland edge.
  for (let x=14.825;x<367;x+=14.72) {
    const z=interior(x)+3.587;
    if (!k.clear([x,z],.591)) continue;
    box(steel,x,-.015,z,.662,.098,.721);
    for (let i=-3;i<=3;i++) box(granite,x+.084*i,.043,z,.043,.039,.618);
  }
  for (const x of [8.911,28.889,49.784,73.722,106.864,132.839,157.602,181.891,204.737,
    224.93,246.38,269.28,292.44,314.513,337.728,362.61,385.202,404.371,420.372]) {
    const z=river(x)-3.54;
    if (!k.clear([x,z],.925)) continue;
    k.post(steel,x,z,-.073,.418,.19,.157,8);
    k.post(paving,x,z,.393,6.446,.11,.074,8);
    steel.strut([x,6.218,z],[x,6.565,z+1.056],.083,6);
    box(steel,x,6.579,z+1.34,.331,.167,.739);
    box(light,x,6.491,z+1.38,.22,.059,.547);
  }
}

export const shipGrove:ShanghaiSite={
  key:shipGroveKey,ways:[],requires:[307448822,441870147],
  build(lots,material,_font,roads) {
    const k=landscape('Jiangnan Pavilion Grove',shipOrigin,shipAngle,lots,material,roads,true);
    const roof=k.paint('Folded grey roofing',0xb0afa9,.291,.651,.078,'aluminium');
    grove(k);
    structures(k,roof);
    // https://www.openstreetmap.org/node/13854748656
    const {x,z}=waterPoint;
    k.strip(k.paving,[[x,z-15.483],[x,z+8.934]],7.216,-.037);
    drinkingPoint({...k,iron:k.steel,basalt:k.granite,steel:roof},waterPoint);
    return k.build();
  },
};
