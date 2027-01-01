import { quayCourts } from './space-shanghai-huabin-garden-quay-courts';
import { gardenQuayEnd } from './space-shanghai-huabin-garden-quay-end';
import { quayLinks, quaySides, quaySurfaces, quayTrees } from './space-shanghai-huabin-garden-quay-plan';
import { leaf, Plants } from './space-xuhui-botany';
import type { Plot } from './space-xuhui-plot';

export function gardenQuay(p:Plot) {
  p.surface('grass','turf',0x70814a,0,.98,.006);
  for(const {key,points,level} of quaySurfaces) p.slab(key,points,-.814,level);
  for(const t of quayLinks)p.tri('flags',...t);
  for(const t of quaySides)p.tri('curb',...t);
  const plants=new Plants(p);
  for(const [i,[x,z,h,r]] of quayTrees.entries()) {
    plants.tree(i%3===0?'lime':'camphor',x,-.716,z,h,r);
    for(let j=0;j<4;j++) {
      const a=i*2.86+j*1.57;
      plants.tuft(j===1?leaf.silver:leaf.privet,x+.58*Math.cos(a),-.716,z+.58*Math.sin(a),
        .89,.29+.35*p.random(),4,.19);
    }
  }
  gardenQuayEnd(p,plants);
  quayCourts(p,plants);
  plants.flush();
}
