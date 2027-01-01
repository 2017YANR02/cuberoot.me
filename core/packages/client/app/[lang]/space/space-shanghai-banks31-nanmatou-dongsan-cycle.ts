import { haiboAxis } from './space-shanghai-banks31-nanmatou-dongsan-plan';
import { stations } from './space-shanghai-banks31-nanmatou-gardens';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

export function bicycle(p:Plot,x:number,v:number,j:number) {
  const {box,point}=stations(p,haiboAxis);
  const xyz=(u:number,t:number,y:number): Vec3=>{
    const [x,z]=point(u,t);
    return [x,y,z];
  };
  for (const u of [x-.573,x+.573]) {
    // Riders approach from both directions. Give each tyre a tread
    // and two sidewalls, with the lower tangent on the lane paving.
    const wheel=(i:number,r:number,d=0)=>xyz(u+r*Math.sin(i*Math.PI/6),v+d,-.323+r*Math.cos(i*Math.PI/6));
    for (let k=0;k<12;k++) {
      const a=wheel(k,.298,.019),b=wheel(k+1,.298,.019);
      const c=wheel(k+1,.298,-.019),d=wheel(k,.298,-.019);
      p.quad('ink',wheel(k,.247,.019),wheel(k+1,.247,.019),b,a);
      p.quad('ink',a,b,c,d);
      p.quad('ink',d,c,wheel(k+1,.247,-.019),wheel(k,.247,-.019));
    }
    for (let k=0;k<3;k++) p.beam('curb',wheel(k*2,.252),wheel(k*2+6,.252),.014);
  }
  const rail=j%3===2?'signal':j%2?'chalk':'jade';
  const frame=[[x-.573,-.323],[x-.216,.225],[x+.429,.278],[x-.069,-.363],[x-.573,-.323]];
  p.beam(rail,xyz(x-.069,v,-.363),xyz(x-.254,v,.333),.042);
  for (let i=1;i<frame.length;i++) {
    const [u,y]=frame[i-1], [s,h]=frame[i];
    p.beam(rail,xyz(u,v,y),xyz(s,v,h),.042);
  }
  p.beam('ink',xyz(x+.573,v,-.323),xyz(x+.387,v,.456),.047);
  p.beam('ink',xyz(x-.069,v,-.363),xyz(x-.239,v+.157,-.62),.024);
  p.beam('ink',xyz(x-.181,v-.13,-.381),xyz(x+.048,v+.13,-.339),.034);
  box('ink',x+.392,v,.459,.064,.549,.049);
  box('ink',x-.267,v,.341,.281,.184,.071);
}
