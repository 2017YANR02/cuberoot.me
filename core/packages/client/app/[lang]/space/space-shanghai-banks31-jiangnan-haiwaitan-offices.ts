import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, front, length, localFace, type Face, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { sheet } from './space-shanghai-residential';
import { commercial, type Commercial } from './space-shanghai-banks31-jiangnan-haiwaitan-kit';
import { financeA, officeA, officeB, podiumHeight as podium } from './space-shanghai-banks31-jiangnan-haiwaitan-plan';
import { curvedSign, signs } from './space-shanghai-banks31-jiangnan-kit';

type Office={
  key:string; name:string; id:number; levels:number; plant:Point;
};
const rise=4.189;

// The three buildings have different crowns. The corner of office A
// turns around the circular court. A narrow setback separates the two
// silvery planes at the back of office B.
// https://www.biwuke.com/138/Public/Home/images/2023-12-29/658e6c23b5d08.jpg
// https://www.lvdihai-waitan.cn/images/0loupantu/w2.jpg
function upperPlan({id}:Office,p:Plan) {
  if(id===officeA) {
    if(p.length!==10)throw Error('Recheck Haiwaitan Office A concave elevation');
    return [[-64.157,-60.106],[-46.973,-63.486],[-47.592,-68.123],
      [-47.214,-73.166],[-45.733,-77.859],[-43.34,-82.166],[-39.212,-86.012],
      [-36.615,-87.932],p[6],p[7],p[8]] as Plan;
  }
  if(p.length!==4)throw Error('Recheck Longhua East Road office '+id);
  const [a,b,c,d]=p;
  const result=[a];
  for(let i=1;i<7;i++) {
    const t=i/7,[x,z]=between(a,b,t);
    const shift=(id===financeA?1.613:1.26)*Math.sin(Math.PI*t);
    result.push([x-shift*.518,z-shift*.855]);
  }
  result.push(b,c,d);
  const mid=between(d,a,.664),start=between(d,a,.643);
  result.push(start,[start[0]+1.544,start[1]-.951],[mid[0]+1.546,mid[1]-.949],mid);
  return result;
}

function base(k:Commercial,id:number,p:Plan) {
  const {box,slab,brass,stone,steel,entry,ivory,glass,grilles,light}=k;
  slab(stone,p,podium);
  for(let i=0;i<p.length;i++) {
    const a=p[i],b=p[(i+1)%p.length],f=front(b,a),w=length(a,b);
    const inner=id===officeA?i<5:i===0;
    const n=Math.max(1,Math.round(w/4.738)),span=(w-.547)/n;
    const gate=i===(id===officeA?6:2);
    for(let j=0;j<n;j++) {
      const x=span*(j-(n-1)/2),l=x-span*.452,r=x+span*.452;
      if((gate||inner&&w>12)&&j===Math.floor(n/2)) {
        entry(f,x,span*.891,0,4.649);
        box(steel,x,4.858,1.376,span+.978,.274,2.906,f);
        box(light,x,4.681,2.667,span+.319,.091,.084,f);
      } else {
        sheet(glass,f,.311,5.086,l,r,.083,j*3,0,j*3+3,1);
        box(steel,x,3.981,.128,r-l,.147,.154,f);
        box(brass,x,2.793,.123,.092,4.917,.159,f);
      }
      const grille=!inner&&j%7===1;
      sheet(grille?grilles:glass,f,6.226,9.402,l,r,.064,j*3,1,j*3+3,2);
      if(inner||j%6!==0)sheet(glass,f,10.335,13.434,l,r,.081,j*3,2,j*3+3,3);
      if(!grille)for(const s of signs)
        box(steel,x+s*span*.131,7.819,.113,.089,3.223,.123,f);
    }
    for(let j=0;j<=n;j++) {
      const x=(j-n/2)*span;
      box(steel,x,2.672,.144,.297,5.561,.287,f);
      box(steel,x,10.096,.109,.106,8.343,.208,f);
      if(j%2===0) {
        const r=gate?.552:.368;
        ivory.strut(f(x,-.129,r*.464),f(x,podium+.072,r*.464),2*r,10);
      }
    }
    box(steel,0,5.491,.214,w+.137,.241,.531,f);
    box(light,0,5.355,.397,w-.301,.074,.064,f);
    box(steel,0,9.782,.179,w,.239,.367,f);
    box(ivory,0,podium-.176,.317,w+.249,.313,.664,f);
  }
  if(id===financeA) {
    // The two-storey brushed-metal return overhangs the Dapu corner.
    // Clear the entries below, keeping the lower storefront glazing.
    for(const i of [0,1]) {
      const f=front(p[i+1],p[i]),span=length(p[i],p[i+1]);
      const w=i?12.173:17.853,u=(i?-1:1)*(span-w+.291)/2;
      box(ivory,u,8.224,.797,w,6.172,1.582,f);
      box(k.dark,u,8.348,1.582,w-.104,3.764,.17,f);
      const n=i?6:8;
      for(let j=0;j<n;j++) {
        const x=u+w*((j+.5)/n-.5);
        const m=(j+i)%5===0?steel:glass;
        sheet(m,f,6.634,10.109,x-w/(2*n)+.034,x+w/(2*n)-.034,1.706,j,0,j+1,1);
      }
      for(const y of [5.154,6.401,10.21,11.341])
        box(steel,u,y,1.579,w+.199,.123,.267,f);
      box(k.dark,u,4.842,.664,w+.268,.482,1.531,f);
      box(light,u,4.614,1.417,w-.272,.073,.101,f);
      if(i===0) {
        const x=span/2-1.414*w;
        box(k.brass,x,8.165,.657,w*.715,5.517,.479,f);
        box(ivory,x,8.152,.945,w*.684,5.218,.171,f);
        for(const s of signs)box(light,x+s*w*.343,8.181,1.075,.091,4.985,.103,f);
        for(let j=-3;j<=3;j++) {
          const pane=x+j*1.591;
          sheet(glass,f,6.232,10.087,pane-.748,pane+.748,1.073,j+3,1,j+4,2);
          box(steel,pane-.748,8.155,1.113,.083,4.067,.085,f);
        }
      }
    }
  }
}

