import { offsetPoint } from './space-shanghai-plan-path';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { grades, kerb as kerbFace, type StreetGrade } from './space-shanghai-huabin-street-grade';

// Survey frame parallel to Baise Road. The two towers at No. 88 share
// the irregular podium in OSM 1267862857. See references/huabin-survey.md.
export const bocuiOrigin:Point=[-5267.5,11922.3];
export const bocuiAngle=-17.1*Math.PI/180;
const c=Math.cos(bocuiAngle),s=Math.sin(bocuiAngle);
export function bocuiAt([u,v]:Point):Point {
  return [bocuiOrigin[0]+c*u-s*v,bocuiOrigin[1]+s*u+c*v];
}

export const bocuiBase=1267862857,bocuiGallery=1267862875;
export const bailongAxis=-.592;
export const bailongLevels=15;
export const bailongCores:Record<number,Point>={
  1267862867:[-5145.28,11840.79],1267862868:[-5147.9,11885.6],
};
const towerEave=bailongLevels*2.936+.72;
// Pale lift heads on the courtyard side. The rows follow the back edges
// of 1267862869 and 1267862872. Each stop locates the whole shaft and
// landing, not the centre of the passenger car.
export const liftWidth=3.84,liftDepth=2.36,liftHeight=19.84;
function liftRow([x,z]:Point,[u,v]:Point,...stops:[fraction:number,walk:number][]) {
  const angle=Math.atan2(z-v,x-u);
  return stops.map(([t,walk])=>({angle,walk,
    x:x+(u-x)*t-Math.sin(angle)*liftDepth/2,
    z:z+(v-z)*t+Math.cos(angle)*liftDepth/2,
  }));
}
export const bailongLifts=[
  ...liftRow([-5154.8,11922],[-5101.8,11907],[.067,6],[.306,6],[.573,6],[.817,7.5]),
  ...liftRow([-5101.8,11907],[-5096.6,11902.9],[.43,9.14]),
  ...liftRow([-5092.2,11897.6],[-5088.7,11890.8],[.51,6.51]),
  ...liftRow([-5087.4,11883.2],[-5088.9,11846.4],[.117,2.1],[.516,2.1],[.891,2.1]),
  ...liftRow([-5121.6,11828.7],[-5102.7,11822.8],[.177,2.1],[.824,2.1]),
  ...liftRow([-5095.9,11816.9],[-5092.2,11811.2],[.48,3.84]),
  ...liftRow([-5092.2,11798.5],[-5093.9,11777.5],[.195,2.74],[.81,3.02]),
];
export const bocuiWays={
  huabinBocui: [bocuiBase,bocuiGallery],
  huabinBocuiCourt:[1267862858,1267862859,1267862860,1267862861,1267862862,1267862863,1267862864,
    1267862865,1267862866,1267862871,1267862873,1267862874,1267862876],
  huabinBailong:[1267862869,1267862872],
  huabinBailongInner:[1267862867,1267862868,1267862870],
};
export const bocuiHeights:Record<number,number>={
  [bocuiBase]:10,[bocuiGallery]:18.8,
  ...Object.fromEntries(bocuiWays.huabinBocuiCourt.map(id=>[id,id===1267862871?5.3:18.84])),
  ...Object.fromEntries(bocuiWays.huabinBailong.map(id=>[id,21.43])),
  ...Object.fromEntries(Object.keys(bailongCores).map(id=>[id,towerEave])),
  1267862870:21.05,
};
export const bocuiTowers=[
  {x:-1.86,z:-35.84,width:47.14,depth:32.7},
  {x:1.7,z:28.93,width:53.1,depth:34.52},
];
const bocuiApron:Plan=[
  [-51.6,-66.3],[17.1,-64.5],[23.8,-60],[23.8,-11.6],[101.7,-11.6],
  [101.6,55],[-53,55.3],[-47.3,32],[-44.8,-20.6],[-58,-25.8],[-58.1,-52.6],
];
export const bocuiCourt={u:43.8,v:14.1,w:15.6,d:24.8};
export const bocuiTrees:Plan=[
  [-51,-50],[-49,-38],[-44,-29],[-37,-34],[-38,-12],[-36,2],[-36,21],[-37,30],
  [-40,42],[-33,48],[-22,52],[-12,52],[-2,52],[8,52],[18,52],[28,53],
  [32,43],[32,32],[56,37],[56,45],[68,52],[80,52],[92,52],[97,29],[97,14],[97,2],
];

