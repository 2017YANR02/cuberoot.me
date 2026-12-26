import type { Plot } from './space-xuhui-plot';
import type { Point, Plan } from './space-shanghai-block';
import { facade, type Facade } from './space-xuhui-elements';
import { Plants, leaf } from './space-xuhui-botany';
import { arc, offset } from './space-xuhui-kit';
import { mix, plaza as floor, polar, right } from './space-xuhui-survey';

export const towerCentre:Point=[1.55,109.65];
const yaw=Math.atan2(8.9,3.5);
const wallTop=25.41;
const width=9.577,depth=6.393;
const local=(u:number,v:number)=>offset(...towerCentre,yaw,u,v);

// The media campaign on the corner changes between photographs. These
// original panels use the civic name and the outline of the three roof
// folds, not temporary event advertising or a network-loaded billboard.
function graphic(p:Plot,f:Facade,w:number,index:number){
  const y=floor+7.339;
  const h=wallTop-y+floor-.073;
  const a=w/2-.061;
  const height=(u:number)=>y+(index%2===0?.58:.68)*h+u*.596;
  const at=(u:number,level:number)=>f.at(u,level,.12);
  f.box('blackout',0,y+h/2,0,w,h,.143);
  p.quad('red-pixels',at(-a,y+.058),at(a,y+.058),at(a,height(a)),at(-a,height(-a)));
  p.quad('blue-pixels',at(-a,height(-a)),at(a,height(a)),at(a,y+h-.062),at(-a,y+h-.062));
  const narrow=index%2!==0;
  const radius=narrow?2.43:3.74;
  for(let i=0;i<4;i++){
    const r=radius-i*.282;
    const baseline=y+4.001+i*.247;
    const profile:Plan=[[-1,0],[-.736,.504],[-.366,.826],[0,.984],[.366,.826],[.736,.504],[1,0]];
    for(let k=1;k<profile.length;k++){
      const [x0,y0]=profile[k-1],[x1,y1]=profile[k];
      f.beam(i===0?'ice':'rose',[r*x0,baseline+r*y0,.157],[r*x1,baseline+r*y1,.157],.058);
    }
  }
  f.label('ice','WEST',-.02,y+h-2.23,.166,narrow?4.762:6.71,narrow?1.37:1.879,.029);
  f.label('ice','BUND',-.02,y+h-4.376,.166,narrow?4.841:6.82,narrow?1.31:1.871,.029);
  f.box('rose',0,y+2.741,.147,2*radius,.066,.037);
  if(!narrow)f.label('ice','西岸',0,y+1.594,.17,2.616,1.041,.037);
  for(const s of [-1,1])f.box('steel',s*(a+.018),y+h/2,.118,.106,h,.087);
  for(let i=1;i<6;i++)f.box('led-seam',0,y+h*i/6,.132,w-.104,.038,.017);
  for(let j=0;j<7;j++){
    const u=(j-3)*(w-.4)/7;
    f.box('steel',u,floor+25.789,-.217,.083,.927,.084);
    f.beam('zinc',[u,floor+25.436,-.292],[u,floor+26.127,-.798],.05);
  }
  f.box('steel',0,floor+26.207,-.221,w-.49,.064,.064);
  f.box('zinc',0,floor+25.826,-.222,w-.479,.033,.033);
}

function podium(f:Facade) {
  const y=floor;
  f.box('ink',1.898,y+2.62,-.171,13.281,5.266,7.611);
  f.box('graphite',.587,y+5.99,0,10.737,2.886,6.646);
  f.box('steel',1.829,y+5.29,-.166,13.762,.184,7.978);
  f.box('liner',1.829,y+5.397,-.166,13.568,.043,7.941);
  for(const s of [-1,1]){
    const v=s*3.831-.171;
    for(let i=0;i<22;i++){
      const u=-4.586+.607*i;
      f.box('copper',u,y+2.643,v,.299,5.182,.283,.317);
    }
    for(const h of [.237,5.093])f.box('steel',1.89,y+h,v,13.5,.074,.311);
    f.box('honey',1.89,y+5.155,v+.102*s,13.46,.051,.157);
    for(let j=0;j<8;j++)f.box('seam',.6,y+5.699+j*.172,3.338*s,10.691,.065,.051);
  }
  for(let k=-9;k<10;k++)f.box('ink',-4.79,y+2.67,k*.387-.177,.163,5.111,.075);
  for(let k=-3;k<=3;k++)f.box('zinc',6.905,y+5.479,k*1.141,2.77,.136,.246);
  f.box('panel',7.193,y+5.641,-1.364,1.883,.407,2.673);
  for(const u of [6.773,7.656])for(const v of [-1.896,-.759]){
    f.pole('liner',u,v,y+5.804,y+5.918,.763,12);
    f.pole('steel',u,v,y+5.916,y+5.94,.179,8);
  }
  for(const s of [-1,1]){
    f.box('pane',8.568,y+1.61,s*.678-.191,.093,3.224,1.338);
    f.box('steel',8.613,y+1.597,s*1.336-.191,.132,3.27,.061);
    f.pole('zinc',8.723,s*.131-.191,y+.573,y+1.914,.039);
  }
  f.box('steel',8.608,y+1.626,-.191,.146,3.243,.044);
  f.box('ink',9.341,y+3.319,-.19,1.92,.16,3.507);
  f.box('light',9.334,y+3.227,-.189,.128,.054,2.744);
}

