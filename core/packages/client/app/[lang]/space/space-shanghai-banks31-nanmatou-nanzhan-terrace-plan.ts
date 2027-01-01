import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import type { Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Plan, Point } from './space-shanghai-block';

export const terraceKey='nanmatouNanzhanTerrace';
export const terraceSeatKey='nanmatouNanzhanBenches';
export const terraceTreeKey='nanmatouNanzhanTrees';
export const terraceY=-.663;
export const deckY=-.536;
export const hedgeY=-.553;

// East to west: running path, public terraces, lower promenade. The
// south crosswalk and northern service turn both stay clear. The west
// boundary is shared by the four contiguous paving areas on the river.
export const terracePaving:Plan=[
  [-235.152,119.426],[-225.854,114.232],[-83.834,109.545],[47.412,107.769],
  [51.413,109.956],[101.756,106.902],[101.536,120.228],[47.567,122.157],
  [20.862,122.847],[-147.441,127.537],[-211.771,128.182],[-213.68,121.75],
  [-235.152,121.429],
];
function edgeV(u:number,points:Plan) {
  let j=1;
  while (j<points.length-1&&u>points[j][0]) j++;
  const [a,v]=points[j-1],[b,w]=points[j];
  return v+(w-v)*(u-a)/(b-a);
}
const running=terracePaving.slice(1,6),outer=terracePaving.slice(6,11).reverse();
export const terraceOuter=(u:number)=>edgeV(u,outer);
const terraceInner=(u:number)=>edgeV(u,running)+(u<=47.412?1.416:.245);
function band(a:number,b:number,east:(u:number)=>number,west:(u:number)=>number):Plan {
  return [[a,east(a)],[b,east(b)],[b,west(b)],[a,west(a)]];
}

// Two groups of four grassy steps visible from both banks. Each tread
// returns around the ends and the back, leaving a clear margin beyond
// the first riser. No unmodelled drop from the highest lawn to the path.
export const terraceSteps=[[-89.443,-62.679],[23.374,44.968]].flatMap(([a,b])=>
  Array.from({length:4},(_,i)=>{
    const low=a+i*.482,high=b-i*.482;
    const east=(u:number)=>terraceInner(u)+1.197+.437*i;
    const west=(u:number)=>terraceOuter(u)-.929-i*2.339;
    const base=band(low,high,east,west);
    const inside=(u:number)=>Math.max(east(u)+.14,west(u)-1.858);
    const lawn=band(low+.386,high-.386,inside,u=>west(u)-.189);
    const y=terraceY+.119*(i+1);
    return {base,lawn,y};
  })
);
export const terraceDecks=[[-117.669,-93.436],[-24.276,5.924],[48.817,65.911]].map(([a,b])=>{
  const wood=band(a,b,u=>terraceOuter(u)-6.066,u=>terraceOuter(u)-.208);
  return {wood,a,b};
});
const terracePlanting:[number,number,boolean][]=[
  [-210.27,-179.27,false],[-145.681,-118.136,false],[-117.669,-93.436,true],
  [-59.162,-24.675,false],[-24.276,5.924,true],[6.424,20.328,false],
  [49.636,65.911,true],[66.382,100.643,false],
];
export const terraceBeds=terracePlanting.map(([a,b,deck])=>
  band(a,b,terraceInner,u=>terraceOuter(u)-(deck?6.319:.258))
);
export const terraceRailTop=.641;
export const terraceRails=terraceDecks.map(({a,b}):Plan=>[
  [a+.112,terraceOuter(a+.112)-.421],[b-.112,terraceOuter(b-.112)-.421],
]);
export const benchPads:Plan[]=[
  [[11.973,105.279],[14.802,105.263],[14.886,107.059],[11.932,107.135]],
  [[34.105,103.016],[39.771,103.199],[39.668,105.248],[34.036,105.064]],
];
export const seatY=-.646;

export const terraceTrees:[number,number,number,number][]=[
  [-206.634,120.614,8.137,2.456],[-200.193,124.86,7.951,2.189],
  [-191.763,117.593,7.947,2.341],[-187.892,123.623,8.123,2.757],[-182.556,118.197,7.731,2.452],
  [-142.13,120.63,7.9,2.882],[-133.56,119.66,7.66,2.777],[-128.461,123.238,8.55,2.718],
  [-123.973,116.71,7.461,2.886],[-100.381,116.099,6.119,1.953],
  [-56.19,115.362,7.378,2.484],[-49.979,121.927,7.984,3.033],
  [-45.268,116.474,8.011,2.841],[-38.381,120.392,8.531,3.109],
  [-31.748,114.688,7.77,2.854],[-28.16,120.576,7.339,2.732],
  [9.863,118.121,7.338,2.539],[16.579,115.286,7.496,2.611],
  [52.736,112.449,6.428,1.804],[68.841,114.093,7.747,2.656],
  [78.616,113.776,7.976,2.864],[89.659,112.732,7.711,2.694],[96.431,116.875,7.877,2.599],
];

export const hasTreeStakes=(i:number)=>i%3===0||i===11||i===22;

// OSM nodes 9406493418 and 9406472315 are paired next to the rose
// garden. Move 9406493417 inland by 1.7 m to stay off the running path.
export const gardenSeats:Point[]=[[13.405,105.932],[35.81,104.011],[38.23,104.101]];
export const deckSeats=terraceDecks.flatMap(({b},i)=>{
  // Pull the first pair back far enough that the diagonal approach
  // from the northern grass stair passes between the two seats.
  const u=b-(i===0?3.582:1.876);
  return [1.537,4.794].map((d):Point=>[u,terraceOuter(u)-d]);
});

export function bindTerracePaving(terrain:Paving,keys:ReadonlySet<string>) {
  const at=siteAxis(nanzhanAxis);
  const pave=(shape:Plan,y:number)=>terrain.addPaving(shape.map(q=>at(...q)),()=>y);
  if (keys.has(terraceKey)) {
    pave(terracePaving,terraceY);
    for (const {base,y} of terraceSteps) pave(base,y);
    for (const {wood} of terraceDecks) pave(wood,deckY);
    for (const bed of terraceBeds) pave(bed,hedgeY);
    for (const bench of benchPads) pave(bench,seatY);
  }
}
export function bindTerraceGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(terraceSeatKey)) {
    const {box}=site(terraceSeatKey,nanzhanAxis);
    for (const [u,v] of gardenSeats) box(u,v,1.911,.689,.933);
    for (const [u,v] of deckSeats) box(u,v,.689,1.911,1.118);
  }
  if (keys.has(terraceTreeKey)) {
    const {box}=site(terraceTreeKey,nanzhanAxis);
    for (const [i,[u,v,h]] of terraceTrees.entries()) {
      const span=hasTreeStakes(i)?Math.min(2.622,h*.314):h*.068;
      box(u,v,span,span,h*.362);
    }
  }
}
