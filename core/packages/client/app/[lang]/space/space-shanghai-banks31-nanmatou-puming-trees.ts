import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { avenue } from './space-shanghai-banks31-nanmatou-gardens';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { hallWay } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import {
  plazaBeds, plazaTrees, squareTreesKey, squareTurf,
} from './space-shanghai-banks31-nanmatou-puming-square-plan';
import { between, length } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const pujiangTrees:ShanghaiSite={
  key:squareTreesKey,ways:[],requires:[hallWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(-79.961,65.414),'Puming avenues to the river');
    const {plants,point}=parkEdge(p,nanzhanAxis);
    for (const [i,[u,v,h,r]] of plazaTrees.entries()) {
      avenue(p,plants,point(u,v),squareTurf,h,r,i>11?8:6);
      const n=i>11?11:7;
      for (let j=0;j<n;j++) {
        const d=.537+p.random()*.571,t=j*2.414+u;
        const [x,z]=point(u+d*Math.cos(t),v+d*Math.sin(t));
        plants.tuft(j%4?leaf.privet:leaf.spiraea,x,squareTurf,z,1.1+.494*p.random(),.453+.547*p.random(),4,.193);
      }
    }
    // The inland pairs are small trees with open grass below. Windbreaks
    // on the two outer beds face the cycleway and are planted more densely.
    for (const [i,bed] of plazaBeds.entries()) {
      const face=bed.reduce((a,[x,z],j)=>{
        const [x1,z1]=bed[(j+1)%bed.length];
        return a+x*z1-z*x1;
      },0)>0?1:-1;
      for (const [j,a] of bed.entries()) {
        const b=bed[(j+1)%bed.length],d=length(a,b);
        const n=Math.ceil(d/(i>7?.75:1.026));
        const du=face*(a[1]-b[1])/d,dv=face*(b[0]-a[0])/d;
        for(let k=0;k<n;k++) {
          const [u,v]=between(a,b,(k+.5)/n);
          const [x,z]=point(u+.512*du,v+.512*dv);
          if(i>7&&j%2===0) {
            plants.bush(x,squareTurf,z,.438+p.random()*.152,.604+p.random()*.511,k%3===0);
          } else {
            const tile=i===3||i===7?leaf.silver:k%4?leaf.privet:leaf.spiraea;
            plants.tuft(tile,x,squareTurf,z,.756+.416*p.random(),.341+.238*p.random(),3,.147);
          }
        }
      }
    }
    plants.flush();
    return p.finish();
  },
};
