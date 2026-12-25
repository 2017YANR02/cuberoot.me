import type { Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { facade } from './space-xuhui-elements';
import { tau } from './space-xuhui-kit';
import type { Plot } from './space-xuhui-plot';
import { heading, mix, plaza, polar } from './space-xuhui-survey';

const y=plaza+.053;
export function nozzle(p:Plot,[x,z]:Point){
  p.lathe('zinc',x,z,[[.143,plaza+.004],[.143,y],[.094,y]],8);
  p.lathe('beacon',x,z,[[.092,y-.008],[.068,y-.008]],8);
}

// Dry-deck jets span pairs of recessed nozzles. Solve for the oblique
// stream's flight time and keep the tube normal to the velocity vector;
// the thin film separates into spray on the falling half of the arc.
export function jet(p:Plot,a:Point,b:Point,h:number){
  const {at}=facade(p,...a,heading(a,b));
  const length=Math.hypot(a[0]-b[0],a[1]-b[1]);
  const gravity=9.81,time=Math.sqrt(8*h/gravity);
  const vx=length/time,vy=.5*gravity*time;
  const point=(t:number,r:number,angle:number):Vec3=>{
    const elapsed=t*time;
    const alpha=Math.atan2(vy-gravity*elapsed,vx);
    const d=r*Math.cos(angle);
    const up=vy*elapsed-.5*gravity*elapsed*elapsed;
    return at(length*t-d*Math.sin(alpha),y+up+d*Math.cos(alpha),-r*Math.sin(angle));
  };
  p.patch('jet',19,5,(t,s)=>{
    const r=(.027+.016*Math.sin(t*Math.PI))*(1+.2*t*Math.sin(93*t+2*tau*s));
    return point(t,r,s*tau);
  },(u,v)=>[u*time,v]);
  for(let i=0;i<31;i++){
    const t=.25+.744*p.random(),a=tau*p.random();
    const r=.028+t*t*(.028+.136*p.random());
    const d=.017+p.random()*.015;
    p.tri('jet',point(t,r-d,a),point(t,r+d,a),point(t+.011,r,a+.447));
  }
  const [x,z]=b;
  for(let j=0;j<13;j++){
    const t=tau*j/13;
    const [a,b]=polar(x,z,.074+.126*p.random(),t);
    const h=.039+p.random()*.091;
    p.tri('mist',[x,y,z],[a,y+h,b],[a+.076,y,b-.036]);
  }
  for(let j=0;j<3;j++){
    const r=.213+.219*j+.066*p.random();
    p.lathe('mist',x,z,[[r,y-.012],[r-.044,y-.023]],9,j*1.114,j*1.114+mix(3.86,5.149,p.random()));
  }
}
