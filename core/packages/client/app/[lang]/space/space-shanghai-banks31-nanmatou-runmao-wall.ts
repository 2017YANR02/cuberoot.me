import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { avenue } from './space-shanghai-banks31-nanmatou-gardens';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import {
  hotelTrees, returnBeds, returnEnds, returnFloor, returnKey, returnLine, returnTrees,
} from './space-shanghai-banks31-nanmatou-runmao-apron-plan';
import { parkingAxis, yitelWay } from './space-shanghai-banks31-nanmatou-plan';
import { runmaoAxis } from './space-shanghai-banks31-nanmatou-weishan-lanes-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { leaf } from './space-xuhui-botany';
import { offset } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

export const runmaoWall:ShanghaiSite={
  key:returnKey,ways:[],requires:[yitelWay,1005505132],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(runmaoAxis)(13.767,26.812),'Weishan boundary');
    const {point,box,line,slab,plants}=parkEdge(p,runmaoAxis);
    const [v0,v1]=returnEnds,z=(v0+v1)*.5,w=v1-v0,x=returnLine;
    // The side facing the village has a dark footing, a continuous
    // coping and a return against the entrance sign at the north end.
    box('precast',x,z,.575,.288,w,3.27);
    box('lip',x,z,-.24,.381,w,.776);
    box('shell',x,z,2.257,.461,w+.068,.163);
    box('curb',x,z,2.161,.379,w+.031,.107);
    for (let i=0;i<=9;i++) {
      const v=v0+.217+(w-.434)*i/9;
      box('lip',x,v,.57,.401,.307,3.33);
      box('shell',x,v,2.286,.455,.371,.19);
      if (i%3===1) {
        box('ink',x+.207,v,1.845,.172,.273,.384);
        box('honey',x+.309,v,1.844,.044,.247,.292);
      }
    }
    for (const [i,bed] of returnBeds.entries()) {
      slab('verge',bed,-.486);
      line('curb',bed,-.478,.127,.139,true);
      const [u,v,h,r]=returnTrees[i];
      avenue(p,plants,point(u,v),-.486,h,r,6);
      for (let j=-1;j<=1;j++) {
        const [x,z]=point(u+(i?-.378:1.271)*j,v+(i?1.447:.381)*j);
        plants.bush(x,-.485,z,.653,.614+.177*p.random(),j===1);
      }
      for (let j=0;j<22;j++) {
        const t=(j+.5)/22;
        const [px,pz]=point(i?-7.61+3.282*t:19.75+6.93*t,i?31.121-8.119*t:21.703);
        plants.tuft(j%3?leaf.privet:leaf.silver,px,-.518,pz,.77,.469+.283*p.random(),4,.178);
      }
    }
    const at=siteAxis(parkingAxis),a=heading(...parkingAxis);
    for (const [u,v] of hotelTrees) {
      const [cx,cz]=at(u,v);
      p.box('curb',cx,returnFloor+.036,cz,2.513,.128,2.314,a);
      p.box('verge',cx,returnFloor+.076,cz,2.28,.153,2.105,a);
      for (let j=0;j<18;j++) {
        const t=.348*j,[x,z]=offset(cx,cz,a,.851*Math.cos(t),.756*Math.sin(t));
        plants.tuft(j%4?leaf.privet:leaf.pink,x,returnFloor+.105,z,.631,.316+p.random()*.231,3,.137);
      }
    }
    // All street furniture remains outside the service vehicle track.
    for (let i=0;i<17;i++) {
      const u=53.2+2.104*i;
      const [x,z]=at(u,48.82-.026*(u-53.2));
      p.box('lip',x,returnFloor+.007,z,.039,.021,2.77,a);
    }
    plants.flush();
    return p.finish();
  },
};
