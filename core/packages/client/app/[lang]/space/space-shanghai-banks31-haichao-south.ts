import { counterclockwise, front, lettering, sides, type Face, type Plan } from './space-shanghai-block';
import { streetBlock, type StreetBlock } from './space-shanghai-banks31-dongjiadu-zhongshan';
import { jamb } from './space-shanghai-banks31-dongjiadu-wharf';
import { haichaoSouth, type HaichaoBlock } from './space-shanghai-banks31-haichao-plan';
import { box, panel, post } from './space-shanghai-raffles-one-kit';
import { sheet } from './space-shanghai-residential';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import signs from './space-shanghai-inscriptions.json';

// The supermarket entrance and the kindergarten occupy low podiums.
// They do not share a roof height or the tall residential facades.
const podium=8.524, tones=[-1,1] as const;

function shops(k:StreetBlock,f:Face,width:number,edge:number,market:boolean) {
  const {m}=k;
  const half=width/2,n=Math.max(2,Math.round(width/5.61));
  const entrance=market?edge===2:edge===32;
  const pitch=width/n;
  box(m.roof,0,-.219,.23,width,.582,.784,f);
  box(m.iron,0,podium-.512,.27,width+1.24,1.02,.687,f);
  box(m.iron,0,4.087,.19,width+.378,.693,.472,f);
  for(let b=0;b<n;b++) {
    const x=pitch*(b+.5-n/2), end=x-pitch*.5;
    jamb(m.roof,f,end+.136,.074,podium-.453,.321,.542);
    sheet(m.door,f,.077,3.813,end+.315,end+pitch-.078,.113,0,0,3,1);
    sheet(m.glass,f,4.783,7.192,x-pitch*.423,x+pitch*.419,.092,0,0,4,1);
    for(let j=-1;j<=1;j++)box(m.iron,x+j*pitch/4,6,.147,.057,2.542,.154,f);
    box(m.iron,x,4.631,.176,pitch-.214,.265,.414,f);
    if(entrance)box(m.lamp,x,3.633,.494,.692,.046,.085,f);
  }
  jamb(m.roof,f,half-.138,.073,podium-.37,.374,.513);
  if(!entrance)return;
  if(market) {
    const width=16.93;
    // The front fascia rolls out above the glazed double doors. Side
    // cheeks and radial ribs carry the canopy, with the lettering inset.
    for(let i=-9;i<=9;i++) {
      const x=i*width/18, depth=.764+1.782*(1-(x*x*4)/(width*width));
      box(m.bronze,x,8.012,depth,.127,1.396,.128,f);
      box(m.iron,x,7.473,depth/2,.178,.287,depth,f);
      if(i===9)continue;
      const y=x+width/18,to=.764+1.782*(1-(y*y*4)/(width*width));
      for(const h of [7.523,8.077,8.644])
        m.bronze.strut(f(x,h,depth),f(y,h,to),.147);
      m.roof.quad(f(x,7.54,0),f(x,7.54,depth),f(y,7.54,to),f(y,7.54,0));
      m.iron.quad(f(x,7.441,0),f(y,7.441,0),f(y,7.441,to),f(x,7.441,depth));
    }
    box(m.iron,0,5.978,1.053,12.01,2.727,2.267,f);
    lettering(k.g,f,k.font,signs.haichaoMarket,[0,6.077,2.229],6.424,1.196,m.lamp.material,.076);
    for(const side of tones)post(m.roof,5.768*side,2.158,1.864,.271,5.174,14,.294,f);
    box(m.iron,0,4.443,1.472,13.921,.276,3.138,f);
  } else {
    box(m.iron,-9.417,8.616,.249,17.404,2.154,.818,f);
    lettering(k.g,f,k.font,signs.haichaoSchool,[-9.417,8.65,.697],13.836,.967,m.trim.material,.061);
    for(let i=0;i<6;i++){
      const x=i*4.64-10.9, y=5.986+(i%2)*.217;
      box(i%2?m.copper:m.bronze,x,y,.613,1.337,1.079,.221,f);
      m.trim.strut(f(x-.768,y+.12,.687),f(x,y+.85,.687),.155);
      m.trim.strut(f(x,y+.85,.687),f(x+.772,y+.12,.687),.155);
    }
  }
}

