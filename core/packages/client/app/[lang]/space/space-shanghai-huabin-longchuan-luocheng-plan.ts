import { length, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import type { StreetCorners } from './space-shanghai-huabin-longchuan-corners';
import { luochengWestKey, luochengWestRoad } from './space-shanghai-huabin-longchuan-luocheng-road';
import type { LongchuanSection } from './space-shanghai-huabin-longchuan-plan';

// Station increases towards Jialing Road. The positive offsets face south.
// Bisect the changes in bearing for a common edge on adjoining panels.
const axis=luochengWestRoad.points;
const stations=[0];
const normals:Plan=axis.slice(1).map((b,i)=>{
  const a=axis[i],d=length(a,b);
  stations.push(stations[i]+d);
  return [(b[1]-a[1])/d,(a[0]-b[0])/d];
});
const rim=axis.map((_,i):Point=>{
  const a=normals[Math.max(0,i-1)],b=normals[Math.min(normals.length-1,i)];
  const k=1/(1+a[0]*b[0]+a[1]*b[1]);
  return [(a[0]+b[0])*k,(a[1]+b[1])*k];
});
export function luochengPoint(u:number,v:number):Point{
  let i=1;
  while(i<stations.length-1&&stations[i]<u)i++;
  const t=(u-stations[i-1])/(stations[i]-stations[i-1]);
  const coord=(j:number,d:number)=>axis[j][d]+rim[j][d]*v;
  const q=(d:number)=>(1-t)*coord(i-1,d)+t*coord(i,d);
  return [q(0),q(1)];
}
export const luochengEnd=stations.at(-1)!;
export const luochengCrossing=20.93;
export const luochengLanding=11329.7;

// Access gaps are estimates based on the public frontages, not additional
// through streets. Keep the road and the pavement flush at each crossing.
const cuts:[number,number,number][]=[
  [0,luochengCrossing,2.06],[1,89.53,2.394],[-1,114.22,3.43],[1,155.45,2.128],
  [1,235.21,3.2],[-1,337.5,3.33],[0,452.5,3.66],[-1,530,2.85],[1,570,3.21],
  [0,luochengEnd,5.83],
];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const lateral=(u:number)=>4.75-1.26*clamp((u-562)/50);
const rise=(u:number,d:number)=>Math.min(...cuts.map(([dir,c,r])=>
  dir&&dir!==d?1:clamp((Math.abs(c-u)-r)/2.306)));
const tile=(u:number,d:number)=>{
  const curb=luochengPoint(u,d*lateral(u));
  const edge=luochengPoint(u,d*(lateral(u)+(d===1?2.131:2.015)));
  return {curb,edge,y:-.64+.12*rise(u,d)};
};
const knots=new Set([...stations.slice(1),562,612,...cuts.flatMap(([,c,r])=>
  [c-r-2.306,c-r,c+r,c+r+2.306])]);
const rows=[...knots].filter(u=>u<=luochengEnd).sort((a,b)=>a-b)
  .map(u=>({u,north:tile(u,-1),south:tile(u,1)}));
export const luochengPanels=rows.slice(1).map((b,i)=>({a:rows[i],b}));

export function luochengMouth(turns:StreetCorners,sections:LongchuanSection[]):StreetCorners{
  const landing=sections.at(-1)!.left;
  const {north,south}=rows[0],{edge,curb}=turns.corners[1];
  const corner=(curb:Plan,edge:Plan)=>({curb,edge,y:landing.y,points:[...curb,...edge.slice().reverse()]});
  const nw=corner([curb.at(-1)!,[-6322.76,11312.17],[-6328.45,11316.63],north.curb],
    [edge.at(-1)!,[-6324.18,11309.63],[-6329.73,11314.48],north.edge]);
  const sw=corner([landing.curb,[-6326.52,11328.82],[-6327.73,11328.18],[-6329.41,11328.08],south.curb],
    [landing.edge,[-6329.73,11330.09],[-6330.43,11330.57],south.edge]);
  const [head,apron,old]=turns.base;
  const throat=[...nw.curb.slice().reverse(),...old.slice(-2),...sections.map(a=>a.left.curb),...sw.curb.slice(1)];
  return {base:[head,apron,throat],corners:[turns.corners[0],nw,sw],crossings:[]};
}

function planting() {
  const trees=[];
  const barriers:ShanghaiPolygon[]=[];
  for(const d of [-1,1])for(let u=d<0?30.32:33.9;u<619;u+=d<0?9.88:10.12){
    if(rise(u-1,d)<.999||rise(u+1,d)<.999)continue;
    const p=luochengPoint(u,d*(lateral(u)+.568)),[x,z]=p;
    const turn=.748*u*d,h=8.677+.891*Math.cos(turn),r=2.887+.326*Math.sin(turn);
    barriers.push({id:luochengWestKey+'/tree/'+trees.length,kind:'building',height:h*.538,
      points:[[x-.163,z-.163],[x+.163,z-.163],[x+.163,z+.163],[x-.163,z+.163],[x-.163,z-.163]]});
    trees.push({p,u,d,y:-.52,h,r,turn,evergreen:false});
  }
  return {trees,barriers};
}
export const luochengPlanting=planting();

function railGroup(d:number){
  const key='huabinLongchuanLuocheng'+(d<0?'North':'South')+'Rails';
  const barriers:ShanghaiPolygon[]=[];
  const rails:{a:Point;b:Point}[]=[];
  const offset=(u:number,t:number)=>luochengPoint(u,d*(lateral(u)+t));
  for(const {a:{u:a},b:{u:b}}of luochengPanels) {
    if(a<luochengCrossing||b-a<.55||rise(a,d)<.999||rise(b,d)<.999)continue;
    barriers.push({id:key+'/'+rails.length,kind:'building',height:1.01,
      points:[offset(a,.168),offset(b,.168),offset(b,.281),offset(a,.281),offset(a,.168)]});
    rails.push({a:offset(a,.224),b:offset(b,.224)});
  }
  return {key,rails,barriers};
}
export const luochengBalustrades=[railGroup(-1),railGroup(1)];

