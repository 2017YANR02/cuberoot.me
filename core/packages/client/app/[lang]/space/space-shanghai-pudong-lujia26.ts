import type { Mesh } from 'three';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { mandarinFacadeDetail } from './space-shanghai-mandarin-exterior-detail';
import { applyPearlMembrane, pearlBerthDetail } from './space-shanghai-pearl-pier-east-detail';
import { auroraFacadeDetail } from './space-shanghai-pudong-aurora-detail';
import { applyCitiGlazing, citiFacadeDetail } from './space-shanghai-pudong-edge-citi';
import { foxconnFacadeDetail } from './space-shanghai-pudong-edge-foxconn';
import { bosFacadeDetail } from './space-shanghai-pudong-edge-ifc';
import { mifaFacadeDetail, mifaWestApron } from './space-shanghai-pudong-edge-mifa';
import { applyRegentPudongGlazing, regentPudongFacadeDetail } from './space-shanghai-pudong-edge-regent';
import { kempinskiFacadeDetail } from './space-shanghai-pudong-finish-kempinski';
import { towerHotelForecourt } from './space-shanghai-pudong-finish-tower';
import { ifcFacadeDetail } from './space-shanghai-pudong-ifc-detail';
import { jinmaoFacadeDetail } from './space-shanghai-pudong-jinmao-detail';
import { applyMuseumBridge, museumQuayDetail } from './space-shanghai-pudong-map-detail';
import { pearlTowerDetail } from './space-shanghai-pudong-pearl-detail';
import { shangrilaFacadeDetail } from './space-shanghai-pudong-shangrila-detail';
import { superBrandFacadeDetail } from './space-shanghai-pudong-superbrand-detail';
import { swfcFacadeDetail } from './space-shanghai-pudong-swfc-detail';
import { towerCrownDetail } from './space-shanghai-pudong-tower-detail';

export function applyPudong26(mesh: Mesh, night: { value: number }, finishes: (() => void)[]) {
  applyPearlMembrane(mesh, night, finishes);
  applyMuseumBridge(mesh, finishes);
  applyCitiGlazing(mesh, finishes);
  applyRegentPudongGlazing(mesh, finishes);
}

// The original sites, including the previous finish pass, are already in
// the Blender tiles. Only attach independent, footprint-free refinements.
// Keep the tall landmarks through the named skyline views. Street fixtures
// can retire much closer to the eye. Distances are in metres.
export const pudongDetailSites: (ShanghaiSite & { maxDistance: number })[] = [
  { ...mandarinFacadeDetail, maxDistance: 460 },
  { ...foxconnFacadeDetail, maxDistance: 320 },
  { ...bosFacadeDetail, maxDistance: 620 },
  { ...mifaWestApron, maxDistance: 240 },
  { ...mifaFacadeDetail, maxDistance: 118 },
  { ...regentPudongFacadeDetail, maxDistance: 400 },
  { ...kempinskiFacadeDetail, maxDistance: 420 },
  { ...pearlTowerDetail, maxDistance: 830 },
  { ...pearlBerthDetail, maxDistance: 145 },
  { ...museumQuayDetail, maxDistance: 240 },
  { ...ifcFacadeDetail, maxDistance: 480 },
  { ...jinmaoFacadeDetail, maxDistance: 800 },
  { ...swfcFacadeDetail, maxDistance: 800 },
  { ...auroraFacadeDetail, maxDistance: 520 },
  { ...citiFacadeDetail, maxDistance: 460 },
  { ...superBrandFacadeDetail, maxDistance: 460 },
  { ...shangrilaFacadeDetail, maxDistance: 480 },
  { ...towerHotelForecourt, maxDistance: 170 },
  { ...towerCrownDetail, maxDistance: 55 },
];