function glassCurtain(k:Commercial,spec:Office,p:Plan,roof:number) {
  const {box,steel,dark,ivory,light,grilles}=k;
  const {id,levels}=spec;
  const high=k.windows('Low-E glazing',0x7996a5,'laminate');
  const blue=k.windows('Recessed bays',0x4c6677,'bluecap');
  const soffit=podium+.139;
  k.slab(dark,p,roof,podium-.023);
  let pane=0;
  // Uniform UV units per storey make the night windows meet the slab
  // bands, independent of each elevation's width or facet count.
  for(let i=0;i<p.length;i++) {
    const a=p[i],b=p[(i+1)%p.length],f=front(b,a),w=length(a,b);
    const inner=i<=6;
    const back=i===8;
    const end=i===7;
    const n=Math.max(1,Math.round(w/(back?1.439:1.544)));
    const span=w/n;
    const l=-w/2,r=w/2;
    if(w>1.919) {
      sheet(end?blue:high,f,soffit,roof,l,r,.081,pane,3,pane+n,levels);
      if(back) {
        for(let j=0;j<n;j++) {
          const x=l+span*(j+.5);
          const broad=j<2||j>n-4;
          if(broad)continue;
          const solid=id===financeA&&j>n*.37||id===officeB&&j<n*.68;
          const step=solid?1.261:span*.667;
          const low=solid?soffit+2*rise:soffit;
          box(solid?ivory:steel,x,(roof+low)/2,.224,step,roof-low,.347,f);
          if(solid)box(ivory,x,(roof+low)/2,.448,.243,roof-low,.273,f);
        }
      }
    } else sheet(grilles,f,soffit,roof,l,r,.115);
    for(let j=0;j<=n;j++) {
      const x=l+j*span;
      const m=j===0||j===n?ivory:steel;
      box(m,x,(roof+soffit)/2,.152,j===0||j===n?.127:.068,roof-soffit,.167,f);
      if(!inner&&j%5===2) {
        box(steel,x,roof+1.243,.148,.108,2.857,.111,f);
        box(light,x,roof+1.561,.213,.059,1.806,.046,f);
      }
    }
    for(let j=0;j<levels-3;j++) {
      const y=podium+j*rise;
      const band=inner?.581:j<2?.703:1.351;
      sheet(steel,f,y+.122,y+band,l,r,.131);
      const out=inner?.718:.273;
      box(inner?ivory:steel,0,y+.094,out*.54,w+.059,.188,out,f);
      if(inner) {
        box(steel,0,y-.069,.349,w+.067,.119,.782,f);
        if(j%3===0)box(light,0,y-.129,.625,w-.187,.062,.056,f);
      } else if(j===1||j===levels-5) {
        box(dark,0,y+rise-.188,.243,w+.092,.136,.246,f);
      }
    }
    if(!inner&&!back&&w>7.183) {
      const joint=l+span*Math.max(2,Math.floor(n*.24));
      box(dark,joint,(roof+podium)/2,.231,.592,roof-podium,.254,f);
      box(steel,joint+.266,(roof+podium)/2,.387,.144,roof-podium,.277,f);
      for(let j=2;j<levels-4;j++) {
        const y=podium+rise*(j+1)-.56;
        const c=l+span*(.5+(j*7+i+id)%n);
        box(dark,c,y,.137,.748*span,.439,.087,f);
        box(steel,c,y-.245,.248,.822*span,.079,.239,f);
      }
    }
    box(steel,0,roof-.229,.241,w+.09,.492,.464,f);
    // Open screen above the parapet, with a solid lower spandrel and
    // slender framing that breaks the roof silhouette in near views.
    sheet(blue,f,roof,roof+1.196,l,r,.072,pane,levels,pane+n,levels+.5);
    for(const y of [roof+1.207,roof+2.778])box(steel,0,y,.078,w+.056,.111,.157,f);
    for(let j=0;j<n;j++)steel.strut(f(l+span*j,roof,.067),f(l+span*j,roof+2.953,.067),.105);
    pane+=n;
  }
}

