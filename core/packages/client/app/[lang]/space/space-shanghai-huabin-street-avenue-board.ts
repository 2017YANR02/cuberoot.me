import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import { localFace, type Face, type Point } from './space-shanghai-block';
import { avenueSection } from './space-shanghai-huabin-street-avenue-axis';
import { avenueBoard, avenueHydrant, avenueLine, scheduleCase } from './space-shanghai-huabin-street-avenue-road-plan';
import type { SpanSide } from './space-shanghai-huabin-street-span-plan';
import type { Vec3 } from './space-state';
import type { Plot } from './space-xuhui-plot';

// Both halves of this sign are visible on the southbound 2020 run.
// The arrows point ahead to Luoxiu Road E. and right towards Longwu.
export function longtengBoard(p:Plot,font:Font) {
  const [x,z]=avenueBoard,angle=Math.PI-Math.atan(avenueSection(-1,z).motor.slope);
  const joint=localFace(x,z,angle),f:Face=(u,y,d=0)=>joint(u-4.927,y,d);
  const glyph:Face=(u,y,d=0)=>p.point(...f(u,y,d));
  const rect=(key:string,l:number,r:number,a:number,b:number,d:number)=>
    p.quad(key,f(r,a,d),f(r,b,d),f(l,b,d),f(l,a,d));
  p.beam('rail',[x,-.67,z],[x,7.981,z],.287,9);
  p.beam('rail',[x,-.69,z],[x,-.062,z],.391,9);
  for(const y of [5.413,6.326,7.235]){
    p.beam('rail',joint(0,y),f(-2.273,y),.129,7);
    p.beam('rail',joint(-.261,y),joint(-.261,y+.178),.197,7);
  }
  p.paint('guide',0x2a599a,.089,.608,.276);
  p.paint('guide-letters',0xf4f5e9,.014,.683,.557);
  p.box('rail',...f(0,6.326,.111),4.949,2.373,.142,angle);
  rect('guide-letters',-2.435,2.435,5.185,7.462,.192);
  rect('guide',-2.398,2.398,5.223,7.425,.201);
  const ink=(s:string,u:number,y:number,w:number,h:number,key='guide-letters')=>
    printSign(p.g,glyph,font,s,[u,y,.227],w,h,p.finishMaterial(key));
  rect('guide-letters',-2.402,-1.852,6.955,7.429,.213);
  p.tri('guide',f(-2.378,6.988,.227),f(-2.133,6.988,.227),f(-2.254,7.296,.227));
  ink('南',-2.015,7.206,.21,.219,'guide');
  ink('罗秀东路',0,7.16,2.109,.369);
  ink('Luoxiu Rd(E).',0,6.825,2.133,.193);
  ink('龙吴路',1.317,6.426,1.514,.334);
  ink('Longwu Rd.',1.355,6.132,1.56,.183);
  rect('guide-letters',-.117,.008,5.352,6.333,.216);
  rect('guide-letters',.008,1.622,5.639,5.759,.216);
  p.tri('guide-letters',f(-.331,6.332,.215),f(.218,6.332,.215),f(-.055,6.642,.215));
  p.tri('guide-letters',f(1.622,5.424,.215),f(2.039,5.695,.215),f(1.622,5.956,.215));
  rect('guide-letters',-1.749,-.104,5.454,5.944,.216);
  rect('guide',-1.712,-.133,5.487,5.911,.22);
  ink('龙瑞路',-.935,5.693,1.215,.309);
}

// Both sets of arrows have a branch pointing west towards Longrui.
// Reverse the shaft and winding on the northbound carriageway.
export function advanceArrows(p:Plot,z:number,side:SpanSide=-1) {
  const [x]=avenueLine(side,z,'divider'),yaw=Math.atan(avenueSection(side,z).motor.slope);
  turnArrows(p,[x,z],yaw,side);
}
export function turnArrows(p:Plot,[x,z]:Point,yaw:number,side:SpanSide) {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const quad=(a:Vec3,b:Vec3,c:Vec3,d:Vec3)=>side<0?p.quad('line',a,b,c,d):p.quad('line',a,d,c,b);
  const tri=(a:Vec3,b:Vec3,c:Vec3)=>side<0?p.tri('line',a,b,c):p.tri('line',a,c,b);
  for(const east of [false,true]) {
    const at=(a:number,d:number):Vec3=>{
      const u=a+(east ? 1.738 : -1.774);
      return [x+c*u-side*s*d,-.608,z-s*u-side*c*d];
    };
    quad(at(-.127,-2.73),at(-.127,1.107),at(.127,1.107),at(.127,-2.73));
    tri(at(-.593,1.107),at(0,2.73),at(.593,1.107));
    if(east)continue;
    quad(at(-.127,-1.93),at(-1.038,-.855),at(-1.038,-.404),at(-.127,-1.473));
    tri(at(-1.039,-1.257),at(-1.554,.012),at(-.618,-.281));
  }
}

