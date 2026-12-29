import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Vec3 } from './space-state';
import { plot, type Plot } from './space-xuhui-plot';
import { Plants, leaf } from './space-xuhui-botany';
import { facade, slattedSeat, utilityCover } from './space-xuhui-elements';
import { offset } from './space-xuhui-kit';
import { avenueLight, crossingPost, arrow, bicycleMark, roadSign, trafficSignals } from './space-xuhui-roadside';
import { surveyAvenue, type AvenueStation, streetRise, avenueStart, avenueEnd, mediaAvenueEnd, curbTop, junctions, clearOfJunction } from './space-xuhui-avenue';
import { ease } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';
import { mediaBusStop, shelterBay } from './space-xuhui-media-avenue';

type Survey=(v:number)=>AvenueStation;
type Side=1|-1;
const sides=[-1,1] as const;
const bike=(q:AvenueStation,s:Side)=>s===1?q.bikeEast:q.bikeWest;
const outside=(q:AvenueStation,s:Side)=>s===1?q.east+13:q.bikeWest-6.4*q.scale;
const layby=(z:number)=>Math.min(1,...junctions.map(j=>ease(j.r-3,j.r,Math.abs(z-j.z))));
const island=(z:number)=>clearOfJunction(z,-.42);
function section(q:AvenueStation,s:Side) {
  const k=q.scale*s;
  const safety=layby(q.z);
  const y=-.64+streetRise(q.z,false),lane=-.64+streetRise(q.z,true);
  const pavement=Math.min(curbTop,lane+.121);
  const lip=y+.011+safety*(lane-y-.011);
  const walk=lip+.015+safety*(pavement-lane-.015);
  const path=bike(q,s);
  const edge=path-k*1.285;
  const inner=path+k*1.338;
  const tip=outside(q,s);
  const median=q.centre+k*1.376;
  return {k,y,lip,walk,edge,inner,tip,median,safety};
}
function courses(p:Plot,a:AvenueStation,b:AvenueStation) {
  const mid=(a.z+b.z)*.5;
  function ribbon(name:string,u:number,v:number,w:number,t:number,x:number,z:number,h:number,r:number) {
    const A:Vec3=[u,w,a.z],B:Vec3=[v,t,a.z],C:Vec3=[x,h,b.z],D:Vec3=[z,r,b.z];
    if(v>u || v===u&&t>w)p.quad(name,A,C,D,B);
    else p.quad(name,B,D,C,A);
  }
  for (const s of sides) {
    const l=section(a,s),r=section(b,s);
    const strip=(name:string,u:number,v:number,x:number,z:number,h=l.y,e=r.y)=>
      ribbon(name,u,v,h,h,x,z,e,e);
    const band=(name:string,u:number,x:number,d:number,f:number,h=l.y,t=r.y)=>
      strip(name,u+l.k*d,u+l.k*f,x+r.k*d,x+r.k*f,h,t);
    strip('bitumen',a.centre,l.edge,b.centre,r.edge);
    ribbon('seam',l.edge,l.edge,l.y,l.lip,r.edge,r.edge,r.y,r.lip);
    strip('cycle',l.edge,l.inner,r.edge,r.inner,l.lip,r.lip);
    ribbon('lip',l.inner,l.inner,l.lip,l.walk,r.inner,r.inner,r.lip,r.walk);
    strip('granite-pavers',l.inner,l.tip,r.inner,r.tip,l.walk,r.walk);
    // Kerb outside, dropped at the park's four crossings. Form a continuous
    // tactile route along the avenue and leave the through line unobstructed.
    band('lip',l.edge,r.edge,0,.129,l.lip+.008,r.lip+.008);
    band('chalk',l.inner,r.inner,-.116,-.041,l.lip+.004,r.lip+.004);
    if(!clearOfJunction(mid,-1))continue;
    band('guidance',l.inner,r.inner,.888,1.233,l.walk+.006,r.walk+.006);
    band('yellow',l.edge,r.edge,-.141,-.057,l.y+.006,r.y+.006);
    if(island(mid)){
      band('lip',l.median,r.median,-.171,0,-.395,-.395);
      ribbon('slate',l.median,l.median,l.y,-.395,r.median,r.median,r.y,-.395);
      band('yellow',l.median,r.median,.083,.192,l.y+.004,r.y+.004);
    }
    if(Math.floor((mid+3)/3)%3===0||!clearOfJunction(mid,17))
      band('stripe',s>0?a.east:a.west,s>0?b.east:b.west,-.068,.068,l.y+.004,r.y+.004);
    // Extra room on the outside of the bend. Fill the edge down to the
    // city ground so the park does not float when seen from either end.
    ribbon('slate',l.tip,l.tip,l.walk,-.704,r.tip,r.tip,r.walk,-.704);
  }
  if(island(mid)){
    const w=1.216;
    ribbon('verge',a.centre-a.scale*w,a.centre+a.scale*w,-.419,-.419,b.centre-b.scale*w,b.centre+b.scale*w,-.419,-.419);
  }
}
function lanes(p:Plot,at:Survey,from:number,to:number){
  const levels=new Set<number>([from,to]);
  for(let z=3*Math.ceil(from/3);z<to;z+=3)levels.add(z);
  for(const {z,r} of junctions)for(const s of sides)
    for(const d of [-4,-3,-2,-1,-.42,0,2])if(z+s*(r+d)>from&&z+s*(r+d)<to)levels.add(z+s*(r+d));
  const cut=[...levels].sort((a,b)=>a-b);
  for(let j=1;j<cut.length;j++)if(cut[j]-cut[j-1]>.0001)courses(p,at(cut[j-1]),at(cut[j]));
}

