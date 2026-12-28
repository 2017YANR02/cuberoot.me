import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, type Plan } from './space-shanghai-block';
import { factoryGrade as grade } from './space-shanghai-gate-m-plan';
import type { SiloKit } from './space-shanghai-gate-m-silo';
import { bowlEdge, bowls, centres, fanEnd, fanHeight, fanLines, fanRun, fanStart, fanSteps, fanWidth,
  gallery, lamps, small, trees, vergeWidth } from './space-shanghai-gate-m-silo-plan';
import type { MaterialFactory } from './space-shanghai-geometry';
import { displayBays } from './space-shanghai-media-port-retail';
import { Plants } from './space-xuhui-botany';
import { ring, tau } from './space-xuhui-kit';
import { Plot } from './space-xuhui-plot';
import type { Vec3 } from './space-state';

// Waterfront steps seen in 038 and 046. Each run follows the three
// scallops, including the returns beneath the concrete cantilever.
function steps(k:SiloKit,plants:Plants) {
  const {m,lip}=k;
  const high=grade+fanSteps*fanHeight;
  for(const u of centres){
    for(let i=0;i<fanSteps;i++) {
      const y=grade+fanHeight*i,t=y+fanHeight,row=fanLines[i],next=fanLines[i+1];
      const x=(j:number)=>u+11.46*(j/(row.length-1)-.5);
      for(let j=0;j<row.length-1;j++){
        const a=x(j),b=x(j+1),l=row[j],r=row[j+1],p=next?.[j]??fanStart,q=next?.[j+1]??fanStart;
        lip.quad([a,y,l],[a,t,l],[b,t,r],[b,y,r]);
        m.granite.quad([a,t,l],[a,t,p],[b,t,q],[b,t,r]);
        m.base.quad([a,t-.039,l-.009],[a,t-.018,l-.009],[b,t-.018,r-.009],[b,t-.039,r-.009]);
      }
      if(u===0)continue;
      const a=Math.sign(u)*fanWidth,l=row[0],r=next?.[0]??fanStart;
      const p=u>0?l:r,q=u>0?r:l;
      lip.quad([a,grade,p],[a,t,p],[a,t,q],[a,grade,q]);
    }
  }
  for(let i=0;i<fanSteps;i++){
    const v=fanStart+i*fanRun,y=high-i*fanHeight;
    k.box(m.granite,-fanWidth,fanWidth,v,v+fanRun,grade,y);
  }
  for(const side of [-1,1]){
    const u=side*5.73;
    for(const i of [0,3,6]){
      const v=fanLines[i][0]+.081,y=grade+(i+1)*fanHeight;
      m.sill.strut([u,y,v],[u,y+.988,v],.049,6);
    }
    const path:Vec3[]=fanLines.map((row,i)=>[u,grade+(i+1)*fanHeight+.988,row[0]+.081]);
    m.sill.chain(path,.053,6);
    // Grass falls away from the ends of the stone treads. Mirror the
    // exact top plane in siloFoot, including the overlap under the stair.
    const a=side*fanWidth,b=side*(fanWidth+vergeWidth),l=fanLines[fanSteps-1][0];
    k.cap(k.seat,[[a,l],[a,fanStart],[b,fanEnd],[b,l]],[high,high,grade,grade]);
    k.cap(k.seat,[[a,fanStart],[a,fanEnd],[b,fanEnd]],[high,grade,grade]);
    k.seat.triangle([side>0?a:b,grade,l],[a,high,l],[side>0?b:a,grade,l]);
    for(let i=0;i<22;i++){
      const run=.73+Math.sin(i*7.37)*.104;
      plants.bush(side*(fanWidth+vergeWidth*run),grade+(high-grade)*(1-run),13.04+i*.443,.364,.362,i%6===0);
    }
  }
  k.box(k.seat,18.29,23.87,-1.76,11.689,grade,grade+.034);
  for(let i=0;i<23;i++)plants.bush(18.81,grade+.017,-1.19+i*.53,.47,.381+.09*Math.cos(i),i%7===3);
}

