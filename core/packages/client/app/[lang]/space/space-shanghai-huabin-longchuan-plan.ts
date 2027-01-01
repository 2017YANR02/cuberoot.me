import { between, front, length, planPoint, type Plan, type Point } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { luochengApron,westCourt } from './space-shanghai-huabin-botany-court-plan';
import { annexKey, annexPaving } from './space-shanghai-huabin-longchuan-annex-plan';
import { frontage } from './space-shanghai-huabin-longchuan-apron';
import { hospitalPaving } from './space-shanghai-huabin-longchuan-campus-plan';
import { busGrade, depotEdge, depotKey, depotPaving, depotWorld, officeGrade } from './space-shanghai-huabin-longchuan-depot-plan';
import { fieldKey, fieldPaving } from './space-shanghai-huabin-longchuan-field-plan';
import { fitnessKey, fitnessPaving } from './space-shanghai-huabin-longchuan-fitness-plan';
import { greyCourtKey, greyCourtPaving } from './space-shanghai-huabin-longchuan-grey-court-plan';
import { greyKey, greyPaving, greyWalk, shopGrade } from './space-shanghai-huabin-longchuan-grey-plan';
import { housingCourts, housingGrade, housingKey, housingPaving } from './space-shanghai-huabin-longchuan-housing-plan';
import {
  luochengBalustrades, luochengLanding, luochengMouth, luochengPanels, luochengPlanting,
} from './space-shanghai-huabin-longchuan-luocheng-plan';
import { arcadeKey, arcadePave } from './space-shanghai-huabin-longchuan-luocheng-arcade-plan';
import { nwKey, nwOpenCorner, nwPave } from './space-shanghai-huabin-longchuan-luocheng-corner-plan';
import { porticoPave, porticoReturn } from './space-shanghai-huabin-longchuan-luocheng-portico-plan';
import { luochengWestKey } from './space-shanghai-huabin-longchuan-luocheng-road';
import { northWalks } from './space-shanghai-huabin-longchuan-north-plan';
import { baiseCorners, baiseNorth, baiseSouth, luochengCorners, type StreetCorners } from './space-shanghai-huabin-longchuan-corners';
import { passage, passageKey, passageMouth, passageRise } from './space-shanghai-huabin-longchuan-passage-plan';
import { longchuanRoads } from './space-shanghai-huabin-longchuan-roads';
import {
  cornerGarden, longchuanCornerBlock, longchuanHospital, longchuanYards, walkGrade, yardGrade,
} from './space-shanghai-huabin-longchuan-shells-plan';
import {
  bridgeBanks, bridgeWorld, longchuanSection, longchuanSpanKey, longchuanSpanOrigin,
  paveLongchuanWalks, spanBarriers, type Bank,
} from './space-shanghai-huabin-longchuan-span-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// The two carriageways turn independently. Intersect them with common
// transverse sections, preserving all plan bends from the source ways.
const line=(ids:number[])=>longchuanRoads.filter(r=>ids.includes(r.id!))
  .flatMap(r=>r.points).sort((a,b)=>a[1]-b[1]);
const west=line([1210496347,232038584,232038587,1202851735,1202851733]);
// The eastern return below Baise already exists as way 1270822642.
// Only the nearby part is needed to locate its outer edge here.
const east:Plan=[...line([232038585,232038583,232038588]),
  [-6198.6,12151],[-6194.9,12161.1],[-6194.2,12162.9],[-6168.8,12224.7],[-6116.6,12348.1]];