// The courtyard turns north around the notch of the adjacent residential
// parcel. Its western and northern edges stop at the botanical garden.
const officeGround:Plan=[
  [17.1,-64.5],[19.1,-154],[150.4,-120.4],[150.4,-151.7],[245,-144],
  [253.7,-142.9],[238.5,-81.9],[204.6,-91.5],[194.4,-60.4],[184.8,-52],
  [163.6,-54],[150.9,-64.3],[118.6,-63.9],[101.9,-44.5],[101.7,-11.6],
  [23.8,-11.6],[23.8,-60],
];
export const officeTrees:Plan=[
  [21,-135],[31,-133],[44,-135],[53,-119],[32,-95],[41,-94],[48,-94],
  [66,-115],[81,-131],[100,-125],[101,-111],[104,-85],[82,-86],
  [25,-77],[55,-53],[56,-35],[28,-18],[41,-17],[53,-19],
  [99,-37],[99,-20],[115,-66],[126,-72],[144,-74],[154,-67],[167,-62],
  [201,-139],[217,-141],[229,-141],[246,-136],[158,-136],[147,-119],
  [120,-124],[134,-112],[173,-107],[183,-100],[199,-104],[198,-85],
];
const officeLanes:Plan[]=[
  [[60,-11.6],[60,-54],[71,-59],[72,-66],[72,-89],[62,-97],[58,-124]],
  [[20,-100],[58,-97],[95,-90],[129,-89],[162,-84]],
  [[130,-67],[129,-89],[131,-124]],
  [[160,-84],[165,-102],[186,-104],[201,-97],[211,-93],[214,-89]],
  [[24,-58],[60,-57],[97,-56],[113,-57]],
];
const bailongGround:Plan=[
  [101.6,55],[101.9,-44.5],[118.6,-63.9],[150.9,-64.3],[163.6,-54],
  [184.8,-52],[194.4,-60.4],[204.6,-91.5],[238.5,-81.9],[203.83,40.4],
  [201.16,49],[185.7,54.5],
];
export const bailongTrees:Plan=[
  [106,3],[105,14],[111,18],[118,27],[137,28],[158,27],[165,27],[145,4],[144,12],[161,17],
  [174,12],[180,-20],[193,-23],[200,-21],[213,-21],[178,4],
  [109,-43],[117,-48],[124,-57],[142,-62],[159,-47],[150,-61],[161,-52],
  [177,-49],[188,-50],[198,-60],[203,-79],[113,-32],[128,-28],[155,-28],
];
const bailongLanes:Plan[]=[
  [[222,-25],[204,-30],[183,-24],[159,-21],[143,-19],[118,-24],[109,-30]],
  [[145,-20],[150,-4],[151,10],[138,24],[107,23]],
  [[138,24],[166,22],[176.5,15],[180.8,6.8],[183.62,.38],[184.09,-5.3],[186.92,-18],[189,-24]],
  [[159,-21],[163,-34],[163,-47],[166,-52.4],[184,-52.8],[193,-58],[198.5,-72],[201,-85.8]],
];
export const bailongStreetTrees:Plan=[
  [110.6,57.42],[118.2,57.44],[125.4,57.46],[133.3,57.5],
  [141.2,57.53],[149.2,57.54],[157.2,57.58],[165.6,57.62],
];
const southCorner:Plan=[[220.84,-12.05],[210.27,29.67],[208.45,36.2],[206.2,43.1],[203.3,49.5],
  [199.75,54.55],[195.63,57.6],[191.4,59],[107.3,58.74]];
const southFront:Plan=[[216.12,-13.5],[204.4,27.69],[200.48,34.5],[194.93,39.89],[189.65,44.44],
  [183.78,47.9],[176.85,50.35],[167.89,51.25],[107.82,51.23]];