function frame(p:Plot,f:Facade) {
  const y=floor+wallTop;
  f.box('zinc',0,y-.019,0,width+.134,.143,depth+.178);
  f.box('ink',0,y+.113,0,width-.369,.158,depth-.392);
  for(const side of [-1,1]){
    const u=side*4.16;
    for(const v of [-2.366,2.366]){
      f.box('zinc',u,y+1.221,v,.092,2.318,.091);
      f.box('steel',u,y+.241,v,.331,.102,.282);
      f.box('signal',u,y+2.361,v,.163,.166,.16);
    }
    for(const h of [.448,1.36,2.27])f.box('zinc',u,y+h,0,.086,.076,4.795);
    for(let j=0;j<4;j++){
      const v=-2.366+j*1.183;
      f.beam('zinc',[u,y+(j%2===0?.458:2.253),v],[u,y+(j%2===0?2.253:.458),v+1.183],.066);
    }
    const v=side*2.366;
    for(const h of [.448,1.36,2.27])f.box('zinc',0,y+h,v,8.321,.081,.091);
    for(let j=0;j<6;j++){
      const u=-4.16+j*8.32/6;
      f.beam('zinc',[u,y+(j%2===0?.458:2.253),v],[u+8.32/6,y+(j%2===0?2.253:.458),v],.059);
    }
  }
  for(const v of [-2.371,0,2.371])f.box('steel',0,y+2.349,v,8.46,.109,.133);
  for(let j=0;j<7;j++)f.box('steel',-4.16+j*8.32/6,y+2.483,0,.126,.138,4.918);
  for(let k=-1;k<=1;k++){
    const [x,z]=local(k*2.339,0);
    p.box('liner',x,y+1.052,z,1.499,1.673,2.116,yaw);
    p.box('steel',x,y+1.913,z,1.557,.081,2.181,yaw);
  }
}

function court(p:Plot,f:Facade) {
  const y=floor;
  const outline:Plan=[[-8.434,6.218],[12.421,6.218],[12.421,-3.591],
    ...arc(6.221,-3.591,6.2,0,-right,12).slice(1),[-8.434,-9.791]];
  p.slab('stripe-base',outline.map(([u,v])=>local(u,v)),y-.364,y+.083);
  const edge=outline.slice(1).map(([u,v])=>local(u,v));
  p.line('graphite',edge,y+.279,.125,.458);
  p.line('honey',edge,y+.496,.073,.042);
  const garden:Plan=[[-7.42,94.44],[17.87,94.625],[16.431,98.94],[8.418,101.118],[-8.105,100.637]];
  p.slab('verge',garden,y-.101,y+.089);
  const plants=new Plants(p);
  for(const [x,z,h] of [[12.77,97.671,7.133],[1.416,96.172,5.848],[-5.261,96.733,6.191]]){
    plants.tree('camphor',x,y+.081,z,h,h*.354,false,true);
  }
  for(let j=0;j<18;j++){
    const [x,z]=polar(8.781,97.411,2.107,j*2.39996);
    plants.bush(x,y+.085,z,.684,.596,j%4===0);
  }
  for(let i=0;i<107;i++){
    const x=mix(-6.659,16.483,p.random()),z=mix(94.907,98.441,p.random());
    plants.tuft(i%8===1?leaf.silver:leaf.blade,x,y+.081,z,.61,.32,2);
  }
  plants.flush();
  for(let j=0;j<7;j++){
    f.box('ink',-5.74+j*2.727,y+.365,6.411,.184,.673,.184);
    f.box('ice',-5.74+j*2.727,y+.628,6.411,.201,.088,.201);
  }
}

export function domeTower(p:Plot) {
  p.paint('copper',0x885532,.322,.528,.079);
  p.paint('blackout',0x21333c,.147,.317,.069);
  p.paint('red-pixels',0xb73528,.14,.494,.66);
  p.paint('blue-pixels',0x395a79,.149,.447,.52);
  p.paint('rose',0xf3865c,.15,.489,.954);
  p.paint('ice',0xe4eff6,.18,.438,1.519);
  p.paint('led-seam',0x845553,.156,.537,.298);
  p.surface('stripe-base','pavers',0x948987,.112,.732,.014);
  const f=facade(p,...towerCentre,yaw);
  court(p,f);
  podium(f);
  for(let i=0;i<4;i++){
    const a=yaw+i*right;
    const w=i%2===0?width:depth;
    const d=i%2===0?depth:width;
    const outer=offset(...towerCentre,a,0,d/2);
    graphic(p,facade(p,...outer,a),w,i);
  }
  frame(p,f);
}
