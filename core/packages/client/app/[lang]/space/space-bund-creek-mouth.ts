import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, lettering, localFace, panel, type Face, type Lot, type Point, type Plan } from './space-shanghai-block';
import { plantMaterial, tree } from './space-shanghai-planting';
import type { MaterialFactory } from './space-shanghai-geometry';
import { riverFinish } from './space-bund-river-finish';
import { westGarden } from './space-bund-creek-garden';
import { sluice } from './space-bund-sluice';
import { parkLanding } from './space-bund-waibaidu-grade';
import { QuayLight } from './space-bund-quay-light';
import labels from './space-shanghai-inscriptions.json';
import type { Vec3 } from './space-state';

const anchor:Point=[-1230,975];
const {x,north,south,deck}=parkLanding;
const pair=[-1,1];
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const xy=(x:number,z:number):Point=>[x-anchor[0],z-anchor[1]];
const face=(x:number,z:number,a:number)=>localFace(...xy(x,z),a);
const bank=(a:Point,b:Point)=>face((a[0]+b[0])/2,(a[1]+b[1])/2,Math.atan2(b[1]-a[1],b[0]-a[0]));
const span=(a:Point,b:Point)=>Math.hypot(b[1]-a[1],b[0]-a[0]);
type Mat=THREE.Material;

// The south bank of the creek, between the raised bridge approach and
// the north-west arm of the Memorial. Preserve the indent in the bank.
const shore:Plan=[[x,958.17],[-1261.4,961.1],[-1260.1,955.1],[-1207.8,977.8],
  [-1203.5,979.7],[-1189.7,985.4],[-1188.6171,988.2634]];
const back:Plan=[[-1198.0749,985.9397],[-1211.284,982.634],[-1214.72,989.429],[-1239.3,989.45],
  [-1268.33,979.33],[x,977.66],[x,south],[x,north]];

