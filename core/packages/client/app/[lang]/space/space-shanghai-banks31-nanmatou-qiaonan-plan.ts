import type { LanePath } from './space-shanghai-banks31-nanmatou-dongsan-street-plan';
import type { Plan, Point } from './space-shanghai-block';

// 35 Dongsan Street, two separate rows in the same frame as Haibo.
// The older block to the west has its own lane along this property.
export const qiaonanTop = 18.637;
export const qiaonanFloor = 3.068;
export const qiaonanBlocks: {key:string;north:boolean;ring:Plan}[] = [
  {key:'nanmatouQiaonanNorth',north:true,ring:[
    [54.819,-76.395],[72.975,-76.42],[94.352,-73.347],[111.338,-67.31],
    [108.96,-55.94],[91.218,-60.258],[72.07,-62.417],[54.91,-63.23],
  ]},
  {key:'nanmatouQiaonanSouth',north:false,ring:[
    [61.384,-39.429],[76.884,-38.137],[93.161,-38.182],[108.373,-39.387],
    [107.01,-25.975],[93.182,-25.012],[77.864,-24.853],[61.872,-25.611],
  ]},
];

// The fronts have straight side returns and a bowed middle. Use the
// sill profile at the ground floor to keep the wall out of the bays.
export function qiaonanProjection(width: number): Plan {
  const half=width/2, r=width*.291;
  const arc: Plan=Array.from({length:7},(_,j)=>{
    const t=(j/6-.5)*1.848;
    return [Math.sin(t)*r/Math.sin(.924),1.048+r*(Math.cos(t)-Math.cos(.924))];
  });
  return [[-half,0],[-half,1.048],...arc,[half,1.048],[half,0]];
}
export function qiaonanBays(w: number) {
  const width=Math.min(4.791,w*.291);
  return {width,centres:[w*.264,-w*.264],points:qiaonanProjection(width)};
}
export function qiaonanWall(ring: Plan): Plan {
  return ring.flatMap((a,i): Plan=>{
    if (i<4||i>6) return [a];
    const b=ring[i+1], dx=a[0]-b[0],dz=a[1]-b[1],w=Math.hypot(dx,dz);
    const {points,centres}=qiaonanBays(w);
    const path=points.slice().reverse();
    return [a,...centres.flatMap(centre=>path.map(([x,d]): Point=>[
      (a[0]+b[0])/2+(dx*(x+centre)-dz*d)/w,
      (a[1]+b[1])/2+(dz*(x+centre)+dx*d)/w,
    ]))];
  });
}

// Viewed from the road the small lodge is left of the drive. The
// collapsible leaves sit inside the gate, clear of the central passage.
export const qiaonanGardenKey='nanmatouQiaonanGarden';
export const qiaonanLodge=[49.841,-22.286,52.241,-18.513,3.669] as const;
export const qiaonanAwning=[50.034,-37.162,52.482,-24.319,2.486] as const;
export const qiaonanGate={
  left:52.113, right:57.922, end:107.224,
  street:-18.113, pillar:.624, gateHeight:2.913, fenceHeight:2.173,
};

export const qiaonanDepth=.095;
function threshold([u,v]:Point,[x,z]:Point):Point { return [(u+x)/2,(v+z)/2]; }
const [northRow,southRow]=qiaonanBlocks;
const entrances=Array.from({length:3},(_,j)=>({
  front:threshold(northRow.ring[6-j],northRow.ring[7-j]),
  rear:threshold(southRow.ring[j],southRow.ring[j+1]),
}));
export const qiaonanDrains=entrances.map(({rear:[x,z]})=>({x,z:z-2.331}));
export const qiaonanPavers:LanePath[]=[
  {line:[[55.033,-17.237],[55.033,-41.16],[56.71,-45.235],[108.319,-45.235]],width:3.181,y:-.57},
  {line:[[56.214,-44.77],[56.214,-55.738],[59.267,-58.029],[78.408,-56.819],
    [91.805,-54.792],[102.739,-53.579],[108.319,-48.79],[108.319,-45.235]],width:2.202,y:-.559},
  ...entrances.flatMap(({front,rear},j):LanePath[]=>[
    {line:[front,[front[0],[-57.152,-55.316,-53.573][j]]],width:1.918,y:-.537},
    {line:[rear,[rear[0],-45.167]],width:2.191,y:-.543},
  ]),
];
