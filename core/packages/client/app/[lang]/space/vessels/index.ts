import { buildAntonis } from './antonis';
import { Assembly, type VesselModel } from './assembly';
import { buildCargo } from './cargo';
import { buildHull } from './hull';
import { buildStarNames } from './lettering';
import { buildMachinery } from './machinery';
import { buildStar } from './star';
import { buildStarInterior } from './star-interior';
import type { VesselKind } from './specs';

export { vesselSpecs, type VesselKind } from './specs';
export type { VesselModel, VesselPart } from './assembly';
export type { Section } from './kit';

// Metres, Y up, -Z ahead, starboard +X, waterline Y=0. The river uses
// a batched silhouette with working screws and rudders. Only the inspector
// needs the internal assemblies, individual picking frames and moving doors.
export function createVessel(kind:VesselKind,lod:'detail'|'cruise'|'ride'='detail'):VesselModel {
  const kit=new Assembly(kind,lod!=='cruise',lod==='ride');
  buildHull(kit,kind);
  if(kind==='star') {
    buildStar(kit);
    buildStarInterior(kit);
    buildStarNames(kit);
  } else {
    buildCargo(kit);
    buildAntonis(kit);
  }
  buildMachinery(kit,kind);
  return kit.finish();
}