export const bailongKerb=southCorner.map(bocuiAt).reverse();
export const bailongKerbY=-.478;
const lastFront=bocuiAt(offsetPoint(southFront,southFront.length-1,.14));
export function bailongJoin(depth:number):Point {
  const [x,z]=bailongKerb[0],dx=lastFront[0]-x,dz=lastFront[1]-z;
  const t=depth/Math.hypot(dx,dz);
  return [x+t*dx,z+t*dz];
}
const toe=1.88,band=.395,reach=1.85;
export const bailongRamp:StreetGrade[]=[],bailongRampFaces:StreetGrade[]=[];
const flagY=-.523,lowY=-.6315;
const cornerEdge=[...southCorner].reverse();
// One frame per crossing. Its inner edge cuts the paving and its outer
// edge locates the zebra crossing in the adjacent road mesh.
function landing(index:number,fromEnd?:number) {
  const [u,v]=cornerEdge[index+1],dx=u-cornerEdge[index][0],dz=v-cornerEdge[index][1];
  const width=Math.hypot(dx,dz),along=dx/width,across=dz/width;
  const centre=fromEnd??width/2;
  const cut=Math.min(3.48,centre-.13,width-centre-.13);
  function point(x:number,d=0):Point {
    return [u+along*(x-centre)+across*d,v+across*(x-centre)-along*d];
  }
  const at=(x:number,d=0)=>bocuiAt(point(x,d));
  const rampLine=[-cut,-toe,toe,cut];
  for(let j=0;j<3;j++) {
    const a=rampLine[j],b=rampLine[j+1];
    const y0=j===0?bailongKerbY:lowY,y1=j===2?bailongKerbY:lowY;
    const inner0=j===0?flagY:lowY,inner1=j===2?flagY:lowY;
    bailongRamp.push(
      ...grades([at(a),y0],[at(b),y1],[at(b,band),inner1],[at(a,band),inner0]),
      ...grades([at(a,band),inner0],[at(b,band),inner1],[at(b,reach),flagY],[at(a,reach),flagY]),
    );
    kerbFace(bailongRampFaces,-.65,[at(a),y0],[at(b),y1]);
  }
  return {index,point,cut,edge:[at(-toe),at(toe)] as Plan};
}
const baiseLanding=landing(0,7.5),longwuLanding=landing(4);
export const bailongRampEdge=baiseLanding.edge,bailongLongwuEdge=longwuLanding.edge;
type CourtSurface={points:Plan;top:number;finish:string};
const surface=(points:Plan,top:number,finish:string):CourtSurface=>({points:points.map(bocuiAt),top,finish});
function court(ground:Plan,lanes:Plan[]):CourtSurface[] {
  return [surface(ground,.037,'park-grass'),...lanes.map((lane,k)=>{
    // The two added lift lobbies facing the stepped house narrow this
    // stretch of paving. Its centre stays between the two wall faces.
    const radius=lanes===bailongLanes && k===2?1.674:2.08;
    const edge=(d:number)=>lane.map((_,i)=>offsetPoint(lane,i,d));
    return surface([...edge(-radius),...edge(radius).reverse()],.065+k*.009,k===0?'warm-grey-asphalt':'fine-granite');
  })];
}