function axis(path:Plan,z:number) {
  let j=1;
  while(j<path.length-1&&path[j][1]<=z)j++;
  const [x,a]=path[j-1],[u,b]=path[j],dx=(u-x)/(b-a);
  return {x:x+(z-a)*dx,scale:Math.hypot(1,dx)};
}
export const longchuanCrossings=[11335.1,11430.4,11615.42,11773.51];
const gate=longchuanSpanOrigin[1],q=longchuanSection;
const approach=gate-q.end,departure=gate+q.end;
const apronEnd=luochengApron[luochengApron.length-1][1];
const parkFront=luochengApron[0][1];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
export const longchuanRoadY=-.64;
const frontageRise=westCourt.grade-.65-longchuanRoadY;
function carriageway(dir:Bank,z:number) {
  const start=dir===1?12147:12147.9;
  const path=dir===1?east:west,{x,scale}=axis(path,z);
  const width=dir===1&&z>=start?4.5:3.2;
  const join=z===approach||z===departure;
  const point=(d:number):Point=>join?bridgeWorld(dir*d,z===approach?-q.end:q.end):
    [x+dir*(d-3.5)*scale,z];
  const frontage=dir===1&&z<=apronEnd;
  // Preserve each ramp even when a bend in one carriageway adds an
  // intermediate section just a few centimetres from the crossing.
  const ramp=Math.min(clamp((Math.abs(z-gate)-q.end-1.35)/4.86),
    dir===-1?passageRise(z):1,
    clamp(Math.max(baiseNorth-z,z-baiseSouth)/4.1),
    ...longchuanCrossings.map(v=>clamp((Math.abs(z-v)-2)/2.32)));
  const rise=dir===1?.12-(.12-frontageRise)*clamp((apronEnd+4-z)/4):.12;
  const apron=frontage?axis(luochengApron,Math.max(z,parkFront)).x:0;
  const curb=point(q.curb+(width-3.2)*.68);
  const edge:Point=frontage?[apron,z]:point(q.rim+(width-3.2)*.47);
  const y=longchuanRoadY+rise*ramp;
  return {
    axis:point(3.5),lane:point(3.5+width),divider:point(q.fence+width-3.2),
    curb,edge,y,
  };
}
function section(z:number) {
  const left=carriageway(-1,z),right=carriageway(1,z);
  const centre=between(left.axis,right.axis,.5);
  return {z,left,right,centre};
}
export type LongchuanSection=ReturnType<typeof section>;
export const bank=(s:LongchuanSection,dir:Bank)=>dir===1?s.right:s.left;

// Breaks at the side streets, entrances and crossings let people walk
// across the carriageway and reach the cycle lanes on either side.
const breaks:[number,number][]=[
  [11311,11344.8],[11383,11391],[11423.5,11438.9],[11473.2,11480.6],
  [approach-1.35,departure+1.35],[11606.1,11632.4],[11725,11742.6],[11763,11798.2],
  [11803.1,11820.4],[12012.6,12081.4],
  [12121,12171.8],[12238,12297.9],[12305.7,12314],
];
// The path into the park starts at the west end of way 152592175.
const gateNorth=11808.46,gateSouth=11816.34;
const parkStart=11560.3,parkEnd=12120.7,centralStart=11636.1;
const westBusEntry=12222.4;
const eastBusEntry=12211.6,eastBusEnd=12231.6;
// At the two opposing bus bays the gap starts and ends independently.
function divided(dir:Bank,z:number){
  if(breaks.some(([a,b])=>z>=a&&z<=b))return false;
  return dir===1?z<eastBusEntry||z>eastBusEnd:z<westBusEntry||z>12238;
}
const knots=[
  ...west,...east,...luochengApron,
].map(p=>p[1]).concat(
  [11325,11329.7,apronEnd+4,approach-6.21,departure+6.21,baiseNorth-4.1,baiseNorth,baiseSouth,baiseSouth+4.1],
  [parkStart,parkEnd,gateNorth,gateSouth,centralStart,11768.9,11781.5,12020.6,12076.9,
    westBusEntry,eastBusEntry,eastBusEnd],
  breaks.flat(),passageMouth,longchuanCrossings.flatMap(z=>[z-4.32,z-2,z+2,z+4.32]),
);

