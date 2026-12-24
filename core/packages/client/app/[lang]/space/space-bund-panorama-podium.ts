import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { front, length, lettering, localFace, onFace, panel, planPoint, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import labels from './space-shanghai-inscriptions.json';
import { panoramaDoor } from './space-bund-panorama-door';
import type { PanoramaPaint } from './space-bund-panorama';

const seq=(length:number)=>Array.from({length},(_,i)=>i);
const pair=[-1,1];
type Mat=THREE.Material;

// Tangent stationing avoids straight fascia segments and uneven window
// spacing around the circular northern end and the wider riverside bow.
function arc(nodes:Plan,count:number) {
  const spline=new THREE.CatmullRomCurve3(nodes.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const span=spline.getLength();
  const frame=(station:number)=>{
    const t=Math.max(0,Math.min(1,.5+station/span));
    const a=spline.getPointAt(t),d=spline.getTangentAt(t);
    return localFace(a.x,a.z,Math.atan2(d.z,d.x));
  };
  const points=(depth:number):Plan=>seq(count+1).map(i=>{
    const [x,,z]=frame(span*(i/count-.5))(0,0,depth);
    return [x,z];
  });
  return {span,frame,points};
}

export function panoramaPodium(g:CityGeometry,plan:Plan,m:PanoramaPaint,font:Font,height:number) {
  const frontBow=arc(plan.slice(5).reverse(),56);
  const northEnd=arc(plan.slice(0,5).reverse(),32);
  const facade=(offset:number):Plan=>[
    ...northEnd.points(offset).reverse(),
    ...frontBow.points(offset).reverse(),
  ];
  const plinth=(offset:number,bottom:number,top:number,mat:Mat) =>
    g.extrude({points:facade(offset)},bottom,top-bottom,mat);
  const box=(f:Face,u:number,y:number,out:number,w:number,h:number,d:number,material:Mat)=>
    panel(g,f,[w,h,d],[u,y,out],material);
  function reveal(f:Face,x:number,w:number,base:number,rise:number,glass:Mat,small=false) {
    const y=base+rise/2;
    box(f,x,y,-.304,w+.077,rise+.069,.155,glass);
    for(const s of pair)box(f,x+s*(w/2-.019),y,-.145,.078,rise+.036,.206,m.anodised);
    box(f,x,base+.039,-.121,w+.107,.122,.214,m.bronze);
    box(f,x,base+rise-.032,-.11,w+.051,.107,.236,m.dark);
    if(small) {
      box(f,x,base+.892,-.123,w,.064,.147,m.zinc);
      box(f,x,base+.111,.036,w+.283,.124,.297,m.bevel);
      box(f,x,base+rise-.151,-.095,w+.17,.162,.248,m.shadow);
      for(const s of pair)box(f,x+s*(w/2-.083),y,-.086,.071,rise-.209,.204,m.dark);
    }
    else for(const s of pair)box(f,x+s*w*.256,y,-.175,.061,rise-.072,.081,m.anodised);
  }

  plinth(.57,-.299,.537,m.planters);
  // Share the outer jamb spacing with the recess in the solid core.
  const bays=9;
  const pattern=(a:Point,b:Point)=>{
    const step=(length(a,b)-4.17)/bays;
    const bay=step*.562;
    return {step,bay,opening:4*step+bay};
  };
  const west=front(plan[14],plan[0]);
  const inset=pattern(plan[14],plan[0]).opening/2+.354;
  g.extrude({points:[...facade(-1.87),
    planPoint(west,inset,-1.713),planPoint(west,inset,-7.814),
    planPoint(west,-inset,-7.814),planPoint(west,-inset,-1.713),
  ]},.482,8.021,m.dark);
  plinth(-1.87,8.386,height-.234,m.dark);
  plinth(.144,8.447,8.844,m.bronze);
  plinth(.444,8.844,9.063,m.bevel);
  plinth(.164,9.063,9.264,m.shadow);
  plinth(.015,9.264,9.571,m.pale);
  plinth(.047,12.696,13.263,m.limestone);
  plinth(.106,13.263,13.434,m.bevel);
  plinth(.023,16.657,20.541,m.limestone);
  plinth(.186,17.114,17.273,m.bevel);
  plinth(.254,20.54,20.718,m.bronze);
  plinth(.432,20.726,21.215,m.bevel);
  plinth(.715,21.19,21.394,m.bronze);
  plinth(.628,24.593,24.951,m.soffit);
  plinth(.761,24.948,height-.075,m.bronze);
  plinth(.827,height-.075,height+.108,m.zinc);
  plinth(-.081,height+.108,height+.203,m.floor);
  g.extrude({points:facade(.654),holes:[facade(-.234)]},height+.074,.557,m.bronze);
  g.extrude({points:facade(.777),holes:[facade(-.289)]},height+.628,.113,m.zinc);

  // A low maintenance deck, not a second floor. Keep the access route to
  // the central stair clear between the two banks of screened services.
  const floor=height+.203;
  const axial=localFace(0,0,0);
  for(const i of seq(15)) {
    box(axial,0,floor+.028,1.028*i+1.209,4.19,.074,.957,m.bevel);
    for(const s of pair)box(axial,1.437*s,floor+.058,1.028*i+1.209,.041,.017,.907,m.zinc);
  }
  for(const s of pair) {
    for(const k of seq(3)) {
      const u=s*(6.427+.881*k);
      box(axial,u,floor+.061,8.119,.294,.192,13.893,m.zinc);
      box(axial,u,floor+.163,8.119,.229,.037,13.89,m.dark);
    }
    for(const k of seq(2)) {
      const x=s*(11.627+4.96*k);
      box(axial,x,floor+.221,4.459,4.368,.363,4.688,m.zinc);
      box(axial,x,floor+.663,4.459,4.112,.564,4.475,m.anodised);
      box(axial,x,floor+.999,4.459,4.234,.132,4.632,m.zinc);
      for(const d of pair) {
        box(axial,x+d*.979,floor+1.077,4.459,1.764,.066,4.093,m.dark);
        for(const j of seq(18))box(axial,x+d*.979,floor+1.136,2.594+.219*j,1.729,.081,.081,m.anodised);
      }
      for(const j of seq(8))box(axial,x+(j-3.5)*.513,floor+.676,6.712,.109,.562,.127,m.zinc);
    }
    for(const z of [1.628,2.055]) {
      g.beam([s*6.181,floor+.364,z],[s*18.861,floor+.364,z],.151,m.zinc,.151,true);
      for(const u of [6.178,12.614,18.861])g.beam([s*u,floor+.112,z],[s*u,floor+.443,z],.172,m.anodised);
    }
    for(const z of [10.037,11.734]) {
      const u=11.826*s;
      box(axial,u,floor+.132,z,3.779,.229,1.434,m.anodised);
      box(axial,u,floor+.254,z,3.577,.082,1.26,m.teal);
      for(const t of pair)box(axial,u+.703*t,floor+.316,z,.071,.073,1.251,m.zinc);
    }
  }

  // Each pair is separated by a narrow intervening pier. The longer
  // returns carry the tower grid down over the two street entrances.
  function curvedWall(bow:ReturnType<typeof arc>,south:boolean) {
    const bays=south?6:4,width=bow.span/bays;
    const curtain=south?42:18, module=bow.span/curtain;
    for(const j of seq(curtain)) {
      const u=module*(j+.5)-bow.span/2,f=bow.frame(u);
      // Separate the reflective outer sheet from the darker secondary
      // glazing behind it. The V braces land on the outermost mullions.
      const inside=[3,3,0,0,3,3,3,1,3,4,1,3][j%12];
      box(f,0,4.513,-1.267,module+.094,7.977,.154,m.windows[inside]);
      box(f,0,5.263,-.932,module+.028,.253,.723,m.dark);
      box(f,-module/2,4.492,-.745,.078,7.891,1.214,m.bronze);
      if(j%3===1)box(f,0,5.124,-.916,module*.446,.055,.263,m.soffit);
      onFace(g,f,new THREE.PlaneGeometry(module+.008,7.911).translate(0,4.51,-.211),m.clear);
      box(f,-module/2,4.523,-.11,.082,7.996,.246,m.anodised);
      for(const y of [1.044,3.572,4.977,7.773])box(f,0,y,-.097,module+.072,.112,.228,m.zinc);
      box(f,0,23.016,-.271,module+.041,3.364,.16,m.windows[[1,3,2,3,3,4][Math.floor(j/4)%6]]);
      box(f,-module/2,23.031,-.17,.079,3.372,.142,m.anodised);
      box(f,0,21.854,-.1,module+.059,.091,.101,m.bronze);
      for(let k=0;k<5;k++)box(f,0,23.832+.113*k,-.092,module+.055,.063,.133,m.zinc);
      if(j%3===0) {
        box(f,-module/2,4.601,.116,.391,7.781,.327,m.dark);
        box(f,-module/2,4.62,.287,.159,7.81,.059,m.bronze);
      }
      if(j%6===0)box(f,-module/2,23.051,.117,.472,3.435,.507,m.pale);
      if(south && j%6===2) {
        for(const d of pair) {
          g.beam(f(0,5.531,.138),f(d*module*.946,8.588,.239),.147,m.anodised,.201);
          box(f,d*module*.946,8.391,.239,.285,.164,.391,m.zinc);
        }
        box(f,0,5.633,.061,.337,.363,.369,m.bronze);
        box(f,0,5.627,.253,.209,.236,.035,m.zinc);
      }
    }
    if(south) {
      const glass=1.514;
      const spacing=3.034;
      for (const i of seq(bays)) {
        const mid=(i+.5)*width-bow.span/2;
        for (const s of pair) {
          const f=bow.frame(mid+s*spacing/2);
          reveal(f,0,glass,9.426,3.348,m.windows[[3,0,3,1][i%4]],true);
          reveal(f,0,glass,13.36,3.388,m.windows[[0,3,3][i%3]],true);
        }
        // Segment the curved masonry rather than stretching the walls
        // through the window glass on the tighter outer returns.
        const fill=(u:number,run:number)=>{
          const n=Math.ceil(run/.613);
          for(const k of seq(n)) {
            const f=bow.frame(u+run*((k+.5)/n-.5));
            box(f,0,13.191,-.297,run/n+.027,7.56,.628,m.limestone);
          }
        };
        const edge=(width-spacing-glass)/2;
        fill(mid,spacing-glass+.062);
        for(const s of pair)fill(mid+s*(width-edge)/2,edge+.072);
      }
      const crest:Face=(u,y,d=0)=>bow.frame(-13.54+u)(0,y,d);
      lettering(g,crest,font,'The Panorama',[0,19.303,.184],5.676,.487,m.bronze,.084);
      lettering(g,crest,font,'Shanghai',[0,18.626,.192],3.762,.423,m.bronze,.079);
    } else {
      for(const i of seq(24)) {
        const u=(i+.5)*bow.span/24-bow.span/2,f=bow.frame(u);
        for(const y of [11.12,14.964]) {
          box(f,0,y,-.239,bow.span/24+.042,3.83,.207,m.teal);
          box(f,-bow.span/48,y,-.116,.082,3.662,.143,m.anodised);
        }
      }
      // The short circular end has its own raised drum. Both name bands
      // follow its curvature and sit above the last ribbon of windows.
      const drum=(offset:number,bottom:number,top:number,mat:Mat)=>
        g.extrude({points:bow.points(offset)},height+bottom,top-bottom,mat);
      drum(.049,.147,3.626,m.limestone);
      drum(.312,3.241,3.428,m.bronze);
      drum(.733,3.428,3.691,m.bevel);
      drum(1.304,3.691,4.031,m.bronze);
      drum(1.102,4.028,4.127,m.zinc);
      drum(.931,4.122,4.169,m.floor);
      const badge:Face=(u,y,d=0)=>bow.frame(u)(0,y,d);
      lettering(g,badge,font,labels.panoramaName,[0,height+1.916,.357],11.825,1.91,m.gold,.228);
      lettering(g,badge,font,labels.panoramaHotel,[1.042,height+5.923,.768],11.79,1.398,m.gold,.198);
      lettering(g,badge,font,'SOUTH CHINA HARBOUR VIEW HOTEL',[1.048,height+4.856,.789],11.872,.326,m.gold,.123);
      for (const k of seq(16)) {
        const f=bow.frame(k-7.61);
        box(f,0,height+5.393,.467,.063,2.603,.076,m.zinc);
        for(const h of [4.844,5.639,6.221])box(f,0,height+h,.539,1.102,.044,.119,m.bronze);
      }
      for(const s of pair) {
        const center=-6.312+s*.543;
        const loop=new THREE.TorusGeometry(.61,.121,7,24).scale(1,.781,1).rotateZ(.827)
          .translate(center,height+5.437,.837+s*.053);
        onFace(g,badge,loop,m.gold);
      }
      const crest=new THREE.SphereGeometry(.316,10,6).scale(.711,1.12,.352)
        .rotateZ(-.483).translate(-6.204,height+6.428,.861);
      onFace(g,badge,crest,m.gold);
    }
  }
  curvedWall(frontBow,true);
  curvedWall(northEnd,false);

  function wing(a:Point,b:Point,entrance:boolean) {
    const f=front(a,b);
    const {step,bay,opening}=pattern(a,b);
    const x0=-step*(bays-1)/2;
    for (const j of seq(bays)) {
      const x=x0+j*step;
      for(const y of [11.133,15.067])reveal(f,x,bay,y-1.738,3.498,m.windows[(j+1)%4]);
      reveal(f,x,bay,21.272,3.503,m.windows[(j+3)%6]);
      if(entrance && j>=2 && j<=6)continue;
      reveal(f,x,bay,.747,7.716,m.teal);
      box(f,x,4.328,-.047,bay,.214,.203,m.anodised);
    }
    for (const j of seq(bays+1)) {
      const x=x0+(j-.5)*step;
      const side=j===0?-1:j===bays?1:0;
      const w=step-bay+(side?2.122:0),u=x+side*1.042;
      const door=entrance && j>=3 && j<=6;
      const bottom=door?6.977:.412;
      box(f,u,(bottom+20.65)/2,-.427,w,20.65-bottom,1.09,m.limestone);
      box(f,u,23.094,-.441,w,3.581,1.124,m.pale);
      if(!door) {
        box(f,u,4.461,.174,w-.132,8.027,.38,m.bevel);
        box(f,u,1.027,.167,w+.061,1.107,.44,m.planters);
      }
    }
    if(entrance)panoramaDoor(g,f,m,font,opening);
  }
  wing(plan[14],plan[0],true);
  wing(plan[4],plan[5],false);
}
