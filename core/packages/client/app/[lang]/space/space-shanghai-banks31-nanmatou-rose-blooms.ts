import { DoubleSide } from 'three';
import { siteAxis } from './space-shanghai-banks31-nanmatou-axes';
import { parkEdge } from './space-shanghai-banks31-nanmatou-nanpu-lanes';
import { cycleShop, nanzhanAxis } from './space-shanghai-banks31-nanmatou-nanzhan-plan';
import {
  portalRadius, portalSpring, roseFrames, rosePetals, roseY,
} from './space-shanghai-banks31-nanmatou-rose-plan';
import type { Plan } from './space-shanghai-block';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { contains } from './space-shanghai-sightlines';
import type { Vec3 } from './space-state';
import { leaf } from './space-xuhui-botany';
import { tau } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';

export const roseBlooms:ShanghaiSite={
  key:'nanmatouRoseBlooms',ways:[],requires:[cycleShop],
  build(_lots,material,font) {
    const p=new Plot(material,font,...siteAxis(nanzhanAxis)(66.111,79.263),'Nanzhan flowering roses');
    const {point,plants}=parkEdge(p,nanzhanAxis);
    const colours=[0xa41a36,0xe2324d,0xe8598c,0xffadc4,0xffebca,0xf58f59];
    for (const [i,tint] of colours.entries()) p.paint('petal-'+i,tint,.005,.861,.049).side=DoubleSide;
    p.paint('sepals',0x295334,.015,.883,.036).side=DoubleSide;
    // Each close flower has six curled petals and a smaller inner cup.
    // Lean the whole head in a different direction, including its stem.
    function rose([x,y,z]:Vec3,r:number,tone:number) {
      const a=tau*p.random(),lean=.417+1.106*p.random();
      const s=Math.sin(a),c=Math.cos(a),h=Math.sin(lean),v=Math.cos(lean);
      function at(angle:number,d:number,up:number):Vec3 {
        const t=r*d*Math.cos(angle),b=r*d*Math.sin(angle),q=t*v+r*up*h;
        return [x+q*c-b*s,y-t*h+r*up*v,z+q*s+b*c];
      }
      const bud:Vec3=[x,y,z],outer='petal-'+tone;
      const inner='petal-'+[1,0,3,2,3,1][tone];
      for (let j=0;j<6;j++) {
        const t=j*tau/6;
        const A=at(t-.617,.878,.551),B=at(t,1,.744),C=at(t+.563,.876,.484);
        p.tri(outer,bud,A,B);
        p.tri(outer,bud,B,C);
      }
      const base=at(0,0,.648);
      for (let j=0;j<5;j++) {
        const t=j*tau/5+.32;
        p.tri(inner,base,at(t,.582,.881),at(t+tau/5,.554,.854));
      }
      p.tri(outer,at(0,.296,.905),at(2.144,.269,.941),at(4.131,.231,.948));
      p.tri('sepals',at(0,.104,-.261),at(2.5,.095,-.381),[x-.042*c,y-r*3.461,z-.042*s]);
    }
    function shrub(bed:Plan,u:number,v:number,colour:number) {
      for (const [x,z] of [[u-.32,v],[u+.32,v],[u,v-.32],[u,v+.32]])
        if (!contains(bed,x,z)) return;
      const [x,z]=point(u,v),h=.72+p.random()*.569,r=.489+p.random()*.183;
      const y=roseY+h;
      plants.bush(x,roseY,z,r,h,false);
      plants.tuft(colour===1?leaf.poppies:leaf.pink,x,y-.44,z,.929,.578,3,.127);
      const tone=p.random()>.81?(colour+1)%colours.length:colour;
      const a=p.random()*tau;
      rose([x,y+.024,z],.062+p.random()*.052,tone);
      if (p.random()<.723) rose([x+.302*Math.cos(a),y-.094,z+.302*Math.sin(a)],.059+p.random()*.047,colour);
    }
    // Jitter a staggered grid, keeping the outer edge of each bed
    // exposed. Share the palette across the stems of each cultivar.
    for (const [j,bed] of rosePetals.entries()) {
      const tone=[2,1,3,0,5,2,3,1,0,4,2,1,4][j];
      const x=bed.map(q=>q[0]),z=bed.map(q=>q[1]);
      const left=Math.min(...x),right=Math.max(...x);
      const bottom=Math.min(...z),top=Math.max(...z);
      const pitch=.823;
      for (let i=0;bottom+i*pitch<top;i++) {
        const v=bottom+pitch*(i+.5);
        for (let u=left+(i%2?.72:.22)*pitch;u<right;u+=pitch)
          shrub(bed,u+(p.random()-.5)*.307,v+(p.random()-.5)*.303,tone);
      }
    }
    for (const [i,{place}] of roseFrames.entries()) {
      for (const side of [-1,1]) for (let j=0;j<7;j++) {
        const a=side*(2.196-j*.116),r=portalRadius-.139;
        const [x,z]=point(...place(.331*Math.cos(j*2.51),r*Math.sin(a)));
        rose([x,portalSpring+r*Math.cos(a),z],.067+.049*p.random(),i%3?3:1);
      }
    }
    plants.flush();
    return p.finish();
  },
};
