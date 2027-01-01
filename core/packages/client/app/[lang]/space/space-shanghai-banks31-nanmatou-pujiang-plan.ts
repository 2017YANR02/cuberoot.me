import { siteAxis, type SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import type { Plan } from './space-shanghai-block';

export const pujiangKey='nanmatouPumingSix';
export const mansardKey='nanmatouPumingMansard';
export const porticoKey='nanmatouPumingPortico';
export const stairKey='nanmatouPumingEscape';
export const sixPoint=siteAxis(nanzhanAxis);

// Tile 2435 places the glass dining rooms in 615057 and 614586.
// Keep the five visible storeys and the offset NE stair tower together
// along the riverside path. South of this block is an open terrace.
export const north=-53.795,south=-27.918,east=86.141,west=98.962;
export const towerEnd=-46.287,towerEast=85.501,towerWest=91.818;
export const towerU=(north+towerEnd)/2,towerV=(towerEast+towerWest)/2;
export const pujiangCourt=-.619;
export const diningFloor=pujiangCourt+3*.149;
export const gallery=10.591,stoneTop=15.131,roofTop=19.424,towerTop=20.778;

// The entry faces the avenue of trees. The lower step starts clear of
// the shared street. Both the foot surface and the visible trim use
// these exact depths, including the level area under the canopy.
export const entrySteps=[.357,.357,1.741].map((depth,i,a)=>{
  const far=towerEast-.162-a.slice(i).reduce((n,d)=>n+d,0);
  const half=i===2?2.151:2.013;
  const near=far+depth;
  return {y:pujiangCourt+.149*(i+1),far,near,half,shape:[
    [towerU-half,far],[towerU+half,far],[towerU+half,near],[towerU-half,near],
  ] as Plan};
});
export const porticoPosts=[towerU-2.491,towerU+2.491];
export const exitU0=north+.103,exitU1=exitU0+3.168,exitV0=west+.285,exitV1=103.971;
export const exitLevels=[diningFloor,3.199,6.584,gallery,stoneTop];
export const stoneFloor:Plan=[
  [north,towerWest],[towerEnd,towerWest],[towerEnd,east],
  [south,east],[south,west],[north,west],
];
export const porticoPlan:Plan=[
  [north,towerEast],[towerEnd,towerEast],[towerEnd,towerWest],[north,towerWest],
];

export function bindPujiangPaving(terrain:Paving,keys:ReadonlySet<string>) {
  if (keys.has(porticoKey)) {
    for (const {shape,y} of entrySteps)
      terrain.addPaving(pavingJoint(shape).map(v=>sixPoint(...v)),()=>y);
  }
}
export function bindPujiangGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if (keys.has(pujiangKey)) {
    const {wall}=site(pujiangKey,nanzhanAxis);
    // The column bases extend to the same line as the projecting sill.
    wall(roofTop,[
      [north-.207,towerWest],[towerEnd,towerWest],[towerEnd,east-.787],
      [south+.237,east-.787],[south+.237,west+.249],[north-.207,west+.249],
    ]);
  }
  if (keys.has(stairKey)) {
    const {block}=site(stairKey,nanzhanAxis);
    block(exitU0-.081,west+.249,exitU1+.081,exitV1+.081,stoneTop+1.108);
    block(north-.813,towerWest,north-.207,west+.031,18.756);
  }
  if (keys.has(porticoKey)) {
    const {block,box}=site(porticoKey,nanzhanAxis);
    block(north-.237,towerEast-.231,towerEnd,towerWest,towerTop);
    for(const u of porticoPosts) box(u,towerEast-1.997,.582,.582,4.114);
  }
}
