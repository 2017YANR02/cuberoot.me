import { localStation, siteAxis, type Axis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { approachBeds, edgeWalkCorner, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Plan } from './space-shanghai-block';

export const vergeKey='nanmatouDongjiangVerge';
export const vergeLevel=-.594;
// Stone edging beside 501398752 follows the north and south segments
// separately. Keep 1120500835 open all the way to the running path.
export const clubVerge=approachBeds.slice(0,2).map((bed,i)=>{
  const inner=bed.slice(0,4);
  const outer:Plan=inner.map(([u])=>[
    u,i?8.054-(u-69.214)*.037085:8.054-(u-69.214)*.020878,
  ]);
  if(i===0) outer[0]=[edgeWalkCorner[0],9.545];
  const ring:Plan=[...outer,...inner.slice().reverse()];
  if(i===0) ring.push(edgeWalkCorner);
  return {inner,outer,ring};
});

// The mapped transverse path stops short of the cycling surface.
// Its stone sub-base continues beneath the existing path and ends
// on the park side of the cycle lane, 44 mm below the asphalt.
export const vergeBedY=-.684;
const north=clubVerge[0],south=clubVerge[1];
export const vergeLanding:Plan=[
  north.outer[3],south.outer[0],south.inner[0],approachBeds[1][8],
  [71.593,21.521],[66.548,21.832],approachBeds[0][4],north.inner[3],
];
export const vergeReturns=([
  [north.outer[3],[68.274,8.068],[68.274,19.331],[66.6131,19.331],north.inner[3]],
  [south.outer[0],south.inner[0],[71.6109,19.331],[69.967,19.331],[69.967,8.031]],
] as Plan[]).map((ring,i)=>{
  const origin=i?4:1,corner=i?2:3;
  const from=ring[0][0],to=ring[origin][0];
  return {ring,origin,corner,height:(u:number)=>vergeLevel-.051*(u-from)/(to-from)};
});

export const clubKey='nanmatouDongjiang';
export const clubTop=12.057;
export const clubDoor=69.15;
export const clubFloor=-.512;
export const galleryWall=-16.718;
export const clubPlan:Plan=[
  [.185,galleryWall],[146.141,galleryWall],[146.141,-.308],
  [75.044,-.308],[75.044,-2.764],[63.256,-2.764],[63.256,-.308],[.185,-.308],
];
export const canopyPosts=[64.086,74.214];
// Set the street windows back from the face of the stone pilasters.
// The first and last piers turn into the corner and the entry recess.
export const clubPiers=Array.from({length:11},(_,i)=>({
  u:.913+i*6.166,
  width:i===0||i===10?1.217:i===3||i===7?1.044:.892,
  depth:i===0||i===10?.553:.498,
}));
// The apron stops just before the travelled part of 501398752. Follow
// the gradual change in bearing south of the junction with 1120500835.
export const clubApron:Plan=[
  [-.938,-1.362],[.185,-1.362],[.185,-.308],[63.256,-.308],
  [63.256,-2.764],[75.044,-2.764],[75.044,-.308],[146.141,-.308],
  [146.141,-1.362],[147.921,-1.362],[147.921,.932],[69.214,3.824],[-.938,5.242],
];

export const baysKey='nanmatouDongjiangBays';
export const bayPitch=2.878;
export const bayLevels=[clubFloor,3.856,8.224];
export const bayStation=(i:number)=>1.062+i*bayPitch;
function teeEnd(i:number) {
  const t=bayStation(i);
  return -27.34+.017*t-.000032*t*t-.00339*Math.max(0,t-101)**2;
}
// Match the curved lip with a five-bay chord. Stations on the rail, mats,
// safety dividers and small basket frames all refer to the same section.
export function teeDepth(i:number) {
  const j=Math.floor(i/5)*5;
  return teeEnd(j)+(i-j)/5*(teeEnd(j+5)-teeEnd(j));
}
export const galleryPlan:Plan=[
  ...Array.from({length:11},(_,i)=>[bayStation(5*i),teeEnd(5*i)] as [number,number]),
  [bayStation(50),galleryWall],[bayStation(0),galleryWall],
];
export const bayPosts=Array.from({length:26},(_,i)=>bayStation(2*i));
export const postLine=-20.87;
export const loungeSeats=Array.from({length:20},(_,i)=>bayStation(Math.floor(i/2)*5+(i%2?.924:2.32)));
export const dividerLine=(i:number)=>teeDepth(i)+1.662;
export const fieldKey='nanmatouDongjiangField';
export const fieldLevel=-.589;
export const netCorners:Plan=[
  [-.843,-28.507],[-.706,-47.244],[18.417,-204.917],[52.721,-221.741],
  [92.286,-220.734],[126.519,-200.94],[149.868,-32.322],
];
export const rangeField:Plan=[
  ...netCorners,...galleryPlan.slice(0,-2).reverse(),
];
export const yardSigns=[
  [20.511,-73.67,'50'],[66.329,-72.417,'50'],[119.585,-73.673,'50'],
  [29.964,-118.58,'100'],[74.546,-118.02,'100'],[113.65,-119.811,'100'],
  [37.185,-164.727,'150'],[98.698,-165.66,'150'],[72.472,-209.865,'200'],
] as const;

export const dockLot='nanmatouDongjiangCourt';
// Local u runs along the one-sided parking aisle. Local v points back
// to the reception building. 501398752 passes the short western end.
export const courtAxis:Axis=[nanzhanAxis[0],siteAxis(nanzhanAxis)(0,-1)];
export const dockLevel=-.599;
export const dockPitch=2.639,dockStart=-3.759,dockDepth=-16.326;
export const dockCars=[0,1,2,3,5,6,7,8,10,11,15,18,20,24].map((index,i)=>({
  u:dockStart+dockPitch*index,v:dockDepth,
  width:1.817+.037*(i%3),length:4.451+.191*(i%3),
  height:i%4?1.543:1.734,facing:i%5?1:-1,
}));
export const dockApron:Plan=[
  [-5.551,-19.344],[68.488,-19.344],[69.53,-10.567],[67.634,-7.211],
  [32.718,-6.798],[26.593,-1.154],[-5.317,-1.154],
];

export function bindDongjiangPaving(terrain:Paving,keys:ReadonlySet<string>) {
  const at=siteAxis(nanzhanAxis);
  if (keys.has(vergeKey)) {
    const local=localStation(nanzhanAxis);
    terrain.addPaving(pavingJoint(vergeLanding).map(q=>at(...q)),()=>vergeBedY);
    for(const {ring,height} of vergeReturns)
      terrain.addPaving(pavingJoint(ring).map(q=>at(...q)),(x,z)=>height(local(x,z)[0]));
    for (const {ring} of clubVerge)
      terrain.addPaving(pavingJoint(ring).map(q=>at(...q)),()=>vergeLevel);
  }
  if (keys.has(clubKey)) terrain.addPaving(clubApron.map(q=>at(...q)),()=>clubFloor);
  if (keys.has(baysKey)) terrain.addPaving(galleryPlan.map(q=>at(...q)),()=>clubFloor);
  if (keys.has(fieldKey)) terrain.addPaving(rangeField.map(q=>at(...q)),()=>fieldLevel);
  if (keys.has(dockLot)) terrain.addPaving(dockApron.map(q=>siteAxis(courtAxis)(...q)),()=>dockLevel);
}

export function bindDongjiangGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(clubKey)) {
    const {wall,box}=site(clubKey,nanzhanAxis);
    wall(clubTop+.65,clubPlan);
    for (const {u,width:w,depth:d} of clubPiers)
      box(u,-.308+d/2,w,d,clubTop+.65);
    for (const x of canopyPosts) box(x,2.591,.407,.407,3.988);
  }
  if (keys.has(baysKey)) {
    const {box}=site(baysKey,nanzhanAxis);
    for (const x of bayPosts) box(x,postLine,.424,.478,bayLevels[2]+.65);
    for (const x of loungeSeats) box(x,postLine,.682,.691,.968);
    for (let i=0;i<=50;i++) box(bayStation(i),dividerLine(i),.092,2.378,1.145);
  }
  if (keys.has(fieldKey)) {
    const {wall,box}=site(fieldKey,nanzhanAxis);
    for (let i=1;i<netCorners.length;i++) {
      const [a,b]=netCorners[i-1],[c,d]=netCorners[i],s=.433/Math.hypot(c-a,d-b);
      const u=(c-a)*s,v=(d-b)*s;
      wall(1.669,[[a-v,b+u],[c-v,d+u],[c+v,d-u],[a+v,b-u]]);
    }
    for (const [u,v] of yardSigns) box(u,v,1.889,.14,.901);
  }
  if (keys.has(dockLot)) {
    const {box}=site(dockLot,courtAxis);
    for (const car of dockCars) box(car.u,car.v,car.width+.081,car.length,car.height);
  }
}
