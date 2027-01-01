import type { Face } from './space-shanghai-block';
import {
  courtNorth, courtSouth, lodgeEave, lodgeHalf as half, lodgeKey, lodgeLevel,
  lodgeNorth, lodgePoint3 as point, lodgeRidge, lodgeSolids, lodgeSouth, screenBack,
} from './space-shanghai-huabin-street-shore-lodge-plan';
import { shoreOrigin } from './space-shanghai-huabin-street-shore-plan';
import type { ShanghaiSite } from './space-shanghai-lujiazui';
import { Plot } from './space-xuhui-plot';

type Cut=(u:number)=>number;
type Bay=[start:Cut,finish:Cut,glass:boolean];
type Door=[left:number,right:number,top:number];
const windows:Cut[]=[
  u=>7.471-.117*(u+half),u=>9.052+.364*(u+half),
  u=>21.553-.347*(u+half),u=>27.559+.273*(u+half),
];
const bays:Bay[]=[
  [lodgeNorth,windows[0],false],[windows[0],windows[1],true],[windows[1],windows[2],false],
  [windows[2],windows[3],true],[windows[3],courtNorth,false],[courtSouth,lodgeSouth,false],
];
// The four street-side openings line up across the February 2020 views.
// No additional signs or shop names are assumed at the service entrances.
const doors:Door[]=[[1.42,2.618,2.541],[3.229,4.307,2.552],[12.079,13.756,3.107],[42.535,43.651,2.427]];
const sill=lodgeLevel+.149;
const roofY=(u:number)=>lodgeRidge-(lodgeRidge-lodgeEave)*Math.abs(u)/half;

function tile(p:Plot,f:Face,k:string,a:number,b:number,y:number,h:number,d=0){
  p.quad(k,f(a,y,d),f(b,y,d),f(b,h,d),f(a,h,d));
}
function door(p:Plot,f:Face,[a,b,h]:Door){
  const m=(a+b)*.5,y=lodgeLevel;
  tile(p,f,'recess',a,b,y,h,-.152);
  p.quad('recess',f(a,y),f(a,y,-.152),f(a,h,-.152),f(a,h));
  p.quad('recess',f(b,y),f(b,h),f(b,h,-.152),f(b,y,-.152));
  p.quad('shadow',f(a,h),f(a,h,-.152),f(b,h,-.152),f(b,h));
  p.quad('plinth',f(a,y+.008),f(b,y+.008),f(b,y+.008,-.152),f(a,y+.008,-.152));
  const twin=b-a>1.5;
  for(const [left,right] of twin?[[a,m],[m,b]]:[[a,b]]){
    tile(p,f,twin?'door':'blind',left+.037,right-.037,y+.039,h-.172,-.127);
    if(twin){
      const x=m+(left===a?-.116:.116);
      p.beam('silver',f(x,y+.828,-.061),f(x,y+1.324,-.061),.035,6);
      for(const v of [.853,1.299])p.beam('silver',f(x,y+v,-.061),f(x,y+v,-.14),.032,6);
    }else{
      for(let j=0;j<10;j++){
        const v=y+.148+j*.068;
        tile(p,f,'recess',left+.113,right-.113,v,v+.029,-.109);
      }
      p.beam('silver',f(right-.259,y+1.047,-.066),f(right-.102,y+1.047,-.066),.032,6);
      p.beam('silver',f(right-.112,y+1.047,-.066),f(right-.112,y+1.047,-.129),.043,6);
    }
  }
  p.beam('post',f(a-.015,h-.064,.03),f(b+.015,h-.064,.03),.161,4,.121);
  for(const x of [a,b])p.beam('post',f(x,y,.014),f(x,h,.014),.057,4);
}

// Horizontal folded sheet joints stop at the actual jambs. Wall areas
// are kept whole so the untextured distant shell survives simplification.
function steel(p:Plot,f:Face,a:number,b:number,h:number) {
  tile(p,f,'sheet',a,b,h,lodgeEave);
  if(h===lodgeLevel)tile(p,f,'plinth',a,b,h,sill,.012);
  for(let i=1;i<49;i++){
    const y=sill+(lodgeEave-sill)*i/49;
    if(y>h+.006)tile(p,f,'joint',a,b,y-.0055,y+.0055,.01);
  }
  const n=Math.ceil((b-a)/3.23);
  for(let i=1;i<n;i++){
    const x=a+(b-a)*i/n;
    tile(p,f,'joint',x-.006,x+.006,Math.max(h,sill),lodgeEave,.012);
  }
}

function windowGrid(p:Plot,f:Face,a:number,b:number,n:number,back=0) {
  tile(p,f,'plinth',a,b,lodgeLevel,sill,back);
  tile(p,f,'glass',a,b,sill,lodgeEave,back);
  for(let i=0;i<=n;i++){
    const x=a+(b-a)*i/n;
    p.beam('post',f(x,sill,back+.017),f(x,lodgeEave,back+.017),.089,4,.092);
  }
  for(const y of [sill+.036,3.655,lodgeEave-.051]){
    p.beam('post',f(a,y,back+.035),f(b,y,back+.035),.095,4);
  }
}
function longSide(p:Plot,side:number){
  const u=side*half;
  const f:Face=(x,y,d=0)=>point(u+side*d,y,-side*x);
  for(const [lo,hi,glazed] of bays){
    const [a,b]=side<0?[lo(u),hi(u)]:[-hi(u),-lo(u)];
    if(glazed)windowGrid(p,f,a,b,Math.ceil((b-a)/1.629));
    else {
      let start=a;
      if(side<0)for(const cut of doors){
        const [left,right,h]=cut;
        if(left<a||right>b)continue;
        steel(p,f,start,left,lodgeLevel);
        steel(p,f,left,right,h);
        door(p,f,cut);
        start=right;
      }
      steel(p,f,start,b,lodgeLevel);
    }
    p.beam('shadow',f(a,lodgeEave-.051,.013),f(b,lodgeEave-.051,.013),.099,4);
    p.beam('trim',f(a,lodgeEave,.032),f(b,lodgeEave,.032),.112,4);
  }
}

