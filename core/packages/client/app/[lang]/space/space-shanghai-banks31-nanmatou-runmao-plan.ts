import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { laneLevel, runmaoAxis, westWalk } from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import type { Plan } from './space-shanghai-block';

// Added to OSM after the base survey. This is only the missing surface
// between the Puming hotel apron and the near kerb of Puming Road.
export const runmaoKey='nanmatouRunmao';
export const runmaoY=-.64;
export const runmaoKerb=4.081;
export const entranceLimit=westWalk[0][1];
export const runmaoWest=5.862;
export function runmaoEast(v:number) {
  return 183.602-.13443*v;
}
export function streetStrip(lo:number,hi:number):Plan {
  return [[runmaoWest,lo],[runmaoEast(lo),lo],[runmaoEast(hi),hi],[runmaoWest,hi]];
}
export const runmaoRoad=streetStrip(-runmaoKerb,runmaoKerb);
export const runmaoNorth=streetStrip(-7.487,-runmaoKerb);
export const runmaoSouth=streetStrip(runmaoKerb,entranceLimit);
export const runmaoNorthY=-.564;
export const entranceHeight=(v:number)=>runmaoY+(laneLevel-runmaoY)*
  Math.min(1,Math.max(0,(v-runmaoKerb)/(entranceLimit-runmaoKerb)));

export function bindRunmaoPaving(terrain:Paving,keys:ReadonlySet<string>) {
  if (!keys.has(runmaoKey)) return;
  const at=siteAxis(runmaoAxis);
  const [a,b]=runmaoAxis,d=Math.hypot(b[1]-a[1],b[0]-a[0]);
  const nx=(a[1]-b[1])/d,nz=(b[0]-a[0])/d;
  terrain.addPaving(runmaoRoad.map(q=>at(...q)),()=>runmaoY);
  terrain.addPaving(runmaoNorth.map(q=>at(...q)),()=>runmaoNorthY);
  terrain.addPaving(runmaoSouth.map(q=>at(...q)),(x,z)=>entranceHeight((x-a[0])*nx+(z-a[1])*nz));
}