export function creekMouth(lots:Lot,material:MaterialFactory,font:Font) {
  const {g,finish,group}=block('Creek mouth',anchor,lots,material);
  g.group.position.y=0;
  const light=new QuayLight();
  const paving=riverFinish(finish('park path',0xc8bfb3,.037,.849,.069),'esplanade');
  const stone=riverFinish(finish('courses',0xa59e95,.04,.81,.037),'granite');
  const lime=riverFinish(finish('pale granite',0xd3cbbd,.024,.834,.08),'granite');
  const trim=riverFinish(finish('edging',0x747575,.11,.73,.047),'granite');
  const dark=finish('iron',0x394246,.476,.553,.087);
  const bronze=finish('cast sockets',0x8e7446,.521,.445,.095);
  const gold=finish('letter brass',0xf6d493,.391,.362,.497);
  const lamp=finish('glow',0xffdf96,.027,.426,1.948);
  const leaf=plantMaterial(finish('plane leaves',0x566b32,.009,.86,.009));
  const stem=finish('bark',0x624d36,.02,.822,.037);
  const lawn=riverFinish(finish('flower beds',0x536b28,.02,.914,.071),'grass');
  const wood=finish('bench slats',0x996a41,.089,.722,.094);
  const box=(f:Face,u:number,y:number,v:number,w:number,h:number,d:number,m:Mat)=>panel(g,f,[w,h,d],[u,y,v],m);
  const cylinder=(p:Vec3,r:number,h:number,m:Mat,top=r,n=12)=>g.add(new THREE.CylinderGeometry(top,r,h,n),m,p);
  const surface={points:[...shore,...back].map(([x,z])=>xy(x,z))};
  g.extrude(surface,-1.08,deck+.846,stone);
  g.extrude(surface,deck-.234,.234,paving);

  function lampPost(p:Vec3) {
    const at=(h:number):Vec3=>[p[0],p[1]+h,p[2]];
    light.lamp(p,7.54,.478);
    light.shade(p,.749,.749);
    cylinder(at(.163),.258,.382,trim,.19);
    cylinder(at(.698),.158,.76,dark,.114);
    cylinder(at(2.19),.091,2.434,dark,.062);
    for (const h of [.342,.449,.973,1.038,3.278,3.372]) cylinder(at(h),h>3?.132:.179,.067,bronze);
    cylinder(at(3.489),.085,.224,dark,.213,8);
    cylinder(at(3.883),.201,.568,lamp,.267,8);
    cylinder(at(4.187),.306,.065,bronze,.334,8);
    cylinder(at(4.312),.329,.195,dark,.074,8);
    cylinder(at(4.493),.083,.187,bronze,.016);
    for(const k of seq(8)) {
      const a=k*Math.PI/4;
      g.beam([p[0]+.199*Math.sin(a),p[1]+3.598,p[2]+.199*Math.cos(a)],
        [p[0]+.268*Math.sin(a),p[1]+4.176,p[2]+.268*Math.cos(a)],.018,dark);
    }
  }

  function rail(a:Point,b:Point,side:number) {
    const l=span(a,b),n=Math.ceil(l/2.17),f=bank(a,b);
    const u=(i:number)=>(i/n-.5)*l;
    const at=(i:number,y:number)=>f(u(i),deck+y,side*(.469-.246*y));
    box(f,0,deck+.045,.172*side,l,.109,.511,trim);
    box(f,0,deck+.117,.169*side,l+.013,.071,.539,lime);
    box(f,0,deck-.357,-.061*side,l,.193,.249,lime);
    box(f,0,deck-.525,-.059*side,l,.053,.24,dark);
    for(const k of seq(n)) {
      const x=u(k+.5);
      box(f,x,1.81,-.041*side,l/n-.031,3.31,.117,stone);
      for (const y of [.21,.393,.566,.739,.906,1.085])
        g.beam(at(k,y),at(k+1,y),y>1?.088:.031,dark,y>1?.082:.031,true);
      if (k%3===1) {
        box(f,x,.223,-.201*side,.343,1.216,.264,dark);
        for(const h of [-.256,.693])box(f,x,h,-.248*side,.426,.066,.341,bronze);
      }
    }
    for(const k of seq(n+1)) {
      g.beam(at(k,.094),at(k,1.113),.076,dark,.094);
      box(f,u(k),deck+.13,.435*side,.207,.076,.262,bronze);
      box(f,u(k),deck+.912,.25*side,.117,.05,.154,bronze);
    }
    if (l>5.9) {
      box(f,0,deck+.022,side*.972,l-.13,.052,.204,trim);
      box(f,0,deck+.034,side*.968,l-.16,.036,.131,dark);
      for (const k of seq(Math.floor(l/.22)-1))
        box(f,-l/2+.247+k*.22,deck+.053,side*.969,.036,.016,.134,trim);
    }
  }
  for (let j=1;j<shore.length;j++)rail(shore[j-1],shore[j],1);
  for (let j=1;j<back.length-1;j++)rail(back[j-1],back[j],1);
  rail([x,north],shore[0],1);

  const avenue=bank(shore[2],shore[3]);
  const angle=Math.atan2(22.7,52.3);
  for (const j of seq(6)) {
    const u=-23.97+8.774*j;
    if(j%2===0)lampPost(avenue(u,deck,1.749));
    // Bolt-down iron leaves interrupt the stone pavement.
    const v=6.67;
    box(avenue,u,deck+.018,v,3.629,.048,1.107,trim);
    for (const k of seq(5)) {
      const t=u+(k-2)*.707;
      box(avenue,t,deck+.043,v,.669,.014,.973,dark);
      for (const m of seq(11))box(avenue,t,deck+.056,v+(m-5)*.081,.637,.014,.03,trim);
      for (const s of pair) cylinder(avenue(t+s*.242,deck+.064,v),.029,.019,bronze,.028,6);
    }
    const p=avenue(u,deck,9.444);
    tree(g,p,7.434+1.13*Math.cos(j),3.84+.39*Math.sin(j+.3),stem,leaf);
    light.shade(p,4.63,2.534,angle,.68);
    box(avenue,u,deck+.156,9.444,7.291,.329,2.688,stone);
    box(avenue,u,deck+.326,9.444,7.374,.072,2.767,lime);
    box(avenue,u,deck+.373,9.444,6.957,.093,2.384,lawn);
    for (const k of seq(10)) {
      const r=.315+.121*Math.cos(k*j+1);
      g.add(new THREE.SphereGeometry(r,7,5).scale(1.388,.88,1.023),lawn,avenue(u+3.05-k*.67,deck+.444,9.86+.326*Math.sin(k)));
    }
    // Cantilevered teak seats along the pavement side of each planter.
    for(const s of pair) {
      const a=u+s*1.754;
      for (const t of pair) {
        box(avenue,a+t*.989,deck+.254,7.819,.105,.451,.089,dark);
        box(avenue,a+t*.989,deck+.422,7.894,.123,.062,.666,bronze);
      }
      for (const t of seq(6))box(avenue,a,deck+.468,7.606+.087*t,2.338,.063,.068,wood);
      for (const t of seq(4))box(avenue,a,deck+.581+.108*t,8.071+.024*t,2.324,.091,.062,wood);
      light.shade(avenue(a,deck,7.744),1.748,.771,angle,.65);
      box(avenue,a,deck+.311,8.056,2.121,.021,.041,lamp);
    }
  }
  for (const [x,z] of [[-1271.3,960.789],[-1197.94,983.331]])lampPost([x-anchor[0],deck,z-anchor[1]]);

  const mark=face(-1255.3,966.643,angle);
  box(mark,0,deck+.581,0,1.988,1.211,.232,dark);
  box(mark,0,deck+1.212,0,2.041,.078,.271,bronze);
  lettering(g,mark,font,labels.suzhou,[0,deck+.794,.126],1.075,.293,gold,.019);
  box(mark,0,deck+.549,.123,1.69,.021,.041,bronze);
  // Approximate the visible steel skin and safety-yellow crest, including
  // the slots and ribs picked up in the reflection. No extra per-frame work.
  const flap=localFace(sluice.x,sluice.z,sluice.angle);
  const plate=finish('flood panel',0x617787,.31,.542,.146);
  const ribs=finish('flood seams',0x394952,.41,.433,.084);
  const edge=finish('flood crest',0xf7b927,.217,.542,.331);
  const y=sluice.y;
  box(flap,0,y,4.88,99.93,.647,9.76,plate);
  for(const k of seq(40)) {
    const u=(k-19.5)*2.5;
    box(flap,u,y-.39,4.712,2.469,.157,9.394,plate);
    box(flap,u,y+.402,4.723,.142,.264,9.433,ribs);
    box(flap,u,y,9.764,2.434,.753,.084,edge);
    box(flap,u,y,9.893,.354,.417,.242,edge);
    if (k%4===0) for (const r of [-1,1])box(flap,u+r*.31,y-.481,9.334,.061,.057,.665,ribs);
  }
  for(const r of [3.102,6.79,9.37])box(flap,0,y+.477,r,99.873,.149,.172,ribs);
  westGarden(g,xy,light,lampPost,finish,{paving,stone,lime,trim,dark,bronze,lamp,leaf,stem,lawn,wood});
  const result=group();
  light.bake(result,paving);
  return result;
}
