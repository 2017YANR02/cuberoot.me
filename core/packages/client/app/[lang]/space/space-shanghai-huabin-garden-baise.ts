import { ShapeUtils, Vector2 } from 'three';
import { between, length, type Plan } from './space-shanghai-block';
import {
  baiseCarpark, baiseGrass, baisePad, baiseSoil, baiseTrees, fieldLot,
  meadow, southBelt, wallEdge, wallHeight, walls, westField, westPad,
} from './space-shanghai-huabin-garden-baise-plan';
import { contains } from './space-shanghai-sightlines';
import type { Vec3 } from './space-state';
import { leaf, Plants } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading, pathDistance } from './space-xuhui-survey';

// West of the open grass the April image shows bare earth and several
// irregular ribbons of pale aggregate. No building use is inferred.
const worn: Plan[]=[
  [[-5281.4,12079.2],[-5277.8,12073.8],[-5266.2,12067.2],[-5259.6,12067.7],
    [-5259.4,12071.4],[-5270.1,12081.6],[-5279.6,12083.9]],
  [[-5270.7,12113.5],[-5267.1,12108.4],[-5258.6,12103.7],[-5244.5,12102.6],
    [-5222.9,12098.4],[-5213.8,12101.4],[-5208.2,12108.2],[-5214.3,12108.8],
    [-5221.7,12107.2],[-5242.9,12116.1],[-5253.6,12114.3],[-5265.3,12120.3]],
  [[-5227.4,12050.5],[-5222.8,12045.3],[-5214.8,12064.6],[-5202.2,12094.9],
    [-5205.8,12094.5],[-5217.3,12072.2]],
];
function lot(p:Plot) {
  // Cut the aggregate patches out of the earth. Slightly raised overlays
  // would lose depth precision in the south-to-north aerial view.
  const ring=(plan:Plan)=>plan.map(([x,z])=>new Vector2(x,z));
  const surface:Vec3[]=[westField,...worn].flat().map(([x,z])=>[x,baiseSoil,z]);
  for (const [i,j,k] of ShapeUtils.triangulateShape(ring(westField),worn.map(ring))) {
    p.tri('earth',surface[i],surface[k],surface[j]);
  }
  p.slab('pad',westPad,-.83,baisePad);
  for (const patch of worn) p.slab('grit',patch,-.785,baiseSoil);
  p.slab('compacted',fieldLot,-.84,baiseCarpark);
  // Keep both aisles empty. The end lines are estimated from clusters
  // of parked vehicles and retained only within the visible hardstand.
  for (const [x,z,n,rows] of [
    [-5181.8,11986.1,8,2],[-5165.24,11980.6,10,2],[-5148.58,11974.6,14,1],
  ]) {
    const yaw=-.035;
    for (let i=0;i<rows;i++) for (let j=0;j<=n;j++) {
      const [u,v]=offset(x,z,yaw,i*5.2,j*2.59);
      p.box('line',u,baiseCarpark+.008,v,4.93,.008,.117,yaw);
    }
  }
  for (const run of walls) {
    const top=baiseGrass+wallHeight;
    p.slab('panel',wallEdge(run),baiseGrass-.104,top);
    p.line('cap',run,top+.021,.262,.069);
    for (let i=1;i<run.length;i++) {
      const a=run[i-1],b=run[i],yaw=heading(a,b),n=Math.ceil(length(a,b)/5.64);
      for (let j=0;j<n;j++) {
        const [x,z]=between(a,b,j/n);
        p.box('cap',x,top-wallHeight/2,z,.087,wallHeight,.273,yaw);
      }
    }
  }
}

function grass(p: Plot, plants: Plants) {
  p.slab('rough',meadow,-.902,baiseGrass);
  p.slab('belt',southBelt,-.902,baiseGrass);
  const edge=[...meadow,meadow[0]];
  // Sparse grass on the broad lot. Vary the spacing and growth across
  // the original dark patch south of the parking strip.
  for (let i=0;i<274;i++) {
    const x=-5244+p.random()*183, z=11946+p.random()*163;
    if (!contains(meadow,x,z) || pathDistance(x,z,edge)<2.26) continue;
    const green=Math.hypot(x+5167,z-12036)<23;
    const n=green?9:3;
    for (let j=0;j<n;j++) {
      const [a,b]=offset(x,z,j*2.4,.33+p.random()*1.72,0);
      plants.tuft(green && j%3===0?leaf.privet:leaf.blade,a,baiseGrass,b,
        .92+p.random()*1.67,.207+p.random()*(green?.476:.269),3,.193);
    }
  }
  // Only the darker strip along Shangzhong Road carries a continuous
  // canopy. Keep all trunks to the west of the Longwu junction.
  for (const [i,{pt:[x,z],h,r}] of baiseTrees.entries()) {
    plants.tree(i%5===1?'lime':'camphor',x,baiseGrass,z,h,r);
    for (let j=0;j<6;j++) {
      const [a,b]=offset(x,z,-.39,(j-2.5)*1.32,(p.random()-.5)*4.83);
      if (!contains(southBelt,a,b)) continue;
      plants.tuft(i%5===3?leaf.spiraea:leaf.privet,a,baiseGrass,b,2.58,
        .72+.59*p.random(),4,.247);
    }
  }
}

export function baiseField(p:Plot) {
  p.surface('rough','verge',0x647345,0,.947,.006);
  p.surface('belt','verge',0x4b633d,0,.947,.006);
  p.surface('earth','verge',0x9f8e6e,.009,.982,.006);
  p.surface('pad','concrete',0xb9ab94,.021,.9,.022);
  p.surface('compacted','asphalt',0xab9d8c,.023,.92,.017);
  p.surface('grit','asphalt',0x9b9e95,.034,.87,.017);
  p.surface('panel','concrete',0x999990,.034,.82,.021);
  p.surface('cap','aluminium',0x737d7e,.28,.62,.036);
  p.surface('bark-ridge','bark',0x695843,.01,.93,.012);
  p.paint('line',0xe9e6dc,.019,.84,.034);
  const plants=new Plants(p);
  lot(p);
  grass(p,plants);
  plants.flush();
}
