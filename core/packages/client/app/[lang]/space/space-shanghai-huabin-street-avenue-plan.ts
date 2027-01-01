import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { avenueKey, avenueRoadPaving, avenueSolids } from './space-shanghai-huabin-street-avenue-road-plan';
import { avenueTailKey, avenueTailPaving, avenueTailSolids } from './space-shanghai-huabin-street-avenue-tail-plan';
import { vergeKey, vergePaving, vergeSolids } from './space-shanghai-huabin-street-avenue-verge-plan';
import { junctionKey, junctionPaving, junctionSolids } from './space-shanghai-huabin-street-junction-plan';
import { apronPaving, apronSolids, apronsKey } from './space-shanghai-huabin-street-longrui-aprons-plan';
import { storeKey, storePaving, storeSolids } from './space-shanghai-huabin-street-longrui-east-plan';
import { forecourtKey, forecourtPaving, forecourtSolids } from './space-shanghai-huabin-street-longrui-forecourt-plan';
import { marketKey, marketPaving, marketSolids } from './space-shanghai-huabin-street-longrui-market-plan';
import {
  arcadeKey, arcadePaving, arcadeRing, arcadeSolids, arcadeTop, arcadeWay,
  cornerKey, cornerRing, cornerTop, cornerWay,
} from './space-shanghai-huabin-street-longrui-north-plan';
import { tailKey, tailPaving, tailSolids } from './space-shanghai-huabin-street-longwu-tail-plan';
import { marinaRoadKey, marinaRoadPaving, marinaRoadSolids } from './space-shanghai-huabin-street-marina-road-plan';
import { basinKey, basinPaving, basinSolids } from './space-shanghai-huabin-street-shore-basin-plan';
import { waterfrontCourtKey, waterfrontCourtSolids } from './space-shanghai-huabin-street-shore-courtyard-plan';
import { gardenKey, gardenPaving, gardenSolids, groveKey, groveSolids } from './space-shanghai-huabin-street-shore-garden-plan';
import { hawthornKey, hawthornPaving, hawthornSolids } from './space-shanghai-huabin-street-shore-hawthorn-plan';
import { inletKey, inletPaving, inletSolids } from './space-shanghai-huabin-street-shore-inlet-plan';
import { lodgeKey, lodgeSolids } from './space-shanghai-huabin-street-shore-lodge-plan';
import { northLandingKey, northLandingPaving, northLandingSolids } from './space-shanghai-huabin-street-shore-north-plan';
import { parkKey, parkPaving, parkSolids } from './space-shanghai-huabin-street-shore-park-plan';
import { shoreKey, shorePaving, shoreSolids } from './space-shanghai-huabin-street-shore-plan';
import { pumpKey, pumpPaving } from './space-shanghai-huabin-street-shore-pump-plan';
import { quayKey, quayPaving, quaySolids } from './space-shanghai-huabin-street-shore-quay-plan';
import { reachKey, reachPaving, reachSolids } from './space-shanghai-huabin-street-shore-reach-plan';
import { longhuaKey, marinaKey, riparianKey } from './space-shanghai-huabin-street-shore-retire';
import { marinaSolids, riparianSolids } from './space-shanghai-huabin-street-shore-riparian-plan';
import { lodgeSquareKey, lodgeSquarePaving } from './space-shanghai-huabin-street-shore-square-plan';
import { spanClosedRail } from './space-shanghai-huabin-street-span-plan';
import { zhangSouthKey, zhangSouthPaving, zhangSouthSolids } from './space-shanghai-huabin-street-zhang-south-plan';
import { zhangRoadKey, zhangRoadPaving } from './space-shanghai-huabin-street-zhang-road-plan';
import { zhangNorthKey, zhangNorthPaving, zhangNorthSolids } from './space-shanghai-huabin-street-zhang-north-plan';
import { zhangBankKey, zhangBankPaving, zhangBankSolids } from './space-shanghai-huabin-street-zhang-bank-plan';
import { zhangArcs } from './space-shanghai-huabin-street-zhang-arc-plan';
import { zhangParkFormer, zhangParkKey, zhangParkPaving, zhangParkSolids } from './space-shanghai-huabin-street-zhang-park-plan';
import { tianCrossingKey, tianCrossingPaving, tianSolids } from './space-shanghai-huabin-street-tian-crossing-plan';
import { frontKey, frontPaving, frontRing, frontSolids, frontTop, frontWay } from './space-shanghai-huabin-street-tian-front-plan';
import { longhuaPaving, longhuaSolids } from './space-shanghai-huabin-street-longhua-plan';
import { tianPlazaKey, tianPlazaPaving, tianPlazaSolids } from './space-shanghai-huabin-street-tian-plaza-plan';
import { tianYardPaving, tianYardSolids } from './space-shanghai-huabin-street-tian-yard-plan';
import { zhangWalkKey, zhangWalkPaving } from './space-shanghai-huabin-street-zhang-walk-plan';
import {
  terraceKey, terracePaving, terraces, terraceSolids, terraceTop,
} from './space-shanghai-huabin-street-terraces-plan';
import type { ShanghaiTerrain } from './space-shanghai-terrain';

