import * as THREE from 'three';
import { between, length, offsetPoint, ribbon, type Plan, type Point } from './space-shanghai-block';
import { fillet, pitch, plot, point, roof, signs, type Site } from './space-shanghai-qiantan-taikoo-kit';
import type { Vec3 } from './space-state';

// Chainage follows the two connected red tracks. The common cut is at the
// bearings, not halfway across either bridge. Keep these two normals fixed
// so loading the north and south separately cannot pull the edges apart.
const west=point(527,469),east=point(628,486);
const towardsWest=point(601,327),awayEast=point(665,472);
export const trackLevel=roof+.082;
function arc(path:Plan, controls:Plan, n:number) {
  const a=path[path.length-1], [b,c,d]=plot(controls);
  for(let i=1;i<=n;i++){
    const t=i/n;
    const u=between(a,b,t),v=between(b,c,t),w=between(c,d,t);
    path.push(between(between(u,v,t),between(v,w,t),t));
  }
}
export function course(wood:boolean) {
  const path:Plan=[wood?east:west];
  if(!wood){
    arc(path,[[518.5,485],[528,492],[541,497]],13);
    arc(path,[[556,503],[557,515],[545,535]],13);
    arc(path,[[534,553],[522,576],[524,605]],14);
    arc(path,[[525,623],[533,632],[552,632]],13);
    for(let i=1;i<=14;i++)path.push(point(552+96*i/14,632));
    arc(path,[[692,632],[707,575],[673,555]],27);
    arc(path,[[653,544],[639,541],[615,529]],13);
    arc(path,[[595,519],[602,496],[628,486]],16);
  } else {
    arc(path,[[665,472],[687,433],[683,397]],24);
    arc(path,[[680,359],[658,339],[616,320]],23);
    arc(path,[[607,316],[605,320],[601,327]],9);
    for(let i=1;i<=36;i++)path.push(between(towardsWest,west,i/36));
  }
  const d=[0];
  for(let i=1;i<path.length;i++)d.push(d[i-1]+length(path[i-1],path[i]));
  const total=d[d.length-1];
  const taper=(v:number)=>Math.max(0,Math.min(1,v));
  const ties=(i:number) => {
    if(i>0 && i<path.length-1)return offsetPoint(path,i,1);
    const left=wood?i!==0:i===0;
    return offsetPoint(left?[towardsWest,west]:[east,awayEast],left?1:0,1);
  };
  const normal=path.map((p,i)=>{const q=ties(i);return [q[0]-p[0],q[1]-p[1]] as Point;});
  const width=d.map(s=>wood?2.72:2.72-.76*taper((Math.min(s,total-s)-4)/16));
  const height=d.map(s=>trackLevel+(wood?0:(pitch[4]-roof)*taper(Math.min((s-35)/51,(total-s-32)/51))));
  const at=(i:number,v=0,h=0):Vec3=>[path[i][0]+v*normal[i][0],height[i]+h,path[i][1]+v*normal[i][1]];
  const section=(s:number,v=0,h=0):Vec3=>{
    let i=1;
    while(i<d.length-1 && d[i]<s)i++;
    const a=at(i-1,v,h),b=at(i,v,h),t=taper((s-d[i-1])/(d[i]-d[i-1]));
    return [a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])];
  };
  return {path,normal,total,d,width,height,at,section};
}