function planting(p:Plot,plants:Plants,at:Survey,from:number,to:number) {
  const start=8.73;
  const entries=[-69.69,-27.14,47.65,64,110,254.5,287.4,358.5,411];
  const opening=(z:number)=>entries.some(c=>Math.abs(z-c)<4.415);
  for(let z=from+1.2;z<to;z+=2.29) {
    if(!clearOfJunction(z,1.06))continue;
    const q=at(z);
    for(const s of sides){
      const [x,v]=offset(q.centre,q.z,q.a,s*.78,0);
      plants.bush(x,-.436,v,.932,.573+p.random()*.147,p.random()<.16);
    }
  }
  for(let i=Math.ceil((from+1.275)/start);i*start<to-1.08;i++){
    const z=i*start;
    if(!clearOfJunction(z,1.22))continue;
    const q=at(z);
    // Both bridges pass over the central reservation. The hedge continues
    // under the span. Taller crowns and light masts must stop short of it.
    const overhead=Math.abs(z-598)<12.5||Math.abs(z-460)<8.5;
    if(!overhead)plants.tree('camphor',q.centre,-.408,z,8.913+p.random()*2.91,3.06+p.random()*.714);
    for(const s of sides){
      const v=z+(s>0?.86:-.82);
      if(Math.abs(v-598)<14.8||Math.abs(v-460)<10||s<0&&shelterBay(v))continue;
      if(opening(v)||!clearOfJunction(v,2))continue;
      const q=at(v),u=bike(q,s),lim=outside(q,s);
      const d=(lim-u)/q.scale*s;
      if(d<4.25)continue;
      const x=u+q.scale*s*Math.min(4.371,d-1.063);
      if(s>0&&v>-65&&v<22&&x> -41.01)continue;
      const size=1.66;
      p.box('lip',x,curbTop-.023,v,size+.194,.119,2.911,q.a);
      p.box('verge',x,curbTop+.016,v,size,.061,2.707,q.a);
      plants.tree(i%5?'plane':'lime',x,curbTop+.018,v,7.59+p.random()*2.84,2.78+p.random()*.814);
      for(const m of sides) {
        const [cx,cz]=offset(x,v,q.a,0,m*.872);
        plants.bush(cx,curbTop+.039,cz,.693,.489,i%3===0);
        const [dx,dz]=offset(x,v,q.a,-s*.628,m*.401);
        plants.tuft(i%7?leaf.blade:leaf.purple,dx,curbTop+.032,dz,.539,.377,3);
      }
    }
  }
  for(let z=from+5.13;z<to;z+=28.2){
    if(!clearOfJunction(z,3.62)||opening(z))continue;
    if(Math.abs(z-598)<11||Math.abs(z-460)<8.91||shelterBay(z))continue;
    const q=at(z);
    avenueLight(p,q.centre,z,q.a);
    for(const s of sides){
      const u=bike(q,s);
      if(Math.abs(u-outside(q,s))<4*q.scale)continue;
      const x=u+s*q.scale*3.013;
      if(s>0 && x>=-40 && z<24 && z>-64)continue;
      avenueLight(p,x,z,q.a+(s>0?Math.PI:0),true);
    }
  }
}

