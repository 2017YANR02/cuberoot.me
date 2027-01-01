import type { Axis, SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import type { Plan } from './space-shanghai-block';

// The long wall of 2435 / 614608. The perpendicular block fronts the
// Huangpu. Its two projections and exposed stair core are in both the
// 2020 perimeter and the later entrance photograph.
export const lanyueAxis:Axis=[[609.28,4901.57],[649.22,4921.01]];
export const northKey='nanmatouLanyueNorth';
export const southKey='nanmatouLanyueSouth';
export const residenceTop=23.807;
export const residenceRidge=25.612;
export const northHall:Plan=[[0,0],[44.368,0],[44.368,24.257],[0,24.257]];
export const northLoggia:Plan=[[44.368,.013],[53.173,.013],[53.173,24.237],[44.368,24.237]];
export const northStairs:Plan=[[.116,-2.726],[44.286,-2.726],[44.286,0],[.116,0]];
export const southHall:Plan=[
  [30.546,29.702],[53.011,29.702],[53.011,70.272],[30.546,70.272],
  [30.546,64.937],[28.338,64.937],[28.338,55.297],[30.546,55.297],
  [30.546,43.674],[28.338,43.674],[28.338,34.208],[30.546,34.208],
];
export const southCore:Plan=[[50.77,28.332],[54.962,28.332],[54.962,38.729],[53.011,38.729],
  [53.011,29.702],[50.77,29.702]];
export const southLift:Plan=[[43.694,70.272],[47.921,70.272],[47.921,71.946],[43.694,71.946]];

export function bindLanyueGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(northKey)) {
    const {wall}=site(northKey,lanyueAxis);
    wall(residenceRidge,northHall);
    wall(18.773,northLoggia);
    wall(18.48,northStairs);
  }
  if (keys.has(southKey)) {
    const {wall}=site(southKey,lanyueAxis);
    wall(residenceRidge,southHall);
    wall(24.41,southCore);
    wall(27.633,southLift);
  }
}
