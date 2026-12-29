import type { Vec3 } from './space-state';
import { offset, ring, tau } from './space-xuhui-kit';
import { tankMaintenanceAngle } from './space-xuhui-drum';
import { deg, mix, polar, polar3, right, type Drum } from './space-xuhui-survey';
import type { Plot } from './space-xuhui-plot';

function guard(p:Plot,x:number,z:number,r:number,y:number,count:number,h=1.09,glass=false) {
  p.hoop('zinc',x,z,r,y+h,.047,count*2);
  p.hoop('steel',x,z,r,y+.11,.028,count*2);
  if(glass)p.lathe('rail',x,z,[[r,y+.14],[r,y+h-.045]],count*2);
  else for(const v of [.37,.66])p.hoop('steel',x,z,r,y+h*v,.015,count);
  for(let i=0;i<count;i++){
    const [u,v]=polar(x,z,r,i*tau/count);
    p.pole('zinc',u,v,y,y+h,.039,5);
    p.box('seam',u,y+.024,v,.12,.048,.12);
  }
}

// A compact landing gives the wall ladder a believable destination. It is
// separate from the public terraces on tanks 2 and 4 and is only used on the
// three domed tanks, where the maintenance route otherwise stops in mid-air.
function maintenanceLanding(p:Plot,d:Drum) {
  const t=tankMaintenanceAngle(d), y=d.eave-.31;
  const at=(u:number,v:number,h:number):Vec3=>{
    const [x,z]=offset(d.x,d.z,-t,u,d.r+v);
    return [x,h,z];
  };
  p.box('precast',...(() => {
    const [x,h,z]=at(0,.62,y);
    return [x,h,z,1.56,.14,1.24,-t] as const;
  })());
  // Two shoe brackets sit under the deck and disappear into the shell seam.
  for(const side of [-.56,.56])
    p.beam('steel',at(side,.12,y-.08),at(side,.62,y-.08),.052,5,.052);
  const railY=y+.1, railTop=y+1.04;
  for(const side of [-.73,.73])
    p.beam('zinc',at(side,1.16,railY),at(side,1.16,railTop),.045,6,.045);
  p.beam('zinc',at(-.73,1.16,railTop),at(.73,1.16,railTop),.045,6,.045);
  for(const side of [-.73,.73])
    p.beam('zinc',at(side,.12,railTop),at(side,1.16,railTop),.039,5,.039);
  for(const side of [-.73,.73])
    p.beam('steel',at(side,.12,railY),at(side,.12,railTop),.035,5,.035);
  // A shallow hatch and two drain slots keep the landing from reading as a
  // floating slab when viewed from above.
  const [hx,hz]=offset(d.x,d.z,-t,0,.26);
  p.box('lid',hx,y+.105,hz,.62,.035,.52,-t);
  for(const side of [-.27,.27])
    p.box('seam',...(() => {
      const [x,h,z]=at(side,.86,y+.075);
      return [x,h,z,.035,.018,.46,-t] as const;
    })());
}