// The northeast-facing slab carries a two-line roof sign, set to
// the right of the narrow projecting return at the Dapu Road corner.
// https://www.lvdihai-waitan.cn/images/0loupantu/w1.jpg
function lettering(k:Commercial,p:Plan,top:number,font:Font) {
  const {box,ivory,dark,steel,light}=k;
  for(const [i,x,width] of [[7,3.478,23.711],[8,-3.98,20.014]]) {
    const f=front(p[i+1],p[i]);
    const apply=(d:number):Face=>(u,y)=>f(u,y,d);
    box(steel,x,top+1.108,.696,width+.631,3.614,.164,f);
    box(ivory,x,top+1.481,.807,width+.135,2.883,.097,f);
    box(dark,x,top-.933,.886,width+.141,1.687,.179,f);
    curvedSign(dark,apply(.931),font,'绿地集团',x,top+1.456,width*.846,2.103);
    curvedSign(light,apply(1.002),font,'GREENLAND GROUP',x,top-.906,width*.939,.974);
    for(let j=-3;j<=3;j++)box(steel,x+j*width*.152,top+.092,.379,.156,4.566,.776,f);
  }
}

function equipment(k:Commercial,spec:Office,y:number) {
  const {plant:[x,z],id}=spec,f=localFace(x,z,-.534);
  const {box,steel,grilles,roof,chiller}=k;
  const w=id===financeA?14.216:11.858;
  box(grilles,0,y+1.436,0,w,2.928,10.936,f);
  box(steel,0,y+2.956,0,w+.217,.201,11.121,f);
  box(roof,0,y+3.109,0,w-.404,.117,10.514,f);
  for(let j=0;j<4;j++)chiller(f,(j-1.5)*4.459,y+.023,-8.377,3.681,4.576,1.594);
  for(const s of signs) {
    chiller(f,s*(w/2+2.951),y+.066,.141,4.093,7.142,1.183);
    steel.strut(f(s*8.971,y,5.918),f(s*8.971,y+4.571,5.918),.087,6);
  }
}

function office(spec:Office):ShanghaiSite {
  return {
    key:spec.key,ways:[spec.id],
    build(lots,material,font) {
      const k=commercial('Haiwaitan '+spec.name,spec.plant,lots,material);
      const p=k.plan(spec.id),upper=upperPlan(spec,p);
      const roof=podium+(spec.levels-3)*rise;
      base(k,spec.id,p);
      glassCurtain(k,spec,upper,roof);
      equipment(k,spec,roof);
      if(spec.id===financeA)lettering(k,upper,roof,font);
      return k.build();
    },
  };
}

export const bundOffices=[
  office({key:'jiangnanHaiwaitanA',name:'Office A',id:officeA,levels:22,plant:[-65.511,-85.008]}),
  office({key:'jiangnanHaiwaitanB',name:'Office B',id:officeB,levels:18,plant:[-43.122,-146.75]}),
  office({key:'jiangnanHaiwaitanFinance',name:'Finance A',id:financeA,levels:19,plant:[15.551,-194.723]}),
];