export function avenueHydrantBody(p:Plot,point:Point=avenueHydrant,base=-.572,angle=0) {
  const f=localFace(...point,angle);
  p.paint('hydrant',0xab3d34,.132,.617,.052);
  p.beam('rail',f(0,base),f(0,base+.145),.259,8);
  p.beam('hydrant',f(0,base+.128),f(0,base+.845),.18,8);
  p.beam('hydrant',f(-.189,base+.613),f(.189,base+.613),.118,7);
  p.beam('hydrant',f(0,base+.824),f(0,base+.962),.223,8);
  p.beam('rail',f(0,base+.949),f(0,base+1.02),.086,6);
}

export function stormDrain(p:Plot,centre:Point,slope:number) {
  const angle=-Math.atan(slope),f=localFace(...centre,angle);
  for(const d of [-.376,.376]){
    p.box('metal',...f(0,-.617,d),.321,.017,.687,angle);
    for(let i=-4;i<=4;i++)p.box('slot',...f(0,-.605,d+i*.069),.263,.012,.034,angle);
  }
}

// Both 2020 stops have a small cylindrical finial, two angled route
// boards and a narrow timetable case. Only the recorded station and
// route name are legible here. The timetable stays diagrammatic.
export function longruiStop(p:Plot,font:Font,[x,z]:Point,side:SpanSide) {
  const angle=(side<0 ? Math.PI : 0)-Math.atan(avenueSection(side,z).motor.slope);
  const pole=localFace(x,z,angle);
  p.paint('post-red',0xb34752,.064,.562,.158);
  p.paint('post-white',0xf0f2ea,.034,.631,.238);
  p.paint('post-green',0x628234,.042,.594,.042);
  p.paint('post-blue',0x4878ac,.065,.526,.091);
  p.paint('post-ice',0xb6d1dc,.049,.553,.087);
  p.box('edge',x,-.526,z,.329,.043,.334,angle);
  p.beam('metal',pole(0,-.549),pole(0,3.25),.09,8);
  p.beam('post-white',pole(0,2.879),pole(0,3.248),.296,16);
  p.beam('metal',pole(0,2.848),pole(0,2.881),.301,16);
  const panel=(k:string,f:Face,u:number,y:number,d:number,w:number,h:number)=>{
    const a=u-w/2,b=u+w/2,l=y-h/2,r=y+h/2;
    p.quad(k,f(a,l,d),f(b,l,d),f(b,r,d),f(a,r,d));
  };
  p.box('metal',...pole(0,.979,.01),scheduleCase.width,1.418,scheduleCase.depth,angle);
  for(const s of [-1,1]) {
    const a=angle-s*.668;
    const f=localFace(x,z,a),mid=s*.321;
    p.box('metal',...f(mid,2.317,.058),.593,.919,.082,a);
    const glyph:Face=(u,y,d=0)=>p.point(...f(u,y,d));
    panel('post-red',f,mid,2.674,.109,.551,.15);
    for(const h of [1.966,2.164,2.355])panel('post-white',f,mid,h,.107,.554,.045);
    for(const [name,y] of [['龙腾大道龙瑞路',2.673],['浦西滨江1路',2.474]] as const)
      printSign(p.g,glyph,font,name,[mid,y,.118],.501,.076,p.finishMaterial('post-white'));
    const q=localFace(x,z,angle+(s<0?Math.PI:0));
    for(const [key,y,h] of [['post-ice',.605,.557],['post-blue',.947,.126],['post-white',1.244,.464],['post-green',1.563,.159]] as const)
      panel(key,q,0,y,.132,.372,h);
    for(let j=0;j<11;j++)panel('metal',q,-.046,1.041+.038*j,.141,.209,.011);
    for(let i=0;i<4;i++)panel('post-white',q,.112-.073*i,.605,.142,.021,.429);
    const rim=(i:number,r:number)=>q(Math.cos(i*Math.PI/10)*r,3.056+Math.sin(i*Math.PI/10)*r,.157);
    for(let j=0;j<20;j++)p.quad('post-red',rim(j,.095),rim(j,.118),rim(j+1,.118),rim(j+1,.095));
    panel('post-red',q,0,3.056,.164,.259,.026);
  }
}
