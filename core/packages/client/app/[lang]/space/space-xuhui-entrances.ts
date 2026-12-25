import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';
import { offset } from './space-xuhui-kit';
import { deg, half, polar, polar3, right, type Drum } from './space-xuhui-survey';
import signs from './space-shanghai-inscriptions.json';

// Obliquely cut sleeves, with rolled lips. The doors are set far enough
// back to read as separate leaves from the lawn and the terrace path.
function tube(p:Plot,d:Drum) {
  const {x,z,r,base:y}=d;
  const centre=y+1.04,bend=d.n===1?.12:.29;
  const radius=1.895,depth=d.n===1?1.62:2.97;
  const s0=-Math.asin(1.055/radius),s1=half-s0;
  const pt=(a:number,l:number,rad:number):Vec3=>{
    const h=rad*Math.sin(a);
    return [x-r-l+h*bend,centre+h,z+rad*Math.cos(a)];
  };
  const t=(u:number)=>s0+u*(s1-s0);
  p.patch('chalk',44,1,(u,v)=>pt(t(u),-.6+v*(depth+.6),radius+.113));
  p.patch('precast',44,1,(u,v)=>pt(t(1-u),-.48+v*(depth+.48),radius));
  p.patch('shell',44,1,(u,v)=>pt(t(u),depth,radius+.113*(1-v)));
  for(let i=0;i<36;i++)p.beam('lip',pt(t(i/36),depth+.012,radius+.013),pt(t((i+1)/36),depth+.012,radius+.013),.034,5);
  p.box('granite-pavers',x-r-depth*.49,y-.07,z,depth+1.8,.16,3.43);
  p.box('liner',x-r+.37,y+1.48,z,.13,3.19,3.89);
  // Fanlight curved to the same radius as the wall opening.
  for(let j=0;j<22;j++){
    const a=half*j/22,b=half*(j+1)/22;
    p.tri('liner',[x-r+.34,centre,z],[x-r+.34,centre+radius*Math.sin(a),z+radius*Math.cos(a)],
      [x-r+.34,centre+radius*Math.sin(b),z+radius*Math.cos(b)]);
  }
  for(const sign of [-1,1]){
    const cz=z+sign*.64;
    p.box('pane',x-r+.257,y+1.187,cz,.095,2.35,1.24);
    for(const h of [.12,2.36])p.box('steel',x-r+.192,y+h,cz,.082,.094,1.26);
    for(const s of [-1,1])p.box('steel',x-r+.19,y+1.19,cz+.611*s,.08,2.36,.045);
    p.pole('zinc',x-r+.084,z+sign*.123,y+.76,y+1.48,.034);
    for(const h of [.81,1.41])p.box('zinc',x-r+.131,y+h,z+sign*.123,.111,.024,.024);
  }
  p.box('honey',x-r+.243,y+2.592,z,.1,.065,1.67);
  for(let i=0;i<5;i++)p.box('seam',x-r-.37-i*.067,y+.024,z,.032,.019,2.57);
  const [u,v]=polar(x,z,r+.058,-right-.246);
  p.radial('liner',x,z,r+.025,-right-.246,y+1.44,.47,.66,.092);
  p.text('chalk','0'+d.n,u-.045,y+1.49,v,.34,.246,right+.246,.014);
  for(let i=0;i<3;i++)p.radial('chalk',x,z,r+.078,-right-.246,y+1.32-.046*i,.27,.01,.016);
}