// A slim, continuous EPDM surface on a folded aluminium carrier. Do not
// convert the inclined sections into stairs or float the line markings.
export function skyLoop(k:Site) {
  const {g,m,wood}=k;
  const {d,width,height,path,total,at,section}=course(wood);
  type Offset = number | ((i:number)=>number);
  const line=(offset:Offset,h:number)=>d.map((_,i)=>at(i,typeof offset==='number'?offset:offset(i),h));
  const sheet=(a:Offset,b:Offset,y:number,z:number,m:THREE.Material)=>{
    ribbon(g,line(a,y),line(b,z),m);
  };
  const left=(i:number)=>-width[i],right=(i:number)=>width[i];
  sheet(left,right,0,0,m.rubber);
  sheet(right,left,-.374,-.374,m.pearl);
  for(const side of signs){
    const lip=(delta:number)=>(i:number)=>side*(width[i]+delta);
    if(side===1){
      sheet(lip(0),lip(.036),0,-.179,m.ink);
      sheet(lip(.036),lip(0),-.179,-.374,m.pearl);
    } else {
      sheet(lip(.036),lip(0),-.179,0,m.ink);
      sheet(lip(0),lip(.036),-.374,-.179,m.pearl);
    }
    const paint=(delta:number)=>(i:number)=>lip(-.263)(i)+delta;
    sheet(paint(-.041),paint(.041),.006,.006,m.white);
  }
  for(const stripe of wood?[-.815,.815]:[0])sheet(stripe-.037,stripe+.037,.007,.007,m.white);
  // Changes of direction and the shared crossover have no physical kerb.
  for(const side of signs){
    const glass=line(i=>side*(width[i]+.016),.08);
    const cap=line(i=>side*(width[i]+.016),1.238);
    const inboard=line(i=>side*(width[i]-.023),1.26);
    const edge=line(i=>side*(width[i]+.059),1.26);
    const light=line(i=>side*(width[i]-.077),.07);
    const lightTop=line(i=>side*(width[i]-.077),.126);
    const curb=line(i=>side*(width[i]-.095),.041);
    const curb0=line(i=>side*(width[i]-.095),-.088);
    for(let i=1;i<d.length;i++){
      const s=(d[i-1]+d[i])*.5;
      const keep=wood ? s<42 || s>116 : side===1
        ? !(s>3.68 && s<36 || s>total-33 && s<total-15)
        : !(s>12 && s<36 || s>total-33 && s<total-15 || s>99 && s<116 || s>130 && s<142);
      if(!keep)continue;
      const pair=(a:Vec3[],b:Vec3[],mat:THREE.Material,sign=side)=>{
        const p=a.slice(i-1,i+1),q=b.slice(i-1,i+1);
        ribbon(g,sign>0?p:q,sign>0?q:p,mat);
      };
      pair(glass,cap,m.glass);
      pair(inboard,edge,m.dark);pair(edge,cap,m.dark);pair(cap,inboard,m.dark);
      pair(light,lightTop,m.night);pair(curb0,curb,m.grey);
      if(i%2===0)g.beam(at(i,side*width[i],-.05),cap[i],.057,m.dark);
    }
  }
  for(let d0=wood?13:44;d0<total-5;d0+=20){
    const lanes=wood?[-1.63,0,1.63]:[-.83,.83];
    for(const v of lanes){
      const arrow=(a:number,b:number,c:number,e:number)=>{
        const p=[section(d0+a,v+b-.081,.012),section(d0+c,v+e-.081,.012)];
        const q=[section(d0+a,v+b+.081,.012),section(d0+c,v+e+.081,.012)];
        ribbon(g,p,q,m.white);
      };
      arrow(-.83,0,.41,0);arrow(.13,-.36,.69,0);arrow(.13,.36,.69,0);
    }
  }
  if(wood)return;
  // A small crossover lets runners return to the same loop. The northern
  // viaduct carries the third lane. South of this crossing only two climb.
  k.plate(fillet(plot([[538,496],[562,499],[579,498],[616,489],[607,511],[611,526],[582,520],[551,528],[550,509]]),3,5),
    trackLevel+.003,.105,m.rubber);
  const bar=(a:number,b:number,h:number)=>{
    const [p,q]=plot([[a,506],[b,506]]);
    k.stroke([p,q],trackLevel+h,.015,.083,m.white);
  };
  for(let i=0;i<6;i++)bar(557+i*7.6,561+i*7.6,.011);
  // Sloping portions stand off the bookshop terrace. Short structural shoes
  // below the curved carrier are independent of the two glass skylights.
  for(let i=0;i<path.length;i+=3){
    if(height[i]<roof+.68||height[i]>pitch[4]-.27)continue;
    const high=height[i]-.31;
    k.pillar(path[i],roof-.13,high-roof+.13,.218,m.grey);
    g.beam(at(i,-1.74,-.447),at(i,1.74,-.447),.257,m.grey);
  }
  // Skirts only on the raised portion, returning into the planted deck.
  const fascia=(side:number,mat:THREE.Material,h:number,dz:number)=>{
    const i=d.findIndex(s=>s>75),j=d.findIndex(s=>s>total-75);
    const a=d.map((_,i)=>at(i,side*(width[i]+.045),h));
    const b=d.map((_,i)=>at(i,side*(width[i]+.045),h-dz));
    ribbon(g,a.slice(i,j),b.slice(i,j),mat);
  };
  fascia(1,m.bronze,-.19,.615);
  fascia(1,m.night,-.812,.077);
}