// Old welded dome roofs. Each repair gangway follows the spherical rise,
// resting on stands, with notched access rungs and conical rain flashing.
function dome(p:Plot,d:Drum) {
  const {x,z,r,eave:y,rise}=d;
  const inner=d.n===3?1.31:.59;
  const radius=(r*r+rise*rise)/(2*rise);
  const level=(l:number)=>y+rise-radius+Math.sqrt(radius*radius-l*l);
  const at=(a:number,l:number,off=0):Vec3=>polar3(x,z,l,a,level(l)+off);
  const n=120;
  p.patch('lid',n,13,(u,v)=>at(u*tau,mix(r,inner,v)),
    (u,v)=>polar(0,0,mix(r,inner,v),u*tau),
    (u,v)=>{
      const s=mix(r,inner,v)/radius;
      return [s*Math.sin(u*tau),Math.sqrt(1-s*s),s*Math.cos(u*tau)];
    });
  for(let i=0;i<30;i++) {
    const t=tau*i/30;
    for(let j=0;j<9;j++){
      const a=mix(inner,r,j/9),b=mix(inner,r,(j+1)/9);
      p.beam('lip',at(t,a,.007),at(t,b,.007),.019,4,.024);
    }
  }
  for(const t of (d.n===5?[29,119,209,299]:[33,148,265]).map(a=>a*deg)){
    const lim=d.n===3?2.28:1.21;
    const edge=(l:number,du:number,h:number):Vec3=>{
      const [u,b,v]=at(t,l,h);
      return [u+du*Math.cos(t),b,v-du*Math.sin(t)];
    };
    for(let j=0;j<12;j++)for(const s of [-1,1]){
      const a=mix(lim,r-.42,j/12),b=mix(lim,r-.42,(j+1)/12);
      p.beam('chalk',edge(a,.285*s,.13),edge(b,.285*s,.13),.044,4,.092);
      if(j%2===0)p.beam('zinc',edge(a,.285*s,.015),edge(a,.285*s,.13),.046);
    }
    for(let l=lim+.05;l<r-.43;l+=.34)p.beam('chalk',edge(l,-.31,.16),edge(l,.31,.16),.048,4,.043);
  }
  maintenanceLanding(p,d);
  if(d.n===3){
    // A single central opening, plus the offset parked sliding shutter. The
    // two raised rails sit tangent to the opening and have separate shoes.
    const h=y+rise,t=27*deg;
    p.lathe('seam',x,z,[[inner+.18,h-.14],[inner+.18,h+.12],[inner,h+.12],[inner,h-.44]],80);
    p.band('chalk',x,z,inner+.21,h+.16,.26,.084);
    // The shutter is parked: the oculus opens to the sky.
    for(const s of [-1,1]){
      const [u,v]=offset(x,z,t,s*1.58,1.52);
      p.box('steel',u,h+.24,v,.105,.17,6.32,t);
      p.box('chalk',u,h+.335,v,.078,.03,6.31,t);
      for(let i=0;i<7;i++){
        const [a,b]=offset(x,z,t,s*1.58,i-1.45);
        const lo=level(Math.hypot(a-x,b-z));
        p.box('zinc',a,(h+.19+lo)/2,b,.118,h+.19-lo,.18,t);
      }
    }
    const [u,v]=offset(x,z,t,0,3.07);
    p.slab('chalk',ring(u,v,1.48,48),h+.23,h+.43);
    p.slab('lid',ring(u,v,1.34,48),h+.43,h+.47);
    p.hoop('seam',u,v,1.455,h+.315,.044);
  }else{
    p.lathe('zinc',x,z,[[.67,y+rise-.1],[.67,y+rise+.035],[.45,y+rise+.085]],48);
    p.slab('chalk',ring(x,z,.46,48),y+rise+.032,y+rise+.1);
    p.slab('seam',ring(x,z,.135,24),y+rise+.1,y+rise+.29);
    p.slab('chalk',ring(x,z,.27,24),y+rise+.285,y+rise+.36);
  }
}

// The circular stair and glazed drum are visible from the rooftop. The
// external catwalk terminates at the parapet, with no fabricated interior.
function terraceTwo(p:Plot,d:Drum) {
  const {x,z,r,eave:h}=d;
  const ax=x-2.32,az=z-.24,ay=h-.30;
  const inner=4.53;
  p.lathe('chalk',x,z,[[r-.14,h-.24],[r,h],[r-.46,h],[r-.46,ay-.16]],128);
  p.patch('panel',128,8,(u,v)=>{
    const a=u*tau;
    const q=polar3(x,z,r-.27,a,ay);
    const j=polar3(ax,az,inner,a,ay);
    return [mix(q[0],j[0],v),ay,mix(q[2],j[2],v)];
  },(u,v)=>[u*60,v*7]);
  guard(p,x,z,r-.34,h,58,1.03,true);
  // Paved circular opening with a metal liner, glass radome and landings.
  p.lathe('liner',ax,az,[[inner,ay],[inner,ay-4.7]],84);
  p.slab('void',ring(ax,az,inner,72),ay-4.73,ay-4.68);
  p.band('chalk',ax,az,inner+.15,ay+.07,.2,.19,84);
  p.lathe('pane',ax,az,[[inner-.06,ay-.28],[inner-.06,ay-3.95]],96,.33,4.87);
  for(let i=0;i<25;i++){
    const a=mix(.33,4.87,i/24);
    const [u,v]=polar(ax,az,inner-.12,a);
    p.pole('steel',u,v,ay-4,ay-.24,.059);
  }
  guard(p,ax,az,inner+.068,ay+.14,30,1.08,true);
  const rise=3.82,N=23;
  for(let i=0;i<N;i++){
    const a=mix(-1.85,.88,i/N),b=mix(-1.85,.88,(i+1)/N),y=ay-i*rise/N;
    p.slab('precast',[polar(ax,az,inner-.11,a),polar(ax,az,inner-.11,b),polar(ax,az,inner-1.41,b),polar(ax,az,inner-1.41,a)],y-.22,y);
    p.beam('zinc',polar3(ax,az,inner-1.385,a,y+.92),polar3(ax,az,inner-1.385,b,y+.92-rise/N),.046,6);
    if(i%2===0){
      const [u,v]=polar(ax,az,inner-1.385,a);
      p.pole('zinc',u,v,y,y+.92,.033,5);
    }
  }
  const tx=x+1.1,tz=z+8.48;
  p.lathe('shell',tx,tz,[[2,ay],[2,h+1.22],[1.82,h+1.22],[1.82,ay-.14]],64);
  p.hoop('chalk',tx,tz,1.98,h+1.23,.07,64);
  p.slab('graphite',ring(tx,tz,1.86,48),ay-.05,ay+.02);
  for(let i=-5;i<=5;i++){
    const l=2*Math.sqrt(3.14-(i*.3)**2);
    p.box('steel',tx+i*.3,h+1.15,tz,.095,.12,l);
  }
  for(let i=-5;i<=5;i++) {
    const a=-2.05+i*1.1;
    p.box('chalk',x+a,ay+.074,z-8.27,.045,.08,2.1);
  }
  // Bent white cowl on the west half of the rim.
  const t=-73*deg;
  const at=(s:number)=>polar3(x,z,11.05+1.48*(1-Math.cos(s)),t,h+.44+1.48*Math.sin(s));
  const surface=(s:number,a:number,k:number):Vec3=>{
    const [u,y,v]=at(s),l=.616+k;
    return [u+l*(Math.cos(t)*Math.cos(a)+Math.sin(t)*Math.cos(s)*Math.sin(a)),y-l*Math.sin(s)*Math.sin(a),
      v+l*(-Math.sin(t)*Math.cos(a)+Math.cos(t)*Math.cos(s)*Math.sin(a))];
  };
  const stop=right-.27;
  p.patch('chalk',32,13,(u,v)=>surface(stop*v,-tau*u,0));
  p.patch('liner',32,2,(u,v)=>surface(stop-.49+v*.49,tau*u,-.055));
  const [px,,pz]=at(0);
  p.lathe('chalk',px,pz,[[.616,ay],[.616,h+.44]],32);
  for(const s of [0,.65,stop]){
    for(let i=0;i<30;i++)p.beam('lip',surface(s,tau*i/30,.006),surface(s,tau*(i+1)/30,.006),.037,4,.03);
  }
  for(let i=0;i<28;i++)p.tri('void',at(stop-.42),surface(stop-.42,-i*tau/28,-.047),surface(stop-.42,-(i+1)*tau/28,-.047));
}

