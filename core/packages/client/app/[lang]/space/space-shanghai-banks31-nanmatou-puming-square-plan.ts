import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Plan, Point } from './space-shanghai-block';

export const squareKey='nanmatouPumingSquare';
export const squareTreesKey='nanmatouPumingTrees';
export const squareY=-.626,gutterY=-.657,squareTurf=-.517;

// This pedestrian apron connects the inner service junction to the upper
// promenade. Northern returns follow No. 5 and its row of parking stalls.
// Keep the circular head of 501398750 clear down to its paving edge.
export const square:Plan=[
  [-64.041,15.485],[-61.894,91.943],[-56.655,92.042],[-56.655,105.202],
  [-91.881,105.888],[-100.462,105.949],[-100.425,69.494],
  [-102.557,69.507],[-104.403,22.692],[-104.462,17.284],
];
export const squareGutters:Plan[]=[
  [[-61.958,92.021],[-64.107,15.575],[-64.042,15.455],[-63.225,15.445],
    [-61.212,89.966],[-61.139,90.354],[-60.967,90.722],[-60.593,91.197],
    [-60.286,91.446],[-59.937,91.627],[-59.555,91.729],[-59.364,91.748],
    [-58.951,91.742],[-58.375,91.588],[-57.887,91.251],[-57.616,90.953],
    [-57.384,90.621],[-57.236,90.219],[-56.664,90.224],[-56.665,92.103]],
  [[-100.484,105.793],[-91.882,105.825],[-56.612,105.129],[-56.614,105.338],
    [-72.773,105.579],[-91.915,106.081],[-100.469,106.364]],
  [[-104.483,17.251],[-64.042,15.455],[-64.107,15.575],[-104.476,17.386]],
];
export const quayMat:Plan=[
  [-89.319,82.513],[-67.309,82.416],[-67.169,104.872],[-89.148,105.337],
];
export const matY=squareY+.021;
export const plazaBeds:Plan[]=[
  [[-73.128,25.921],[-67.121,26.113],[-65.976,30.046],[-67.148,31.438],
    [-70.061,31.904],[-72.128,30.676]],
  [[-71.272,36.471],[-66.716,36.412],[-66.513,49.041],[-71.01,49.382]],
  [[-71.379,52.142],[-66.913,51.966],[-66.534,69.714],[-70.399,70.169]],
  [[-70.814,74.72],[-66.718,74.717],[-66.046,79.133],[-66.827,81.08],
    [-68.923,81.079],[-70.748,79.394]],
  [[-91.191,28.935],[-86.266,28.211],[-86.008,32.986],[-90.884,33.119]],
  [[-91.676,36.014],[-87.317,35.927],[-87.624,49.946],[-91.683,49.841]],
  [[-92.662,52.817],[-87.606,52.744],[-87.617,66.124],[-92.31,66.565]],
  [[-98.742,70.951],[-91.142,70.482],[-86.493,74.794],[-85.943,80.351],
    [-90.334,80.622],[-91.979,77.554],[-98.634,77.379]],
  [[-99.308,82.119],[-92.774,82.157],[-92.229,95.782],[-92.348,104.961],
    [-98.745,104.975]],
  [[-61.09,93.29],[-57.721,92.862],[-57.233,103.132],[-58.557,104.581],[-61.027,103.646]],
];
export const plazaTrees:[number,number,number,number][]=[
  [-69.618,28.293,6.879,2.352],[-69.248,38.547,7.124,2.817],[-68.697,45.651,6.779,2.418],
  [-69.368,54.349,7.729,2.467],[-68.641,65.952,7.346,2.464],[-68.406,77.511,7.698,2.366],
  [-88.218,30.776,7.316,2.739],[-89.03,37.627,6.189,2.173],[-89.415,45.83,7.227,2.554],
  [-89.938,55.513,7.514,2.683],[-88.981,63.364,6.588,2.295],[-88.779,77.563,6.783,2.752],
  [-95.997,74.502,8.137,2.831],[-95.498,85.981,7.619,2.77],[-96.428,94.086,7.753,2.669],
  [-95.934,101.966,7.644,2.812],[-59.271,95.384,5.787,1.894],[-59.128,101.077,6.01,2.197],
];
export const plazaLights:Point[]=[
  [-67.637,30.75],[-67.186,48.242],[-67.183,69.312],[-91.786,65.896],
  [-90.992,49.239],[-90.228,32.669],[-60.536,99.23],[-92.777,99.218],
];
// Short garden lamps sit just inside the planted margin.
export const squareMarkers:Point[]=[
  [-71.976,29.65],[-70.933,40.267],[-70.831,46.761],
  [-70.874,57.936],[-70.348,66.635],[-70.288,78.284],
  [-86.379,30.737],[-87.763,40.024],[-87.947,47.366],
  [-87.993,55.946],[-87.983,63.936],[-86.631,78.013],
];
export function bindSquarePaving(terrain:Paving,keys:ReadonlySet<string>) {
  if(!keys.has(squareKey))return;
  const at=siteAxis(nanzhanAxis);
  const pad=(plan:Plan,y:number)=>terrain.addPaving(pavingJoint(plan).map(q=>at(...q)),()=>y);
  pad(square,squareY);
  pad(quayMat,matY);
  for(const gutter of squareGutters) pad(gutter,gutterY);
  for(const soil of plazaBeds) pad(soil,squareTurf);
}
export function bindSquareGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if(keys.has(squareKey)) {
    const {box}=site(squareKey,nanzhanAxis);
    for(const [u,v] of plazaLights) box(u,v,.218,.218,5.386);
    for(const [u,v] of squareMarkers) box(u,v,.189,.189,1.278);
  }
  if(keys.has(squareTreesKey)) {
    const {box}=site(squareTreesKey,nanzhanAxis);
    for(const [u,v,h] of plazaTrees) box(u,v,h*.043,h*.043,h*.394);
  }
}
