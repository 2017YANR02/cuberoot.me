import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { longruiBearing } from './space-shanghai-huabin-neighbors-plan';
import { avenueSection } from './space-shanghai-huabin-street-avenue-axis';
import {
  avenuePlate, footSignals, northGuide, ruiGuide, ruiRails, throughSignals, turnSignal,
} from './space-shanghai-huabin-street-junction-plan';
import { paintedLetters } from './space-shanghai-huabin-street-lettering';
import { spanSides } from './space-shanghai-huabin-street-span-plan';
import { Members } from './space-shanghai-tower-members';
import type { Plot } from './space-xuhui-plot';

const white='porcelain',blue='blue';
const upStreet=longruiBearing+Math.PI/2;
function lettering(p:Plot,font:Font,f:Face) {
  const face:Face=(u,y,d=0)=>p.point(...f(u,y,d));
  const ink=(s:string,u:number,y:number,d:number,w:number,h:number,key=white)=>
    printSign(p.g,face,font,s,[u,y,d],w,h,p.finishMaterial(key));
  const rect=(k:string,x:number,y:number,d:number,w:number,h:number)=>{
    const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2;
    p.quad(k,f(r,a,d),f(r,b,d),f(l,b,d),f(l,a,d));
  };
  return {face,ink,rect};
}

// The two approaches show the same left-hand destination in different
// positions. Use the exact road-name order and arrows on each plate.
function direction(p:Plot,font:Font,north:boolean,batch:Members) {
  const [x,z]=north ? northGuide : ruiGuide;
  const yaw=north ? -Math.atan(avenueSection(1,z).motor.slope) : upStreet;
  const pole=localFace(x,z,yaw),centre=north ? 4.767 : 2.481;
  const f:Face=(u,y,d=0)=>pole(u-centre,y,d);
  const {face,ink,rect}=lettering(p,font,f);
  p.beam('rail',pole(0,-.68),pole(0,7.656),.241,8);
  p.beam('rail',pole(0,-.68),pole(0,-.136),.323,8);
  for(const y of [5.525,6.267,7.037]){
    p.beam('rail',pole(0,y),f(-1.936,y),.112,7);
    p.beam('rail',pole(0,y-.09),pole(0,y+.09),.299,8);
  }
  p.box('rail',...f(0,6.26,.122),4.128,2.223,.118,yaw);
  rect(white,0,6.26,.196,4.069,2.144);
  rect(blue,0,6.26,.204,3.995,2.067);
  rect(white,-1.765,7.076,.216,.469,.452);
  p.tri(blue,f(-1.974,6.924,.225),f(-1.768,6.924,.225),f(-1.871,7.174,.225));
  ink(north?'北':'东',-1.65,7.064,.227,.169,.202,blue);
  const destination=(x:number,y:number)=>{
    paintedLetters(p.g,font,face,'喜泰支路',x,y,.231,.268,batch);
    ink('Xitaizhi Rd.',x,y-.303,.231,1.478,.171);
  };
  const horizontal=(right:boolean)=>{
    const d=right?1:-1;
    rect(white,d*1.11,5.631,.228,.649,.125);
    const a=f(d*1.421,5.417,.227),b=f(d*1.421,5.846,.227),tip=f(d*1.864,5.633,.227);
    if(right)p.tri(white,a,tip,b);
    else p.tri(white,a,b,tip);
  };
  horizontal(false);
  if(north) {
    destination(.007,7.021);
    ink('龙吴路',-1.141,6.323,.23,1.219,.287);
    ink('Longwu Rd.',-1.141,6.005,.23,1.349,.157);
    rect(white,.073,6.034,.221,.128,.526);
    p.tri(white,f(-.162,6.297,.223),f(.308,6.297,.223),f(.073,6.649,.223));
  }else {
    destination(-.991,6.648);
    ink('罗秀东路',.976,6.648,.229,1.55,.286);
    ink('Luoxiu Rd(E).',.976,6.343,.229,1.567,.177);
    horizontal(true);
  }
  rect(white,0,5.631,.233,1.72,.474);
  rect(blue,0,5.631,.241,1.643,.405);
  ink(north?'龙瑞路':'龙腾大道',0,5.635,.25,north?1.096:1.359,.264);
}
export function streetNamePlate(p:Plot,font:Font,[x,z]:Point,road:'Longteng'|'Longrui',bearing?:number) {
  const along=road==='Longteng';
  const angle=bearing??(along?-Math.PI/2-Math.atan(avenueSection(-1,z).bike.slope):longruiBearing+Math.PI);
  const f=localFace(x,z,angle),{ink,rect}=lettering(p,font,f);
  p.beam('rail',[x,-.575,z],[x,2.387,z],.084,8);
  p.taper('rail',[x,1.746,z],[x,2.125,z],.088,.227,8);
  p.box('rail',...f(0,2.421,.04),2.243,.654,.082,angle);
  rect(blue,0,2.529,.093,2.208,.409);
  rect(white,0,2.219,.093,2.208,.211);
  ink(along?'龙腾大道':'龙瑞路',0,2.533,.11,along?1.37:1.167,.301);
  ink(along?'Longteng Ave.':'Longrui Rd.',0,2.224,.112,along?1.271:1.114,.144,'charcoal');
  for(const sign of [-1,1]) {
    const south=sign*Math.sin(angle)>0;
    if(along)ink(south?'南':'北',sign*.912,2.543,.111,.195,.208);
    const end=along?(south?'S':'N'):(sign<0?'E':'W');
    ink(end,sign*.912,2.221,.111,end==='W'?.15:.111,.138,'charcoal');
  }
}