// Sites are streamed independently. Leave the original land, wall index
// and foot elevations intact until the corresponding export is active.
const rows=new Map([
  ...zhangArcs,
  {key:frontKey,way:frontWay,ring:frontRing,top:frontTop},
  ...terraces.map(b=>({key:terraceKey,way:b.way,ring:b.ring,top:terraceTop})),
  {key:arcadeKey,way:arcadeWay,ring:arcadeRing,top:arcadeTop},
  {key:cornerKey,way:cornerWay,ring:cornerRing,top:cornerTop},
].map(b=>['way/'+b.way,b]));
export function huabinAvenueLand(p:ShanghaiPolygon,sites:ReadonlySet<string>):ShanghaiPolygon {
  if(zhangParkFormer.has(p.id)&&sites.has(zhangParkKey))return {id:p.id,points:p.points,kind:'green'};
  const row=rows.get(p.id);
  if(row&&sites.has(row.key))return {...p,height:row.top,points:[...row.ring,row.ring[0]]};
  return p;
}
export function huabinAvenueFootprints(sites:ReadonlySet<string>) {
  const extra:ShanghaiPolygon[]=[];
  if(sites.has(terraceKey))extra.push(...terraceSolids);
  if(sites.has(zhangParkKey))extra.push(...zhangParkSolids,...tianYardSolids);
  if(sites.has(tianCrossingKey))extra.push(...tianSolids);
  if(sites.has(frontKey))extra.push(...frontSolids);
  if(sites.has(tianPlazaKey))extra.push(...tianPlazaSolids);
  if(sites.has(longhuaKey))extra.push(...longhuaSolids);
  if(sites.has(avenueKey))extra.push(...avenueSolids);
  if(sites.has(avenueTailKey))extra.push(...avenueTailSolids);
  if(sites.has(vergeKey))extra.push(...vergeSolids);
  if(sites.has(shoreKey))extra.push(...shoreSolids);
  if(sites.has(gardenKey))extra.push(...gardenSolids);
  if(sites.has(groveKey))extra.push(...groveSolids);
  if(sites.has(parkKey))extra.push(...parkSolids);
  if(sites.has(hawthornKey))extra.push(...hawthornSolids);
  if(sites.has(inletKey))extra.push(...inletSolids);
  if(sites.has(lodgeKey))extra.push(...lodgeSolids);
  if(sites.has(northLandingKey))extra.push(...northLandingSolids);
  else if(sites.has('huabinChunshenSpan'))extra.push(spanClosedRail);
  if(sites.has(reachKey))extra.push(...reachSolids);
  if(sites.has(quayKey))extra.push(...quaySolids);
  if(sites.has(basinKey))extra.push(...basinSolids);
  if(sites.has(waterfrontCourtKey))extra.push(...waterfrontCourtSolids);
  if(sites.has(marinaRoadKey))extra.push(...marinaRoadSolids);
  if(sites.has(zhangSouthKey))extra.push(...zhangSouthSolids);
  if(sites.has(zhangNorthKey))extra.push(...zhangNorthSolids);
  if(sites.has(zhangBankKey))extra.push(...zhangBankSolids);
  if(sites.has(riparianKey))extra.push(...riparianSolids);
  if(sites.has(marinaKey))extra.push(...marinaSolids);
  if(sites.has(junctionKey))extra.push(...junctionSolids);
  if(sites.has(arcadeKey))extra.push(...arcadeSolids);
  if(sites.has(forecourtKey))extra.push(...forecourtSolids);
  if(sites.has(marketKey))extra.push(...marketSolids);
  if(sites.has(storeKey))extra.push(...storeSolids);
  if(sites.has(apronsKey))extra.push(...apronSolids);
  if(sites.has(tailKey))extra.push(...tailSolids);
  return extra;
}
export function huabinAvenuePaving(terrain:Pick<ShanghaiTerrain,'addPaving'|'addLowRails'>,sites:ReadonlySet<string>) {
  if(sites.has(terraceKey))terracePaving(terrain);
  if(sites.has(avenueKey))avenueRoadPaving(terrain);
  if(sites.has(avenueTailKey))avenueTailPaving(terrain);
  if(sites.has(vergeKey))vergePaving(terrain);
  if(sites.has(shoreKey))shorePaving(terrain);
  if(sites.has(gardenKey))gardenPaving(terrain);
  if(sites.has(parkKey))parkPaving(terrain);
  if(sites.has(hawthornKey))hawthornPaving(terrain);
  if(sites.has(inletKey))inletPaving(terrain);
  if(sites.has(lodgeSquareKey))lodgeSquarePaving(terrain);
  if(sites.has(northLandingKey))northLandingPaving(terrain);
  if(sites.has(reachKey))reachPaving(terrain);
  if(sites.has(quayKey))quayPaving(terrain);
  if(sites.has(basinKey))basinPaving(terrain);
  if(sites.has(marinaRoadKey))marinaRoadPaving(terrain);
  if(sites.has(zhangSouthKey))zhangSouthPaving(terrain);
  if(sites.has(zhangWalkKey))zhangWalkPaving(terrain);
  if(sites.has(zhangRoadKey))zhangRoadPaving(terrain);
  if(sites.has(zhangNorthKey))zhangNorthPaving(terrain);
  if(sites.has(zhangBankKey))zhangBankPaving(terrain);
  if(sites.has(zhangParkKey)){
    zhangParkPaving(terrain);
    tianYardPaving(terrain);
  }
  if(sites.has(tianCrossingKey))tianCrossingPaving(terrain);
  if(sites.has(frontKey))frontPaving(terrain);
  if(sites.has(tianPlazaKey))tianPlazaPaving(terrain);
  if(sites.has(longhuaKey))longhuaPaving(terrain);
  if(sites.has(pumpKey))pumpPaving(terrain);
  if(sites.has(junctionKey))junctionPaving(terrain);
  if(sites.has(arcadeKey))arcadePaving(terrain);
  if(sites.has(forecourtKey))forecourtPaving(terrain);
  if(sites.has(marketKey))marketPaving(terrain);
  if(sites.has(storeKey))storePaving(terrain);
  if(sites.has(apronsKey))apronPaving(terrain);
  if(sites.has(tailKey))tailPaving(terrain);
}
