import { levels, type Lodge } from './space-shanghai-pearl-lodge-kit';
import type { Vec3 } from './space-state';

const step=.175, run=.26;
function pane(k:Lodge,u0:number,v0:number,u1:number,v1:number,y0:number,y1:number,bottom=.105,top=1.071){
  const {m,rod,panel}=k;
  const a:Vec3=[u0,y0+bottom,v0],b:Vec3=[u0,y0+top,v0],c:Vec3=[u1,y1+top,v1],d:Vec3=[u1,y1+bottom,v1];
  panel(m.clear,a,b,c,d);
  rod(m.brass,b,c,.047,8,true);
  rod(m.steel,a,d,.033,5);
  for(const [u,y,v] of [[u0,y0,v0],[u1,y1,v1]]){
    rod(m.steel,[u,y+.006,v],[u,y+bottom+.06,v],.041,6);
  }
}

// Two opposing runs of seven treads and an eighth rise on the landing.
// The 150 mm edge of the floor above closes most of the last riser.
function flight(k:Lodge,y:number,back:boolean) {
  const {m,box,panel,rod}=k;
  const s=back?1:-1,a=back?2.44:1.30,b=a+1.06;
  const start=back?-1.54:.28,h=y+(back?1.4:0);
  const x0=back?a:b,x1=back?b:a;
  for(let i=0;i<7;i++){
    const l=start+s*run*i,r=l+s*run,t=h+step*(i+1);
    panel(m.stone,[x0,t,l],[x0,t,r],[x1,t,r],[x1,t,l]);
    panel(m.dark,[x0,t-step,l],[x0,t,l],[x1,t,l],[x1,t-step,l]);
    box(m.light,(a+b)/2,t-.042,l-.004*s,.90,.013,.008,0);
    box(m.brass,(a+b)/2,t+.0018,l+.026*s,.988,.0036,.025,1);
    const h0=t-step-.115,h1=t-.115;
    panel(m.dark,[x0,h0,l],[x1,h0,l],[x1,h1,r],[x0,h1,r]);
    panel(m.ash,[x0,h0,l],[x0,h1,r],[x0,t,r],[x0,t,l]);
    panel(m.ash,[x1,h0,l],[x1,t,l],[x1,t,r],[x1,h1,r]);
  }
  if(back)panel(m.dark,[a,h+7*step,.28],[a,h+1.25,.28],[b,h+1.25,.28],[b,h+7*step,.28]);
  for(const x of [a+.044,b-.044]){
    pane(k,x,start+s*.023,x,start+s*1.803,h+.099,h+1.32,.17,1.012);
    for(const i of [2,4,6]){
      const z=start+(i-.5)*run*s,t=h+i*step;
      rod(m.brass,[x,t,z],[x,t+.239,z],.031,6);
    }
  }
}

export function staircase(k:Lodge){
  const {m,box}=k;
  for(const h of levels.slice(0,3)) {
    flight(k,h,false);
    flight(k,h,true);
    box(m.stone,2.4,h+1.3125,-2.06,2.20,.175,1.04);
    // Keep a continuous head rail at the switchback and the open end.
    pane(k,1.34,-2.535,3.46,-2.535,h+1.4,h+1.4);
    for(const x of [1.344,3.456])pane(k,x,-2.51,x,-1.56,h+1.4,h+1.4);
    box(m.light,2.4,h+1.2,-2.044,1.014,.045,.081);
  }
  pane(k,2.46,.251,3.473,.251,-2.8,-2.8);
  pane(k,1.323,.249,2.34,.249,5.6,5.6);
  // The court looks over the living room from the two higher landings.
  for(const h of levels.slice(1)){
    pane(k,1.287,.25,1.287,-2.569,h,h);
    pane(k,3.515,.25,3.515,-2.569,h,h);
    pane(k,1.323,-2.601,3.482,-2.601,h,h);
    if(h===0)continue;
    pane(k,-3.097,.296,1.133,.296,h,h);
    pane(k,-3.116,.259,-3.116,-3.367,h,h);
    pane(k,1.182,.266,1.182,-3.351,h,h);
    if(h>3) pane(k,-3.079,-3.398,1.145,-3.398,h,h);
  }
}