export function junctionSignals(p:Plot,font:Font,layout={throughSignals,turnSignal,footSignals,
  bearing:longruiBearing,reach:1.812}) {
  const surface=civicFinishes((name,...args)=>p.paint(name,...args));
  const lenses=['lens-red','lens-amber','lens-green'];
  for(const k of ['charcoal',...lenses])surface(k);
  function disc(k:string,f:Face,u:number,y:number,d:number,r:number,n=16,visor=false) {
    const pt=(j:number,depth=d)=>f(u+r*Math.cos(j*2*Math.PI/n),y+r*Math.sin(j*2*Math.PI/n),depth);
    for(let j=0;j<n;j++){
      p.tri(k,f(u,y,d),pt(j),pt(j+1));
      if(visor&&j<n/2)p.quad('charcoal',pt(j),pt(j,d+r),pt(j+1,d+r),pt(j+1));
    }
  }
  function head(f:Face,angle:number,u:number,y:number,walking=false) {
    const r=walking?.1:.151;
    const lights=walking?[lenses[0],lenses[2]]:lenses;
    const spacing=r*2.579;
    p.box('charcoal',...f(u,y,.135),r*2.92,spacing*lights.length+.067,.212,angle);
    lights.forEach((k,j)=>disc(k,f,u,y+((lights.length-1)/2-j)*spacing,.251,r,10,true));
  }
  const pillar=(pt:Point,angle:number)=>{
    const f=localFace(...pt,angle);
    p.beam('rail',f(0,-.664),f(0,5.58),.169,8);
    p.beam('rail',f(0,-.665),f(0,-.097),.264,8);
    return f;
  };
  const arm=(f:Face,d:number)=>{
    p.beam('rail',f(0,5.325),f(d*.606,5.733),.113,7);
    p.beam('rail',f(d*.606,5.733),f(d,5.794),.096,7);
  };
  // Each central pole carries a signal for the near lanes and a red
  // no-entry plate above the other carriageway.
  for(const {side,median,outer} of layout.throughSignals) {
    const angle=layout.bearing+(side<0?Math.PI:0);
    const a=pillar(median,angle),b=pillar(outer,angle);
    const reach=side<0?-2.885:-2.289;
    arm(a,-3.61);arm(a,2.038);arm(b,reach);
    head(a,angle,2.038,5.649);
    head(b,angle,reach,5.649);
    disc('red',a,-3.61,5.795,.079,.428,24);
    lettering(p,font,a).rect(white,-3.61,5.795,.091,.645,.127);
    const limit=reach+.676;
    disc('red',b,limit,5.769,.111,.409,24);
    disc(white,b,limit,5.769,.122,.342,24);
    lettering(p,font,b).ink('30',limit,5.771,.133,.469,.414,'charcoal');
    disc(blue,a,0,2.82,.143,.333);
    p.beam(white,a(-.155,2.978,.163),a(.144,2.686,.163),.076);
    p.tri(white,a(.194,2.626,.172),a(.194,2.868,.172),a(-.042,2.626,.172));
  }
  const sideArm=layout.bearing+Math.PI/2;
  const f=pillar(layout.turnSignal,sideArm);
  for(const s of spanSides){arm(f,layout.reach*s);head(f,sideArm,layout.reach*s,5.611);}
  for(const {side,across,pt} of layout.footSignals) {
    const reverse=across ? side>0 : side<0;
    const angle=(across?layout.bearing:sideArm)+(reverse?Math.PI:0);
    const q=localFace(...pt,angle);
    p.beam('rail',q(0,-.618),q(0,2.427),.093,7);
    p.beam('yellow',q(0,2.427),q(0,2.585),.122,7);
    head(q,angle,0,2.038,true);
  }
}
function rails(p:Plot) {
  for(const {from:[x,z],to:[u,v],sharesPost} of ruiRails) {
    const n=Math.ceil(Math.hypot(u-x,v-z)/2.575);
    const at=(i:number,y:number):[number,number,number]=>[x+(u-x)*i/n,y,z+(v-z)*i/n];
    for(let i=0;i<=n;i++) {
      if(i||!sharesPost)p.beam('rail',at(i,-.527),at(i,.486),.071,5);
      if(i===n)break;
      for(const h of [-.32,.394])p.beam('rail',at(i,h),at(i+1,h),.041);
      for(const dir of [-1,1]){
        p.beam('rail',at(i,.034+dir*.341),at(i+1,.034-dir*.341),.023);
        p.beam('rail',at(i,.018+dir*.182),at(i+1,.018-dir*.182),.022);
      }
    }
  }
}
export function junctionSigns(p:Plot,font:Font) {
  const ink=new Members(p.g,p.paint(white,0xf4f5e9,.014,.683,.565));
  p.paint(blue,0x2b609f,.081,.591,.293);
  direction(p,font,true,ink);
  direction(p,font,false,ink);
  ink.flush();
  junctionSignals(p,font);
  streetNamePlate(p,font,avenuePlate,'Longteng');
  rails(p);
}
