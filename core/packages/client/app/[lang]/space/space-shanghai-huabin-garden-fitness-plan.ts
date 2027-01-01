import type { Plan, Point } from './space-shanghai-block';
import { paving } from './space-shanghai-huabin-garden-paths';
import { frame } from './space-shanghai-huabin-garden-play-plan';
import { cubic } from './space-xuhui-survey';

// Northwest exercise court. The lattice roof runs along the bank. Only
// the columns and their built-in benches obstruct the covered footpath.
export const fitnessAngle=.41;
export const fitnessOrigin: Point=[-5135.1,12270];
export const fitnessPoint=frame(fitnessOrigin,fitnessAngle);
const lip=11.628;
const fitnessPad: Plan=[
  [-3.2,-8.8],[-1,-12.8],[7.24,-12.8],[11.19,-6.45],
  [11.19,7.76],[6.08,lip],[-5.97,lip],[-3.2,7.83],
];
export const fitnessPaving=fitnessPad.map(([u,v])=>fitnessPoint(u,v));
export const fitnessBays=[-5.92,-2.96,0,2.96,5.92];
export const fitnessSides=[-1.39,1.39];
// Separate stone ends carry each pair of seat boards. Derive both the
// visible bench and its contact rectangle from the space between columns.
export const fitnessSeats=fitnessBays.slice(1).map((v,i)=>(fitnessBays[i]+v)/2);
export const fitnessSeat={width:.493,length:1.461,leg:.617,height:.478};
export const fitnessEave=3.026;
export const fitnessGrid={across:.498,along:.521,origin:-.056};
export const fitnessBed={u:-4.14,v:0,w:1.94,d:15.46};
export const fitnessMat={u:5.95,v:0,w:8.09,d:11.88};
// The river-facing photographs show a second canopy behind the raised
// bed, well back from the benches. Keep the paving and both ends open.
export const fitnessGrove=[
  [-8.47,-5.64,6.67,2.97],[-8.75,1.43,7.89,3.12],[-8.17,6.84,6.5,2.36],
  [-12.96,-10.83,8.48,3.36],[-14.1,-3.33,9.42,3.93],[-13.38,3.61,8.59,3.8],
  [-9.34,-13.68,8.31,3.5],[-10.88,8.45,6.13,2.98],
].map(([u,v,h,r])=>({pt:fitnessPoint(u,v),h,r}));
export const fitnessGear={
  ladder:[5.315,.353,1.573,1.184,2.61],
  wheels:[9.15,-4.11,1.375,.76,1.67],
  swing:[6.65,-4.797,2.21,.76,1.43],
  twist:[9.04,-1.92,.91,1.35,1.24],
  pull:[4.19,-4.46,1.25,.54,2.42],
} as const;
// The diagonal stripes and upright planting pots show at both ends
// of the rubber surface in the oblique photograph from over the canal.
export const fitnessPots:[Point,number][]=[];
for(const side of [-1,1]) for(const u of [-1.47,3.29,8.44])
  fitnessPots.push([fitnessPoint(u,side*6.861),paving]);

// The small round blue pad straddles the join of the downward and
// river-facing pictures. Locate it from the two rows of planters and
// the visible outer arc. Only the base and a thin upright can be resolved.
const at=fitnessPoint;
export const roundOrigin=at(-5.45,16.84);
export const roundPoint=frame(roundOrigin,fitnessAngle);
const padRadius=3.99;
export const roundTop=paving+.022;
export const roundPad:Plan=Array.from({length:64},(_,i)=>
  roundPoint(padRadius*Math.cos(i*Math.PI/32),padRadius*Math.sin(i*Math.PI/32)));
export const roundPost=roundPoint(-1.79,-.41);
const shoe=frame(roundPost,fitnessAngle);
export const roundShoe=Array.from({length:12},(_,i)=>
  shoe(.437*Math.cos(i*Math.PI/6),.437*Math.sin(i*Math.PI/6)));
export const postHead=roundTop+4.04;

// Use the base court's edge as the last side of this separate surface.
// The drawn border stops before the pedestrian route.
const outer=5.36;
export const roundRim: Plan=[
  ...cubic(fitnessPad[5],[5.27,16.22],[.34,22.2],[-5.45,22.2],23)
    .map(([u,v])=>at(u,v)),
  ...Array.from({length:29},(_,i)=>{
    const t=Math.PI/2+2.89*(i+1)/29;
    return roundPoint(outer*Math.cos(t),outer*Math.sin(t));
  }),
];
export const roundApron:Plan=[...roundRim,fitnessPaving[6]];