function sideStair(p:Plot,d:Drum) {
  const t=117*deg,y=d.base+1.64;
  const at=(u:number,h:number,v:number):Vec3=>{
    const [x,z]=offset(d.x,d.z,-t,u,d.r+v);
    return [x,h,z];
  };
  const box=(k:string,u:number,h:number,v:number,w:number,b:number,depth:number)=> {
    const [x,,z]=at(u,h,v);
    p.box(k,x,h,z,w,b,depth,-t);
  };
  box('chalk',0,y-.12,.71,2.1,.24,1.57);
  for(const s of [-1,1]){
    p.beam('zinc',at(s*.82,y-.17,1.34),at(s*.82,d.base+.09,.025),.095);
    p.beam('zinc',at(s*.82,y-.17,.06),at(s*.82,y-.17,1.36),.09);
  }
  for(let i=0;i<10;i++)box('zinc',1.19+i*.28,y-.18-i*.164,.82,.284,.074,1.18);
  for(const side of [.235,1.43]){
    p.beam('chalk',at(1,y-.14,side),at(3.94,d.base-.22,side),.127,4,.18);
    p.beam('zinc',at(1,y+1.017,side),at(3.94,d.base+.93,side),.049,8);
    for(let i=0;i<4;i++){
      const h=y+.09+i*.231;
      p.beam('zinc',at(1,h,side),at(3.94,h-1.73,side),.022);
      if(side>1)p.beam('zinc',at(-1.04,h,side),at(1,h,side),.023);
      if(side>1)p.beam('zinc',at(-1.04,h,.05),at(-1.04,h,1.43),.023);
    }
    for(const u of [1,1.93,2.82,3.69]){
      const h=y-(u-1)*.589;
      p.beam('zinc',at(u,h-.23,side),at(u,h+1.02,side),.039,6);
    }
    p.beam('zinc',at(-1.04,y,side),at(-1.04,y+1.02,side),.042,6);
  }
  p.beam('zinc',at(-1.04,y+1.02,1.43),at(1,y+1.02,1.43),.05,8);
  p.beam('zinc',at(-1.04,y+1.02,.05),at(-1.04,y+1.02,1.43),.05,8);
}

// Both stages pass through tank 5. Their lengths, solar exposure, shutter
// and glazing differ. Keep the middle clear so the steel wall never clips
// through the front of the stage in an oblique view.
function stage(p:Plot,d:Drum,west:boolean){
  const yaw=west?right:-right, cx=d.x+(west?-26.85:20.22);
  const length=west?16.59:9.96;
  const width=17.08,b=6.55,h=16.67,centre=(h+b)/2;
  const box=(k:string,u:number,y:number,v:number,w:number,dy:number,depth:number)=>{
    const [x,z]=offset(cx,d.z,yaw,u,v);
    p.box(k,x,y,z,w,dy,depth,yaw);
  };
  box('precast',0,b+.355,-length/2,width,.71,length);
  box('panel',0,h-.39,-length/2,width,.78,length);
  box('lid',0,h-.043,-length/2,width-.39,.13,length-.42);
  box('lip',0,h+.063,-length/2,width,.083,length);
  for(const sign of [-1,1]){
    const u=sign*(width/2-.355);
    box('panel',u,centre,-length/2,.71,h-b-1.4,length);
    box('chalk',u,h+.117,-length/2,.13,.093,length);
    box('liner',sign*(width/2-.655),centre,-1.3,.14,h-b-1.39,2.5);
    box('precast',sign*(width/2-.704),centre,-1.26,.055,h-b-1.5,2.47);
    box('chalk',u,centre,.012,.715,h-b,.08);
    for(let i=0;i<length-1.22;i+=1.42){
      const x=sign*(width/2+.012);
      box('lip',x,centre,-i-.69,.027,h-b-.1,.024);
      for(let j=0;j<4;j++)box('lip',x,b+1.18+((Math.round(i/1.42)+1)%2)*.93+j*2.28,-i-.7,.018,.029,1.36);
    }
  }
  for(const y of [h-.35,b+.35])box('chalk',0,y,.017,width-1.43,.70,.081);
  const rear=west?-2.42:-1.33;
  box('void',0,centre,rear-.57,width-1.24,h-b-1.3,.18);
  box('liner',0,centre,rear-.231,width-1.28,h-b-1.47,.18);
  box('precast',0,b+.704,rear*.5,width-1.34,.072,-rear);
  if(west){
    for(let i=0;i<14;i++){
      const u=(i-6.5)*1.11;
      for(const [y,dy] of [[b+2.34,3.24],[b+5.52,3.04],[h-1.837,2.04]]){
        box('pane',u,y,rear,1.11,dy,.13);
      }
      box('zinc',u-.555,centre,rear+.081,.052,h-b-1.4,.157);
      box('ink',u-.592,centre,rear+.075,.018,h-b-1.4,.088);
    }
    for(const v of [b+.77,b+3.96,b+7.04,h-.8])box('zinc',0,v,rear+.08,15.59,.066,.154);
    for(const u of [-3.33,3.33]){
      box('zinc',u,b+3.89,rear+.195,2.22,.17,.4);
      for(const sign of [-1,1])box('chalk',u+sign*.09,b+2.21,rear+.256,.043,1.19,.063);
    }
    box('rail',0,b+1.259,-.15,15.4,1.04,.044);
    for(let i=-5;i<=5;i++)box('zinc',1.51*i,b+1.254,-.15,.041,1.04,.049);
    box('zinc',0,b+1.794,-.15,15.35,.044,.046);
    // Ground-facing letters above the gallery's planted terrace.
    const [x,z]=offset(cx,d.z,yaw,0,.195);
    p.text('light','TANK '+signs.tankShanghai.slice(2),x,b+1.31,z,11.52,1.06,yaw,.106);
    box('chalk',0,b+.725,.212,11.72,.093,.33);
    for(let i=0;i<9;i++)box('light',-6.7+1.675*i,h-.802,-1.26,.38,.044,.11);
  }else{
    // Eastern loading shutter facing the event lawn.
    box('seam',0,centre,rear-.087,15.66,h-b-1.35,.11);
    for(let i=0;i<16;i++)box(i%3?'chalk':'shell',0,b+1.002+.538*i,rear-.017,15.41,.535,.116);
    for(let i=-6;i<=6;i++)box('chalk',i*1.185,b+1.56,-.105,1.177,1.648,.12);
    for(const u of [-7.65,7.65])box('steel',u,centre,-.66,.1,h-b-1.55,1.188);
  }
  // Box gasket at the perimeter of the round shell and the continuous
  // service roof behind the monolithic folded front.
  for(let i=0;i<14;i++)box('seam',-7.8+i*1.2,h+.111,-length/2,.035,.041,length-.59);
  box('ink',0,b+.12,-length+.09,width-.7,.24,.15);
  box('liner',0,centre,-length+.025,width-.74,h-b-.26,.17);
}

