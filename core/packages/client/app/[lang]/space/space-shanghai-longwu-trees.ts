import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { longwuVerges } from './space-shanghai-longwu-verges';
import { leaf, Plants } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

// Beyond the last street junction a single triangular prism per block
// was visible from the bus stop. Model trunks, separate crowns and verges.
export const longwuTrees: ShanghaiSite = {
  key: 'huabinLongwuTrees', ways: [], requires: [544164098],
  build(_lots, material, font) {
    const plot = new Plot(material, font, -4820, 12904, 'Longwu south avenue');
    const plants = new Plants(plot);
    plot.surface('verge','turf',0x688144,0,.98,.005);
    plot.surface('wood','bark',0x5f5140,.01,.95,.007);
    for (const [x,z,xx,zz,w,h] of longwuVerges) {
      const len = Math.hypot(xx-x, zz-z);
      const nx = (zz-z)/len, nz = (x-xx)/len;
      const k = w * .32;
      plot.slab('verge', [[x-nx*k,z-nz*k],[xx-nx*k,zz-nz*k],[xx+nx*k,zz+nz*k],[x+nx*k,z+nz*k]], -.99,-.708);
      const n = Math.round(len / 7.4);
      for (let i = 0; i < n; i++) {
        const s = (i + .35 + .3*plot.random()) / n;
        const u = x+(xx-x)*s, v = z+(zz-z)*s, height = h*(.88+.2*plot.random());
        const r = w*(.45+.09*plot.random()), phase = plot.random()*Math.PI*2;
        const tile = w > 6 ? leaf.camphor : leaf.plane;
        plot.taper('wood',[u,-.82,v],[u,height*.55,v],.32,.16,6);
        for (let j=0; j<5; j++) {
          const a = phase + j*Math.PI*.4;
          const du = Math.sin(a)*r*.54, dv = Math.cos(a)*r*.54;
          plot.taper('wood',[u,height*.27,v],[u+du,height*.56,v+dv],.14,.04,4);
          plants.spray(tile,'tree',u+du,height*.32,v+dv,1.47*r,height*.45,a,.7,plot.random()*.23);
          plants.spray(tile,'tree',u+du*.4,height*.6,v+dv*.4,1.56*r,height*.32,a+.42,r*.53,0,[0,1,0]);
        }
        for (let j=-1; j<=1; j++)
          plants.tuft(leaf.privet,u+j*nz*2.35,-.71,v-j*nx*2.35,3.1,.83+.2*plot.random(),4);
      }
    }
    plants.flush();
    return plot.finish();
  },
};
