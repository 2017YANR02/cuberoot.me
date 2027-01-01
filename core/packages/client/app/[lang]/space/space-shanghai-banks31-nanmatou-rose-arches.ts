import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  archFoot, portalEnd, portalRadius, portalSpring, roseArchKey, roseFrames, roseStep,
} from './space-shanghai-banks31-nanmatou-rose-plan';
import type { Point } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';

export const roseArches:ShanghaiSite={
  key:roseArchKey,ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(82.21,75.109),'Nanzhan rose arches');
    const {point,plants,angle}=parkEdge(p,nanzhanAxis);
    p.surface('paver','pavers',0x857a70,.094,.771,.019);
    const colours=[0xb0112c,0xd75519,0xe39c20,0x98b620,0x40974c,0x249e94,0x2794c9];
    const position=(q:Point,y:number):Vec3=>{
      const [x,z]=point(...q);
      return [x,y,z];
    };
    for (const [i,{place}] of roseFrames.entries()) {
      const name='arc-'+i;
      p.surface(name,'enamel',colours[i],.154,.418,.163);
      for (const t of [-.356,0,.356]) {
        const radius=.056;
        const arc=(u:number)=>(u*2-1)*portalEnd;
        const surface=(u:number,v:number):Vec3=>{
          const a=arc(u),b=tau*v,r=portalRadius+radius*Math.cos(b);
          return position(place(t+radius*Math.sin(b),r*Math.sin(a)),portalSpring+r*Math.cos(a));
        };
        const normal=(u:number,v:number):Vec3=>{
          const a=arc(u),b=tau*v;
          const [x,z]=point(...place(Math.sin(b),Math.cos(b)*Math.sin(a)));
          const [x0,z0]=point(...place(0,0));
          return [x-x0,Math.cos(b)*Math.cos(a),z-z0];
        };
        p.patch(name,25,7,surface,(u,v)=>[u*portalRadius*2*portalEnd,v*tau*radius],normal);
      }
      for (const side of [-1,1]) {
        const v=side*archFoot;
        const edge=(d:number)=>[place(-.502,v+d),place(.502,v+d)];
        const ring=[...edge(-.154),...edge(.154).reverse()].map(q=>point(...q));
        p.slab('ink',ring,-.818,-.598);
        p.beam('honey',position(place(-.431,v-side*.112),-.565),position(place(.431,v-side*.112),-.565),.044);
        // Offset the two climbing canes so the colour of each frame
        // remains legible when photographed down the stone path.
        const n=side>0?9+i%4:6+(i+2)%6;
        for (let j=0;j<n;j++) {
          const a=side*(portalEnd-.18-j*.113),r=portalRadius-.012+p.random()*.046;
          const [x,z]=point(...place(.317*Math.sin(2.413*j),r*Math.sin(a)));
          const y=portalSpring+Math.cos(a)*r;
          plants.tuft(leaf.privet,x,y-.193,z,.384+.197*p.random(),.369+.117*p.random(),4,.107);
          if (j%3!==1) plants.tuft(i%3?leaf.pink:leaf.poppies,x,y+.043,z,.321,.246,3,.121);
        }
      }
    }
    // Individual stones fit the surveyed 1 m path and are only 18 mm
    // above it. No stone projects into the red running lane at its fork.
    for (let i=0;i<42;i++) {
      const u=70.077+i*.653;
      const {v,a}=roseStep(u),[x,z]=point(u,v);
      p.box('paver',x,-.653,z,.597+.018*(i%3),.062,.792,a+angle);
    }
    plants.flush();
    return p.finish();
  },
};