function gable(p:Plot,cut:Cut,side:number,brace:boolean) {
  const f:Face=(x,y,d=0)=>point(x*side,y,cut(x*side)+side*d);
  windowGrid(p,f,-half,half,8);
  p.tri('glass',f(-half,lodgeEave),f(half,lodgeEave),f(0,lodgeRidge));
  for(let i=-3;i<=3;i++){
    const x=half*i/4;
    p.beam('post',f(x,lodgeEave-.084,.017),f(x,roofY(x),.017),.089,4,.092);
  }
  for(const sign of [-1,1]){
    p.beam('trim',f(0,lodgeRidge,.037),f(sign*half,lodgeEave,.037),.139,4);
    p.beam('trim',f(sign*half,lodgeLevel,.017),f(sign*half,lodgeEave,.017),.125,4);
    if(brace){
      const x=half*.896*sign;
      p.beam('silver',f(-x,sill+.052,.074),f(x,roofY(x),.074),.086,8);
    }
  }
}

function roof(p:Plot,side:number){
  for(const [lo,hi,glass] of bays){
    const pos=(u:number,t:number,d=0)=>point(u,roofY(u)+d,lo(u)+(hi(u)-lo(u))*t);
    const a=side<0?0:side*half,b=side<0?side*half:0;
    p.quad(glass?'sky':'cap',pos(a,0),pos(b,0),pos(b,1),pos(a,1));
    const steps=Math.ceil(Math.max(hi(a)-lo(a),hi(b)-lo(b))/(glass?1.072:.551));
    for(let i=0;i<steps;i++){
      const t=i/steps;
      p.beam(glass?'post':'trim',pos(a,t,.017),pos(b,t,.017),glass ? .074 : .045,4);
    }
    if(glass)for(const r of [.352,.671]){
      const u=side*half*r;
      p.beam('post',pos(u,0,.019),pos(u,1,.019),.065,4);
    }
    if(side===1)p.beam('trim',pos(0,0,.023),pos(0,1,.023),.128,6);
  }
}

function court(p:Plot){
  const west=-half;
  const screen:Face=(x,y,d=0)=>point(west+.172-d,y,x);
  windowGrid(p,screen,courtNorth(west),courtSouth(west),4);
  const inside:Face=(x,y,d=0)=>point(screenBack+d,y,-x);
  windowGrid(p,inside,-courtSouth(screenBack),-courtNorth(screenBack),4);
  const a=courtNorth(west),b=courtSouth(west);
  for(const x of [a+.093,b-.093]){
    p.beam('post',screen(x,lodgeLevel,.111),screen(x,lodgeEave,.111),.171,6);
  }
  for(const [start,end] of [[a,b],[b,a]])p.beam('silver',screen(start,sill,.084),screen(end,lodgeEave,.084),.086,8);
  // Slim transverse ties, leaving daylight in the splayed opening.
  for(const u of [west+.08,west+2.738,0]){
    const y=roofY(u)-.047;
    p.beam('post',point(u,y,courtNorth(u)),point(u,y,courtSouth(u)),.158,4);
  }
}

export const huabinLongtengLodge:ShanghaiSite={
  key:lodgeKey,ways:[],requires:[1303420409],
  build(_lots,material,font){
    const p=new Plot(material,font,...shoreOrigin,'Chunshen Port riverside station');
    p.surface('sheet','steel',0xe9e4d8,.192,.684,.032);
    p.surface('cap','lid',0xdeddd5,.33,.536,.042);
    p.surface('glass','glazing',0x79919d,.285,.245,.039);
    // Use the façade glass shader over enclosed roof bays. The guardrail
    // material would expose the landscape through the back of the shell.
    p.surface('sky','glazing',0x7798ad,.382,.188,.045);
    p.surface('plinth','concrete',0xbabbb2,.037,.811,.025);
    p.paint('joint',0xaba99f,.187,.632,.023);
    p.paint('trim',0xbfc2bd,.383,.428,.06);
    p.paint('shadow',0x62655e,.183,.655,.032);
    p.paint('post',0x313e42,.332,.436,.038);
    p.paint('blind',0x485152,.31,.67,.021);
    p.paint('door',0x8a938e,.28,.517,.039);
    p.paint('recess',0x22292c,.151,.734,.017);
    p.paint('silver',0xc9cfd0,.45,.389,.045);
    for(const row of lodgeSolids)p.slab('plinth',row.points.slice(0,-1),-.896,lodgeLevel-.018);
    for(const d of [-1,1]){
      longSide(p,d);
      roof(p,d);
    }
    gable(p,lodgeNorth,-1,true);
    gable(p,courtNorth,1,false);
    gable(p,courtSouth,-1,false);
    gable(p,lodgeSouth,1,false);
    court(p);
    return p.finish();
  },
};
