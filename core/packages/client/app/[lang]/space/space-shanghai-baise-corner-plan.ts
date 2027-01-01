import { front, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';

// The four low roofs west of Longchuan Road share one courtyard. Keep
// original rings separate so that the baked wall and cap match exactly.
export const cornerKey='huabinLongchuanBaiseYard';
function wing(way:number,points:Plan,top:number) {
  return {id:'way/'+way,points,height:12,key:cornerKey,top};
}
export const cornerWings=[
  wing(1220514054,[[-6248,12170.1],[-6225.9,12165.3],[-6223.7,12175.5],[-6245.8,12180.3]],4.83),
  wing(1220514055,[[-6240.8,12183.6],[-6225.8,12180.6],[-6223.8,12190.4],[-6238.8,12193.4]],4.07),
  wing(1220514056,[[-6221.9,12179.9],[-6215.6,12178.5],[-6210.6,12187.2],[-6219.8,12189.2]],3.89),
  wing(1220514057,[[-6236.9,12197.1],[-6207.3,12190],[-6204.9,12199.8],[-6234.5,12206.9]],4.45),
];
export const cornerFence:Plan=[[-6249.7,12165.14],[-6243.7,12164.42],[-6224.14,12163.09],
  [-6218.34,12163.1],[-6215.81,12163.67],[-6213.69,12164.53],[-6212.9,12166.31],[-6197.42,12205.14]];
export const cornerRear:Plan=[[-6234.71,12212.34],[-6249.41,12208.03],[-6255.21,12183.7],[-6257.58,12165.98]];
export const cornerYard=[...cornerFence,...cornerRear];
export const cornerHedges=[[-6220.14,12168.31],[-6216,12169.39],[-6215.3,12175.04],[-6209.5,12182.5],
  [-6242.81,12189.3],[-6203.62,12196.13],[-6245.39,12203.56],[-6248.36,12194.59]] satisfies Plan;

export function cornerGround(keys:ReadonlySet<string>):ShanghaiPolygon[] {
  if(!keys.has(cornerKey))return [];
  const solid=(id:string,height:number,p:Plan):ShanghaiPolygon=>({id,height,kind:'building',points:[...p,p[0]]});
  const items=cornerWings.map(w=>solid(w.id,w.top,w.points));
  for(let i=1;i<cornerFence.length;i++){
    const a=cornerFence[i-1],b=cornerFence[i],r=length(a,b)/2,f=front(a,b);
    items.push(solid(cornerKey+'/fence/'+i,2.31,[planPoint(f,r,.09),planPoint(f,-r,.09),planPoint(f,-r,-.25),planPoint(f,r,-.25)]));
  }
  for(const [i,p] of cornerHedges.entries()){
    const ring=Array.from({length:6},(_,j):Point=>[p[0]+.15*Math.sin(j*Math.PI/3),p[1]+.15*Math.cos(j*Math.PI/3)]);
    items.push(solid(cornerKey+'/tree/'+i,2.9,ring));
  }
  return items;
}