// The building rounds off several metres before the street kerb does.
// Match the two curves separately and keep the mouth of the drive open.
function arcade(wall:Plan,kerb:Plan) {
  const inside=wall.map((_,i)=>offsetPoint(wall,i,.14));
  const coping=kerb.map((_,i)=>offsetPoint(kerb,i,band));
  const edge=kerb.slice().reverse();
  if(kerb!==southCorner)return [surface([...inside,...edge],flagY+.65,'fine-granite'),
    surface([...coping,...edge],bailongKerbY+.65,'pale-pavers')];
  // Remove the full landing from both slabs. Keeping even one uncut
  // would lift the walker above the ramp where the street markings begin.
  const paving:Plan=[...inside],lips:CourtSurface[]=[];
  let head:Plan=[],tail:Plan=[];
  for(let i=0;i<edge.length;i++) {
    paving.push(edge[i]);
    head.push(edge[i]);
    tail.push(coping[edge.length-1-i]);
    const ramp=[baiseLanding,longwuLanding].find(r=>r.index===i);
    if(!ramp)continue;
    const {point,cut}=ramp;
    paving.push(point(-cut),point(-cut,reach),point(cut,reach),point(cut));
    lips.push(surface([...tail.reverse(),...head,point(-cut),point(-cut,band)],bailongKerbY+.65,'pale-pavers'));
    head=[point(cut)];
    tail=[point(cut,band)];
  }
  lips.push(surface([...tail.reverse(),...head],bailongKerbY+.65,'pale-pavers'));
  return [surface(paving,flagY+.65,'fine-granite'),...lips];
}
export const bocuiPaving:Record<string,CourtSurface[]>={
  huabinBocui:[surface(bocuiApron,.067,'pale-pavers')],
  huabinBocuiCourt:court(officeGround,officeLanes),
  huabinBailongInner:court(bailongGround,bailongLanes),
  huabinBailong:[
    ...arcade(southFront,southCorner),
    ...arcade([[231.64,-80.91],[225.24,-49.68],[220.19,-43.68],[212.68,-36.38],[202.25,-32.95],[167,-30.87]],
      [[238,-79.51],[230.12,-48.6],[227.81,-41.26],[223.35,-36.38],[218.53,-33.45],
        [208.05,-29.8],[202.25,-28.64],[167,-26.86]]),
    ...bailongLifts.map(({x,z,angle,walk})=>{
      const c=Math.cos(angle),s=Math.sin(angle);
      const path:Plan=[[-1.61,-.14],[1.966,-.14],[1.966,1.74],[1.724,1.74],
        [1.724,walk],[.16,walk],[.16,1.74],[-1.61,1.74]];
      const points=path.map(([u,v]):Point=>[x+u*c-(v+liftDepth/2)*s,z+u*s+(v+liftDepth/2)*c]);
      return {points,top:.093,finish:'fine-granite'};
    }),
  ],
};

function rect(x:number,z:number,w:number,d:number):Plan {
  const h=w/2,k=d/2;
  return [[x-h,z-k],[x+h,z-k],[x+h,z+k],[x-h,z+k],[x-h,z-k]];
}
export function bocuiExtras(sites:ReadonlySet<string>) {
  const extra:ShanghaiPolygon[]=[];
  function add(id:string,plan:Plan,height:number,minHeight=0) {
    extra.push({id:'huabinBocui/'+id,kind:'building',points:plan.map(bocuiAt),height,minHeight});
  }
  if (sites.has('huabinBocui')) {
    // The ground floor stays a single footprint. Above its roof the
    // line-of-sight index must leave open sky between the two towers.
    bocuiTowers.forEach(({x,z,width,depth},i)=>add('tower/'+i,rect(x,z,width,depth),65.2,10));
    const {u,v,w,d}=bocuiCourt;
    add('lightwell',rect(u,v,w,d),1.17);
    add('number',rect(24.2,49.2,6.12,.55),1.22);
    bocuiTowers.forEach(({x,z,width},i)=>{
      for (const sign of [-1,1]) add('post/'+i+'/'+sign,rect(x+width/2+2.64,z+sign*5.93,.3,.33),4.84);
    });
  }
  if(sites.has('huabinBailongInner')) {
    const c=Math.cos(bailongAxis),s=Math.sin(bailongAxis);
    for(const [id,[x,z]] of Object.entries(bailongCores))
      extra.push({id:'huabinBailongInner/core/'+id,kind:'building',minHeight:towerEave,
        height:towerEave+8.076,points:rect(0,0,8.35,8.35).map(([u,v])=>[x+u*c-v*s,z+u*s+v*c])});
  }
  if(sites.has('huabinBailong'))bailongLifts.forEach(({x,z,angle},i)=>{
    const c=Math.cos(angle),s=Math.sin(angle);
    extra.push({id:'huabinBailong/lift/'+i,kind:'building',height:liftHeight,
      points:rect(0,0,liftWidth,liftDepth).map(([u,v])=>[x+c*u-s*v,z+s*u+c*v])});
  });
  for (const [key,trees] of [['huabinBocui',bocuiTrees],['huabinBocuiCourt',officeTrees],['huabinBailong',bailongStreetTrees],
    ['huabinBailongInner',bailongTrees]] as const) {
    if(sites.has(key))trees.forEach(([x,z],i)=>extra.push({id:key+'/tree/'+i,kind:'building',
      points:rect(x,z,.34,.34).map(bocuiAt),height:3.4}));
  }
  return extra;
}