function terraceFour(p:Plot,d:Drum){
  const {x,z,r,eave:y}=d;
  const floor=y-2.25;
  p.slab('plank',ring(x,z,r-.22,120),floor-.4,floor);
  p.lathe('precast',x,z,[[r-.02,y],[r-.23,y+.025],[r-.23,floor-.08]],128);
  p.band('chalk',x,z,r+.06,y-.085,.3,.19,144);
  // Irregular outdoor terrace surrounded by the three upper gallery walls.
  for(const s of [-1,1]){
    const cz=z+s*8.45;
    p.box('chalk',x,y-.5,cz,17.1,3.55,.43);
    p.box('liner',x,y+.79,cz,17.14,.17,.52);
    p.box('chalk',x,y+1.29,cz,17.23,.19,.55);
    for(let i=0;i<14;i++){
      p.box('lip',x-7.54+1.16*i,y-.47,cz-s*.226,.024,3.43,.018);
    }
    for(let i=0;i<3;i++) {
      const cx=x-5.17+5.17*i;
      const tilt=Math.PI*.07;
      p.box('zinc',cx,y-.69,cz+s*1.17,4.68,2.9,1.73);
      p.box('pane',cx,y+.83,cz+s*1.17,4.55,.1,1.57);
      for(let j=0;j<6;j++)p.box('chalk',cx-2.14+j*.856,y+.925,cz+s*1.17,.053,.098,1.68,tilt);
    }
  }
  p.box('chalk',x+8.45,y-.55,z,.47,3.54,16.4);
  p.box('zinc',x+9.9,y-.68,z,2.4,3.25,14);
  p.box('seam',x+10.5,y+.98,z,1.2,.12,13);
  p.box('chalk',x+8.45,y+1.23,z,.55,.15,16.75);
  for(let j=0;j<15;j++)p.box('zinc',x+10.5,y+1.065,z-6+j*.848,1.2,.084,.05);
  p.box('pane',x-7.86,floor+1.71,z,1.48,3.42,8);
  p.box('chalk',x-7.86,floor+3.55,z,1.86,.26,8.44);
  for(let i=0;i<8;i++)p.box('zinc',x-7.1,floor+1.71,z-3.85+i*1.1,.07,3.47,.07);
  for(let i=0;i<28;i++){
    const u=x-6.67+i*.51;
    p.box('seam',u,floor+.009,z,.016,.016,16.3);
  }
  for(const [dx,dz] of [[-4,-6],[4.9,-6],[-4,5.8],[5.8,5.8]]) {
    p.slab('zinc',ring(x+dx,z+dz,.37,16),floor,floor+.24);
    p.slab('light',ring(x+dx,z+dz,.29,16),floor+.24,floor+.27);
  }
  guard(p,x-8.23,z+4.85,1.33,floor,12,.84);
}

export function tankRoof(p:Plot,d:Drum) {
  if(d.n===2)terraceTwo(p,d);
  else if(d.n===4)terraceFour(p,d);
  else dome(p,d);
}
