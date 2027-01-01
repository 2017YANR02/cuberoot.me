import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { avenue } from './space-shanghai-banks31-nanmatou-gardens';
import {
  hotelJoint, hotelWalk, hotelWalkY, lanyueGardenKey, lawnY, residenceBeds, residenceTrees,
} from './space-shanghai-banks31-nanmatou-lanyue-garden-plan';
import { lanyueAxis } from './space-shanghai-banks31-nanmatou-lanyue-plan';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import { between, length, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { Plot } from './space-xuhui-plot';

export const lanyueGarden:ShanghaiSite={
  key:lanyueGardenKey,ways:[],requires:[yitelWay],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(lanyueAxis)(18.942,39.618),'Lanyue garden');
    const {plants,point,slab,line,floralBed}=parkEdge(p,lanyueAxis),y=lawnY;
    slab('sand-pavers',hotelWalk,hotelWalkY);
    for (let i=0;i<18;i++) {
      const v=-11.627+i*1.961;
      line('curb',hotelJoint(v),hotelWalkY-.034,.033,.082);
    }
    function hedge(a:Point,b:Point) {
      const n=Math.ceil(length(a,b)/.481);
      for (let j=0;j<n;j++) {
        const [x,z]=point(...between(a,b,(j+.5)/n));
        plants.bush(x,y,z,.297+p.random()*.086,.45+p.random()*.121,j%8===2);
      }
    }
    for (const [i,q] of residenceBeds.entries()) {
      slab(i===2||i===11||i===12?'turf':'verge',q,y);
      line('curb',q,y-.008,.153,.144,true);
      const [a,b]=q[0],[c,d]=q[2];
      if (i===5||i===6) {
        hedge([a+.43,b+.344],[c-.43,b+.344]);
        continue;
      }
      if (i===2||i===11||i===13) continue;
      if (i>0&&i<12) hedge([a+.391,b+.503],[a+.391,d-.497]);
      const n=Math.floor((c-a)*(d-b)*.61);
      for (let j=0;j<n;j++) {
        const x=a+.49+(c-a-.98)*p.random(),z=b+.49+(d-b-.98)*p.random();
        const [px,pz]=point(x,z);
        const mark=i===0||i===1||i===7;
        const tile=mark?(i===1?leaf.gold:leaf.pink):j%3?leaf.privet:leaf.silver;
        plants.tuft(tile,px,y,pz,.696+.425*p.random(),.236+.287*p.random(),3,.184);
      }
    }
    for (const [i,[u,v,h,r]] of residenceTrees.entries()) {
      const [x,z]=point(u,v);
      if (i<3||i===5||i===9) plants.tree(i===2?'lime':i%2?'camphor':'plane',x,y,z,h,r,i===2);
      else avenue(p,plants,[x,z],y,h,r,i>11?4:6);
      if (i>=11) continue;
      for (let j=0;j<7;j++) {
        const t=j*2.472,d=.741+p.random()*.583;
        const [px,pz]=point(u+d*Math.sin(t),v+d*Math.cos(t));
        plants.bush(px,y,pz,.493+p.random()*.325,.554+p.random()*.646,j%6===1);
      }
    }
    for (const [x,z] of [[1.524,72.029],[4.023,70.171],[6.821,64.423],[22.471,73.422]]) {
      floralBed([x,z],y,1.819,.614,true);
    }
    plants.flush();
    return p.finish();
  },
};
