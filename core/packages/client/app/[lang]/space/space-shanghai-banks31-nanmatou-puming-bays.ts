import { pavementBottom } from './space-shanghai-banks31-nanmatou-axes';
import { parkedCars } from './space-shanghai-banks31-nanmatou-cars';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import {
  bayAxis, bayBlocks, bayCars, bayGrade, bayRamps, pmLane, pumingBayKey, serviceGrade,
} from './space-shanghai-banks31-nanmatou-puming-bays-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

function droppedKerb(p:Plot) {
  const xyz=(u:number,v:number,y:number):Vec3=>{
    const [x,z]=pmLane(u,v);
    return [x,y,z];
  };
  for(const {stations} of bayRamps) {
    for(let i=1;i<stations.length;i++) {
      const a=stations[i-1],b=stations[i];
      const innerA=xyz(a.inner,a.z,bayGrade),innerB=xyz(b.inner,b.z,bayGrade);
      const outerA=xyz(a.outer,a.z,serviceGrade),outerB=xyz(b.outer,b.z,serviceGrade);
      p.tri('granite-pavers',innerA,innerB,outerB);
      p.tri('granite-pavers',innerA,outerB,outerA);
      p.quad('granite',outerA,outerB,xyz(b.outer,b.z,pavementBottom),xyz(a.outer,a.z,pavementBottom));
    }
  }
  const first=bayRamps[0].stations[0],rows=bayRamps[1].stations,last=rows[rows.length-1];
  for(const a of [first,last]) {
    const l=xyz(a.inner,a.z,bayGrade),r=xyz(a.outer,a.z,serviceGrade);
    const b=xyz(a.inner,a.z,pavementBottom),c=xyz(a.outer,a.z,pavementBottom);
    if(a===first) p.quad('granite',b,l,r,c);
    else p.quad('granite',c,r,l,b);
  }
}

export const pujiangBays:ShanghaiSite={
  key:pumingBayKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...pmLane(39.315,105.772),'Puming garden court parking').palette();
    const {box}=stations(p,bayAxis);
    droppedKerb(p);
    for(const {u,v,pitch,tree} of bayBlocks) {
      for(const d of [-.687,.687]) {
        box('ink',tree,v+d,bayGrade+.192,.625,.118,.048);
        box('honey',tree,v+d,bayGrade+.218,.516,.097,.024);
      }
      box('shell',u,v+2.637,bayGrade+.017,pitch*2+.078,.103,.027);
      for(const d of [-1,0,1]) box('shell',u+pitch*d,v,bayGrade+.014,.092,5.198,.024);
    }
    parkedCars(p,bayAxis,bayGrade,bayCars,true);
    return p.finish();
  },
};
