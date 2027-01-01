import { localStation, siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { deckY, terraceKey, terraceRails, terraceRailTop } from './space-shanghai-banks31-nanmatou-nanzhan-terrace-plan';
import { patioRailLines, patioRailTop, verandaKey } from './space-shanghai-banks31-nanmatou-pujiang-court-plan';
import { diningFloor } from './space-shanghai-banks31-nanmatou-pujiang-plan';
import type { Plan, Point } from './space-shanghai-block';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import { offsetPoint } from './space-shanghai-plan-path';

export const rimKey='nanmatouNanzhanPromenade';
export const rimNorth='nanmatouNanzhanRailNorth';
export const rimSouth='nanmatouNanzhanRailSouth';
export const rimLights='nanmatouNanzhanLanterns';
export const stoneY=-.686;

// Water way/71118319 defines all three straight runs. The two short
// returns face north and south. The handrail leans out towards the water.
const toStation=localStation(nanzhanAxis);
const northTurn=toStation(541.8,4770),southTurn=toStation(328.5,5202.5);
const bank:Plan=[
  toStation(526.1,4763.1),toStation(445.2,4927.3),toStation(401.7,5022.2),toStation(322.5,5198.9),
];
export function riverV(u:number) {
  const i=u<bank[1][0]?0:u<bank[2][0]?1:2;
  const [a,v]=bank[i],[b,w]=bank[i+1];
  return v+(w-v)*(u-a)/(b-a);
}
export const rimRails=[
  {key:rimNorth,line:[northTurn,bank[0],bank[1],[0,riverV(0)]] as Plan},
  {key:rimSouth,line:[[0,riverV(0)],bank[2],bank[3],southTurn] as Plan},
];
// The full rail inclines 244 mm towards the water. Its collision axis
// runs down the middle of the bars. Keep the water edge tangent to the
// 320 mm pedestrian footprint. A wider gap creates a false landing.
const railWidth=.354;
export const rimRail={axis:-(railWidth+.32)/2,lean:.244,width:railWidth,top:.61,capDepth:.067};
export function nanmatouNanzhanRails(keys:ReadonlySet<string>,_roads:ShanghaiRoad[]) {
  const at=siteAxis(nanzhanAxis);
  const rails=rimRails.filter(q=>keys.has(q.key)).map(({line})=>({
    path:line.map((_,i)=>at(...offsetPoint(line,i,rimRail.axis))),
    bottom:stoneY,top:rimRail.top,width:rimRail.width,
  }));
  if (keys.has(terraceKey)) for (const line of terraceRails)
    rails.push({path:line.map(q=>at(...q)),bottom:deckY,top:terraceRailTop,width:.158});
  if (keys.has(verandaKey)) for (const line of patioRailLines)
    rails.push({path:line.map(q=>at(...q)),bottom:diningFloor,top:patioRailTop,width:.297});
  return rails;
}
// Union of OSM pedestrian areas 1020014622, 1020014626, 1020014627 and
// 1020014628. Trim the last bay back from the two main bridge pylon feet.
// The old paths and the bridge ramp are at least 46 mm above the slab.
export const rimPaving:Plan=[
  [114.633,95.456],[136.554,92.376],[168.234,87.933],[178.079,87.072],
  [176.211,77.325],[185.315,76.689],[186.384,104.113],[242.981,104.122],
  southTurn,...[...bank].reverse(),northTurn,
  [-236.198,125.248],[-235.152,121.429],[-213.68,121.75],[-211.771,128.182],
  [-147.441,127.537],[20.862,122.847],[47.567,122.157],[101.536,120.228],
  [101.756,106.902],[51.413,109.956],[57.442,104.377],[61.5,98.892],
  [107.964,95.885],[110.468,95.727],
];

// One row of alternating poles and raised planters. Drift towards the
// river at the bend to keep the old 1020121531 path open. The two empty
// bays beside the transverse footpaths remain open to the water.
export const rimFixtures=Array.from({length:60},(_,i)=>{
  const u=-229.133+i*7.816;
  const v=riverV(u)-6.713+Math.max(0,1.633-.047*Math.abs(u-7.644));
  return {u,v,pot:i%2===1};
}).filter(q=>Math.abs(q.u-110.221)>3.783&&Math.abs(q.u-131.291)>3.642);
export const rimBin:Point=[-98.414,133.47];

export function bindRimPaving(terrain:Paving,keys:ReadonlySet<string>) {
  const at=siteAxis(nanzhanAxis);
  if (keys.has(rimKey)) terrain.addPaving(rimPaving.map(q=>at(...q)),()=>stoneY);
}
export function bindRimGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(rimLights)) {
    const {box}=site(rimLights,nanzhanAxis);
    for (const {u,v,pot} of rimFixtures) {
      const w=pot?.636:.297;
      box(u,v,w,w,pot?1.079:4.118);
    }
    box(...rimBin,.856,.526,1.126);
  }
}
