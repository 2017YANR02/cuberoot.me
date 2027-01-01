import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import { hallAxis } from './space-shanghai-banks31-nanmatou-puming-hall-plan';
import type { Face } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

export function hallFrame(p:Plot) {
  p.palette();
  p.surface('blush','concrete',0xc8a28b,.057,.704,.113);
  p.surface('dressed','concrete',0xd3bca6,.074,.674,.127);
  p.surface('rose-joint','concrete',0x9b7c6e,.058,.723,.061);
  p.surface('bay-window','glazing',0x5f7678,.348,.286,.072);
  p.paint('silk',0xac8d65,.219,.385,2.076);
  p.paint('mullion',0x253234,.411,.387,.018);
  const frame=stations(p,hallAxis);
  const xyz=(u:number,v:number,h:number):Vec3=>{
    const [x,z]=frame.point(u,v);
    return [x,h,z];
  };
  const face=(u:number,v:number):Face=>(x,y,d=0)=>p.point(...xyz(u-x,v-d,y));
  // The centre of each semicircle is its spring line. Front and rear
  // stones have opposite winding. Keep the transparent areas clear so
  // that the reflection and the lights behind can share one aperture.
  const radiusPoint=(u:number,v:number,y:number,r:number,t:number)=>
    xyz(u+r*Math.cos(t),v,y+r*Math.sin(t));
  function arc(key:string,u:number,v:number,y:number,r:number,width:number,back=false,n=16) {
    const edge=(i:number,outer:boolean)=>radiusPoint(u,v,y,outer?r+width:r,Math.PI*i/n);
    for (let i=0;i<n;i++) {
      const a=edge(i,false),b=edge(i+1,false),c=edge(i+1,true),d=edge(i,true);
      if (back) p.quad(key,d,c,b,a);
      else p.quad(key,a,b,c,d);
    }
  }
  function fan(key:string,u:number,v:number,y:number,r:number,back=false,n=16) {
    const a=xyz(u,v,y);
    for (let j=0;j<n;j++) {
      const b=radiusPoint(u,v,y,r,Math.PI*j/n),c=radiusPoint(u,v,y,r,Math.PI*(j+1)/n);
      if (back) p.tri(key,a,b,c);
      else p.tri(key,a,c,b);
    }
  }
  function spokes(key:string,u:number,v:number,y:number,a:number,b:number,w:number,count:number) {
    for (let j=1;j<count;j++) {
      const pos=(r:number)=>radiusPoint(u,v,y,r,j*Math.PI/count);
      p.beam(key,pos(a),pos(b),w,4);
    }
  }
  return {...frame,xyz,face,arc,fan,spokes,radiusPoint};
}
export type HallFrame=ReturnType<typeof hallFrame>;
