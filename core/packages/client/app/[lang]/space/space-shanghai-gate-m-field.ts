import type { Plan,Point } from './space-shanghai-block';
import { northBeds,northShops } from './space-shanghai-gate-m-north-plan';
import { lamps,trees,feet,centres,siloPoint } from './space-shanghai-gate-m-silo-plan';
import { quayAt,arcFoot,arcMid,arcHalf,archMid,riversideTrees,deckFixtures } from './space-shanghai-gate-m-river-plan';

// Sample the ground-floor glazing, including the inset shop entrances.
// The positions are the surveyed bottom of each visible run, not the
// overhanging canopy or the larger roof. No GLB needs to be resident.
const windows:Plan[]=[
  [[135.6,27.9],[156.9,36.1],[163.3,40.4],[173.2,49.4],[172.8,54.4],[159,82.8],[139.3,100.5],[135.6,111.1],[108.9,99.8],[132.9,45.4]],
  [[148.3,10],[147.6,13],[174,38.6],[178.2,6.4]],
  [[188,66.5],[199.9,79],[201.5,77.5],[209.7,87.1],[196.1,104.6],[175.5,88.1]],
  [[202.9,67.3],[210.4,49.4],[226,52.2],[226.9,56.4],[214.9,77.7],[208.3,75.1]],
  [[223.5,45],[232.3,20.6],[243.1,9.4],[252.1,13.2],[245.7,26.9],[241.9,25.6],[238.2,33.5],[242.8,35.2],[236.3,50.3]],
  [[201.3,19.4],[203.2,15.1],[226.9,25.4],[219.5,41.7],[194.4,31.6],[195.4,19.5]],
];
export function gateField(place:(top:boolean,x:number,z:number,r:number,shade:number,light:number)=>void) {
  const base=([x,z]:Point,r:number,dark:number,glow:number)=>place(false,x,z,r,dark,glow);
  for(const ring of [...windows,...northShops]){
    let [a,b]=ring[ring.length-1];
    for(const [x,z] of ring){
      const n=Math.ceil(Math.hypot(x-a,z-b)/1.338);
      for(let i=0;i<n;i++) {
        const t=i/n,u=a+(x-a)*t,v=b+(z-b)*t;
        place(false,u,v,4.27,.78,.126);
        place(false,u,v,2.06,.99,.03);
        if(i%4===1)place(false,u,v,8.27,.11,.379);
      }
      a=x;b=z;
    }
  }
  for(const p of [...northBeds,...trees.map(([x,z])=>siloPoint(x,z)),...riversideTrees.map(([a,d])=>quayAt(a,d))]){
    base(p,1.52,.87,.105);
    base(p,5.137,.38,.028);
  }
  for(const [x,z] of lamps)base(siloPoint(x,z),5.8,.43,.77);
  for(const [x,z] of feet)base(siloPoint(x,z),1.46,.91,.196);
  for(const x of centres)base(siloPoint(x,0),18.2,.547,.024);
  for(const lamp of deckFixtures) {
    base(lamp.at,.791,.951,.077);
    base(lamp.at,9.41,.241,.78);
    if(lamp.seat){
      base(lamp.seat,1.286,.947,.22);
      base(lamp.seat,3.237,.36,0);
    }
  }
  for(let j=0;j<=24;j++){
    const a=arcMid+arcHalf*(j/12-1);
    base(quayAt(a,arcFoot(a)),3.28,.396,.185);
  }
  for(let i=-7;i<=7;i++)base(quayAt(archMid+i,28.89),3.194,.794,.31);
  for(let i=-6;i<=6;i++) {
    base([164.3+i*.42,74.2-i*.89],4.81,.45,.279);
    base([121.9+i*.35,74.9-i*.91],4.81,.45,.279);
  }
}
