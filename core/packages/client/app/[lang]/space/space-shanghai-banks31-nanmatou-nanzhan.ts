import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import {
  approachBeds, approachTrees, cycleShop, nanzhanApproach, nanzhanAxis, nanzhanLawn,
} from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { siteAxis } from './space-shanghai-banks31-nanmatou-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const nanzhanSite: ShanghaiSite={
  key:nanzhanApproach,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(88,42),'Nanzhan park south grove');
    const {point,tree,plants,slab,line,lamp,bedEdge}=parkEdge(p,nanzhanAxis);
    // Leave all five paths and the shop apron in place, including the
    // narrow links either side of the cycle path at the rear of the shop.
    for (const [i,ring] of approachBeds.entries()) {
      slab(i===3?'turf':'verge',ring,nanzhanLawn);
      line('curb',ring,nanzhanLawn-.022,.128,.119,true);
    }
    for (const [u,v,h,r] of approachTrees) tree(u,v,h,r);
    for (const edge of [
      [[4.372,89.428],[15.463,69.228],[30.918,39.18],[37.443,29.661],[46.949,22.817],[63.916,19.447]],
      [[72.296,18.93],[100.308,17.279],[134.842,18.37],[143.604,17.372],[156.313,15.018]],
      [[74.018,25.641],[99.544,23.927],[108.419,24.176]],
      [[72.841,73.284],[90.991,38.943],[101.882,32.779],[128.747,29.118],[158.616,26.636]],
      [[150.927,73.532],[134.58,85.472],[119.061,91.877],[111.814,92.022]],
    ] as Plan[]) bedEdge(edge,1.071,true);
    const ribbon:Plan=[[72.853,26.986],[95.12,25.896],[108.877,25.139],[119.887,24.793]];
    bedEdge(ribbon,.779);
    for (const [u,v,a] of [[12.235,75.024,.993],[23.535,53.839,.744],
      [37.716,26.902,.881],[60.781,19.435,1.476],[81.318,18.517,1.431],
      [101.586,17.042,1.57],[119.761,17.336,1.434],[142.031,17.679,1.491],
      [83.424,53.513,-2.511],[105.442,32.053,-1.79],[128.663,29.241,-1.742],
      [150.848,28.036,-1.911],[163.635,51.347,.18]]) lamp(u,v,a,5.754);

    for (const [a,b] of [[145.716,47.28],[131.182,62.894],[127.214,53.718]]) {
      for (let i=0;i<7;i++) {
        const t=2.4*i,d=.535*i;
        const [x,z]=point(a+d*Math.cos(t),b+d*Math.sin(t));
        plants.bush(x,nanzhanLawn,z,.761+p.random()*.731,.493+p.random()*.754,i%3===0);
      }
      for (let j=0;j<26;j++) {
        const [x,z]=point(a+4.731*Math.cos(j*.24),b+4.367*Math.sin(j*.24));
        plants.tuft(j%2?leaf.silver:leaf.blade,x,nanzhanLawn,z,1.074,.421+p.random()*.324,3,.101);
      }
    }
    plants.flush();
    return p.finish();
  },
};
