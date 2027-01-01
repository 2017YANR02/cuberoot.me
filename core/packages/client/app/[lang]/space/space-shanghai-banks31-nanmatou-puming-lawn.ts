import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import {
  cycleApron, cycleApronY, doorPots, hallAxis, hallFloor, hallPoint, hallWay, riverSkirt, skirtY,
  weddingBeds, weddingLawnKey, weddingTrees,
} from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const weddingCourt:ShanghaiSite={
  key:weddingLawnKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...hallPoint(39.11,8.461),'Puming wedding courtyard');
    const {box,slab,point,line,plants}=parkEdge(p,hallAxis);
    const soil=hallFloor+.094;
    for (const lawn of weddingBeds) {
      slab('turf',lawn,soil);
      line('curb',lawn,soil-.057,.137,.175,true);
    }
    for (const [i,[u,v]] of weddingTrees.entries()) {
      const [x,z]=point(u,v);
      plants.tree(i%2?'lime':'plane',x,soil,z,5.606+p.random()*.876,1.336+p.random()*.434,false,true);
      for (let j=0;j<7;j++) {
        const a=2.428*j,d=.591+.185*p.random(),[px,pz]=point(u+d*Math.cos(a),v+d*Math.sin(a));
        plants.tuft(leaf.blade,px,soil,pz,.712,.267+p.random()*.241,4,.194);
      }
    }
    // The fixed urns sit off the checkerboard and off the bottom riser.
    for (const [u,v] of doorPots) {
      const [x,z]=point(u,v);
      box('ink',u,v,hallFloor+.051,.621,.612,.124);
      p.taper('ink',[x,hallFloor+.1,z],[x,hallFloor+.786,z],.412,.725,12);
      p.taper('zinc',[x,hallFloor+.704,z],[x,hallFloor+.812,z],.763,.762,12);
      plants.bush(x,hallFloor+.769,z,.527,.651);
      for (let i=0;i<5;i++) {
        const a=i*2.4+u,d=.26+.129*p.random();
        const [px,pz]=point(u+d*Math.cos(a),v+d*Math.sin(a));
        plants.tuft(i%2?leaf.pink:leaf.gold,px,hallFloor+.957,pz,.429,.528,3,.124);
      }
    }
    // Return to the older forecourt with a 31 mm joint. The last
    // strip sits below both the paving and the original black cycleway.
    slab('flags',riverSkirt,skirtY);
    slab('flags',cycleApron,cycleApronY);
    line('curb',riverSkirt.slice(0,4),skirtY-.057,.167,.133);
    for (let i=0;i<15;i++) {
      const u=37.492+i*2.873,v=27.78-.004*(u-36);
      box('seam',u,25.536,skirtY-.021,.026,4.3,.066);
      if (i%4) continue;
      box('ink',u+.71,v-.278,skirtY-.066,.988,.302,.154);
      for (let j=-4;j<=4;j++)
        box('zinc',u+.71+j*.109,v-.278,skirtY+.014,.071,.277,.014);
    }
    plants.flush();
    return p.finish();
  },
};
