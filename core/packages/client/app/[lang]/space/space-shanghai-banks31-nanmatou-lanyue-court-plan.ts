import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { lanyueAxis, southKey } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan, Point } from './space-shanghai-block';

export const canopyKey='nanmatouLanyueCanopy';
export const yardKey='nanmatouLanyueCourt';
export const yardY=-.602;
export const lobby:Plan=[[3.475,24.257],[19.483,24.257],[19.483,31.321],[3.475,31.321]];
export const pillars=[.163,5.865,16.674,21.944];
export const frames=[-4.676,2.542];
export const crossBars=[25.589,31.261,36.931,42.613];
export const portalY=7.929;
// The 4 m wide service road runs from (-8.992,-34.515) to
// (-6.882,90.466) in this frame. Meet its surveyed kerb to a
// tenth of a millimetre. The southern strip runs on a different bias.
export const kerb=(v:number):Point=>[-6.4093+.016881516*v,v];
const south=(u:number):Point=>[u,88.4813+.005092605*u];
export const approach:Plan=[
  kerb(24.28),[3.475,24.28],[3.475,31.321],[19.483,31.321],
  [19.483,24.28],[27.75,24.28],[27.75,71.841],[29.563,71.841],
  south(29.563),south(.027),[.027,79.35],[-.175,79.35],[-2.261,78.776],[-3.811,77.679],[-4.948,76.01],
  kerb(73.612),
];
export const sideApproach:Plan=[
  [27.75,65.094],[30.546,65.094],[30.546,70.269],[29.563,70.269],[29.563,71.841],[27.75,71.841],
];
// Bare earth in the aerial includes the rear service yard. The apron
// stops at the eastern edge of way 501398753 and the north side of
// 501398750. Leave the driving strip and neighbouring hotel unmodified.
export const yardBase:Plan=[
  kerb(-25.476),[35.523,-23.574],[40.141,-21.31],[45.961,-8.213],
  [58.213,-3.23],[72.521,35.386],[80.344,43.144],[85.296,55.521],
  [94.414,63.799],south(94.193),[.025,88.467],kerb(88.455),
];
export const sideStep:Plan=[[28.993,65.554],[30.546,65.554],[30.546,69.652],[28.993,69.652]];
export const yardSigns:Point[]=[[14.686,72.866],[14.686,63.711]];
export const yardLights:Point[]=[
  [-3.272,47.235],[.245,71.261],[8.753,75.433],[20.916,73.993],[24.896,71.332],
  [24.998,52.128],[17.987,47.531],[6.812,45.341],
];

export function bindLanyueCourtGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(canopyKey)) {
    const {wall,box}=site(canopyKey,lanyueAxis);
    wall(6.838,lobby);
    for (const x of pillars) box(x,36.788,.842,.84,5.713);
    for (const x of frames) for (const v of crossBars) box(x,v,.296,.31,portalY);
  }
  if (keys.has(yardKey)) {
    const {box}=site(yardKey,lanyueAxis);
    for (const [u,v] of yardSigns) box(u,v,7.26,.801,1.527);
    for (const [u,v] of yardLights) box(u,v,.164,.164,.894);
  }
}
export function bindLanyueCourtPaving(terrain:Paving,keys:ReadonlySet<string>) {
  if (!keys.has(yardKey)) return;
  const at=siteAxis(lanyueAxis);
  if (keys.has(southKey)) terrain.addPaving(sideStep.map(q=>at(...q)),()=>-.4715);
  for (const ring of [approach,sideApproach]) terrain.addPaving(ring.map(q=>at(...q)),()=>yardY);
}
