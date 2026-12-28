import * as THREE from 'three';
import { move, pair, seq } from './space-bund-indochine-kit';
import type { Face, Point } from './space-shanghai-block';
import { dado, eastEnd, half, pitch, recess, soffit, westEnd, type Gallery } from './space-shanghai-bund-29-gallery-kit';

function panelling(k:Gallery,f:Face,length:number,bays:number) {
  const {m,strip,course,frame}=k;
  const w=length/bays;
  strip(f,0,dado/2,-.024,length,dado,.048,m.timber);
  strip(f,0,.134,.023,length,.268,.052,m.dark,'x');
  course(f,0,.204,0,length,[[-.012,.04],[.026,.071],[.048,.076],
    [.083,.059],[.11,.046],[.114,-.005]],m.roll);
  strip(f,0,.988,.015,length,.14,.054,m.roll,'x');
  for(const h of [.924,1.049])strip(f,0,h,.042,length,.028,.017,m.timber,'x');
  course(f,0,dado-.11,0,length,[[0,-.034],[.006,.041],[.04,.053],[.064,.08],
    [.073,.108],[.116,.108],[.122,-.051]],m.roll);
  for(const i of seq(bays)) {
    const x=(i+.5-bays/2)*w;
    for(const [y,h] of [[.614,.547],[2.009,1.82]]) {
      frame(f,x,y,.002,w-.077,h,.047,.029);
      strip(f,x,y,.003,w-.186,h-.111,.01,m.timber);
    }
    if(i)strip(f,x-w/2,1.594,.005,.043,2.67,.017,m.timber,'y');
  }
}

function shadedLamps(k:Gallery,f:Face,pendant:boolean) {
  const {m,place,beam,profile,strip}=k;
  if(!pendant) {
    strip(f,0,3.447,.046,.113,.15,.105,m.gilt);
    profile(f,[[.03,0],[.063,.025],[.081,.174],[.075,.208],[.019,.227]],
      [0,3.453,.118],m.shadeLight,10);
    return;
  }
  place(f,new THREE.CylinderGeometry(.092,.092,.031,12).rotateX(Math.PI/2),[0,3.977,.016],m.metal);
  place(f,new THREE.CylinderGeometry(.043,.043,.04,10).rotateX(Math.PI/2),[0,3.977,.045],m.steel);
  beam(f,[0,3.977,.04],[0,3.977,.451],.021,m.metal,true);
  beam(f,[0,3.982,.439],[0,3.579,.439],.02,m.metal,true);
  profile(f,[[.127,0],[.132,.023],[.116,.031],[.039,.229],[.041,.254],[.022,.285],[.009,.3]],
    [0,3.302,.439],m.metal);
  place(f,new THREE.CylinderGeometry(.099,.113,.018,12),[0,3.31,.439],m.shadeLight);
  k.oval(f,0,3.972,.439,.023,.023,.023,m.steel,6);
}

function doorLeaf(k:Gallery,f:Face,w:number,s:number) {
  const {m,box,frame,strip,place,beam}=k;
  box(f,0,1.316,-.044,w,2.597,.088,m.dark);
  for(const [h,y] of [[.56,.467],[1.532,1.633]]) {
    frame(f,0,y,.003,w-.185,h,.058,.026,m.timber);
    strip(f,0,y,.004,w-.337,h-.164,.015,m.timber);
  }
  for(const y of [.209,1.36,2.432]) {
    place(f,new THREE.CylinderGeometry(.022,.022,.121,8),[s*(w/2-.006),y,.009],m.gilt);
  }
  const x=-s*(w/2-.089);
  strip(f,x,1.103,.021,.063,.461,.052,m.gilt);
  for(const y of [.93,1.286])beam(f,[x,y,.043],[x,y,.12],.027,m.gilt,true);
  beam(f,[x,.897,.119],[x,1.32,.119],.029,m.gilt,true);
}

function portal(k:Gallery,f:Face,w:number,pairDoor:boolean) {
  const {m,box,strip,frame}=k;
  box(f,0,2.829,-.062,w+.328,.281,.244,m.dark);
  frame(f,0,2.828,.062,w+.213,.194,.036,.024,m.timber);
  strip(f,0,2.987,.02,w+.406,.064,.183,m.timber);
  for(const s of pair) {
    box(f,s*(w/2+.081),1.351,-.073,.169,2.702,.247,m.dark);
    strip(f,s*(w/2+.146),1.353,.048,.028,2.68,.042,m.roll,'y');
  }
  if(pairDoor) {
    box(f,0,1.359,-.221,w,2.718,.074,m.metal);
    for(const s of pair)doorLeaf(k,move(f,s*w/4,-.092),w/2-.013,s);
  } else {
    // A true, recessed threshold on the south side. Keep the far end
    // closed where the private office beyond the photograph begins.
    for(const s of pair)box(f,s*(w/2+.039),1.348,-.875,.101,2.696,1.501,m.dark);
    box(f,0,2.72,-.876,w,.09,1.502,m.dark);
    box(f,0,1.372,-1.639,w+.132,2.75,.097,m.timber);
    frame(f,0,1.351,-1.589,w-.31,2.4,.041,.02,m.dark);
    box(f,0,-.064,-.858,w+.18,.128,1.526,m.floor);
    const angle=-1.408;
    const leaf=move(f,-w/2+.045+w*.49*Math.cos(angle),-.148+w*.49*Math.sin(angle),angle);
    doorLeaf(k,leaf,w-.032,-1);
  }
}

