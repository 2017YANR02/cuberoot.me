import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import {
  groveBeds, groveKey, groveTrees, groveY, wirePosts,
} from './space-shanghai-banks31-nanmatou-weishan-garden-plan';
import { runmaoAxis } from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import { weishanBlocks } from './space-shanghai-banks31-nanmatou-weishan-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

export const weishanGarden:ShanghaiSite={
  key:groveKey,ways:[],requires:weishanBlocks.map(b=>b.way),
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(runmaoAxis)(81.11,84.06),'Weishan trees and utilities');
    const {point,slab,tree,box,plants,bedEdge,line,lamp}=parkEdge(p,runmaoAxis);
    const xyz=(u:number,v:number,y:number):Vec3=>{
      const [x,z]=point(u,v);
      return [x,y,z];
    };
    for (const [i,q] of groveBeds.entries()) {
      slab(i%3?'verge':'turf',q,groveY);
      line('curb',q,groveY+.005,.117,.157,true);
      if (i!==8) bedEdge(q,.718);
    }
    for (const [u,v,h,r] of groveTrees) tree(u,v,h,r);
    for (const [u,v,a] of [
      [89.108,8.365,1.58],[37.617,23.227,2.83],[37.289,42.234,2.16],
      [37.051,56.302,2.613],[33.523,69.745,1.484],[41.421,95.473,1.569],
      [42.823,126.542,1.728],[48.977,151.471,1.644],[151.342,29.083,1.619],
      [149.763,47.741,3.147],[140.815,64.287,3.151],[146.627,85.32,-.51],
    ]) lamp(u,v,a,5.055);

    // Individual insulators and sagging cables replace the old straight
    // line between blocks. Keep the western side of the lane unobstructed.
    for (const [i,[u,v]] of wirePosts.entries()) {
      p.taper('curb',xyz(u,v,-1.044),xyz(u,v,7.073),.283,.186,6);
      box('ink',u,v,6.649,1.172,.112,.103);
      for (let j=-1;j<=1;j++) {
        const dx=.458*j;
        box('shell',u+dx,v,6.741,.139,.134,.188);
        if (i===0) continue;
        const [x,z]=wirePosts[i-1];
        const pt=(t:number)=>xyz(x+(u-x)*t+dx,z+(v-z)*t,6.871-(1.856+.093*j)*t*(1-t));
        for (let r=0;r<5;r++) p.beam('ink',pt(r/5),pt((r+1)/5),.031,3);
      }
    }
    plants.flush();
    return p.finish();
  },
};
