import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import {
  clubVerge, vergeBedY, vergeKey, vergeLanding, vergeLevel, vergeReturns,
} from './space-shanghai-banks31-nanmatou-dongjiang-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import { between, length, type Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { Plot } from './space-xuhui-plot';

export const dongjiangVerge:ShanghaiSite={
  key:vergeKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(72,9),'Dongjiang riverside kerb').palette();
    const {point,slab}=stations(p,nanzhanAxis);
    const y=vergeLevel;
    p.surface('pavement','pavers',0xb4ad9f,.057,.754,.026);
    slab('precast',vergeLanding,vergeBedY);
    for (const {ring,height,origin,corner} of vergeReturns) {
      const top=([u,v]:Point,low=false):Vec3=>{
        const [x,z]=point(u,v);
        return [x,low?vergeBedY:height(u),z];
      };
      // The kerb bends where the cross-path meets the planted edge.
      // Draw the fan from its opposite corner to avoid a folded triangle.
      const face=(i:number)=>ring[(i+origin)%ring.length];
      for(let j=2;j<ring.length;j++) p.tri('pavement',top(face(0)),top(face(j)),top(face(j-1)));
      for(let j=0;j<ring.length;j++) {
        const a=face(j),b=face(j+1);
        p.quad('precast',top(a,true),top(a),top(b),top(b,true));
      }
      const a=face(0),innerEnd=ring[origin===1?2:3];
      const left=ring[0],right=ring[corner];
      for(let j=1;j<8;j++) {
        const x=between(a,innerEnd,j/8),z=between(left,right,j/8);
        p.beam('lip',top(x),top(z),.022,4);
      }
    }
    for(const {inner,outer,ring} of clubVerge) {
      slab('pavement',ring,y);
      for(let j=1;j<outer.length;j++) {
        const a=outer[j-1],b=outer[j],c=inner[j-1],d=inner[j];
        const kerb=stations(p,[point(...a),point(...b)]),l=length(a,b);
        kerb.box('precast',l/2,.08,y-.041,l,.158,.097);
        kerb.box('lip',l/2,.178,y-.024,l,.041,.058);
        const n=Math.ceil(l/1.517);
        for(let i=1;i<n;i++) {
          const left=between(a,b,i/n),right=between(c,d,i/n);
          const lead=between(left,right,.195/length(left,right));
          const end=between(right,left,.116/length(left,right));
          p.stick('lip',point(...lead),point(...end),y-.017,.057,.029);
        }
        for(const f of [.243,.799]) {
          const u=l*f;
          kerb.box('liner',u,.329,y-.032,.692,.263,.085);
          for(let k=0;k<8;k++) kerb.box('zinc',u+.079*(k-3.5),.329,y+.012,.037,.253,.022);
        }
      }
    }
    return p.finish();
  },
};
