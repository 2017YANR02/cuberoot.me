import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { bendUpper } from './space-shanghai-huabin-longchuan-foot-plan';
import { hallPoint } from './space-shanghai-huabin-longchuan-north-hall-plan';

export const upperKey='huabinLongchuanUpperRoofs';
export const upperOrigin:Point=[-6454.851,11395.448];
export function longchuanBay(w:number,back=-.086):Plan{
  const x=w/2-.39;
  return [[-w/2,back],[-w/2,.567],[-x-.269,.862],[-x,.97],
    [x,.97],[x+.269,.862],[w/2,.567],[w/2,back]];
}

export function roofRow(east:Point,length:number,width:number,yaw:number,pitch:number,recesses:number[],groups=4){
  const angle=-yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle),r=width/2;
  const world=([x,z]:Point):Point=>[east[0]+x*c-z*s,east[1]+x*s+z*c];
  const depth=3.844,half=1.184;
  const shell:Plan=[[-length,-r]];
  for(const x of recesses)shell.push([x-half,-r],[x-half,-r+depth],[x+half,-r+depth],[x+half,-r]);
  shell.push([0,-r],[0,r],[-length,r]);
  // The paired glazed balconies project from the main wall. Keep the
  // chamfers on the ground ring as well as the top and side of the bay.
  const step=length/groups,projection=3.526,balconies:number[]=[];
  for(let i=0;i<groups;i++){
    const centre=-(i+.5)*step;
    balconies.push(centre+step*.154,centre-step*.154);
  }
  const ring=shell.slice(0,-1);
  const outline=longchuanBay(projection,0).reverse();
  for(const x of balconies){
    for(const [u,v]of outline)ring.push([x+u,r+v]);
  }
  ring.push([-length,r]);
  const rear=recesses.concat([0]).map((x,i)=>({
    start:i?recesses[i-1]+half:-length,end:i<recesses.length?x-half:0,
  }));
  return {east,length,width,angle,pitch,eave:.273+6*pitch,half,depth,projection,balconies,
    shell:shell.map(world),points:ring.map(world),recesses,rear,r,step,groups};
}
export const upperRows=[
  roofRow([-6459.83,11396.935],59.444,10.907,23.2922,3.077,[-44.257,-30.109,-15.047]),
  roofRow([-6399.88,11371.79],57.938,10.633,22.5696,3.025,[]),
];
export type UpperRow=typeof upperRows[number];
export function upperLots(key=upperKey,rows=upperRows):ShanghaiPolygon[]{
  return rows.map(({points,eave},i)=>({
    id:key+'/row'+i,kind:'building',height:eave+2.147,points:[...points,points[0]],
  }));
}

export function upperGround(roofCourt:{points:Plan;paths:Plan[]},northEnd:Point){
  const point=(u:number,v:number)=>hallPoint([u,v]),join=roofCourt.paths[0];
  const onCourt=(i:number,t:number):Point=>{
    const [x,z]=join[i],[a,b]=join[i+1];
    return [x+(a-x)*t,z+(b-z)*t];
  };
  const a=point(-14.411,-70.092),b=point(-17.683,-70.092);
  const paths:Plan[]=[
    [onCourt(10,.616),point(48.117,-52.929),point(48.356,-66.048),point(46.228,-70.224),
      a,b,point(-77.088,-69.741),point(-77.115,-71.725),point(48.193,-72.277),
      point(51.611,-67.137),point(51.378,-53.328),onCourt(10,.859)],
    [a,b,onCourt(9,.259),onCourt(9,.301)],
  ];
  const trees:Plan=[
    [-75.486,-52.369],[-61.241,-50.479],[-47.367,-51.862],[-37.178,-50.877],
    [-26.61,-52.472],[-11.431,-52.022],[-1.916,-51.778],[9.392,-51.141],
    [19.716,-51.804],[30.697,-51.329],[41.726,-51.583],
  ];
  const across:Point=[bendUpper[0]+.177*(northEnd[0]-bendUpper[0]),bendUpper[1]+.177*(northEnd[1]-bendUpper[1])];
  const points=[roofCourt.points[4],roofCourt.points[3],bendUpper,across,point(55.785,-78.231),
    point(-82.387,-78.592),point(-82.316,-49.087)];
  return {key:upperKey,points,paths,trees:trees.map(hallPoint)};
}
