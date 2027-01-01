import { marinaTrees, riparianTrees, type RiverTree } from './space-shanghai-huabin-street-shore-riparian-plan';
import { marinaKey, riparianKey } from './space-shanghai-huabin-street-shore-retire';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

function riverTrees(p:Plot,axes:RiverTree[]) {
  const {tree,plants}=streetTrees(p);
  if(axes.some(t=>t.braced))p.surface('timber','wood',0x8b785e,.041,.799,.03);
  for(const [i,{point:[x,z],height,spread,braced}] of axes.entries()) {
    tree([x,-.732,z],height,spread,7,'bank');
    const phase=p.random()*6.283;
    if(braced){
      for(let k=0;k<3;k++){
        const a=phase+k*Math.PI*2/3;
        p.beam('timber',[x+.923*Math.sin(a),-.756,z+.923*Math.cos(a)],[x,1.924,z],.072,5);
      }
      continue;
    }
    for(let j=0;j<3;j++){
      const angle=phase+j*2.21,d=.61+.736*p.random();
      plants.tuft((i+j)%4===1?leaf.silver:leaf.privet,x+Math.sin(angle)*d,-.73,z+Math.cos(angle)*d,
        1.541+.54*p.random(),.782+.461*p.random(),5,.26);
    }
  }
  plants.flush();
}

export const huabinLongtengRiparian:ShanghaiSite={
  key:riparianKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,-4625,12168,'Chunshengang to S1 planting');
    riverTrees(p,riparianTrees);
    return p.finish();
  },
};

export const huabinLongtengMarinaGrove:ShanghaiSite={
  key:marinaKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,-4603,11738,'Longteng marina planting');
    riverTrees(p,marinaTrees);
    return p.finish();
  },
};
