import * as THREE from 'three';
import { onFace, panel, wordmark, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import {
  arc, arrival as floor, badge, cross, face, lozenge, lowerCeiling, medallion, point,
  ring, strip, surface, tau, trace, trim, type Capsule, type Mat,
} from './space-shanghai-pearl-capsule-kit';

// Thin inlaid graphics on the physical screens, including the open arcs
// of the weighing instruments. No photographs or remote textures.
export function dial({g}: Capsule, f:Face, mat:Mat, at:Vec3, r:number, w:number, sweep=tau, start=0, oval=1) {
  const geo=new THREE.RingGeometry(r-w,r,30,1,start,sweep);
  geo.scale(1,oval,1).translate(...at);
  onFace(g,f,geo,mat);
}

function stationNumber({g,font,m}: Capsule, b:number, n:number) {
  const f=face(b,3.26);
  panel(g,f,[.705,.835,.14],[0,floor+1.49,-.075],m.ink);
  wordmark(g,f,font,'0'+n,[0,floor+1.515,.002],.32,.217,m.frost,{weight:0,curveSegments:2,depth:.007});
  for (const side of [-1,1]) panel(g,f,[.022,.485,.03],[side*.286,floor+1.50,0],m.cyan);
  panel(g,f,[.642,.011,.02],[0,floor+1.211,0],m.iris);
  for(let i=0; i<n; i++) panel(g,f,[.04,.048,.038],[(i-(n-1)/2)*.068,floor+1.788,.016],m.satin);
}

function gravity(k:Capsule) {
  const {g,m,box,rock}=k;
  stationNumber(k,2.60,1);
  // Each weighing pad is tied to a display and a sealed geological
  // sample. The three side frames rake back at shoulder and shin height.
  for (let j=0; j<3; j++) {
    const b=3+j*1.468, f=face(b,6.848,true), y=floor+1.59;
    const planet=[m.bronze,m.coral,m.gold][j];
    const p=point(b,5.85,floor+.008);
    g.add(new THREE.CylinderGeometry(.482,.495,.017,30),m.black,p);
    g.add(new THREE.RingGeometry(.426,.451,32).rotateX(-Math.PI/2),m.cyan,[p[0],floor+.018,p[2]]);
    g.add(new THREE.RingGeometry(.362,.365,32).rotateX(-Math.PI/2),m.iris,[p[0],floor+.018,p[2]]);
    box(f,m.ink,1.87,2.61,.21,0,floor+1.313,-.002);
    box(f,m.blue,1.67,2.51,.14,0,floor+1.288,.11);
    badge(g,f,m.black,lozenge(1.18,.672,.105),[0,y+.31,.19],.055);
    badge(g,f,m.ink,lozenge(1.093,.603,.073),[0,y+.31,.226],.026);
    dial(k,f,m.iris,[-.13,y+.31,.242],.258,.013);
    dial(k,f,m.cyan,[-.13,y+.31,.246],.243,.033,2.61+.72*j,-.77);
    dial(k,f,m.violet,[-.13,y+.31,.250],.171,.008,4.47,.9*j);
    medallion(g,f,planet,[-.13,y+.31,.257],.112,.024,20);
    for (let i=0; i<5; i++) {
      box(f,i===j ? m.frost : m.iris,.218-.031*i,.017,.009,.352-i*.015,y+.411-.047*i,.251);
    }
    // Mineral sample behind glazing, with a separate lens and bezel.
    medallion(g,f,m.chrome,[0,y-.445,.183],.304,.072,22);
    medallion(g,f,m.ink,[0,y-.445,.227],.275,.044,22);
    dial(k,f,m.cyan,[0,y-.445,.253],.268,.011);
    rock(f,planet,[0,y-.445,.264],[.143,.111,.064],-.28+j*.47,1);
    rock(f,m.bronze,[.103,y-.496,.278],[.072,.053,.044],.34);
    onFace(g,f,new THREE.CircleGeometry(.244,24).translate(0,y-.445,.343),m.lens);
    box(f,m.iris,1.59,.122,.412,0,floor+.46,.248);
    box(f,m.chrome,1.54,.083,.262,0,floor+.56,.19);
    box(f,m.cyan,1.375,.026,.025,0,floor+.116,.194);
  }
  for (const b of [2.294,3.73,5.202,6.672]) {
    const f=cross(b,6.638);
    const rib:Point[]=[[.32,0],[.32,2.732],[-.31,2.732],[-.16,2.51],[-.081,2.42],
      [-.081,.972],[-.353,.77],[-.365,0]];
    badge(g,f,m.iris,rib,[0,floor,0],.149);
    const line=[[-.24,2.69],[-.037,2.45],[-.037,.936],[-.30,.739],[-.30,.061]] as Point[];
    trace(g,f,m.cyan,line,[0,floor,.082],.024);
    trace(g,f,m.cyan,line,[0,floor,-.082],.024);
  }
  // A pull handle rides on each orbital trace rather than on the floor.
  const f=face(4.70,3.42), center=floor+1.35;
  box(f,m.ink,1.55,1.56,.331,0,center,-.11);
  badge(g,f,m.blue,lozenge(1.473,1.421,.17),[0,center,.075],.055);
  for (const i of [0,1,2]) {
    const r=.271+.131*i, a=.45+i*1.33;
    const x=r*Math.cos(a), h=center+.82*r*Math.sin(a);
    dial(k,f,m.chrome,[0,center,.106],r,.027,tau,0,.82);
    dial(k,f,m.cyan,[0,center,.109],r-.004,.012,.86,a-.43,.82);
    medallion(g,f,m.satin,[x,h,.134],.047,.053,12);
    medallion(g,f,[m.coral,m.gold,m.leaf][i],[x,h,.182],.071,.059,14);
  }
  medallion(g,f,m.gold,[0,center,.124],.137,.033,22);
  box(f,m.cyan,.714,.021,.022,0,center-.566,.116);
}

function cultivation(k: Capsule) {
  const {g,m,box,rock}=k;
  stationNumber(k,7.74,2);
  // The shallow specimen bowls sit in two ranks around the curved inner
  // cabinet. Their upper halves are diffusers, with seed pods below.
  for(let i=0;i<2;i++)for(let j=0;j<4;j++){
    const b=8.69+i*.618;
    const f=face(b,3.235), y=floor+.731+.392*j;
    medallion(g,f,m.chrome,[0,y,.003],.171,.093,18);
    medallion(g,f,m.ink,[0,y,.058],.144,.022,18);
    onFace(g,f,new THREE.CircleGeometry(.137,12,0,Math.PI).translate(0,y,.071),m.frost);
    for (let l=0; l<3; l++) rock(f,[m.gold,m.bronze,m.leaf][(j+i+l)%3],
      [(.044*l)-.044,y-.061+.024*(l%2),.077],[.026,.015,.014],-.60+l*.44);
    onFace(g,f,new THREE.SphereGeometry(.146,12,6,0,Math.PI).scale(1,1,.364).translate(0,y,.073),m.lens);
  }
  const tracePts=Array.from({length:39},(_,i)=>{
    const b=8.04+i*.097;
    return point(b,3.2,floor+1.45+.194*Math.sin(.39*i));
  });
  strip(g,m.cyan,tracePts,.017);
  // Recessed cultivation chamber with suspended nutrient trays, root
  // collars and separate leaves. This is a physical exhibit, not a texture.
  const f=face(10.79,3.363);
  badge(g,f,m.iris,lozenge(1.51,1.36,.16),[0,floor+1.42,-.081],.402);
  box(f,m.ink,1.317,1.162,.117,0,floor+1.42,.113);
  for(let j=0;j<2;j++){
    const y=floor+.921+.525*j;
    box(f,m.chrome,1.287,.078,.205,0,y,.236);
    box(f,m.cyan,1.217,.025,.062,0,y+.417,.218);
    for (let i=0;i<6;i++) {
      const x=.195*(i-2.5), h=.155+.059*((2*i+3*j)%4);
      box(f,m.satin,.117,.091,.114,x,y+.072,.24);
      g.beam(f(x,y+.102,.24),f(x+.016,y+h,.235),.012,m.leaf);
      for (const s of [-1,1]) rock(f,m.leaf,[x+.012+s*.035,y+h-.014+.018*s,.235],[.059,.022,.023],s*.536);
    }
  }
  onFace(g,f,new THREE.PlaneGeometry(1.336,1.176).translate(0,floor+1.42,.362),m.lens);
  for (const x of [-.675,.675]) {
    box(f,m.chrome,.033,1.19,.035,x,floor+1.42,.361);
    for(const h of [.84,2]) box(f,m.satin,.033,.038,.239,x,floor+h,.243);
    const pane=new THREE.PlaneGeometry(.20,1.14).rotateY(Math.PI/2);
    onFace(g,f,pane.translate(x,floor+1.42,.248),m.lens);
  }

  // A continuous curved seat rises into the science wall. The faceted ends
  // carry the blue edge line visible on both sides of the circular aperture.
  for(let j=0; j<3; j++){
    const a=7.20+j*1.70, b=a+1.57, c=(a+b)/2;
    const back:Point[]=[[6.98,.085],[6.98,1.21],[6.72,1.19],[6.50,.727],[6.27,.666],
      [6.22,.588],[6.22,.465],[6.634,.424],[6.758,.085],[6.98,.085]];
    const profile:Point[]=back.map(([r,y])=>[r,y+floor]);
    trim(g,m.satin,profile,a,b,9,true);
    ring(g,m.iris,6.80,floor+.093,.358,.18,a,b,9);
    surface(g,m.cyan,6.204,floor+.48,floor+.509,a,b,true,6.204,9);
    for (const station of [a,b]) {
      const side=cross(station,6.597);
      const points:Point[]=[[-.352,.12],[-.352,.705],[-.191,.877],[-.191,2.30],[-.367,2.55],[-.357,2.70]];
      for(const s of [-1,1]) trace(g,side,s>0?m.iris:m.cyan,points,[0,floor,.022*s],s>0?.075:.021);
      const shape: Point[]=[[.33,.02],[.33,2.714],[-.369,2.714],[-.39,2.56],[-.224,2.29],
        [-.224,.91],[-.39,.748],[-.39,.02]];
      badge(g,side,m.blue,shape,[0,floor,0],.053);
    }
    const f=face(c,6.836,true);
    box(f,m.ink,.71,.902,.182,0,floor+1.777,-.15);
    box(f,m.black,1.729,.979,.14,0,floor+1.777,.007);
    box(f,m.iris,1.606,.889,.045,0,floor+1.777,.094);
    for(let i=0;i<17;i++){
      const x=.219*(i%6)-.58, y=floor+1.535+.219*Math.floor(i/6);
      const angle=i*tau/17;
      rock(f,[m.leaf,m.gold,m.satin,m.coral][(i+j)%4],[x+.059*Math.cos(angle),y+.025*Math.sin(angle),.125],
        [.095,.064,.009],angle);
    }
  }
}

// Panels are divided by actual collector rails. The display spacecraft
// are illustrative models; the mountings and instrument counts are estimated.
function solarArray(k: Capsule, f:Face, x:number, y:number, z:number, span:number, h:number) {
  const {box,m}=k;
  box(f,m.chrome,span+.026,h+.025,.022,x,y,z);
  box(f,m.blue,span,h,.021,x,y,z+.015);
  for(let i=1;i<5;i++) box(f,m.satin,.006,h,.007,x+span*(i/5-.5),y,z+.030);
  for(const side of [-1,1]) box(f,m.iris,span,.008,.007,x,y+side*h/6,z+.032);
}

function aerospace(k:Capsule) {
  const {g,m,box,font}=k;
  stationNumber(k,13.17,3);
  const a=12.79, b=19.825;
  surface(g,m.black,6.95,floor+.094,lowerCeiling,a,b,true,6.95,32);
  ring(g,m.ink,6.57,floor+.115,.784,.23,a,b,32);
  ring(g,m.ink,6.543,lowerCeiling-.135,.825,.267,a,b,32);
  surface(g,m.cyan,6.15,floor+.031,floor+.051,a,b,true,6.15,32);
  surface(g,m.lens,6.174,floor+.221,lowerCeiling-.25,a,b,true,6.174,16);
  for(let j=0; j<=8; j++) {
    const s=a+(b-a)*j/8, f=face(s,6.174);
    box(f,m.chrome,.021,2.275,.045,0,floor+1.36,0);
    if(j!==8) box(f,m.frost,.482,.013,.071,0,lowerCeiling-.277,.235);
  }
  for (const h of [floor+.88,floor+2.021])
    strip(g,m.iris,arc(6.92,h,a,b,22),.018);
  for (let i=0;i<4;i++) {
    const station=13.68+i*1.736, f=face(station,6.57,true);
    box(f,m.ink,1.577,.401,.111,-.153,floor+.606,-.354);
    wordmark(g,f,font,'A'+(i+1),[-.64,floor+.606,-.29],.404,.245,m.satin,
      {depth:.005,weight:0,curveSegments:2});
    for(let j=0; j<4; j++)box(f,m.iris,.591-j*.067,.016,.014,-.172-j*.033,floor+.675-j*.047,-.288);
    box(f,m.chrome,1.89,.044,.469,0,floor+.283,-.015);
    if (i===0) {
      // Long March model. The strapped boosters sit below a tapered fairing.
      const barrel=(x:number,low:number,h:number,r0:number,r1:number,mat:Mat,open=false)=>{
        onFace(g,f,new THREE.CylinderGeometry(r1,r0,h,14,1,open).translate(x,floor+low+h/2,0),mat);
      };
      barrel(0,.304,1.573,.125,.125,m.satin,true);
      barrel(0,1.877,.195,.125,.048,m.satin);
      barrel(0,2.072,.149,.05,.011,m.coral);
      for(const h of [.64,1.05,1.746])barrel(0,h,.055,.128,.128,m.iris);
      for(const s of [-1,1]) {
        barrel(.173*s,.344,.827,.058,.058,m.satin,true);
        barrel(.173*s,1.171,.192,.058,.014,m.satin);
        barrel(.173*s,.307,.071,.049,.037,m.ink);
        barrel(.173*s,.458,.163,.061,.061,m.blue);
      }
    } else {
      const h=floor+1.44+(i===2 ? .14 : 0);
      for (const x of [-.115,.115]) g.beam(f(x,lowerCeiling-.239,-.032),f(x,h+.109,0),.007,m.chrome);
      box(f,m.gold,.49,.30,.21,0,h,0);
      for(const s of [-1,1]){
        box(f,m.chrome,.389,.036,.043,.315*s,h,.013);
        solarArray(k,f,.71*s,h-(i===2 ? .11 : 0),.024,i===3?.71:.588,i===2?.28:.388);
      }
      if (i===1) {
        medallion(g,f,m.chrome,[0,h+.048,.13],.165,.083,16);
        medallion(g,f,m.black,[0,h+.048,.19],.116,.051,16);
        for (const s of [-1,1]) g.beam(f(.183*s,h-.108,.031),f(.257*s,h-.25,.114),.021,m.chrome);
        box(f,m.ink,.10,.067,.172,.057,h+.198,.011);
      }
      if (i===2) {
        medallion(g,f,m.satin,[0,h+.166,.11],.201,.047,24);
        medallion(g,f,m.chrome,[0,h+.166,.166],.044,.095,12);
        for(const s of [-1,1])g.beam(f(s*.157,h+.157,.145),f(0,h+.166,.226),.018,m.chrome);
      }
      if (i===3) {
        for (const [x,l,r,mat] of [[0,.657,.142,m.satin],[-.352,.069,.132,m.chrome],[.352,.070,.133,m.chrome],
           [-.44,.11,.08,m.satin],[.44,.11,.08,m.gold]] as const) {
          onFace(g,f,new THREE.CylinderGeometry(r,r,l,18).rotateZ(Math.PI/2).translate(x,h,.105),mat);
        }
      }
    }
  }
  // Pin lights in the dark service ceiling echo the photographed star field.
  for(let i=0;i<94;i++) {
    const b=13+(i*2.39996)%6.62, r=3.59+((i*1.618)%1)*2.54;
    const p=point(b,r,lowerCeiling-.013);
    g.add(new THREE.CircleGeometry(i%7===0?.018:.009,6).rotateX(Math.PI/2),i%3===0?m.cyan:m.frost,p);
  }
}

export function exhibits(k: Capsule) {
  gravity(k);
  cultivation(k);
  aerospace(k);
}