function housing(k:StreetBlock,f:Face,w:number,block:HaichaoBlock,first:number,rows:number,entry:boolean) {
  const {m}=k;
  const h=block.top-2.128, step=(h-first)/rows;
  const forward=f(0,0,1)[2]-f(0,0)[2]>.45;
  const n=Math.max(1,Math.round((w-.681)/(forward?4.221:4.538))), pitch=(w-.723)/n;
  const span=w/2;
  box(m.roof,0,first+.215,.132,w+.024,.427,.424,f);
  box(m.bronze,0,h+.095,.091,w+.017,.206,.231,f);
  if(w<2.923)return;
  for(let i=0;i<n;i++){
    const x=pitch*(i+.5-n/2), projecting=(forward||w>13)&&(i%5===0||i%5===3);
    const d=projecting?.86:.19;
    const a=pitch*(projecting?.395:w>8?.249:.294),l=x-a,r=x+a;
    const y=first+.481;
    sheet(m.glass,f,y,h,l,r,d,0,0,projecting?4:2,rows);
    for(const side of tones)jamb(projecting?m.iron:m.stone,f,x+side*(a-.015),y,h,.102,d+.119);
    if(projecting)jamb(m.iron,f,x,y,h,.079,d+.069,d-.03);
    for(let b=0;b<rows;b++){
      const u=first+b*step+.856;
      sheet(projecting?m.iron:m.stone,f,u-.414,u+.474,l,r,d+.053);
      if(projecting){
        panel(m.roof,x,u+.491,d+.141,2*a+.116,.095,f);
        if(b%4===1 && (i+b)%3===0) box(m.plant,x,u-.118,d+.274,.872,.501,.429,f);
      }
    }
    if(projecting){
      box(m.trim,x,h+.135,.49,2*a+.521,.367,1.427,f);
      box(m.iron,x,y,.474,2*a+.163,.152,.812,f);
    }
  }
  if(w>7.84) {
    for(const side of tones)jamb(m.stone,f,side*(span-.237),first-.07,h+.791,.373,.426);
    for(let j=2;j<rows;j+=3)panel(m.bronze,0,first+step*j,.102,w-.469,.082,f);
  }
  if(first<1.25 && entry) {
    box(m.roof,0,1.731,.236,4.551,3.839,.624,f);
    sheet(m.door,f,.069,3.151,-1.699,1.699,.628,0,0,4,1);
    box(m.iron,0,3.336,1.033,5.217,.268,2.248,f);
    box(m.lamp,0,3.177,1.882,2.916,.045,.114,f);
    for(const s of tones)jamb(m.bronze,f,s*.227,.665,1.764,.045,.724,.607);
  }
}

// Project the long front back to the original wall of the flats. Keep
// the full street-level outline for the low school wing in front.
function upper(plan:Plan):Plan {
  const a=plan[32],b=plan[33],face=front(a,b);
  if(!a||!b||Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-61.448)>1)
    throw new Error('Check the survey of the southern Haichao podium');
  return [...plan.slice(0,32),...([29.13,-27.4] as const).map(x=>{
    const [u,,v]=face(x,0,-12.537);
    return [u,v] as [number,number];
  })];
}

function finish(k:StreetBlock,block:HaichaoBlock) {
  const {m}=k, p=counterclockwise(k.outline(block.way));
  const school=block.school===true, shop=block.market===true;
  if(school || shop) {
    k.footing(p,podium-.071,m.iron);
    k.slab(p,podium-.074,.177,m.roof);
    sides(p,(a,b,i,w)=>{if(!school || i>=31)shops(k,front(a,b),w,i,shop);});
    if(shop) {
      for(let i=-1;i<=1;i++)box(m.plant,i*3.451,podium+.692,2,2.106,1.317,2.573);
      return k.complete();
    }
  }
  const plan=school?upper(p):p, first=school?podium:.044, deck=block.top-2.128;
  if(school)k.slab(plan,first-.247,deck-first+.257,k.m.stone);
  else k.footing(plan,deck+.01);
  k.slab(plan,deck,.144,m.roof);
  sides(plan,(a,b,i,w)=>{
    const face=front(a,b);
    housing(k,face,w,block,first,block.rows,i===block.entry);
    if(i===block.primary) {
      const width=Math.min(w*.611,12.514);
      box(m.stone,0,deck+.987,-5.351,width,2.113,4.329,face);
      box(m.roof,0,deck+2.051,-5.351,width+.292,.137,4.637,face);
      box(m.plant,0,deck+1.173,-3.117,width-.536,.899,.253,face);
    }
  });
  return k.complete();
}

export const haichaoSouthSites:ShanghaiSite[]=haichaoSouth.map(block=>({
  key:block.key,ways:[block.way],
  build(lots,material,font) {
    return finish(streetBlock(block.key,block.at,lots,material,font,block.tone,'apartment','brick'),block);
  },
}));