// Framed landscapes occur between the tenons in the architect's photo.
// The relief uses original, cut-paper silhouettes, not a texture or copy.
function landscape(k:Gallery,f:Face,seed:number) {
  const {m,box,pane,frame,relief,place}=k;
  box(f,0,2.079,.065,1.351,.842,.062,m.dark);
  frame(f,0,2.079,.094,1.319,.811,.046,.026,m.gilt);
  pane(f,0,2.079,.1,1.2,.711,m.white);
  pane(f,0,2.079,.105,1.086,.615,m.floor);
  const u=.286*Math.sin(3*seed),twilight=Math.cos(seed)>.42;
  place(f,new THREE.CircleGeometry(twilight?.033:.048,16),
    [u,2.239+.04*Math.cos(.669*seed),.108],twilight?m.coral:m.white);
  for(const j of seq(3)) {
    const x=.219*Math.sin(seed*1.287)-.028*j;
    pane(f,x,2.277-.015*j,.109,.253-.04*j,.008,m.white);
  }
  for(const [j,mat] of [m.quartz,seed>6?m.green:m.jade,m.metal].entries()) {
    const line:Point[]=seq(18).map(i=>[i*.062-.527,2.064-.068*j+
      .079*Math.sin(seed+.42*i-.87*j)+.045*Math.cos(i*.85+seed*j)]);
    relief(f,[...line,[.527,1.794],[-.527,1.794]],.11+.006*j,.004,mat);
  }
  for(const i of seq(5))pane(f,-.294+.124*i,1.819+.007*(i%3),.135,.081-i*.009,.006,m.calcite);
}

function sideWall(k:Gallery,f:Face,s:number) {
  const {m,box}=k;
  const width=1.412;
  const wall=(d:number)=>move(f,s*half,d,s*Math.PI/2);
  box(wall((eastEnd+westEnd)/2),0,(soffit+dado)/2,-.097,westEnd-eastEnd,soffit-dado,.194,m.wall);
  const cladding=(a:number,b:number,n:number)=>{
    const side=wall((a+b)/2);
    box(side,0,dado/2,-.127,b-a,dado,.165,m.dark);
    panelling(k,side,b-a,n);
  };
  if(s>0) {
    box(wall(recess),0,(dado+2.674)/2,-.119,width,dado-2.674,.161,m.timber);
    cladding(eastEnd,recess-width/2,21);
    cladding(recess+width/2,westEnd,7);
    portal(k,wall(recess),width,false);
  } else cladding(eastEnd,westEnd,30);
  for(const i of seq(10)) {
    const side=wall(eastEnd+(i+.5)*pitch);
    if(i>0 && i<9)shadedLamps(k,side,i<=4);
    if(i===5 || i===8 || (s<0&&i===6))landscape(k,side,i+s*.42);
  }
}

export function galleryRoom(k:Gallery,f:Face) {
  const {m,box,strip}=k;
  const run=westEnd-eastEnd,mid=(westEnd+eastEnd)/2;
  box(f,0,-.132,mid,half*2+.217,.264,run+.196,m.floor);
  for(const d of [12.07,28.595])box(f,0,.0004,d,half*2,.003,.012,m.quartz);
  for(const s of pair) {
    sideWall(k,f,s);
    if(s<0)box(f,s*(half-.174),.001,mid,.012,.003,run,m.gilt);
    else for(const [a,b] of [[eastEnd,recess-.74],[recess+.74,westEnd]]) {
      box(f,s*(half-.174),.001,(a+b)/2,.012,.003,b-a,m.gilt);
    }
    const endWall=move(f,0,s<0?eastEnd:westEnd,s<0?0:Math.PI);
    box(endWall,0,(soffit+dado)/2,-.083,half*2+.14,soffit-dado,.166,m.wall);
    box(endWall,0,dado/2,-.307,half*2+.18,dado,.137,m.dark);
    if(s<0) {
      panelling(k,endWall,half*2,11);
      for(const x of [-2.241,2.241])landscape(k,move(endWall,x),x+.54);
    } else {
      const w=2.008;
      for(const sign of pair)panelling(k,move(endWall,sign*(half/2+w/4)),half-w/2,4);
      portal(k,endWall,w,true);
      strip(endWall,1.872,1.325,.043,.107,.145,.029,m.gilt);
      strip(endWall,1.872,1.329,.062,.066,.085,.016,m.metal);
    }
  }
}