type StreetRail={path:Plan,style:'cycle'|'median'|'park'|'silver'|'leaf',openEnd:boolean};
type Deck=Pick<LongchuanSection['right'],'curb'|'edge'|'y'>;
type StreetTree={p:Point,y:number,h:number,r:number,turn:number,evergreen:boolean};
// Follow the actual curb on both sides, rather than using the centre of
// the broad canopy proxies in skyline-261218. Keep the bridge, crossings,
// park gates and bus shelters open.
function vergeTrees(rows:LongchuanSection[]){
  const trees:StreetTree[]=[];
  const first=rows[0].z,last=rows[rows.length-1].z;
  function add(p:Point,y:number,h:number,r:number,evergreen:boolean){
    const turn=.33*p[0]+.17*p[1];
    trees.push({p,y,h:h+.649*Math.cos(turn),r:r+.27*Math.sin(turn),turn,evergreen});
  }
  for(const dir of bridgeBanks){
    const east=dir===1;
    for(let z=east?11344.92:11327.1;z<12308;z+=east?9.81:10.06){
      if(z<first||z<luochengLanding||z>=last||Math.abs(z-gate)<q.end+5.4||Math.abs(z-12147.43)<25.7||
        longchuanCrossings.some(c=>Math.abs(c-z)<5.32))continue;
      if(east&&(z>11800&&z<11823||z>12020&&z<12042))continue;
      if(east&&z>eastBusEntry&&z<eastBusEnd)continue;
      if(!east&&(z>12055&&z<12082||z>11611&&z<11632||z>11773&&z<11797||passageRise(z)<1))continue;
      if(z>(east?12238:westBusEntry)&&z<12298)continue;
      const s=carriageway(dir,z),w=length(s.curb,s.edge);
      if(w<2.115)continue;
      const evergreen=east&&z<approach;
      add(between(s.curb,s.edge,.607/w),s.y,z<approach?9.716:8.089,evergreen?3.01:2.652,evergreen);
    }
  }
  if(first===11319.3){
    for(let i=0;i<4;i++)add([-6310.4+9.54*i,11306.37-3.92*i],-.74,8.27,2.69,false);
  }
  if(first===11933){
    for(let i=0;i<9;i++){
      const x=-6179.61+9.46*i-(i===6?2.7:0);
      add([x,12135.36-(x+6181.42)*.1183-1.069],i?-.493:-.57,9.06,2.384,true);
    }
  }
  return trees;
}
function parkEntrance():[Deck,Deck] {
  // The existing path is two metres wide. Flare it out to the full
  // opening in the park wall, dropping to its original elevation.
  return [
    {curb:section(gateNorth).right.edge,edge:section(gateSouth).right.edge,y:longchuanRoadY+.12},
    {curb:[-6227.18,11811.43],edge:[-6227.08,11813.37],y:longchuanRoadY},
  ];
}
function fittings(key:string,rows:LongchuanSection[]) {
  const rails:StreetRail[]=[],barriers:ShanghaiPolygon[]=[];
  const betweenStations=(z:number,a:number,b:number)=>z>=a&&z<=b;
  function record(style:StreetRail['style'],path:Plan,openEnd:boolean,radius:number,height:number){
    rails.push({style,path,openEnd});
    const edge=(side:number)=>path.map(([x,z],i):Point=>{
      const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const k=side*radius/length(a,b);
      return [x+(b[1]-a[1])*k,z-(b[0]-a[0])*k];
    });
    const l=edge(-1),r=edge(1);
    barriers.push({id:key+'/'+style+'/'+barriers.length,kind:'building',points:[...l,...r.reverse(),l[0]],height});
  }
  const fence=(style:StreetRail['style'],radius:number,height:number,
    point:(s:LongchuanSection)=>Point,enabled:(z:number)=>boolean)=>{
    let path:Plan=[];
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      const active=enabled((a.z+b.z)/2);
      if(active){
        if(!path.length)path.push(point(a));
        const p=point(b);
        if(path.length>1&&length(path[path.length-1],p)<.45)path.pop();
        path.push(p);
      }
      if(!path.length||(active&&i<rows.length-1))continue;
      const end=path[path.length-1][1];
      record(style,path,(end===11737||end===11933)&&enabled(end+.1),radius,height);
      path=[];
    }
  };
  for(const dir of bridgeBanks)fence('cycle',.131,.564,s=>bank(s,dir).divider,z=>divided(dir,z));
  fence('median',.129,1.084,s=>s.centre,z=>
    betweenStations(z,centralStart,11768.9)||betweenStations(z,11781.5,parkEnd)||
    betweenStations(z,12171.8,12238));
  const alongPark=(z:number)=>betweenStations(z,parkStart,parkEnd)&&!betweenStations(z,gateNorth,gateSouth);
  fence('park',.242,2.52,s=>[s.right.edge[0]+.296,s.z],alongPark);
  fence('silver',.052,1.01,s=>[s.right.curb[0]+.139,s.z],z=>alongPark(z)&&
    !betweenStations(z,12020.6,12076.9)&&!longchuanCrossings.some(t=>Math.abs(z-t)<4.32));
  // Depict the gate open so the existing park path remains usable.
  for(const s of rows){
    if(s.z!==gateNorth&&s.z!==gateSouth)continue;
    const x=s.right.edge[0]+.296,d=s.z===gateNorth?1:-1;
    record('leaf',[[x,s.z+d*.232],[x+3.226,s.z+d*1.758]],false,.054,2.372);
  }
  // Station poles mark stops rather than roof centres. The southern
  // platform has two short shelters with a gap between them.
  const stops=[];
  for(const [dir,z,half,id]of [[1,12030.47,4.24,'1'],[-1,12071.82,5.55,'-1'],
    [-1,12236.91,2.185,'north'],[-1,12243.16,2.185,'south']]as const){
    if(z<rows[0].z||z>=rows[rows.length-1].z)continue;
    const end=(v:number):Point=>[carriageway(dir,v).edge[0]-dir*.478,v];
    const a=end(z+dir*half),b=end(z-dir*half),f=front(a,b),w=length(a,b)/2;
    const points=[planPoint(f,-w,-.182),planPoint(f,w,-.182),planPoint(f,w,.52),planPoint(f,-w,.52)];
    barriers.push({id:key+'/stop/'+id,kind:'building',height:2.967,points:[...points,points[0]]});
    stops.push({a,b,w});
  }
  return {rails,barriers,stops};
}
function reach(key:string,a:number,b:number,turns?:StreetCorners) {
  const stations=[a,...knots.filter(z=>z>a+.05&&z<b-.05),b].sort((i,j)=>i-j);
  const rows:LongchuanSection[]=[section(a)];
  for(const z of stations){
    const from=rows[rows.length-1].z;
    if(z-from<.038)continue;
    const n=Math.ceil((z-from)/15);
    for(let i=1;i<=n;i++)rows.push(section(i===n?z:from+(z-from)*i/n));
  }
  const pairs=rows.slice(1).map((end,i)=>{
    const start=rows[i],z=(start.z+end.z)/2;
    const divider={left:divided(-1,z),right:divided(1,z)};
    const crossing=longchuanCrossings.some(x=>Math.abs(x-z)<2.01);
    const junction=z>baiseNorth&&z<baiseSouth;
    return {start,end,divider,crossing,junction};
  });
  const parkPad=a<gateNorth&&b>gateSouth?parkEntrance():undefined;
  const trees=vergeTrees(rows),{rails,barriers,stops}=fittings(key,rows);
  for(const [i,{p:[x,z],h}] of trees.entries()){
    const d=.173;
    barriers.push({id:key+'/tree/'+i,kind:'building',height:h*.546,
      points:[[x-d,z-d],[x+d,z-d],[x+d,z+d],[x-d,z+d],[x-d,z-d]]});
  }
  return {key,origin:section((a+b)/2).centre,pairs,turns,parkPad,rails,barriers,trees,stops};
}

