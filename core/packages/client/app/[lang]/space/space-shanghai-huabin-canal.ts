import { canalCourses, canalPlanting } from './space-shanghai-huabin-garden-shore-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// The stone coping, shaded verge and trees belong to the bank, not to
// the water mesh. Its only surface is the city's animated river.
export const huabinCanal: ShanghaiSite = {
  key: 'huabinChunshengang', ways: [], requires: [544164098,1302204177],
  build(_lots,material,font) {
    const p=new Plot(material,font,-5200,12386,'Chunshengang west embankment');
    const plants=new Plants(p);
    p.surface('stone','concrete',0x807f78,.03,.86,.012);
    p.surface('cap','concrete',0xc2c1b4,.025,.79,.025);
    p.surface('lawn','turf',0x70814a,0,.98,.006);
    p.surface('bark-ridge','bark',0x625039,.01,.96,.009);
    for(const {key,points,bottom,level} of canalCourses) p.slab(key,points,bottom,level);
    for(const [count,{grass:[u,v],tree}] of canalPlanting.entries()) {
      plants.tuft(count%4?leaf.privet:leaf.blade,u,-.735,v,2.6,.58+ .44*p.random(),4);
      if(!tree) continue;
      const [x,z]=tree;
      plants.tree(count%6===0?'willow': count%10===4?'plane':'camphor',
        x,-.72,z,6.6+4.1*p.random(),2.65+.95*p.random());
    }
    plants.flush();
    return p.finish();
  },
};
