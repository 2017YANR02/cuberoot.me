import type { SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { atBrick, brickAxis, brickFloor, courtFace, southFace } from './space-shanghai-banks31-nanmatou-brick-plan';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan } from './space-shanghai-block';

export const brickCourtKey='nanmatouNanpuBrickCourt';
export const brickApron:Plan=[
  [2.217,2.142],[54.684,2.121],[54.684,19.854],[2.217,19.854],
];

// In the car-park photograph, planters alternate with white outdoor
// fan units. Leave the door pairs and the recessed stair landing clear.
export const brickTubs=[
  [4.117,southFace],[6.927,southFace],[15.381,southFace],[18.129,southFace],
  [21.607,southFace],[24.451,southFace],[27.718,southFace],
  [35.382,courtFace],[38.164,courtFace],[46.512,courtFace],[49.302,courtFace],
].map(([u,v])=>({u,v:v+.668,w:1.378,d:.706}));

export const condensers=[
  [5.521,southFace],[13.581,southFace],[19.764,southFace],[22.988,southFace],
  [36.817,courtFace],[47.883,courtFace],
].map(([u,v])=>({u,v:v+.48,w:.952,d:.426}));

export function bindBrickCourtPaving(terrain:Paving,keys:ReadonlySet<string>) {
  if(keys.has(brickCourtKey))
    terrain.addPaving(pavingJoint(brickApron).map(q=>atBrick(...q)),()=>brickFloor);
}
export function bindBrickCourtGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if(!keys.has(brickCourtKey)) return;
  const {box}=site(brickCourtKey,brickAxis);
  for (const {u,v,w,d} of brickTubs) box(u,v,w,d,1.064);
  for (const {u,v,w,d} of condensers) box(u,v,w,d,.764);
}