// Small silo complex by #9. The lower restaurant windows, six smaller
// drums, connecting headhouse and white stair are visible in photos
// 007, 008, 009 and 016. No assumption about the current tenant.
function smallStore(k:SiloKit) {
  const {box,cast,lip,pier,m,drum}=k;
  const {a,b,lo,hi}=gallery;
  for(const [u,v] of small){
    const p:[number,number]=[u,v];
    drum(m.shop,p,grade,4.67,3.562,40);
    for(let i=0;i<14;i++){
      const x=u+3.567*Math.cos(i*tau/14),z=v+3.567*Math.sin(i*tau/14);
      m.dark.strut([x,grade,z],[x,4.72,z],.124);
    }
    drum(m.base,p,4.64,4.83,3.655,40);
    drum(cast,p,4.811,18.698,3.638,56);
    drum(lip,p,18.69,18.886,3.722,56);
    drum(pier,p,18.88,19.325,3.656,56);
    drum(m.base,p,19.323,19.35,3.49,56);
    const edge=ring(u,v,3.622,40).map(([x,z]):Vec3=>[x,19.363,z]);
    m.dark.chain(edge,.069,4,true);
    // Pale sunblinds under the outward-facing pair in view 016.
    if(v> -4)for(let i=2;i<6;i++) {
      const at=(j:number,r:number):[number,number]=>[u+r*Math.cos(j*tau/14),v+r*Math.sin(j*tau/14)];
      const f=front(at(i,3.704),at(i+1,3.704));
      k.strip(m.chalk,f,-.727,.727,grade+.189,3.164,.032);
      k.strip(m.dark,f,-.804,.804,3.109,3.337,.214);
      k.strip(i===4?k.light:m.copper,f,-.789,.789,3.345,4.578,.084);
      for(const d of [-.754,.754])m.dark.strut(f(d,grade,.066),f(d,3.224,.066),.093);
    }
  }
  box(pier,66.27,73.53,-18.24,-3.64,4.746,19.304);
  box(lip,68.14,71.69,-25.01,-21.75,grade,23.326);
  box(lip,67.92,71.86,-25.15,-21.64,23.326,23.57);
  box(lip,68.315,71.49,-21.78,-.038,18.63,21.69);
  box(lip,68.218,71.63,-21.81,.068,21.69,21.885);
  box(m.base,68.446,71.389,-21.63,-.119,21.883,21.897);
  box(lip,66.17,73.74,-3.89,-.252,18.21,19.318);
  box(pier,69.33,70.43,-3.71,-.515,4.841,18.231);
  const lower:Plan=[[a+.76,lo+.58],[b-.57,lo+.58],[b-.57,hi-.61],[a+.76,hi-.61]];
  const pane:Plan=[[a,lo],[b,lo],[b,hi],[a,hi]];
  box(m.rib,a-.042,b+.042,lo-.057,hi+.057,5.285,6.18);
  box(m.dark,a,b,lo,hi,6.18,6.317);
  box(m.hull,a-.093,b+.093,lo-.104,hi+.102,10.57,11.67);
  box(k.seat,a+.315,b-.322,lo+.314,hi-.304,11.67,11.82);
  // The small service bank at the back of the planted roof (photo 007).
  for(let i=0;i<5;i++){
    const x=a+3.14+i*1.04;
    box(m.sill,x,x+.944,-14.74,-13.72,11.824,12.882);
    box(m.vent,x+.046,x+.897,-14.764,-14.738,11.898,12.632);
    drum(m.base,[x+.472,-14.236],12.88,12.941,.363,18);
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4,f=front(pane[i],pane[j]),shop=front(lower[i],lower[j]);
    const half=(i%2?hi-lo:b-a)*.5,n=Math.round(half/1.61);
    if(i===1)k.strip(m.shop,shop,-half+.61,half-.57,grade,5.285,0,0,0,9,1);
    else displayBays(k,shop,2*half-(i%2?1.19:1.33),grade,5.285-grade,i*19);
    k.strip(m.arcade,f,-half,half,6.31,10.57,0,1.49*i*9,10.299,n*2*1.49,5.136);
    for(let j=0;j<=n;j++){
      const u=-half+j*2*half/n;
      m.dark.strut(f(u,6.19,.071),f(u,10.65,.071),.169,4,.138);
      if(j<n){
        const q=u+half/n;
        m.dark.strut(f(q,6.22,.033),f(q,10.619,.033),.064);
      }
      if(i===1)continue;
      m.base.strut(f(u,11.8,-.24),f(u,12.85,-.24),.073);
    }
    for(const y of [6.44,9.471,10.45])m.dark.strut(f(-half,y,.143),f(half,y,.143),.089);
    m.sign.strut(f(-half,5.273,-.178),f(half,5.273,-.178),.036);
    if(i===2||i===3){
      k.strip(m.glass,f,-half,half,11.77,12.825,-.251);
      m.dark.strut(f(-half,12.839,-.244),f(half,12.839,-.244),.078);
    }
  }
  // Smooth landing at the fold of the little projecting stair.
  for(let i=0;i<4;i++){
    const start=i%2?66.86:62.23,end=i%2?62.23:66.86;
    const bottom=grade+i*1.513,top=bottom+1.513,v=i%2?3.86:5.334;
    m.base.strut([start,bottom,v],[end,top,v],1.521,4,.133);
    for(const s of [-1,1]){
      m.hull.strut([start,bottom+.523,v+s*.73],[end,top+.523,v+s*.73],.122,4,1.306);
    }
    drum(m.rib,[end,4.6],top-.137,top+.015,1.47,24);
    const edge=Array.from({length:15},(_,j):Vec3=>[
      end+(i%2?-1:1)*1.408*Math.sin(j*Math.PI/14),top+.52,4.6+1.41*Math.cos(j*Math.PI/14)]);
    m.hull.chain(edge,.127,4,false,1.21);
  }
  m.sill.strut([66.86,grade,4.6],[66.86,4.725,4.6],.189,8);
  for(let i=0;i<4;i++) {
    const x=a+2.06+i*3.662;
    m.chalk.quad([x-1.684,3.414,hi+1.72],[x+1.684,3.414,hi+1.72],
      [x+1.684,4.116,hi-.58],[x-1.684,4.116,hi-.58]);
    m.timber.strut([x-1.684,3.356,hi+1.739],[x+1.684,3.356,hi+1.739],.113,4,.186);
    for(const side of [-1,1]) {
      const u=x+side*1.45;
      m.sill.strut([u,3.361,hi+1.67],[u,3.046,hi-.572],.043);
    }
  }
}

