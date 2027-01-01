import type { SiteWriter } from './space-shanghai-banks31-nanmatou-axes';
import { atBrick, brickAxis } from './space-shanghai-banks31-nanmatou-brick-plan';
import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan } from './space-shanghai-block';

export const brickBaysKey='nanmatouBrickBays';
export const brickCarsKey='nanmatouBrickCars';
export const brickDrive=-.64;
export const lotWest=2.217, lotEast=54.684;
export const bayStart=8.246, pitch=2.632, spaces=15;
export const bayEnd=bayStart+spaces*pitch;
export const parkingRows=[22.792,33.916,44.985];
export const carLampStations=[bayStart+pitch*6,bayStart+pitch*13];
export const fenceSide=47.796;

// The northern throat runs to the southern edge of service road
// 1518639308. Keep the east end short of both generations of piers.
// The opposite gate on way 584372388 stays a separate dead end.
export const brickLot:Plan=[
  [lotWest,19.854],[lotEast,19.854],[lotEast,2.005],[58.965,2.004],
  [58.319,17.31],[57.554,26.641],[lotEast,29.86],
  [lotEast,47.914],[lotWest,47.914],
];

// Three transverse rows are visible towards the two bridge legs. Keep
// the two through aisles and the corners of the end turns unoccupied.
// The transient vehicle positions are a sample, not a capacity survey.
const parked=[
  [2,2,1,1.479,'panel'],[2,8,-1,1.494,'shell'],
  [1,1,1,1.526,'ink'],[1,2,-1,1.712,'shell'],[1,4,1,1.668,'shell'],
  [0,6,1,1.466,'yellow-car'],[1,7,-1,1.694,'liner'],[1,9,-1,1.521,'ink'],
  [0,2,1,1.713,'ink'],[0,4,1,1.711,'shell'],[0,11,1,1.668,'panel'],
  [2,12,-1,1.494,'liner'],[1,13,1,1.552,'zinc'],
] as const;
export const brickCars=parked.map(([row,col,facing,height,coat],i)=>({
  row,col,
  u:bayStart+(col+.5)*pitch+.041*((i%3)-1),
  v:parkingRows[row]+.058*((i%4)-1.5),facing,
  width:1.815+.033*(i%3),length:4.393+.102*(i%4),height,coat,
}));

export function bindBrickBaysPaving(terrain:Paving,keys:ReadonlySet<string>) {
  if(keys.has(brickBaysKey))terrain.addPaving(pavingJoint(brickLot).map(q=>atBrick(...q)),()=>brickDrive);
}

export function bindBrickBaysGround(site:SiteWriter,keys:ReadonlySet<string>) {
  if(keys.has(brickBaysKey)) {
    const {block,box}=site(brickBaysKey,brickAxis);
    block(lotWest,fenceSide-.094,lotEast,fenceSide+.094,2.858);
    for(const u of carLampStations)box(u,20.081,.221,.221,4.113);
  }
  if(keys.has(brickCarsKey)) {
    const {box}=site(brickCarsKey,brickAxis);
    for(const {u,v,width,length,height} of brickCars)box(u,v,width+.054,length+.074,height);
  }
}
