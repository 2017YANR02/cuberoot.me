import { huabinYingtaiSouthLand } from './space-shanghai-huabin-homes-yt-plan';
import type { ShanghaiRoad } from './space-shanghai-bridges';
import type { Point, Plan } from './space-shanghai-block';
import type { ShanghaiPolygon } from './space-shanghai-geometry';
import { pingfuBanks } from './space-shanghai-huabin-garden-quay-end-plan';
import { bridgeSill, quayGuide, quayReturn, riverWalk, waterfrontPath } from './space-shanghai-huabin-garden-shore-plan';
import { huabinBaiseFootprints } from './space-shanghai-huabin-garden-baise-plan';
import { huabinShangzhongTowerFootprints } from './space-shanghai-huabin-garden-portal-plan';
import { huabinLongtengHeights } from './space-shanghai-huabin-street-longteng-plan';
import { huabinAvenueLand, huabinAvenueFootprints } from './space-shanghai-huabin-street-avenue-plan';
import { huabinSpanFootprints } from './space-shanghai-huabin-street-span-plan';
import { huabinShangzhongFootprints } from './space-shanghai-huabin-garden-shangzhong-plan';
import { huabinYuannanExtras } from './space-shanghai-huabin-yuannan-plan';
import { huabinBotanyLots, huabinBotanyFootprints } from './space-shanghai-huabin-botany-plan';
import { huabinConservatoryFootprints } from './space-shanghai-huabin-conservatory-plan';
import { huabinYingtaiExtras } from './space-shanghai-huabin-homes-yt-court-plan';
import { huabinCampusFootprints } from './space-shanghai-huabin-campus-plan';
import { huabinWalkingFootprints } from './space-shanghai-huabin-homes-walk';
import { huabinHouses } from './space-shanghai-huabin-homes-plan';
import { huabinNeighborFootprints, huabinNeighborHeights, huabinNeighborExtras, huabinNeighborOwner, huabinPlantingExtras } from './space-shanghai-huabin-neighbors-plan';
import { huabinLongwuFootprints } from './space-shanghai-huabin-street-longwu-plan';
import { huabinStreetFootprints, huabinStreetFurniture, huabinShopRoof } from './space-shanghai-huabin-street-plan';
import { huabinGateFootprints, huabinEntryFootprints } from './space-shanghai-huabin-gate-plan';
import { huabinCourtFootprints, huabinGardenFootprints } from './space-shanghai-huabin-garden-plan';

// Chunshengang. The estate wall follows way 545850449. The opposite
// edge is estimated from the centreline (544043620), with the two tight
// bends narrowed to leave a bank between the water and neighbouring lots.
export const westShore: Plan = quayGuide;

export function huabinWater(roads: ShanghaiRoad[], extendSouth = false): ShanghaiPolygon | undefined {
  const walk = riverWalk(roads,true);
  if (!walk.length) return;
  const east: Point[] = waterfrontPath(walk);
  return { id: 'way/544043620', kind: 'water', name: '春申港',
    points: [...east, ...bridgeSill, ...westShore.slice().reverse(), ...quayReturn,
      ...(extendSouth ? pingfuBanks : []), east[0]] };
}

// Use the same folded facades for the collision index and sight lines.
// Keep the original footprint records intact for matching the base mesh.
const houses = new Map(huabinHouses.map(h => ['way/'+h.way,h]));
export function huabinTerrain(polygons: ShanghaiPolygon[], sites: ReadonlySet<string>) {
  const land=polygons.map(p => {
    if (p.kind !== 'building') return p;
    const h=houses.get(p.id);
    if (h) {
      const plan=huabinWalkingFootprints[h.way];
      const pitch=h.kind==='lane'||h.kind==='court'||h.kind==='garden' ? 2.86 : 2.8;
      return { ...p, points: [...plan, plan[0]], height: (h.shops?huabinShopRoof:3.18)+(h.floors-1)*pitch };
    }
    const id=Number(p.id.slice(4));
    if (sites.has('huabinLongtengBend') && huabinLongtengHeights[id]) {
      return { ...p, height:huabinLongtengHeights[id] };
    }
    if (!sites.has(huabinNeighborOwner[id])) return huabinAvenueLand(huabinYingtaiSouthLand(p,sites),sites);
    const plan=huabinNeighborFootprints[id], height=huabinNeighborHeights[id];
    if (!plan && !height) return p;
    return { ...p, points: plan ? [...plan,plan[0]] : p.points, height: height??p.height };
  });
  for (const [hall, way] of [['huabinConservatory',163798693], ['huabinConservatoryII',1295947930], ...huabinBotanyLots] as const) {
    if (!sites.has(hall)) continue;
    const former=land.findIndex(p=>p.id==='way/'+way);
    if (former >= 0) land.splice(former, 1);
  }
  land.push(...huabinConservatoryFootprints(sites), ...huabinBotanyFootprints(sites));
  if (sites.has('huabinBaiseField')) land.push(...huabinBaiseFootprints);
  if (sites.has('huabinShangzhong')) land.push(...huabinShangzhongFootprints);
  if (sites.has('huabinShangzhongTower')) land.push(...huabinShangzhongTowerFootprints);
  if (sites.has('huabinChunshenSpan')) land.push(...huabinSpanFootprints);
  land.push(...huabinAvenueFootprints(sites));
  land.push(...huabinYuannanExtras(sites), ...huabinCampusFootprints(sites));
  land.push(...huabinYingtaiExtras(sites));
  if (sites.has('huabinLongrui')) land.push(...huabinNeighborExtras);
  land.push(...huabinEntryFootprints);
  if (sites.has('huabinGate')) land.push(...huabinGateFootprints);
  if (sites.has('huabinLongwuRoad')) land.push(...huabinLongwuFootprints);
  if (sites.has('huabinStreet')) land.push(...huabinStreetFootprints, ...huabinStreetFurniture);
  if (sites.has('huabinGardenLandscape')) land.push(...huabinGardenFootprints);
  if (sites.has('huabinGardenCourts')) land.push(...huabinCourtFootprints);
  land.push(...huabinPlantingExtras(land, sites));
  return land;
}