function louvres(p:Plot,d:Drum,t:number,y:number,w:number,h:number) {
  const {x,z,r}=d;
  p.radial('liner',x,z,r+.019,t,y,w,h,.091);
  for(let i=0;i<Math.floor(h/.103);i++)p.radial('zinc',x,z,r+.082,t,y-h/2+.06+i*.103,w-.054,.053,.105);
  for(const a of [-1,1]){
    p.radial('chalk',x,z,r+.084,t+a*w/(2*r),y,.054,h,.134);
    p.radial('chalk',x,z,r+.086,t,y+a*h/2,w+.09,.052,.12);
  }
}

export function tankServices(p:Plot,d:Drum){
  if(d.n<=2)tube(p,d);
  if(d.n===2){
    sideStair(p,d);
    louvres(p,d,150*deg,4.1,1.44,.81);
    louvres(p,d,-115*deg,4.55,1.12,.66);
  }
  if(d.n===4)louvres(p,d,20*deg,8.45,1.13,2.38);
  if(d.n===5){
    stage(p,d,true);stage(p,d,false);
    louvres(p,d,152*deg,7.4,1.05,1.71);
  }
  if(d.n===3||d.n===4)return;
  const {x,z,r,eave:h}=d;
  for(const t of (d.n===5?[-155,22]:[168,-131]).map(a=>a*deg)){
    p.beam('lip',polar3(x,z,r+.095,t,d.base),polar3(x,z,r+.095,t,h-.16),.097,7);
    for(let y=d.base+.37;y<h-.23;y+=1.73)p.radial('chalk',x,z,r+.12,t,y,.174,.044,.13);
  }
}
