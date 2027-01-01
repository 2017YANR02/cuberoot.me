import { avenuePalette } from './space-shanghai-huabin-street-avenue-road';
import { parkGround, parkHeight, parkKey, parkPoint, parkTrees } from './space-shanghai-huabin-street-shore-park-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import { streetTrees } from './space-shanghai-huabin-street-trees';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const huabinLongtengPark:ShanghaiSite={
  key:parkKey,ways:[],requires:[1303420409],
  build(_lots,material,font) {
    const p=new Plot(material,font,...shoreOrigin,'S1 riverside green');
    avenuePalette(p);
    p.surface('grass','turf',0x738848,.014,.957,.01);
    p.surface('stone','pavers',0xb5ad9d,.017,.87,.028);
    for(const {finish,face} of parkGround)p.tri(finish,...face);
    const {tree,plants}=streetTrees(p);
    for(const [u,v] of parkTrees) {
      const [x,z]=parkPoint(u,v),y=parkHeight(u,v);
      tree([x,y-.013,z],6.162+p.random()*2.183,2.128+p.random()*.791,5,'quay');
      for(const d of [-1,1]){
        const [a,b]=parkPoint(u+.645*d,v+.271);
        plants.tuft(leaf.silver,a,y,b,1.263,.287+.25*p.random(),4,.219);
      }
    }
    for(let v=13.54;v<52.96;v+=1.331){
      const u=-17.403+.127*Math.cos(v*.411),[x,z]=parkPoint(u,v);
      plants.tuft(leaf.privet,x,parkHeight(u,v),z,1.727,.545+.421*p.random(),4,.154);
    }
    plants.flush();
    return p.finish();
  },
};