function signsAndJunctions(p:Plot,at:Survey,from:number,to:number){
  for(let v=from+13;v<to-3;v+=49){
    if(!clearOfJunction(v,3.5))continue;
    const q=at(v);
    for(const s of sides){
      bicycleMark(p,bike(q,s),q.z,q.a+(s>0?0:Math.PI),-.478);
      const [u,z]=offset(bike(q,s),q.z,q.a,0,s*.13);
      const f=facade(p,u,z,q.a+(s>0?0:Math.PI));
      for(const d of sides)f.beam('stripe',[0,-.477,-2.58],[d*.41,-.477,-1.811],.069,4,.005);
    }
  }
  for(const j of junctions){
    if(j.z<=from||j.z>to)continue;
    for(const s of sides){
      const z=j.z+s*(j.r-3.03),q=at(z);
      const roadWidth=q.bikeEast-q.bikeWest;
      const n=Math.floor((roadWidth+2)*.49);
      const island=q.centre;
      for(let i=-n;i<=n;i++){
        if(Math.abs(i)<2)continue;
        const u=island+i;
        p.box('stripe',u,-.594,z,.438,.007,3.782);
      }
      p.box('lip',island,-.564,z,2.787,.111,4.086);
      p.box('granite-pavers',island,-.516,z,2.588,.032,3.886);
      for(const d of sides){
        for(const x of [-.88,.88])crossingPost(p,x+island,z+d*1.578,-.5);
      }
      const base=at(j.z+s*(j.r+.825));
      p.box('lip',base.centre,-.526,base.z,2.737,.232,.481,base.a);
      trafficSignals(p,base.centre,base.z,base.a+(s>0?Math.PI:0),
        j.sign==='Longyao'?signs.longyao:j.sign==='Longlan'?signs.longlan:undefined);
      const stop=at(j.z+s*(j.r+1.74));
      const end=bike(stop,s)-s*1.67*stop.scale;
      const near=stop.centre+s*1.65*stop.scale;
      p.box('stripe',(end+near)/2,-.595,stop.z,Math.abs(end-near),.008,.369);
      const marking=at(j.z+s*(j.r+11.5));
      for(const d of sides){
        const x=(s>0?marking.east:marking.west)+d*1.827*marking.scale;
        arrow(p,x,marking.z,marking.a+(s>0?0:Math.PI));
      }
      const u=bike(q,s)+3.18*q.scale*s;
      p.pole('panel',u,z,-.682,2.67,.092);
      const f=facade(p,u,z,q.a+s*Math.PI/2);
      f.box('ink',0,2.267,0,.33,.672,.175);
      for(const d of sides)f.beam(d===-1?'ink':'wait',[0,2.271+d*.151,.079],[0,2.271+d*.147,.132],.236,8);
      const way=at(j.z+s*(j.r+3.971));
      roadSign(p,bike(way,s)+s*3.675*way.scale,way.z,way.a+(s>0?0:Math.PI));
    }
  }
  for(const v of [-69.69,-27.14,47.65,64,110,254.5,287.4,358.5,411]){
    if(v<=from||v>to)continue;
    const q=at(v);
    const wide=Math.min(4.85,outside(q,1)-q.bikeEast-2.36);
    for(const m of sides){
      crossingPost(p,q.bikeEast+q.scale*1.685,v+m*2.295,curbTop);
      const x=q.bikeEast+q.scale*(1.63+.5*wide);
      p.box('guidance',x,curbTop+.012,v+m*1.807,wide,.015,.342);
    }
    const r=at(v+3.883);
    if(clearOfJunction(r.z,1.83))utilityCover(p,r.bikeEast+2.022*r.scale,curbTop+.001,r.z,.249);
    if(v<250||v===358.5)continue;
    const seat=at(v-8.12);
    slattedSeat(p,seat.east+12,curbTop,seat.z,2.665,seat.a+Math.PI/2,true);
  }
}

function avenue(p:Plot,roads:ShanghaiRoad[],from:number,to:number) {
  const survey=surveyAvenue(roads),plants=new Plants(p);
  p.surface('bitumen','road',0x414346,0,.89,.003);
  p.surface('cycle','road',0x666668,0,.88,.004);
  p.surface('stripe','road',0xe4e3d8,0,.84,.025);
  p.paint('guidance',0xbba27a,0,.82);
  p.paint('yellow',0xe4b84d,.03,.79,.015);
  p.paint('go',0x32de93,.081,.351,1.69);
  p.paint('wait',0xfe3f25,.081,.35,1.41);
  p.paint('reflector',0xedf6fc,.09,.57,.54);
  p.paint('blue',0x164584,.09,.49,.131);
  lanes(p,survey,from,to);
  signsAndJunctions(p,survey,from,to);
  planting(p,plants,survey,from,to);
  if(from===avenueEnd)mediaBusStop(p,plants,survey);
  plants.flush();
}

// Keep the lane edges exact at chunk boundaries. Inventory order is tied
// to the district manifest and independent of how many trees are generated.
export const boulevardSites=([
  ['westBundRoadNorth',-22,avenueStart,-68],
  ['westBundRoad',-44,-68,113],
  ['westBundRoadDome',18,113,276],
  ['westBundRoadSouth',62,276,avenueEnd],
  ['westBundMediaAvenue',68,avenueEnd,mediaAvenueEnd],
] as const).map(([key,x,from,to])=>({
  key,ways:[],
  build:plot('Longteng Avenue '+from,[x,(from+to)*.5],(p,_,roads)=>avenue(p,roads,from,to)),
}));
