import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import {
  endStone, parapetRows, pingfuPoint as at, pingfuWalkY, postHeight, span,
} from './space-shanghai-huabin-garden-quay-bridge-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { heading } from './space-xuhui-survey';

// Carve the two grooves into the whole stone ring. A flat stroke can
// pass behind a round shaft when viewed from the opposite sidewalk.
function finial(p:Plot,x:number,y:number,z:number,yaw:number) {
  const ring=(h:number,r:number):Vec3[]=>Array.from({length:7},(_,i)=>{
    const a=yaw-i*Math.PI*2/7;
    return [x+r*Math.cos(a),y+h,z+r*Math.sin(a)];
  });
  let base=ring(1.023,.094);
  for(const [height,radius] of [[1.083,.084],[1.102,.094],[1.157,.084],[1.176,.094],[postHeight,.087]]){
    const top=ring(height,radius);
    for(let i=0;i<base.length;i++){
      const j=(i+1)%base.length;
      p.quad(radius===.094?'curb':'ashlar',base[i],base[j],top[j],top[i]);
    }
    base=top;
  }
  for(let i=1;i<base.length-1;i++)p.tri('ashlar',base[0],base[i],base[i+1]);
}

// The 2020 view shows two horizontal rows of holes, with a recessed
// panel between them and small round finials on square uprights.
export function pingfuParapets(p:Plot,font:Font) {
  p.surface('ashlar','concrete',0xdfdbd2,.021,.8,.026);
  const gold=p.paint('bridge-name',0x745227,.17,.76,.029);
  for(const {u,stations,ends} of parapetRows) {
    const surface=(v:number)=>pingfuWalkY(u,v);
    const q=(d:number,v:number,h:number):Vec3=>{
      const [x,z]=at(u+d,v);
      return [x,surface(v)+h,z];
    };
    // One continuous slab per uninterrupted course. End grain is
    // hidden by the posts, even across the change of grade.
    function course(key:string,a:number,b:number,r:number,lo:number,hi:number) {
      const a0=q(-r,a,lo),a1=q(r,a,lo),b0=q(-r,b,lo),b1=q(r,b,lo);
      const c0=q(-r,a,hi),c1=q(r,a,hi),d0=q(-r,b,hi),d1=q(r,b,hi);
      p.quad(key,a0,a1,b1,b0);
      p.quad(key,c0,d0,d1,c1);
      p.quad(key,a0,b0,d0,c0);
      p.quad(key,a1,c1,d1,b1);
    }
    for(let i=1;i<ends.length;i++) {
      const a=ends[i-1],b=ends[i];
      course('seat',a,b,.121,-.073,.073);
      course('curb',a,b,.116,.071,.183);
      course('ashlar',a,b,.071,.301,.678);
      course('curb',a,b,.085,.267,.322);
      course('curb',a,b,.085,.658,.718);
      course('curb',a,b,.087,.852,.906);
      course('ashlar',a,b,.096,.904,1.002);
    }
    if(ends[0]===0){
      const r=.11;
      for(let i=1;i<endStone.length;i++){
        const [a,ha]=endStone[i-1],[b,hb]=endStone[i];
        const l=q(-r,a,ha),m=q(-r,b,hb),n=q(r,b,hb),o=q(r,a,ha);
        p.quad('ashlar',l,m,n,o);
        p.quad('curb',q(-r,a,-.03),q(-r,b,-.03),m,l);
        p.quad('curb',q(r,b,-.03),q(r,a,-.03),o,n);
        if(i===1)p.quad('curb',q(-r,a,-.03),l,o,q(r,a,-.03));
      }
      // Two shallow scrolls on the sidewalk face, following the outline
      // visible at the joint rather than adding another upright here.
      for(const [v,h,radius] of [[-.4,.51,.252],[-.954,.358,.157]]){
        const curl=(t:number)=>{
          const a=7.56*t-.48,w=radius*(1-.83*t);
          return q(-Math.sign(u)*.123,v+w*Math.cos(a),h+w*Math.sin(a));
        };
        for(let j=0;j<13;j++)p.beam('ashlar',curl(j/13),curl((j+1)/13),.036,4);
      }
    }
    // Lettering on the west rail faces the sidewalk. Its baseline
    // runs northwards for a reader looking west, not along road order.
    const centre=u<0 ? stations.findIndex(v=>v>=span*.5) : -1;
    for(let i=0;i<stations.length;i++){
      const v=stations[i],[x,z]=at(u,v),y=surface(v);
      const yaw=heading(at(0,v),at(1,v));
      p.box('curb',x,y+.484,z,.21,1.096,.194,yaw);
      finial(p,x,y,z,yaw);
      const face=(material:string,r:number,a:number,b:number,lo:number,hi:number)=>{
        const d=u<0?r:-r;
        const A=q(d,a,lo),B=q(d,b,lo),C=q(d,b,hi),D=q(d,a,hi);
        if(d>0)p.quad(material,A,D,C,B);
        else p.quad(material,A,B,C,D);
      };
      if(!i)continue;
      const a=stations[i-1],mid=(a+v)*.5;
      const [r,s]=at(u,mid);
      p.box('curb',r,surface(mid)+.514,s,.117,.733,.086,yaw);
      if(i===centre) {
        const plate=(w:number,h:number,d=0)=>{
          const [X,Z]=at(u+.076+d,mid-w);
          return p.point(X,h,Z);
        };
        printSign(p.g,plate,font,'平福路桥',[0,surface(mid)+.486,0],1.17,.239,gold);
      } else {
        for(const [j,k] of [[a+.17,mid-.055],[mid+.055,v-.17]]) {
          face('curb',.074,j,k,.351,.625);
          face('ashlar',.077,j+.026,k-.026,.37,.607);
        }
      }
    }
  }
}