function skatePark(k:SiloKit) {
  const {m,lip,box}=k;
  // A low kidney-shaped bowl between the two silos. Keep its entire
  // profile above the common plaza. The rolled coping traces the rim.
  for(const bowl of bowls){
    const [u,v]=bowl;
    const section=(i:number,j:number):Vec3=>{
      const t=tau*i/48,a=Math.PI*.5*j/7;
      const [x,z]=bowlEdge(bowl,t);
      return [x-.91*Math.cos(t)*(1-Math.sin(a)),grade+.057+.922*(1-Math.cos(a)),z-1.09*Math.sin(t)*(1-Math.sin(a))];
    };
    for(let i=0;i<48;i++) {
      lip.triangle([u,grade+.057,v],section(i+1,0),section(i,0));
      for(let j=0;j<7;j++)lip.quad(section(i,j),section(i+1,j),section(i+1,j+1),section(i,j+1));
      const a=section(i,7),b=section(i+1,7);
      m.sill.strut(a,b,.092,6);
      m.granite.quad([a[0],grade,a[2]],a,b,[b[0],grade,b[2]]);
    }
  }
  box(m.granite,30.31,41.22,-12.41,1.628,grade,grade+.048);
  for(const v of [-11.6,-2.74]){
    box(k.lip,31.26,34.39,v,v+2.315,grade+.048,grade+.538);
    m.base.strut([31.29,grade+.541,v+.037],[34.362,grade+.541,v+.037],.074);
  }
  for(const v of [-10.9,-8.3,-5.7])m.sill.strut([37.6,grade,v],[37.6,grade+.568,v],.079,6);
  m.sill.strut([37.6,grade+.568,-11.04],[37.6,grade+.568,-5.56],.083,6);
}

export function siloYard(k:SiloKit,material:MaterialFactory,font:Font){
  smallStore(k);
  skatePark(k);
  const p=new Plot(material,font,0,0,'Gate M silo garden');
  p.surface('bark-ridge','bark',0x5b4d3c,0,.93,.002);
  p.surface('plank','wood',0x995f40,.04,.61,.005);
  p.paint('ink',0x303738,.24,.38,.016);
  p.paint('rope',0xb5a687,.2,.58,.006);
  const plants=new Plants(p);
  for(const [j,[x,z]] of trees.entries()){
    const r=1.134+p.random()*.356,h=5.4+p.random()*2.64;
    k.drum(k.lip,[x,z],grade,grade+.17,r,16);
    k.drum(k.seat,[x,z],grade+.17,grade+.188,r-.087,16);
    plants.tree(j%3===2?'lime':j%4===0?'plane':'camphor',x,grade+.176,z,h,h*.302,j%3===1);
    plants.bush(x+.51,grade+.194,z-.49,.527,.491,j%3===1);
  }
  for(const [u,v] of lamps){
    k.m.dark.strut([u,grade,v],[u,5.48,v],.139,7);
    for(let n=0;n<3;n++){
      const y=5.21-n*.446;
      k.m.dark.strut([u,y,v],[u+.274,y-.066,v],.212);
      k.m.light.strut([u+.267,y-.067,v],[u+.318,y-.095,v],.143);
    }
  }
  steps(k,plants);
  plants.flush();
  const garden=p.finish();
  k.g.group.add(...garden.children.slice());
}
