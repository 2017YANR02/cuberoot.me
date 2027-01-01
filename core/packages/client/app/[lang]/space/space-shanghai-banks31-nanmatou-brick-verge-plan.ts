import type { SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { atBrick, brickAxis } from './space-shanghai-banks31-nanmatou-brick-plan';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan } from './space-shanghai-block';

export const brickPathKey='nanmatouBrickPath';
export const brickGreenKey='nanmatouBrickGreen';
export const pathLevel=-.602;
export const bedLevel=-.554;

// In the frame of the north wing, road 1518639308 lies along v=0.
// Hold the 1.5 m garden spur at u=11.8 open through both shoulders.
export const westReturn:Plan=[
  [-3.616,1.811],[-3.516,-4.313],[10.819,-4.313],
  [10.953,-2.064],[-.014,-2.064],[-.014,1.811],
];
export const northFoot:Plan=[
  [12.609,-4.313],[79.916,-4.313],[79.789,-2.967],
  [78.762,-2.051],[12.743,-2.038],
];
// The east kerb follows road 1518639310. Its short leg dies away at
// the stub of 584372388 without turning it into an entrance to the lot.
export const eastFoot:Plan=[
  [66.336,2.069],[78.194,2.069],[79.315,3.285],[76.559,39.321],
  [75.539,40.562],[74.527,40.476],[76.449,15.158],[77.254,4.553],[66.131,4.553],
];
export const greenBeds:Plan[]=[
  [[15.297,-4.313],[16.057,-6.161],[58.831,-6.798],[58.564,-4.313]],
  [[69.011,-4.313],[69.135,-7.218],[79.438,-8.206],[79.202,-4.313]],
  [[66.131,4.553],[77.254,4.553],[76.449,15.158],[65.377,14.616]],
];
export const eastYard:Plan=[
  [65.377,14.616],[76.449,15.158],[74.527,40.476],[69.812,40.072],
  [63.594,39.725],[64.112,30.775],
];

// Hard surfaces beneath the two separate viaducts. Their ties follow the
// former shoulder and the edge of the parking lot. The columns continue
// down through the paving and retain their own independent footprints.
export const underNorth:Plan=[
  [58.564,-4.313],[58.831,-6.798],[59.242,-6.806],[59.257,-7.076],[60.571,-26.597],
  [68.213,-26.597],[68.219,-22.791],[68.894,-7.312],[69.135,-7.218],
  [69.011,-4.313],
];
export const underSouth:Plan=[
  [58.965,2.004],[66.336,2.069],[66.131,4.553],[65.377,14.616],
  [64.112,30.775],[63.594,39.725],[64.349,46.99],[54.684,47.914],
  [54.684,29.86],[57.554,26.641],[58.319,17.31],
];

export const greenTrees=[
  [18.493,-5.245,6.318,1.822],[31.431,-5.458,6.813,1.974],
  [42.218,-5.632,7.291,2.057],[54.851,-5.586,6.064,1.765],
  [73.585,-5.869,7.123,2.116],
  [70.167,8.492,7.651,2.327],[73.597,12.211,6.147,1.912],
];
export const greenPoles=[
  [6.434,-4.021,1.57],[24.158,-4.826,1.57],[48.763,-4.923,1.57],
  [77.247,-5.235,1.57],[76.071,6.339,0],[74.515,26.452,0],
];

export function bindBrickPathPaving(terrain:Paving,keys:ReadonlySet<string>) {
  const paved=(plan:Plan,y:number)=>terrain.addPaving(pavingJoint(plan).map(q=>atBrick(...q)),()=>y);
  if(keys.has(brickPathKey)) {
    for(const path of [westReturn,northFoot,eastFoot])paved(path,pathLevel);
    paved(eastYard,-.647);
    for(const path of [underNorth,underSouth])paved(path,-.659);
  }
  if(keys.has(brickGreenKey))for(const path of greenBeds)paved(path,bedLevel);
}

export function bindBrickPathGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if(keys.has(brickPathKey)) {
    const {box}=site(brickPathKey,brickAxis);
    for(const [u,v] of greenPoles)box(u,v,.419,.419,4.842);
  }
  if(keys.has(brickGreenKey)) {
    const {box}=site(brickGreenKey,brickAxis);
    for(const [u,v,h] of greenTrees)box(u,v,h*.068,h*.068,h*.389);
  }
}
