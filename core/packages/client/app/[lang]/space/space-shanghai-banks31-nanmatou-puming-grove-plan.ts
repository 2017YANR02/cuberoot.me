import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { approachBeds, edgeWalkCorner, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { forecourt } from './space-shanghai-banks31-nanmatou-pujiang-court-plan';
import type { Plan } from './space-shanghai-block';

export const groveKey='nanmatouPumingGrove';
export const groveStemKey='nanmatouPumingGroveTrees';
export const groveSoil=-.618,groveY=-.654,treeGrateY=groveY+.027;
const east=approachBeds[0];
export const edgeWalk:Plan=[
  [-58.991,11.321],edgeWalkCorner,east[0],[-2.624,18.691],
  [-49.883,19.327],[-49.194,27.014],[-58.317,27.229],
];
// Share the edges of the park to the south and the No. 6 front court
// to the west. Leave the return to the cycle track clear of stems.
export const eastGrove:Plan=[
  ...edgeWalk.slice(2).reverse(),...east.slice(-4).reverse(),
  ...forecourt.slice(0,8).reverse(),[-57.131,80.131],
];

export const groveLamps:[number,number,number][]=[
  [-51.813,17.898,-0.804],[-34.271,17.615,-1.477],[-17.864,17.323,-1.475],
  [-4.763,17.117,-1.471],[-55.087,36.367,3.04],[-54.289,57.172,3.031],
  [-53.57,74.987,3.031],
];
export const groveBeacons:Plan=[
  [-33.112,63.182],[-25.135,69.846],[-12.839,68.384],
  [-8.613,66.915],[-9.438,44.78],[-22.116,43.318],
  [-32.161,50.443],
];

type Stem=[u:number,v:number,height:number,radius:number];
export const groveStems:Stem[]=[
  [-53.197,31.901,9.13,3.117],[-53.776,43.214,8.94,2.612],[-53.251,52.476,10.08,2.761],
  [-52.883,62.659,9.062,2.807],[-52.096,72.417,9.754,3.098],[-47.187,29.471,9.837,3.123],
  [-48.157,38.464,10.724,3.901],[-47.812,47.298,11.093,3.674],[-47.048,57.328,10.739,3.866],
  [-46.743,67.352,9.286,3.087],[-41.772,33.821,9.847,3.438],[-41.823,43.221,10.278,3.812],
  [-40.626,52.421,9.553,3.261],[-39.441,62.315,10.023,4.078],[-40.153,71.622,10.879,3.769],
  [-34.169,37.72,10.42,3.754],[-34.164,46.895,8.722,2.974],[-33.841,56.753,10.37,3.656],
  [-33.604,67.714,8.401,3.121],[-30.438,24.917,9.842,3.631],[-27.712,32.598,9.067,3.432],
  [-27.177,41.788,10.342,3.882],[-27.729,72.487,8.742,3.287],[-21.985,25.419,8.292,3.163],
  [-20.488,36.582,9.688,3.177],[-18.363,71.124,9.174,3.563],[-14.112,41.067,10.243,3.317],
  [-6.779,35.174,8.875,2.828],[-7.629,25.912,8.946,2.618],[-8.046,44.193,10.255,3.045],
];
export const pavingStems:Stem[]=[
  [-45.882,15.078,6.1,1.837],[-37.817,14.908,6.057,2.021],[-29.752,14.739,5.923,1.863],
  [-21.687,14.569,6.13,2.078],[-13.622,14.4,5.672,1.792],[-5.557,14.231,6.453,1.983],
];

export function bindPumingGrovePaving(terrain:Paving,keys:ReadonlySet<string>) {
  if(!keys.has(groveKey))return;
  const at=siteAxis(nanzhanAxis);
  terrain.addPaving(pavingJoint(edgeWalk).map(q=>at(...q)),()=>groveY);
  terrain.addPaving(pavingJoint(eastGrove).map(q=>at(...q)),()=>groveSoil);
}

export function bindPumingGroveGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if(keys.has(groveKey)) {
    const {box}=site(groveKey,nanzhanAxis);
    for(const [u,v] of groveLamps) box(u,v,.211,.211,5.374);
    for(const [u,v] of groveBeacons) box(u,v,.199,.199,.811);
  }
  if(keys.has(groveStemKey)) {
    const {box}=site(groveStemKey,nanzhanAxis);
    for(const [u,v,h] of [...groveStems,...pavingStems]) box(u,v,h*.043,h*.043,h*.381);
  }
}