export const longchuanStreets=[
  reach('huabinLongchuanLuocheng',11319.3,approach,luochengCorners(section(11319.3))),
  reach('huabinLongchuanCanal',departure,11737),
  reach('huabinLongchuanPark',11737,11933),
  reach('huabinLongchuanBaise',11933,12147.43,baiseCorners(section(baiseNorth),section(baiseSouth))),
  reach('huabinLongchuanSouth',12147.43,12312.2),
];
export type LongchuanReach=typeof longchuanStreets[number];
export const luochengTurns=luochengMouth(longchuanStreets[0].turns!,
  longchuanStreets[0].pairs.filter(p=>p.start.z<=luochengLanding).map(p=>p.start));
export const luochengForecourt=nwOpenCorner(luochengTurns.corners[1].edge);
export const luochengElbow=porticoReturn(luochengTurns.corners[2].edge,longchuanStreets[0].pairs);
export const shopApron=frontage(greyWalk,shopGrade,longchuanStreets);
export const housingApron=frontage(housingCourts,housingGrade,longchuanStreets);
export const depotAprons=[officeGrade,busGrade].map((grade,i)=>
  frontage(depotEdge.slice(i,i+2).map(depotWorld),grade,longchuanStreets));
export const westPassage=passage(z=>carriageway(-1,z),longchuanRoadY);
export function huabinLongchuanFootprints(keys:ReadonlySet<string>):ShanghaiPolygon[] {
  const out=keys.has(longchuanSpanKey)?[...spanBarriers]:[];
  for(const s of longchuanStreets)if(keys.has(s.key))out.push(...s.barriers);
  if(keys.has(luochengWestKey))out.push(...luochengPlanting.barriers);
  for(const group of luochengBalustrades)if(keys.has(group.key))out.push(...group.barriers);
  return out;
}

