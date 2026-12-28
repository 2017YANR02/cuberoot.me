import type { Plan } from './space-shanghai-block';
import { ground, plus, rise, type Surface, type V } from './space-shanghai-oriental-sports-kit';
import { lowerLip } from './space-shanghai-oriental-sports-plan';
import type { Bowl } from './space-shanghai-oriental-sports-bowl';

const rectangle = (x: number,z: number): Plan => [[-x,-z],[x,-z],[x,z],[-x,z]];
const floor = ground+.012;

function parquet(k: Bowl) {
  const {m,plate,quad}=k;
  plate(m.ink,lowerLip,ground,[rectangle(17.65,10.42)]);
  plate(m.blue,rectangle(17.65,10.42),ground,[rectangle(14,7.5)]);
  // A temporary floor. Clip the strips back to the two painted keys.
  for (let i=0;i<75;i++) {
    const course=Math.floor(i/25), edge=[-7.5,-2.45,2.45,7.5];
    const step=(edge[course+1]-edge[course])/25;
    const lo=edge[course]+i%25*step, hi=lo+step, a=course===1 ? 8.2 : 14;
    const split=2.38*Math.sin(21.6*i);
    for (const [l,r,n] of [[-a,split,0],[split,a,1]]) {
      const mat=(i+3*n)%7===0?m.sapwood:m.plank;
      quad(mat,[l,ground,hi],[r,ground,hi],[r,ground,lo],[l,ground,lo]);
    }
  }
}

function markings(k: Bowl) {
  const {m,quad}=k;
  const line=(x: number,z: number,dx: number,dz: number,mat: Surface = m.chalk, h = floor) =>
    quad(mat,[x,h,z+dz],[x+dx,h,z+dz],[x+dx,h,z],[x,h,z]);
  const arc=(x: number, r: number, start: number, end: number, count: number, h=floor) => {
    const at=(i: number, radius: number): V => {
      const a=start+(end-start)*i/count;
      return [x+radius*Math.cos(a),h,radius*Math.sin(a)];
    };
    for (let i=0;i<count;i++) quad(m.chalk,at(i,r-.025),at(i,r+.025),at(i+1,r+.025),at(i+1,r-.025));
  };
  line(-.025,-7.627,.05,15.254);
  arc(0,1.8,0,2*Math.PI,60,floor+.004);
  const theta=Math.asin(6.6/6.75), border=12.425-6.75*Math.cos(theta);
  for (const s of [-1,1]) {
    const turn=s===1?Math.PI:0;
    line(-14.05,s*7.5-.025,28.1,.05);
    line(s*14-.025,-7.475,.05,14.95);
    line(s*8.2-.025,-2.45,.05,4.9);
    line(s>0?8.2:-14,-2.45,5.8,4.9,m.paint,ground+.002);
    arc(s*8.2,1.8,0,Math.PI*2,52,floor+.004);
    arc(s*12.425,1.25,turn-Math.PI/2,turn+Math.PI/2,28);
    arc(s*12.425,6.75,turn-theta,turn+theta,64);
    for (const j of [-1,1]) {
      line(s>0?8.2:-14,j*2.45-.025,5.79,.05);
      line(s>0?12.425:-12.8,j*1.25-.025,.375,.05);
      line(s>0?border:-14,j*6.6-.025,14-border,.05);
      for (const offset of [1.75,2.65,3.05,3.95,4.85]) line(s*(14-offset)-.025,j>0?2.479:-2.62,.05,.141);
    }
  }
}

