import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  borderY, roseBorders, roseGardenKey, rosePetals, roseY,
} from './space-shanghai-banks31-nanmatou-rose-plan';
import { between, length, offsetPoint, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const roseGarden:ShanghaiSite={
  key:roseGardenKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(66.341,78.494),'Nanzhan rose garden');
    const {plants,slab,point,line}=parkEdge(p,nanzhanAxis);
    p.surface('gold-hedge','verge',0x9e9c31,.017,.846,.07);
    // Keep the grass at the normal walking grade below the older
    // paving. Both original paths stand above it, including the short
    // access spur, service entrance and the bike-shop forecourt.
    slab('turf',[
      [-7.741,109.987],[-8.371,87.194],[4.281,84.931],[29.136,39.716],[35.232,35.22],
      [41.816,28.207],[56.07,19.944],[74.86,19.851],[80.922,46.247],[71.751,45.542],
      [63.782,36.419],[53.417,34.493],[40.713,42.356],[34.514,56.64],[36.594,63.224],
      [50.273,68.047],[52.906,67.689],[60.535,66.531],[71.863,56.678],[80.922,56.753],
      [110.954,92.94],[111.594,110.142],
    ],-.73);
    const border=(a:Point,b:Point,h:number,w:number,flowers:boolean)=>{
      const n=Math.ceil(length(a,b)/.511);
      for (let j=0;j<n;j++) {
        const [x,z]=point(...between(a,b,(j+.5)/n));
        const fc=flowers&&j%4!==1;
        if (j%2===0) plants.bush(x,h+.049,z,.216,.238,true);
        plants.tuft(fc?leaf.gold:leaf.spiraea,x,h-.011,z,w+.16*p.random(),
          .276+.122*p.random(),3,.081);
      }
    };
    for (const [i,bed] of rosePetals.entries()) {
      slab(i%3?'verge':'turf',bed,roseY);
      line('curb',bed,roseY-.111,.134,.153,true);
      const closed=[bed[bed.length-1],...bed,bed[0]];
      const edge=bed.map((_,j)=>{
        const at=(d:number,h:number):Vec3=>{
          const [x,z]=point(...offsetPoint(closed,j+1,d));
          return [x,roseY+h,z];
        };
        return [at(-.103,-.145),at(-.129,.076),at(.164,.121),at(.163,-.012)];
      });
      for (const [j,a] of edge.entries()) {
        const b=edge[(j+1)%bed.length];
        for (let k=0;k<3;k++) p.quad('gold-hedge',a[k],a[k+1],b[k+1],b[k]);
      }
      for (let j=0;j<bed.length;j++) border(bed[j],bed[(j+1)%bed.length],roseY,.421,true);
    }
    for (const bed of roseBorders) {
      slab('gold-hedge',bed,borderY);
      const n=bed.length/2;
      for (let i=0;i<n-1;i++) {
        const a=between(bed[i],bed[2*n-1-i],.368),b=between(bed[i+1],bed[2*n-2-i],.368);
        border(a,b,borderY,.697,true);
      }
    }
    // Grasses at the flower's centre, kept clear of the two routes.
    for (const [u,v] of [[59.48,86.7],[49.641,90.126],[69.172,94.668],
      [78.159,80.517],[85.852,89.408],[47.193,88.095]]) {
      for (let j=0;j<17;j++) {
        const a=2.452*j,d=.873*Math.sqrt(j/17);
        const [x,z]=point(u+d*Math.cos(a),v+d*Math.sin(a));
        plants.tuft(j%3?leaf.blade:leaf.panicle,x,-.735,z,.763,.683+p.random()*.348,3,.196);
      }
    }
    plants.flush();
    return p.finish();
  },
};
