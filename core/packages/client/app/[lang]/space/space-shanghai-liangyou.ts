import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { length, lettering, localFace, onFace, panel, wordmark, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import schedule from './space-shanghai-liangyou-plan.json';
import { apartments, outside, sheet } from './space-shanghai-residential';
import { entrance } from './space-shanghai-retail';
import type { Vec3 } from './space-state';

// The ribbon glazing and the smaller two-light windows share the storey
// datum. Four wings turn along the street, all in local metres.
export function liangyou(lots:Lot,material:MaterialFactory,font:Font){
  const k=apartments('Bin Jiang Building',[635,3011],lots,material);
  const {g,trim,post,finish,lamp}=k;
  const red=finish('Scarlet rooftop letters',0xc7241f,.26,.447,.934);
  const blue=finish('Spandrel glass',0x415860,.294,.42,.121);
  for(const [i,q] of schedule.buildings.entries())k.slab(q,i===2?k.concrete:k.stone);
  for(const q of schedule.glazing){
    const [a,b]=q.xz as Plan, f=outside(a,b,q.normal);
    const w=length(a,b),[lo,hi]=q.y;
    sheet(k.cap,f,lo,hi,-w/2,w/2,.041,0,0,Math.max(q.posts.length-1,1),Math.max(q.rails.length+1,1));
    for(const [x,z] of q.posts){
      const u=x+q.normal[0]*.09,v=z+q.normal[1]*.09;
      trim.strut([u,lo,v],[u,hi,v],.091);
    }
    for(const y of q.rails){
      if(y<lo+.15||y>hi-.15)continue;
      panel(g,f,[w,.412,.049],[0,y-.124,.078],blue);
      trim.strut(f(-w/2,y,.112),f(w/2,y,.112),.073);
    }
    for(const y of [lo,hi])post.strut(f(-w/2,y,.083),f(w/2,y,.083),.106);
  }
  for(const q of schedule.windows){
    const [a,b]=q.xz as Plan, f=outside(a,b,q.normal);
    const w=length(a,b),[lo,hi]=q.y;
    sheet(k.skin,f,lo,hi,-w/2,w/2,.067,0,0,2,1);
    for(const u of [-w/2,0,w/2])post.strut(f(u,lo,.086),f(u,hi,.086),.088,4,.129);
    panel(g,f,[w+.099,.129,.234],[0,lo-.045,.086],k.plaster);
    post.strut(f(-w/2,hi,.077),f(w/2,hi,.077),.086);
  }
  const [,,a,b]=schedule.opening as Plan;
  const f=outside(a,b,[.335,-.942]);
  const w=length(a,b);
  const base=schedule.y;
  k.slab({xz:schedule.landing,y:[base-.152,base+.016]},k.concrete);
  k.slab(schedule.canopy,k.alloy);
  panel(g,f,[w,5.68,.158],[0,base+2.84,.15],k.foyer);
  for(const [x,z] of schedule.door)trim.strut([x+.09,base,z-.26],[x+.09,5.68,z-.26],.093);
  for(const h of schedule.head)trim.strut(f(-w/2,h,.275),f(w/2,h,.275),.157);
  entrance(g,(u,y,d=0)=>f(u,y,.27+d),base+.018,w*.625,4,3.18,2.1,
    {steel:k.alloy,dark:k.dark,lamps:k.light,door:k.foyer,clear:k.rail});
  for(let i=-3;i<=3;i++)lamp.strut(f(i*2.001,5.646,2.685),f(i*2.001,5.646,6.872),.066);
  for(const [a,b] of schedule.frame)post.strut(a as Vec3,b as Vec3,.092);
  for(const q of schedule.signs){
    const [x,h,z]=q.at, [a,b]=q.normal;
    const f=localFace(x,z,Math.atan2(-a,b));
    if(!q.text){
      // Open ring with three radial grain leaves.
      const outer=new THREE.TorusGeometry(q.h*.445,.143,8,52);
      outer.translate(0,h,0);
      onFace(g,f,outer,red);
      for(let i=0;i<3;i++){
        const shape=new THREE.Shape();
        shape.moveTo(0,0);shape.bezierCurveTo(-.46,.57,-.345,1.14,0,1.46);
        shape.bezierCurveTo(.43,1.05,.48,.6,0,0);
        const leaf=new THREE.ExtrudeGeometry(shape,{depth:.206,bevelEnabled:false,curveSegments:7});
        leaf.rotateZ(2*i*Math.PI/3);
        leaf.translate(0,h,0);
        onFace(g,f,leaf,red);
      }
    }else if(q.text==='BIN JIANG')wordmark(g,f,font,q.text,[0,h,.041],q.w,q.h,k.dark,{depth:.048});
    else lettering(g,f,font,q.text,[0,h,.031],q.w,q.h,h>40?red:k.dark,h>40?.24:.043);
  }
  return k.build();
}
