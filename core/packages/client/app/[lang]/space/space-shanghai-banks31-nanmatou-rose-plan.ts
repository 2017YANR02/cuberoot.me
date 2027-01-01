import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Plan, Point } from './space-shanghai-block';
import { offsetPoint } from './space-shanghai-plan-path';

export const roseGardenKey='nanmatouRoseGarden';
export const roseArchKey='nanmatouRoseArches';
export const roseY=-.517;
export const rosePetals:Plan[]=[
  [[51.285,93.932],[52.833,95.832],[53.053,97.321],[52.794,97.845],[51.159,98.426],
    [48.297,98.315],[45.866,97.108],[43.488,94.883],[42.013,92.572],[41.339,90.243],
    [41.793,89.923],[42.695,90.121],[49.815,93.008]],
  [[35.001,79.648],[36.394,77.642],[37.945,77.477],[45.296,79.003],[46.735,79.619],
    [47.603,80.617],[47.765,81.843],[47.28,83.746],[46.687,84.611],[45.765,84.755],
    [41.599,81.659],[38.594,80.754],[35.588,80.631],[35.007,80.231]],
  [[52.802,84.323],[55.318,88.099],[58.37,90.381],[58.78,91.665],[57.948,92.734],
    [56.547,92.348],[54.533,90.762],[51.677,87.241],[51.106,86.181],[50.882,84.361],
    [51.692,83.209]],
  [[56.188,85.554],[54.634,84.053],[53.5,82.305],[52.673,80.313],[52.866,79.516],
    [55.622,79.635],[57.165,81.968],[57.668,83.604],[57.49,85.345],[57.222,85.787]],
  [[61.555,83.972],[60.983,84.563],[60.474,84.603],[59.841,84.103],[58.258,81.368],
    [57.429,79.173],[60.262,78.88],[61.464,79.587],[62.014,82.575]],
  [[62.604,72.348],[62.318,73.579],[61.01,74.914],[59.929,75.46],[59.164,74.894],
    [58.895,74.018],[59.45,72.385],[61.396,71.923]],
  [[68.384,70.985],[64.807,74.045],[63.507,74.798],[62.974,74.671],[63.121,72.188],
    [62.706,71.677],[62.493,70.308],[63.227,69.152],[64.023,68.555],[66.325,67.425],
    [67.982,67.805],[69.098,69.347]],
  [[72.651,83.753],[71.567,85.048],[70.236,85.736],[68.686,85.935],[68.091,85.267],
    [68.312,83.156],[69.419,81.157],[70.074,81.064],[71.968,81.991],[72.55,82.54]],
  [[77.403,84.371],[77.048,87.711],[75.63,89.269],[72.509,91.332],[71.027,91.925],
    [69.439,92.133],[67.993,91.922],[65.182,90.637],[64.711,89.972],[64.818,89.326],
    [66.17,87.977],[66.936,87.702],[69.741,87.841],[71.968,86.95],[75.369,84.369],
    [76.751,82.349],[77.032,82.492]],
  [[83.075,88.027],[83.779,89.61],[83.58,90.525],[82.779,91.687],[79.281,94.661],
    [77.64,95.66],[75.977,96.278],[74.551,96.421],[72.839,96.139],[71.426,95.262],
    [71.46,94.623],[72.728,92.812],[75.151,90.837],[78.588,88.645],[81.848,87.561]],
  [[80.768,81.616],[81.061,77.38],[84.041,77.505],[85.928,77.994],[85.638,80.75],
    [83.261,83.821],[82.626,84.11],[81.411,83.751],[81.034,83.291]],
  [[87.73,88.726],[88.754,80.281],[89.262,78.574],[89.643,78.398],[91.039,79.497],
    [92.086,81.965],[95.163,85.887],[95.649,87.794],[95.475,88.961],[95.08,89.744],
    [93.315,90.911],[89.609,91.698],[88.195,91.425],[87.829,90.931]],
  [[83.68,65.949],[84.503,69.184],[84.364,69.658],[82.971,69.63],[80.626,68.536],
    [80.075,67.955],[80.099,66.601],[80.844,65.747],[82.953,65.492]],
];

// Stations along the little path between the two halves of the flower.
// This is the surveyed line of 1120280729. Keep the crossing clear at
// 67.828, 77.277 and the shop's existing entrance at 55.948, 78.283.
const steps:Plan=[
  [67.828,77.277],[70.642,77.05],[76.471,75.252],[80.939,74.952],
  [89.5,76.015],[96.707,79.024],[100.45,80.794],
];
export function roseStep(u:number) {
  const j=steps.findIndex(([x])=>x>u);
  const [x,v]=steps[j-1],[end,z]=steps[j],pitch=(z-v)/(end-x);
  return {v:v+(u-x)*pitch,a:Math.atan(pitch)};
}
export const roseBorders=[-1,1].map(side=>{
  // Keep just the changes in direction. Intermediate collinear samples
  // can yield zero-area triangles on the two planar bedding faces.
  const path:Plan=[71.66,76.471,80.939,89.5,93.476].map(u=>[u,roseStep(u).v]);
  const edge=(d:number):Plan=>path.map((_,i)=>offsetPoint(path,i,d*side));
  return [...edge(1.413),...edge(2.038).reverse()];
});
export const borderY=-.545;
export const portalSpring=.578;
export const portalRadius=1.723;
export const portalEnd=Math.acos((-.747-portalSpring)/portalRadius);
export const archFoot=portalRadius*Math.sin(portalEnd);
export const roseFrames=[91.533,88.414,85.236,82.21,79.15,76.136,73.08].map(u=>{
  const v=roseStep(u).v;
  const a=Math.atan2(roseStep(u+.82).v-roseStep(u-.82).v,1.64);
  const c=Math.cos(a),s=Math.sin(a);
  const place=(t:number,d:number):Point=>[u+t*c-d*s,v+t*s+d*c];
  return {u,v,place};
});
export function bindRoseArch(site:SiteWriter,keys:ReadonlySet<string>) {
  if (!keys.has(roseArchKey)) return;
  const {wall}=site(roseArchKey,nanzhanAxis);
  for (const {place} of roseFrames) for (const side of [-1,1]) {
    const a=side*(archFoot-.071),b=side*(archFoot+.441);
    wall(2.012,[place(-.474,a),place(.474,a),place(.474,b),place(-.474,b)]);
  }
}
export function bindRoseSoil(terrain:Paving,keys:ReadonlySet<string>) {
  if (!keys.has(roseGardenKey)) return;
  const at=siteAxis(nanzhanAxis);
  for (const border of roseBorders) terrain.addPaving(border.map(q=>at(...q)),()=>borderY);
  for (const bed of rosePetals) terrain.addPaving(bed.map(q=>at(...q)),()=>roseY);
}
