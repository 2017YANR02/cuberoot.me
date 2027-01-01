import { between, corners, length, type Plan } from './space-shanghai-block';
import { streetPlane as plane } from './space-shanghai-huabin-street-flat';
import { bankRail } from './space-shanghai-huabin-street-shore-north';
import { tianYardFlat, tianYardLip, tianYardSlopes, tianYardTrees } from './space-shanghai-huabin-street-tian-yard-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import { zhangArcs } from './space-shanghai-huabin-street-zhang-arc-plan';
import {
  zhangParkEdges, zhangParkKey, zhangParkLand, zhangParkLow, zhangParkOrigin, zhangParkPoint,
  zhangParkRetaining, zhangParkSquare, zhangParkTrees, zhangParkWall, zhangParkWays, zhangParkY,
} from './space-shanghai-huabin-street-zhang-park-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { offsetPoint } from './space-shanghai-plan-path';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

const at=zhangParkPoint;
const map=(points:Plan)=>points.map(([u,v])=>at(u,v));
const y=zhangParkY;
function surface(p:Plot,k:string,outline:Plan,...holes:Plan[]) {
  plane(p,k,y,outline,...holes);
}

function grounds(p:Plot,{plants,tree}:ReturnType<typeof streetTrees>) {
  // Set the pale margins into the sod, with no hidden overlapping slab.
  const rims=zhangArcs.map(({ring})=>{
    const core=corners(ring);
    const path=[core[core.length-1],...core,core[0]];
    const rim=core.map((_,i)=>offsetPoint(path,i+1,-1.114));
    plane(p,'plaza',zhangParkLand,rim,core);
    return rim;
  });
  plane(p,'lawns',zhangParkLand,tianYardFlat,...rims);
  for(const face of tianYardSlopes)p.tri('field',...face);
  for(const {point:[x,z],r} of tianYardTrees){
    tree([x,zhangParkLand-.035,z],2.32*r+.741,r,r>2.5?7:5,'bank');
    for(let i=0;i<5;i++){
      const t=1.25664*i+p.random()*.361,d=.354+r*.152;
      plants.tuft(i?leaf.privet:leaf.silver,x+d*Math.cos(t),zhangParkLand-.019,z+d*Math.sin(t),
        .796+.683*p.random(),.459+.462*p.random());
    }
  }
  let station=0,next=.532;
  for(let i=1;i<tianYardLip.length-2;i++){
    const a=tianYardLip[i-1],b=tianYardLip[i],w=length(a,b);
    while(next<station+w){
      const [x,z]=between(a,b,(next-station)/w);
      plants.tuft(next%13<2?leaf.silver:leaf.privet,x,zhangParkLand-.007,z,
        1.347+.266*p.random(),.588+.258*p.random(),3,.236);
      next+=.638+.159*p.random();
    }
    station+=w;
  }
}
function bend(u:number,v:number,r:number,start:number,span:number,steps:number):Plan {
  return Array.from({length:steps+1},(_,i)=>{
    const t=start+span*i/steps;
    return at(u+r*Math.cos(t),v+r*Math.sin(t));
  });
}
function circle(u:number,v:number,r:number) {
  return bend(u,v,r,0,Math.PI*2,36).slice(1);
}
// Two unequal circular ends joined by their common external tangents.
function island(d:number){
  const tilt=Math.atan2(-5.463,43),angle=Math.acos(5.74/Math.hypot(5.463,43));
  return [...bend(38.38,-4.742,5.071-d,tilt-angle,2*angle,21),
    ...bend(-4.62,.721,10.811-d,tilt+angle,Math.PI*2-2*angle,34)];
}

export const huabinZhangjiatangPark:ShanghaiSite={
  key:zhangParkKey,ways:zhangParkWays,
  build(_lots,material,font) {
    const p=new Plot(material,font,...zhangParkOrigin,'Zhangjiatang canal garden');
    p.surface('plaza','pavers',0xb6b3a6,.036,.835,.016);
    p.surface('field','turf',0x7a894f,.013,.941,.013);
    p.surface('lawns','turf',0x677e49,.013,.951,.012);
    p.surface('court','pavers',0x878784,.039,.866,.017);
    p.surface('sandstone','pavers',0xc7aa7a,.017,.903,.016);
    p.surface('rose','pavers',0xc69485,.017,.877,.018);
    p.surface('white','concrete',0xd5cbb8,.056,.823,.027);
    p.surface('wall','concrete',0x847f76,.026,.892,.017);
    const lawns=[
      map([[-60.28,-117.91],[-14.72,-112.68],[-14.834,-69.66],[-60.71,-72.594]]),
      map([[-60.42,-60.134],[-15.095,-57.209],[-16.8,-22.71],[-60.59,-26.214]]),
      map([[-2.65,-60.87],[85.25,-62.89],[84.99,-28.9],[-3.221,-24.618]]),
    ];
    surface(p,'plaza',zhangParkSquare,...lawns);
    for(const ring of lawns)surface(p,'field',ring);
    for(const face of zhangParkEdges)p.tri('lawns',...face);
    const border=island(0),core=island(.936);
    const circleEast=(w:number)=>circle(-25.091,10.611,w);
    const circleWest=(w:number)=>circle(-49.65,11.28,w);
    const cast=circleEast(8.294),edge=circleWest(9.814);
    const arc=[...bend(39.32,18.31,16.91,2.814,1.945,18),
      ...bend(39.32,18.31,14.463,4.759,-1.945,18)];
    const inset=map([[28.19,23.93],[46.08,11.22],[47.976,14.37],[30.7,27.028]]);
    surface(p,'court',zhangParkLow,border,cast,edge,arc,inset);
    surface(p,'white',border,core);
    surface(p,'lawns',core);
    surface(p,'white',cast,circleEast(8.104));
    surface(p,'sandstone',circleEast(8.104));
    surface(p,'lawns',edge,circleWest(5.781));
    surface(p,'field',circleWest(5.781));
    for(const outline of [arc,inset])surface(p,'rose',outline);
    for(const face of zhangParkRetaining)p.tri('wall',...face);
    bankRail(p,zhangParkWall,true);
    const garden=streetTrees(p),{tree,plants}=garden;
    for(const {point:[x,z],r} of zhangParkTrees)
      tree([x,y-.048,z],r*2.496,r,7,'bank');
    // Keep the rectangular fields open. The shorter plantings along
    // the stone embankment stop before the two circular paving inlays.
    for(let i=1;i<zhangParkWall.length-1;i++){
      const a=zhangParkWall[i-1][1][0],b=zhangParkWall[i][1][0];
      const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.96);
      for(let j=0;j<count;j++){
        const [x,z]=between(a,b,(j+.5)/count);
        plants.tuft(j%5?leaf.privet:leaf.silver,x-.328,y-.009,z-1.69,1.583,.617+.602*p.random());
      }
    }
    grounds(p,garden);
    plants.flush();
    return p.finish();
  },
};
