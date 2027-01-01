import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  hasTreeStakes, hedgeY, terraceBeds, terraceTreeKey, terraceTrees,
} from './space-shanghai-banks31-nanmatou-nanzhan-terrace-plan';
import { between, length, offsetPoint, type Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const terraceCanopy:ShanghaiSite={
  key:terraceTreeKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(-64.918,113.721),'Nanzhan clipped gardens');
    const {point,plants}=parkEdge(p,nanzhanAxis);
    p.surface('privet','verge',0x415d29,.017,.832,.041);
    for (const [i,[u,v,h,r]] of terraceTrees.entries()) {
      const [x,z]=point(u,v);
      plants.tree(i%4===0?'lime':i%4===3?'plane':'camphor',x,hedgeY,z,h,r,hasTreeStakes(i));
      for (let j=0;j<6;j++) {
        const a=2.4*j+i*.345,d=1.195+p.random()*.542;
        const [px,pz]=point(u+d*Math.cos(a),v+d*Math.sin(a));
        plants.tuft(j%3?leaf.privet:leaf.blade,px,hedgeY,pz,1.163,.421+.299*p.random(),3,.12);
      }
    }
    function hedge(bed:Plan,index:number) {
      const loop=[bed[bed.length-1],...bed,bed[0]];
      // A near-vertical cut along the walk, rounded shoulder at the top,
      // looser branches inboard. Both rows are set inside the kerb.
      const garden=bed.map((_,i)=>{
        const pos=(d:number,h:number):Vec3=>{
          const [x,z]=point(...offsetPoint(loop,i+1,d));
          return [x,hedgeY+h,z];
        };
        return [pos(.189,-.013),pos(.201,.391),pos(.356,.521),pos(.842,.518),
          pos(.962,.382),pos(.977,-.01)];
      });
      for (const [i,a] of garden.entries()) {
        const b=garden[(i+1)%garden.length];
        for (let k=0;k<5;k++) p.quad('privet',a[k],a[k+1],b[k+1],b[k]);
        const start=offsetPoint(loop,i+1,.584);
        const end=offsetPoint(loop,1+(i+1)%garden.length,.584);
        const n=Math.ceil(length(start,end)/.642);
        for (let k=0;k<n;k++) {
          const [u,v]=between(start,end,(k+.53)/n),[x,z]=point(u,v);
          const tint=(index+k)%9===0;
          plants.tuft(tint?leaf.spiraea:leaf.privet,x,hedgeY+.153,z,1.146,
            .588+p.random()*.123,3,.128);
          if (i===2&&index%3!==1) {
            const [rx,rz]=point(u,v-.834);
            const tile=k%7===1?leaf.gold:k%13===0?leaf.purple:leaf.poppies;
            plants.tuft(tile,rx,hedgeY,rz,.812,.483+.226*p.random(),3,.148);
          }
        }
      }
    }
    terraceBeds.forEach(hedge);
    plants.flush();
    return p.finish();
  },
};
