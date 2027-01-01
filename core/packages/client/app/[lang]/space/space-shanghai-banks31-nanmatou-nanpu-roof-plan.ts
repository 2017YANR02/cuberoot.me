import { pavingJoint, type Paving } from './space-shanghai-banks31-nanmatou-nanpu-paving';
import type { Plan, Point } from './space-shanghai-block';

// The 2018 park aerial shows a rust-coloured front below an angular grass
// bank. These are sections in the frame of way 1020014625. u runs along
// that road, v goes towards Shibo Avenue, h is a world elevation.
export const turfRoofKey = 'nanmatouNanpuRoof';
export type RoofVertex = [u:number,v:number,h:number];
export const turfRows: RoofVertex[][] = [
  [
    [107.271,6.847,5.257],[118.35,8.284,5.172],[124.857,9.16,5.317],
    [137.857,10.852,5.273],[148.814,12.233,5.161],[152.174,10.17,5.003],
    [165.619,1.316,4.511],[180.734,8.176,4.231],
  ],[
    [106.735,25.043,4.681],[118.43,26.776,5.942],[121.744,27.353,5.927],
    [132.812,33.631,5.83],[146.833,27.883,5.731],[150.152,26.664,5.725],
    [164.619,22.444,5.262],[182.14,25.423,4.521],
  ],[
    [106.469,28.428,4.678],[118.313,30.262,5.941],[121.553,30.812,5.918],
    [132.451,37.328,5.822],[147.257,31.433,5.723],[150.601,30.229,5.716],
    [164.633,26.107,5.256],[182.453,28.978,4.512],
  ],[
    [106.327,52.246,2.886],[127.461,54.042,3.166],[130.973,54.134,3.153],
    [139.139,50.331,3.754],[154.35,49.418,3.947],[157.763,49.31,3.921],
    [170.739,48.237,3.697],[185.365,54.851,2.776],
  ],[
    [106.178,72.832,.613],[119.766,73.751,1.18],[123.379,73.738,1.226],
    [135.597,66.11,1.875],[144.42,66.852,2.179],[147.86,67.239,2.137],
    [169.533,70.239,1.028],[186.383,67.899,.912],
  ],[
    [108.773,89.72,-.647],[122.665,91.17,-.647],[126.234,91.315,-.647],
    [136.892,92.356,-.647],[153.346,92.52,-.647],[156.901,92.597,-.647],
    [167.861,90.565,-.647],[180.787,87.239,-.647],
  ],
];
export const roofWall: Plan = [...turfRows[0],...turfRows[1].slice().reverse()].map(([x,z])=>[x,z]);
export const roofWallHeight = 6.592;

// The earth ramp folds twice. Split each quadrilateral on precisely the
// same diagonal as its rendered triangles so a crest cannot cut into feet.
export function eachFacet(visit: (row: number,col: number,a: RoofVertex,b: RoofVertex,c: RoofVertex)=>void) {
  for (let j=0; j<turfRows.length-1; j++) {
    for (let i=0; i<turfRows[j].length-1; i++) {
      const a = turfRows[j][i], b = turfRows[j][i+1], c = turfRows[j+1][i+1], d = turfRows[j+1][i];
      visit(j,i,a,d,c);
      visit(j,i,a,c,b);
    }
  }
}

export function bindRoofPaving(terrain: Paving, at: (u:number,v:number)=>Point) {
  eachFacet((_j,_i,a,b,c)=>{
    const A = at(a[0],a[1]), B = at(b[0],b[1]), C = at(c[0],c[1]);
    const dx=B[0]-A[0], dz=B[1]-A[1], px=C[0]-A[0], pz=C[1]-A[1];
    const area = dx*pz-px*dz;
    const hx = ((b[2]-a[2])*pz-(c[2]-a[2])*dz)/area;
    const hz = ((c[2]-a[2])*dx-(b[2]-a[2])*px)/area;
    terrain.addPaving(pavingJoint([A,B,C]),(x,z)=>a[2]+hx*(x-A[0])+hz*(z-A[1]));
  });
}