// On the skewed approaches the ends are not perpendicular to the road.
// Use the same two triangles as the mesh to keep the crossfall exact.
export function walkway(t:ShanghaiTerrain,a:Deck,b:Deck){
  if(a.y===b.y){
    t.addPaving([a.curb,b.curb,b.edge,a.edge],()=>a.y);
    return;
  }
  const tri=(p:Point,q:Point,r:Point,y:number,h:number)=>{
    const dx=q[0]-p[0],dz=q[1]-p[1],den=dx*(r[1]-p[1])-dz*(r[0]-p[0]);
    if(Math.abs(den)<.0001)return;
    t.addPaving([p,q,r],(x,z)=>y+(h-y)*(dx*(z-p[1])-dz*(x-p[0]))/den);
  };
  tri(b.curb,b.edge,a.curb,b.y,a.y);
  tri(a.edge,a.curb,b.edge,a.y,b.y);
}
export function huabinLongchuanPaving(terrain:ShanghaiTerrain,keys:ReadonlySet<string>) {
  northWalks(terrain,keys);
  if(keys.has(arcadeKey)){
    arcadePave(terrain);
    porticoPave(terrain);
    luochengElbow.pave(terrain);
  }
  if(keys.has(nwKey))nwPave(terrain,luochengForecourt);
  const west=keys.has(luochengWestKey);
  if(west)for(const {a,b}of luochengPanels){
    terrain.addPaving([a.north.curb,b.north.curb,b.south.curb,a.south.curb],()=>longchuanRoadY);
    walkway(terrain,a.north,b.north);
    walkway(terrain,a.south,b.south);
  }
  depotPaving(terrain,keys);
  if(keys.has(depotKey))for(const apron of depotAprons)apron.pave(terrain);
  if(keys.has(longchuanSpanKey))paveLongchuanWalks(terrain);
  if(keys.has(longchuanHospital))hospitalPaving(terrain);
  if(keys.has(annexKey))annexPaving(terrain);
  if(keys.has(fieldKey))fieldPaving(terrain);
  if(keys.has(fitnessKey))fitnessPaving(terrain);
  if(keys.has(passageKey))westPassage.pave(terrain);
  if(keys.has(greyCourtKey))greyCourtPaving(terrain);
  if(keys.has(greyKey)){
    greyPaving(terrain);
    shopApron.pave(terrain);
  }
  if(keys.has(housingKey)){
    housingPaving(terrain);
    housingApron.pave(terrain);
  }
  if(keys.has(longchuanCornerBlock))terrain.addPaving(cornerGarden,()=>yardGrade);
  for(const {key,points,paths} of longchuanYards){
    if(!keys.has(key))continue;
    terrain.addPaving(points,()=>yardGrade);
    for(const path of paths)terrain.addPaving(path,()=>walkGrade);
  }
  for(const s of longchuanStreets){
    if(!keys.has(s.key))continue;
    if(s.parkPad)walkway(terrain,...s.parkPad);
    const turns=west&&s===longchuanStreets[0]?luochengTurns:s.turns;
    if(turns){
      for(const p of turns.base)terrain.addPaving(p,()=>longchuanRoadY);
      for(const {points,y} of turns.corners)terrain.addPaving(points,()=>y);
    }
    for(const {start:a,end:b,junction}of s.pairs){
      if(junction)continue;
      terrain.addPaving([a.left.curb,b.left.curb,b.right.curb,a.right.curb],()=>longchuanRoadY);
      for(const dir of bridgeBanks)if(dir!==-1||!west||a.z>=luochengLanding)walkway(terrain,bank(a,dir),bank(b,dir));
    }
  }
}
