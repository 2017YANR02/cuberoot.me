import { between, length, offsetPoint, type Plan, type Point } from './space-shanghai-block';
import { bench } from './space-shanghai-huabin-garden-court';
import { tileFloor } from './space-shanghai-huabin-garden-inlays';
import { parkingBays } from './space-shanghai-huabin-garden-layout';
import {
  padAngle, pocketField, pocketLevel, pocketPad, pocketPadLevel, pocketParking, pocketPathLevel, pocketPaths,
  pocketSeatLevel, pocketSeats, pocketWalks,
} from './space-shanghai-huabin-garden-leaf-plan';
import { lawn } from './space-shanghai-huabin-garden-paths';
import type { Vec3 } from './space-state';
import { leaf, type Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

// The strips across each branch turn with the walk, unlike the continuous
// square grid at the widening. Clip the end of every run at the mitre.
function courses(p:Plot,path:Plan,width:number) {
  const half=width/2-.014;
  const left=path.map((_,i)=>offsetPoint(path,i,-half));
  const right=path.map((_,i)=>offsetPoint(path,i,half));
  const level=pocketPathLevel+.005;
  for(let i=1;i<path.length;i++) {
    const span=length(path[i-1],path[i]),n=Math.max(1,Math.round(span/.448));
    const pt=(row:Plan,t:number):Vec3=>{
      const [x,z]=between(row[i-1],row[i],t);
      return [x,level,z];
    };
    for(let j=0;j<n;j++) {
      const a=j/n+.008/span,b=(j+1)/n-.008/span;
      const k=(i+2*j)%7;
      p.quad(k<3?'sandstone':k===3?'rose':'curb',pt(left,a),pt(right,a),pt(right,b),pt(left,b));
    }
  }
}

// The canopy partly obscures the two ends of the grid in the older image.
// Use a single orientation and continue the visible repeat up to the rim.
function finish(i:number,j:number) {
  if(i%2 && j%2) return i<0 && j>=-3 ? 'stone-edge' : 'stone';
  if((i+j)%2) return (i+3*j)%5===0?'stone':'rose';
  return (2*i+j)%7===0?'curb':'sandstone';
}

export function pocketGarden(p:Plot,plants:Plants) {
  p.surface('rose','asphalt',0xb99b92,.033,.812,.027);
  p.surface('sandstone','concrete',0xc2afa1,.033,.811,.04);
  parkingBays(p,[pocketParking]);
  for(const {key,points,level} of pocketPaths) p.slab(key,points,lawn-.034,level);
  for(const {path,span} of pocketWalks) courses(p,path,span);
  tileFloor(p,pocketField,[-5185.076,12355.466],.064,pocketLevel+.004,.674,.014,finish);
  tileFloor(p,pocketPad,pocketPad[0],padAngle,pocketPadLevel+.004,.721,.012,
    (i,j)=>i===2 && j===1?'warm-flags':'curb');
  for(const {centre,yaw} of pocketSeats) bench(p,centre,yaw,pocketSeatLevel);

  // Low planting in the two wedges between paths. Keep the access to
  // the house open and the inner row clear of parking manoeuvres.
  const beds:Point[]=[
    [-5191.859,12353.643],[-5191.815,12355.268],[-5194.899,12356.618],
    [-5192.883,12361.084],[-5188.258,12361.954],[-5184.29,12341.397],
    [-5182.908,12338.536],[-5177.354,12337.493],[-5174.83,12337.88],
  ];
  for(const [x,z] of beds) {
    const r=.56+.326*p.random();
    plants.bush(x,lawn,z,r,.421+.294*p.random());
    for(let j=0;j<5;j++) {
      const a=j*1.257,span=r*.58;
      plants.tuft(j===3?leaf.silver:leaf.privet,x+span*Math.cos(a),lawn,z+span*Math.sin(a),
        r*1.06,.27+.242*p.random(),4,.164);
    }
  }
}