function basket(k: Bowl, s: number) {
  const {m,box,quad,stick,band}=k;
  const point=(x: number,y: number,z: number): V => [s*x,ground+y,s*z];
  box(m.blue,point(17.65,.46,0),3.04,.91,1.79);
  box(m.graphite,point(17.65,.095,0),3.35,.172,1.84);
  stick(m.blue,point(16.7,.64,0),point(15.49,2.24,0),1.26,.56);
  for (const side of [-1,1]) {
    stick(m.steel,point(18.45,.8,side*.462),point(16.72,3.683,side*.275),.146);
    stick(m.graphite,point(16.9,.8,side*.449),point(15.25,3.46,side*.251),.125);
    stick(m.steel,point(16.77,3.68,side*.275),point(12.85,3.44,side*.386),.138,.198);
    stick(m.steel,point(15.28,3.43,side*.252),point(12.85,3.92,side*.735),.083);
    box(m.ink,point(18.74,.147,side*.894),.365,.272,.178);
  }
  const screen=(y: number,z: number) => point(12.8,y,z);
  quad(m.glass,screen(2.9,-.9),screen(2.9,.9),screen(3.95,.9),screen(3.95,-.9));
  for (const [w,lo,hi] of [[.9,2.9,3.95],[.295,3.025,3.475]]) {
    for (const j of [-1,1]) stick(m.chalk,screen(lo,j*w),screen(hi,j*w),.041);
    for (const y of [lo,hi]) stick(m.chalk,screen(y,-w),screen(y,w),.041);
  }
  box(m.blue,point(12.801,2.875,0),.107,.09,1.844);
  box(m.orange,point(12.721,3.036,0),.19,.054,.17);
  const rim=(i: number,r: number,h: number): V =>
    point(12.425+r*Math.cos(i*Math.PI/12),h,r*Math.sin(i*Math.PI/12));
  for (let i=0;i<24;i++) {
    stick(m.orange,rim(i,.225,3.05),rim(i+1,.225,3.05),.019,.02,false);
    if (i%2!==0) continue;
    for (const d of [-1,1]) {
      const a=rim(i,.219,3.035), b=rim(i+d*2,.146,2.633);
      band(m.chalk,a,b,[.006,0,.003]);
    }
  }
  box(m.graphite,point(13.25,4.12,0),.096,.83,.117);
  box(m.ink,point(13.25,4.58,0),.214,.561,.762);
  // Short paired LED dashes on the inactive shot clock.
  for (const j of [-1,1]) box(m.orange,point(13.136,4.58,j*.161),.021,.044,.174);
}

function teams(k: Bowl) {
  const {m,box,stick}=k;
  for (const sx of [-1,1]) {
    for (const sz of [-1,1]) {
      const stop: V=[sx*13.35,ground+.81,sz*9.575];
      const start: V=[sx*2.15,ground+.81,sz*9.575];
      const offset: V=[0,0,-sz*.103];
      stick(m.graphite,rise(stop,-.374),rise(start,-.374),.176,.869);
      stick(m.screen,plus(rise(stop,-.371),offset),plus(rise(start,-.371),offset),.028,.776);
      for (let i=0;i<9;i++) {
        const x=sx*(2.74+1.21*i);
        box(m.ticker,[x,ground+.584,sz*9.447],1.08,.058,.024);
        box(i%3===0?m.light:m.paint,[x-.121*sx,ground+.366,sz*9.447],.84,.24,.025);
      }
    }
    box(m.ink,[sx*5.68,ground+.486,-10.54],7.61,.97,.874);
    for (let i=0;i<5;i++) {
      const x=sx*(2.74+1.47*i);
      box(m.graphite,[x,ground+1.199,-10.584],.715,.45,.079);
      box(m.screen,[x,ground+1.19,-10.628],.682,.406,.014);
    }
    for (let i=0;i<12;i++) {
      const x=sx*(4.74+i*.685), z=11.054;
      box(m.blue,[x,ground+.469,z],.585,.115,.538);
      stick(m.blue,[x,ground+.479,z+.23],[x,ground+1.169,z+.306],.579,.071);
      for (const s of [-1,1]) stick(m.steel,[x+s*.216,ground,z],[x+s*.216,ground+.465,z],.057);
    }
  }
}

export function basketball(k: Bowl) {
  parquet(k);
  markings(k);
  for (const s of [-1,1]) basket(k,s);
  teams(k);
}
