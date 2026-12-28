import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, onFace, panel, planPoint, wordmark, type Face, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { azimuth, circleArc, plazaOrigin } from './space-shanghai-ifc-court';
import type { Vec3 } from './space-state';

// The existing ifcPlaza owns the pavilion, the entire spiral, the court
// slab and the round floor below the stair. Work in its own bearing. +Z in
// this plan points towards the public steps at the NW mouth of the court.
const level = .024 - 5 - 5.08;
const axis = azimuth - Math.PI / 2;
const across = localFace(0, 0, axis);
const halfX = 16.2, halfZ = 15.6, ceiling = 4.14;
const tau = Math.PI * 2;
type Mat = THREE.Material;
type Kit = ReturnType<typeof store>;

function store(site: ReturnType<typeof block>) {
  const {finish} = site;
  return {
    g: site.g,
    stone: heritageFinish(finish('Pietra Serena',0xaaa9a5,.035,.457,.292),'granite'),
    seam: finish('stone joints',0x848584,.079,.482,.217),
    steel: finish('satin wall panels',0xa6abad,.448,.338,.312),
    satin: finish('brushed silver',0xc1c5c6,.522,.283,.346),
    bright: finish('stainless fixings',0xdce1e2,.757,.19,.312),
    reveal: finish('recess shadow',0x51585c,.266,.411,.179),
    ash: finish('stool pads',0x424345,.076,.562,.212),
    ink: finish('anodised graphite',0x171c24,.345,.226,.105),
    maple: heritageFinish(finish('oiled maple',0xe2ba88,.052,.449,.396),'wood'),
    end: heritageFinish(finish('end grain',0xc69363,.028,.491,.326),'wood'),
    pearl: finish('porcelain',0xf4f2e9,.074,.431,.431),
    lens: regentGlass(finish('counter glass',0xc7d8d6,.279,.142,.012)),
    ceiling: finish('ceiling baffles',0xd9dad6,.108,.523,.353),
    opal: finish('diffusers',0xfffcf2,.034,.435,.883),
    marker: finish('backlit symbols',0xfffdf7,.061,.271,1.376),
    blue: finish('ultramarine',0x2453a8,.096,.31,.483),
    sky: finish('glacial blue',0x79c9e7,.133,.27,.555),
    jade: finish('moss',0x4d9587,.082,.391,.394),
    plum: finish('iris',0x7865b9,.097,.313,.463),
    rose: finish('hibiscus',0xdd6571,.072,.324,.462),
    sun: finish('apricot',0xffaf5c,.096,.369,.446),
  };
}

function at(x = 0, z = 0, turn = 0): Face {
  const f = localFace(...planPoint(across,x,z),axis+turn);
  return (u,y,d=0) => f(u,y+level,d);
}

function tilted(f: Face, x: number, y: number, z: number, angle: number): Face {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u,v,d=0) => f(x+u,y+v*c+d*s,z-v*s+d*c);
}

function outline(w: number,h: number,r: number) {
  const a = w/2, b = h/2;
  return new THREE.Shape().moveTo(-a+r,-b).lineTo(a-r,-b)
    .quadraticCurveTo(a,-b,a,-b+r).lineTo(a,b-r).quadraticCurveTo(a,b,a-r,b)
    .lineTo(-a+r,b).quadraticCurveTo(-a,b,-a,b-r).lineTo(-a,-b+r)
    .quadraticCurveTo(-a,-b,-a+r,-b).closePath();
}

// Rounded aluminium housings, thin printed insets and screens use the same
// planar outline. Keep the printed face single sided to avoid hidden boxes.
function plate(k: Kit,f: Face,m: Mat,[x,y,z]: Vec3,w: number,h: number,r: number,t=0,steps=2) {
  const profile = outline(w,h,r);
  const geom = t ? new THREE.ExtrudeGeometry(profile,{depth:t,bevelEnabled:false,curveSegments:steps}).translate(0,0,-t/2)
    : new THREE.ShapeGeometry(profile,steps);
  onFace(k.g,f,geom.translate(x,y,z),m);
}

function disc(k: Kit,f: Face,m: Mat,[x,y,z]: Vec3,r: number,rY=r,n=12) {
  onFace(k.g,f,new THREE.CircleGeometry(r,n).scale(1,rY/r,1).translate(x,y,z),m);
}

function cylinder(k: Kit,f: Face,m: Mat,[x,y,z]: Vec3,r: number,h: number,n=16,top=r,open=false) {
  k.g.add(new THREE.CylinderGeometry(top,r,h,n,1,open),m,f(x,y,z));
}

function segment(k: Kit,f: Face,m: Mat,a: Vec3,b: Vec3,width: number,round=false) {
  k.g.beam(f(...a),f(...b),width,m,width,round);
}

function ring(k: Kit,m: Mat,inner: number,outer: number,y: number,h: number) {
  const circle = (r: number) => circleArc(r).slice(0,-1);
  k.g.extrude({points:circle(outer),holes:[circle(inner)]},level+y,h,m);
}

function soffit(k: Kit,f: Face,m: Mat,[x,y,z]: Vec3,w: number,d: number) {
  onFace(k.g,f,new THREE.PlaneGeometry(w,d).rotateX(Math.PI/2).translate(x,y,z),m);
}

function floorAndCeiling(k: Kit) {
  const {g,stone,seam,ceiling:trim,opal,reveal,satin} = k;
  const room: Plan = [[-halfX,-halfZ],[halfX,-halfZ],[halfX,halfZ],[-halfX,halfZ]]
    .map(([x,z])=>planPoint(across,x,z));
  const cut = (r: number) => ({points:room,holes:[circleArc(r).slice(0,-1)]});
  // A narrow steel joint covers the interface to the original 72-sided
  // landing. No second floor or cap goes across that disk or the skylight.
  g.extrude(cut(3.185),level-.194,.194,stone);
  ring(k,satin,3.174,3.211,-.013,.015);
  const f = at();
  for(let turn=0;turn<2;turn++){
    const a = turn ? halfX:halfZ, b = turn ? halfZ:halfX;
    const seamFrame = at(0,0,turn*Math.PI/2);
    const pitch = turn ? 1.2:.6;
    for(let i=-Math.floor(a/pitch);i<=a/pitch;i++){
      const v = i*pitch;
      if(Math.abs(v)>a-.025) continue;
      const start = Math.sqrt(Math.max(0,3.215**2-v*v));
      const line = (x: number,w: number) => onFace(g,seamFrame,
        new THREE.PlaneGeometry(w,.005).rotateX(-Math.PI/2).translate(x,.0016,v),seam);
      if(!start) line(0,2*b);
      else for(const sign of [-1,1]) line(sign*(b+start)/2,b-start);
    }
  }
  g.extrude(cut(2.918),level+ceiling,.14,trim);
  // Steel smoke-curtain pocket and successive stepped rings meet the
  // underside of the existing court slab at +4.767 (above shop level).
  ring(k,reveal,2.839,2.941,ceiling+.074,.554);
  ring(k,satin,2.837,2.966,ceiling+.124,.476);
  ring(k,satin,2.838,3.218,ceiling-.051,.128);
  ring(k,opal,3.026,3.116,ceiling-.062,.015);
  ring(k,reveal,2.862,2.894,ceiling-.056,.011);
  for(let i=0;i<36;i++){
    const a = i*tau/36;
    const radial = at(-3.167*Math.sin(a),3.167*Math.cos(a),a);
    soffit(k,radial,reveal,[0,ceiling-.054,0],.189,.019);
  }
  // Rows of diffuse ceiling coffers stop short of the daylight opening.
  // Use two short panels at the ends of a run when the return is shallow.
  for(let i=-6;i<=6;i++){
    const x = i*2.4;
    for(const sign of [-1,1]){
      const edge = Math.sqrt(Math.max(0,3.35**2-Math.max(0,Math.abs(x)-.97)**2));
      for(let j=0;j<5;j++){
        const from = Math.max(j*2.88+.244,edge), to = (j+1)*2.88-.244;
        if(to-from<.44) continue;
        const z = sign*(from+to)/2;
        const pier = Math.abs(i)===2 && j===1;
        const u = pier ? x+Math.sign(x)*.482 : x;
        const width = pier ? .749 : 1.713;
        panel(g,f,[width,.053,to-from],[u,ceiling-.013,z],satin);
        soffit(k,f,opal,[u,ceiling-.042,z],width-.064,to-from-.067);
      }
    }
  }
  for(const turn of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
    const long = turn===0||turn===Math.PI;
    const a = long ? halfX:halfZ, b = long ? halfZ:halfX;
    const side = at(0,0,turn);
    panel(g,side,[a*2-1.08,.063,.122],[0,ceiling-.015,b-.61],reveal);
    panel(g,side,[a*2-1.21,.033,.069],[0,ceiling-.036,b-.605],opal);
    for(let j=-4;j<=4;j++){
      const x = j*3.08, d = b-(long ? 1.027 : .829);
      panel(g,side,[1.842,.032,.119],[x,ceiling-.005,d],seam);
      for(const offset of [-.03,0,.03])soffit(k,side,reveal,[x,ceiling-.023,d+offset],1.784,.014);
    }
  }
}

function structure(k: Kit) {
  const {g,steel,satin,bright,reveal} = k;
  const f = at();
  for(const x of [-4.32,4.32]) for(const z of [-4.09,4.09]){
    cylinder(k,f,reveal,[x,ceiling/2,z],.526,ceiling,48,.526,true);
    cylinder(k,f,satin,[x,.075,z],.537,.15,32,.537,true);
    cylinder(k,f,steel,[x,2.111,z],.533,3.91,48,.533,true);
    cylinder(k,f,bright,[x,4.107,z],.549,.069,32,.549,true);
    for(let i=0;i<4;i++){
      const a = i*Math.PI/2;
      const v = at(x,z,a);
      panel(g,v,[.006,3.91,.005],[0,2.111,.533],reveal);
    }
  }
  // Each existing glass tread rests on the glass core and is pinned in
  // two places to the outside guard. The new hardware follows its exact
  // 31-step pitch rather than re-cutting that spiral or the central drum.
  for(let j=0;j<31;j++){
    const y = 5.08-j*5.08/31;
    for(const delta of [1.83,6.91]){
      const radial = at(0,0,(28+j*8.75+delta)*Math.PI/180);
      segment(k,radial,steel,[0,y-.046,2.681],[0,y-.046,2.763],.03);
      if(delta<2)panel(g,radial,[.036,.114,.021],[0,y+.002,2.737],satin);
      disc(k,radial,bright,[0,y-.046,2.764],.027,.027,9);
      disc(k,radial,reveal,[0,y-.046,2.765],.009,.009,6);
    }
    const inside = at(0,0,(28+(j+.5)*8.75)*Math.PI/180);
    segment(k,inside,bright,[0,y-.069,1.041],[0,y-.069,1.121],.034);
    disc(k,at(0,0,Math.PI+(28+(j+.5)*8.75)*Math.PI/180),reveal,[0,y-.069,-1.039],.009,.009,8);
  }
  for(let i=0;i<12;i++){
    const radial=at(0,0,i*tau/12);
    panel(g,radial,[.009,4.71,.006],[0,2.371,1.079],satin);
  }
  ring(k,steel,1.047,1.115,.001,.074);
}

// Furniture heights are measured from LG2. The timber UVs are metres,
// along the board on horizontal tops and up the waterfall ends.
function timber(k: Kit,f: Face,m: Mat,size: Vec3,xyz: Vec3,vertical=false) {
  const geo = new THREE.BoxGeometry(...size);
  const p = geo.attributes.position, n=geo.attributes.normal, uv=geo.attributes.uv;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if(Math.abs(n.getY(i))>.9) uv.setXY(i,x+.73,z+.29);
    else if(Math.abs(n.getX(i))>.9) uv.setXY(i,vertical?y:z,vertical?z:y);
    else uv.setXY(i,vertical?y:x,vertical?x:y);
  }
  onFace(k.g,f,geo.translate(...xyz),m);
}

function table(k: Kit,f: Face,w: number,d: number,h: number,cables: boolean) {
  const {g,maple,end,reveal,satin} = k;
  const t=.094;
  timber(k,f,maple,[w,t,d],[0,h-t/2,0]);
  for(const side of [-1,1]){
    const x = side*(w/2-t/2);
    timber(k,f,maple,[t,h-t-.028,d-.002],[x,(h-t+.028)/2,0],true);
    panel(g,f,[t-.024,.031,d-.038],[x,.0155,0],satin);
    timber(k,f,end,[w-2*t,.036,.04],[0,h-t-.017,side*(d/2-.159)]);
  }
  timber(k,f,end,[w-.224,.164,.114],[0,h-.175,0]);
  if(cables){
    panel(g,f,[w-.496,.009,.067],[0,h-.002,0],end);
    panel(g,f,[w-.533,.011,.018],[0,h-.001,0],reveal);
    for(const sign of [-1,1])panel(g,f,[.122,.012,.039],[sign*(w/2-.316),h-.001,0],satin);
  }
}

function stool(k: Kit,f: Face,x: number,z: number,bar=false) {
  const {g,ash,bright,satin,maple,end} = k;
  if(bar){
    cylinder(k,f,satin,[x,.022,z],.223,.044,14,.188);
    cylinder(k,f,bright,[x,.346,z],.034,.62,8,.026,true);
    cylinder(k,f,ash,[x,.693,z],.189,.076,16,.211);
    cylinder(k,f,satin,[x,.649,z],.143,.03,10,.164,true);
    const ring = new THREE.TorusGeometry(.141,.011,3,12).rotateX(Math.PI/2);
    g.add(ring,bright,f(x,.227,z));
    segment(k,f,satin,[x-.137,.227,z],[x+.137,.227,z],.018);
    return;
  }
  cylinder(k,f,maple,[x,.433,z],.174,.043,12,.175);
  cylinder(k,f,end,[x,.407,z],.158,.011,10,.158,true);
  for(let i=0;i<3;i++){
    const a=i*tau/3, c=Math.cos(a), s=Math.sin(a);
    const top: Vec3=[x+.135*c,.364,z+.135*s];
    segment(k,f,maple,[x+.16*c,.001,z+.16*s],top,.037);
    segment(k,f,maple,top,[x+.094*c,.411,z+.094*s],.039);
  }
}

function label(k: Kit,f: Face,x: number,h: number,z: number,w=.083) {
  const card=tilted(f,x,h+.0012,z,Math.PI/2);
  plate(k,card,k.pearl,[0,0,0],w,.059,.003,0,1);
  for(const [u,v,len] of [[-.151,.009,.49],[-.066,-.003,.659],[-.11,-.011,.572]]){
    onFace(k.g,card,new THREE.PlaneGeometry(w*len,.003).translate(w*u,v,.0008),k.seam);
  }
}

function palette(k: Kit) { return [k.sky,k.sun,k.jade,k.rose,k.plum,k.blue]; }

// Two original curved fields sit inside each display. Their endpoints
// stop short of the rounded bezel and the edges meet at the corners.
function screen(k: Kit,f: Face,w: number,h: number,depth: number,index: number,phone=false) {
  const tone = palette(k), i=index%tone.length, dir=index%2 ? 1:-1;
  const r = Math.min(w,h)*(phone ? .156 : .054);
  plate(k,f,tone[i],[0,0,depth],w,h,r,0,2);
  const sweep = (pass:number, m:Mat) => {
    const drift=(index%3-1)*.063, low=.5-r/h, edge=.5-r/w;
    const shape=new THREE.Shape().moveTo(-.5,-.277-pass*.117)
      .bezierCurveTo(-.16,.458+drift-pass*.287,.207,-.336+drift-pass*.292,.5,.347-pass*.329)
      .lineTo(.5,-low).quadraticCurveTo(.5,-.5,edge,-.5)
      .lineTo(-edge,-.5).quadraticCurveTo(-.5,-.5,-.5,-low).closePath();
    const field=new THREE.ShapeGeometry(shape,4).scale(w,h,1);
    if(dir<0)field.rotateZ(Math.PI);
    onFace(k.g,f,field.translate(0,0,depth+.00052*(pass+1)),m);
  };
  sweep(0,tone[(i+4)%6]);
  sweep(1,tone[(i+2)%6]);
  if(phone)plate(k,f,k.ink,[0,.436*h,depth+.0017],.271*w,.046*h,.018*h,0,2);
}

function phone(k: Kit,f: Face,x: number,h: number,index: number,pad=false) {
  const {g,pearl,ink,satin} = k;
  const w=pad ? .19 : .076, d=pad ? .248 : .153;
  const y=h+(pad ? .139 : .125), z=pad ? .363 : .4;
  const view=tilted(f,x,y,z,pad ? .569 : .262);
  cylinder(k,f,pearl,[x,h+.008,z-.039],pad ? .081 : .058,.016,8);
  segment(k,f,satin,[x,h+.015,z-.042],[x,y,z-.003],.023);
  plate(k,view,ink,[0,0,0],w,d,pad ? .014 : .012,.009,1);
  screen(k,view,w-(pad ? .014 : .006),d-(pad ? .014 : .006),.0049,index,!pad);
  // Continuous security lead from the puck to the cable chase.
  const u=x+(index%2 ? .038 : -.038);
  segment(k,f,pearl,[x,h+.008,z-.057],[u,h+.005,.15],.0041);
  segment(k,f,pearl,[u,h+.005,.15],[u,h+.005,.009],.0041);
  if(pad){
    const pen=tilted(f,x+.123,h+.012,z+.018,Math.PI/2);
    segment(k,pen,pearl,[0,-.089,0],[0,.089,0],.009);
    panel(g,pen,[.013,.094,.014],[0,0,-.008],satin);
  }
  label(k,f,x-(pad ? .188 : .115),h,z+.119);
}

// One planar cap per key. Leave the wider lower key between two groups
// instead of a uniform grid. The bezel below supplies the key gaps.
function keyboard(k: Kit,f: Face,x: number,h: number,z: number,desktop: boolean) {
  const face=tilted(f,x,h,z,Math.PI/2);
  const pitch=desktop ? .0181 : .0195;
  for(let row=0;row<5;row++){
    for(let j=0;j<13;j++){
      if(row===4&&j>=4&&j<=8&&j!==6)continue;
      const u=(j-6)*pitch, v=(2-row)*.017;
      const w=(j===6&&row===4 ? 5:1)*pitch-.0021;
      onFace(k.g,face,new THREE.PlaneGeometry(w,.0144).translate(u,v,0),desktop ? k.satin:k.ash);
    }
  }
}

function computer(k: Kit,f: Face,x: number,h: number,index: number,desktop=false) {
  const {g,ink,ash,satin,pearl,bright} = k;
  const w=desktop ? .554 : .336, d=desktop ? .415 : .238, z=desktop ? .246 : .297;
  const color=desktop?palette(k)[index%6]:index%2?satin:ash;
  if(desktop){
    panel(g,f,[.147,.011,.167],[x,h+.006,z-.009],color);
    segment(k,f,color,[x,h+.008,z-.047],[x,h+.289,z-.09],.042);
    panel(g,f,[.139,.134,.116],[x,h+.289,z-.059],color);
    panel(g,f,[.264,.011,.098],[x,h+.006,z+.251],pearl);
    keyboard(k,f,x,h+.0126,z+.251,true);
    plate(k,tilted(f,x+.211,h+.019,z+.247,Math.PI/2),pearl,[0,0,0],.06,.108,.026,.029);
  }else{
    panel(g,f,[w,.014,.219],[x,h+.007,z+.127],color);
    panel(g,f,[w-.039,.003,.103],[x,h+.015,z+.085],ink);
    keyboard(k,f,x,h+.0179,z+.085,false);
    panel(g,f,[w-.042,.011,.022],[x,h+.013,z+.023],ink);
    panel(g,f,[.13,.003,.071],[x,h+.015,z+.183],index%2?bright:satin);
  }
  const ang=desktop ? .136 : .288;
  const face=tilted(f,x,h+(desktop ? .305 : .016+d*.5*Math.cos(ang)),z,ang);
  plate(k,face,color,[0,0,0],w,d,.013,desktop ? .017 : .009,1);
  const bezel=desktop ? .009 : .0049;
  plate(k,face,desktop?pearl:ink,[0,desktop ? .029 : 0,bezel],w-.008,d-(desktop ? .067 : .006),.009,0,1);
  const display=tilted(face,0,desktop ? .029 : 0,bezel+.0004,0);
  screen(k,display,w-.029,d-(desktop ? .093 : .026),.0001,index);
  if(desktop)disc(k,face,ink,[0,d/2-.01,.01],.0038,.0038,8);
  else panel(g,display,[.035,.008,.002],[0,d*.441,.0013],ink);
  label(k,f,x-w*.5-.089,h,z+.21);
}

function watch(k: Kit,f: Face,x: number,h: number,index: number) {
  const {g,ink,satin,pearl} = k;
  const color=palette(k)[index%6];
  const base=tilted(f,x,h+.022,.362,Math.PI/2);
  plate(k,base,pearl,[0,0,0],.226,.242,.024,.044,1);
  const mount=tilted(f,x,h+.121,.388,.514);
  panel(g,f,[.031,.082,.029],[x,h+.082,.356],satin);
  onFace(g,mount,new THREE.TorusGeometry(.037,.009,3,10).scale(1,1.17,1)
    .rotateY(Math.PI/2).translate(0,0,-.037),color);
  plate(k,mount,satin,[0,0,0],.044,.05,.011,.011,1);
  plate(k,mount,ink,[0,0,.006],.039,.045,.009,0,1);
  disc(k,mount,color,[0,0,.007],.014,.014,10);
  segment(k,mount,pearl,[0,-.004,.008],[0,.011,.008],.002);
  segment(k,mount,pearl,[0,0,.008],[.009,-.005,.008],.002);
  for(const sign of [-1,1])panel(g,base,[.022,.163,.005],[sign*.079,0,.025],palette(k)[(index+(sign===1?2:4))%6]);
  label(k,f,x,h,.563);
}

function audio(k: Kit,f: Face,x: number,h: number,index: number) {
  const {g,satin,ash,pearl} = k;
  const finish=palette(k)[index%6];
  cylinder(k,f,pearl,[x,h+.009,.37],.083,.018,12);
  cylinder(k,f,satin,[x,h+.121,.36],.009,.217,8);
  panel(g,f,[.079,.021,.06],[x,h+.219,.36],satin);
  const hoop=new THREE.TorusGeometry(.088,.013,5,12,Math.PI).translate(x,h+.146,.36);
  onFace(g,f,hoop,finish);
  for(const sign of [-1,1]){
    const u = x+sign*.086;
    panel(g,f,[.011,.067,.01],[u,h+.119,.36],satin);
    onFace(g,f,new THREE.SphereGeometry(.054,8,5).scale(.379,1,.813).translate(u,h+.085,.36),finish);
    onFace(g,f,new THREE.SphereGeometry(.048,8,4).scale(.31,1,.81).translate(u-sign*.019,h+.085,.36),ash);
  }
  label(k,f,x,h,.551);
}

function vision(k: Kit,f: Face,x: number,h: number) {
  const {g,satin,ink,bright,pearl,ash,blue}=k;
  const face=tilted(f,x,h+.116,.393,.181);
  const base=tilted(f,x,h+.012,.324,Math.PI/2);
  plate(k,base,pearl,[0,0,0],.257,.262,.043,.024);
  panel(g,f,[.064,.067,.049],[x,h+.052,.368],satin);
  plate(k,face,ash,[0,0,-.033],.168,.074,.032,.049);
  plate(k,face,bright,[0,0,-.009],.182,.086,.036,.034);
  const visor=new THREE.Shape().moveTo(-.088,.005)
    .quadraticCurveTo(-.088,.04,-.057,.04).lineTo(.057,.04)
    .quadraticCurveTo(.088,.04,.088,.005).quadraticCurveTo(.087,-.04,.063,-.04)
    .lineTo(.035,-.04).bezierCurveTo(.018,-.04,.02,-.022,0,-.022)
    .bezierCurveTo(-.02,-.022,-.018,-.04,-.035,-.04).lineTo(-.063,-.04)
    .quadraticCurveTo(-.087,-.04,-.088,.005).closePath();
  onFace(g,face,new THREE.ShapeGeometry(visor,4).translate(0,0,.009),ink);
  disc(k,face,blue,[.054,.018,.0097],.022,.004,8);
  disc(k,face,blue,[-.054,.018,.0097],.022,.004,8);
  const band=new THREE.TorusGeometry(.082,.013,4,14,Math.PI)
    .scale(1,1.34,1.37).rotateX(-Math.PI/2).translate(0,0,-.089);
  onFace(g,face,band,satin);
  for(const sign of [-1,1]){
    panel(g,face,[.017,.022,.087],[sign*.082,0,-.053],pearl);
    panel(g,face,[.019,.013,.026],[sign*.082,0,-.068],bright);
  }
  cylinder(k,f,bright,[x+.055,h+.161,.374],.011,.007,8);
  plate(k,base,bright,[.187,-.039,-.002],.068,.119,.021,.018);
  segment(k,f,pearl,[x+.187,h+.01,.307],[x+.213,h+.021,.254],.0042);
  segment(k,f,pearl,[x+.213,h+.021,.254],[x+.085,h+.102,.334],.0042);
  label(k,f,x-.186,h,.423);
}

type Product = 'phone' | 'tablet' | 'laptop' | 'desktop' | 'watch' | 'audio' | 'learn' | 'service' | 'demo';

function display(k: Kit,x: number,z: number,type: Product) {
  const meeting = type==='learn'||type==='service'||type==='demo';
  const w=x===0?4.82:3.612, h=meeting ? .749 : .856;
  const count = type==='audio'||type==='desktop' ? 3:type==='phone'?5:4;
  table(k,at(x,z),w,1.431,h,true);
  for(const sign of [-1,1]){
    const f=at(x,z,sign===1?0:Math.PI);
    if(meeting){
      for(let i=0;i<3;i++){
        const u = (i-1)*w*.253;
        stool(k,f,u,1.004);
        if(type==='learn'&&i!==1)computer(k,f,u,h,i+(sign===1?0:1));
        if(type==='demo'&&sign===-1&&i!==1)vision(k,f,u,h);
        if(type!=='learn'&&i===1&&sign===1)phone(k,f,u,h,4,true);
      }
      continue;
    }
    for(let i=0;i<count;i++){
      const u = (i-(count-1)*.5)*(w-.318)/count, j = i + (sign===1?0:2) + (x>0?1:0);
      if(type==='phone'||type==='tablet')phone(k,f,u,h,j,type==='tablet');
      else if(type==='desktop'||type==='laptop')computer(k,f,u,h,j,type==='desktop');
      else if(type==='watch')watch(k,f,u,h,j);
      else audio(k,f,u,h,j);
    }
  }
}

function tables(k: Kit) {
  // Keep the centre and the long cross-aisle clear. The four metal columns
  // stand in the transverse gaps, so the two service zones remain linked.
  const rows: [number, Product | null, Product, Product | null, Product, Product | null][] = [
    [-9.45,null,'learn','service','learn',null],
    [-5.91,'desktop','laptop','service','tablet','laptop'],
    [-1.97,'tablet','phone',null,'phone','watch'],
    [ 1.97,'laptop','tablet',null,'phone','audio'],
    [ 5.91,'desktop','laptop','tablet','phone','watch'],
    [ 9.45,'demo','watch','service','tablet','service'],
  ];
  for(const [z,...row] of rows)row.forEach((type,i)=>{
    if(type)display(k,[-11.86,-6.474,0,6.474,11.86][i],z,type);
  });
}

function lining(k: Kit,f: Face,left: number,right: number) {
  const {g,steel,satin,reveal,seam} = k;
  const w=right-left, mid=(left+right)/2, count=Math.round(w/1.35);
  panel(g,f,[w,ceiling+.017,.122],[mid,ceiling/2,-.061],steel);
  panel(g,f,[w,.116,.034],[mid,.058,.015],reveal);
  panel(g,f,[w,.015,.041],[mid,.123,.018],satin);
  panel(g,f,[w,.063,.054],[mid,ceiling-.073,.024],reveal);
  for(let i=1;i<count;i++){
    const u=left+w*i/count;
    onFace(g,f,new THREE.PlaneGeometry(.009,ceiling-.233).translate(u,ceiling/2+.014,.002),seam);
  }
}

function drawers(k: Kit,f: Face,w: number,n: number) {
  const {g,reveal,steel,satin,bright} = k;
  panel(g,f,[w,1.002,.193],[0,.823,.1],reveal);
  for(let row=0;row<2;row++)for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)*w/n, y=.577+row*.488;
    panel(g,f,[w/n-.015,.466,.047],[x,y,.212],(row+j)%5===0?steel:satin);
    onFace(g,f,new THREE.PlaneGeometry(w/n-.097,.021).translate(x,y+.199,.238),reveal);
    onFace(g,f,new THREE.PlaneGeometry(w/n-.134,.012).translate(x,y+.188,.249),bright);
  }
  panel(g,f,[w+.014,.05,.286],[0,1.34,.143],bright);
}

function genius(k: Kit,font: Font) {
  const f=at(0,-halfZ);
  const {g,marker,satin,maple,end} = k;
  drawers(k,f,15.435,20);
  // Three overlapping illuminated orbital rings float off the stainless
  // backing. Each ellipse is on its own shallow relief plane.
  const symbol=tilted(f,-1.358,2.594,.042,0);
  for(let j=0;j<3;j++){
    const geo=new THREE.TorusGeometry(.469,.019,4,32).scale(1,.405,1)
      .rotateZ(j*Math.PI/3).translate(0,0,j*.023);
    onFace(g,symbol,geo,marker);
  }
  disc(k,symbol,marker,[0,0,.025],.074,.074,20);
  wordmark(g,f,font,'Genius Bar',[.654,2.579,.044],2.957,.449,marker,{depth:.021,weight:0,spacing:.013,curveSegments:2});
  // Keep the central raised worktop continuous. A desk-height extension
  // with open knee space serves customers at each end.
  const bar = at(0,-13.476), w=12.428;
  timber(k,bar,maple,[w,.115,1.056],[0,.995,0]);
  timber(k,bar,end,[w-.122,.869,.536],[0,.507,-.061]);
  panel(g,bar,[w-.234,.09,.412],[0,.044,-.051],satin);
  for(const side of [-1,1]){
    const low=at(side*7.066,-13.476);
    timber(k,low,maple,[1.704,.085,1.052],[0,.72,0]);
    timber(k,low,maple,[.095,.681,1.049],[side*.8045,.3405,0],true);
    timber(k,low,end,[1.61,.14,.06],[-side*.043,.622,-.438]);
    segment(k,bar,satin,[side*6.035,.204,.378],[side*6.035,.204,.153],.033,true);
  }
  segment(k,bar,satin,[-6.035,.204,.378],[6.035,.204,.378],.036,true);
  for(let j=0;j<14;j++)stool(k,bar,(j-6.5)*.851,.863,true);
  for(const u of [-5.18,-1.73,1.73,5.18]){
    const device=at(-u,-13.476,Math.PI);
    phone(k,device,0,1.053,u<0?0:4,true);
  }
}

function pickup(k: Kit,font: Font) {
  const f=at(0,halfZ,Math.PI), {g,marker,pearl,satin,ink,rose,sky} = k;
  drawers(k,f,10.285,14);
  const bag = tilted(f,-1.034,2.56,.044,0);
  const face = outline(.634,.588,.086);
  face.holes.push(new THREE.Path(outline(.548,.502,.043).getPoints(5)));
  onFace(g,bag,new THREE.ExtrudeGeometry(face,{depth:.028,bevelEnabled:false,curveSegments:5}),marker);
  onFace(g,bag,new THREE.TorusGeometry(.147,.022,5,18,Math.PI).translate(0,.284,.017),marker);
  segment(k,bag,marker,[-.135,.016,.02],[-.035,-.078,.02],.044);
  segment(k,bag,marker,[-.035,-.078,.02],[.138,.116,.02],.044);
  wordmark(g,f,font,'Pickup',[.413,2.571,.044],1.849,.442,marker,{depth:.021,weight:0,spacing:.013,curveSegments:2});
  const counter = at(0,13.457,Math.PI);
  table(k,counter,7.973,1.188,.875,false);
  for(const x of [-2.982,-1.471,1.471,2.982]){
    const tray=tilted(counter,x,.895,.041,Math.PI/2);
    plate(k,tray,satin,[0,0,0],.969,.499,.036,.044);
    plate(k,tray,pearl,[0,0,.023],.921,.449,.021);
    for(let i=0;i<3;i++){
      const u=(i-1)*.257;
      plate(k,tray,pearl,[u,0,.043],.165,.246,.011,.036,1);
      plate(k,tray,(i===1?sky:x<0?rose:ink),[u,0,.062],.114,.197,.016);
    }
  }
}

// The 2023 level-access opening is on the mall side. Only the shop-side
// recess is included. No corridor or other tenant is placed beyond LG2-27.
function lobby(k: Kit) {
  const {g,satin,bright,steel,lens,opal,ceiling:trim} = k;
  const x=-11.864, f=at(x,-halfZ);
  for(const s of [-1,1]){
    panel(g,f,[.158,4.127,2.297],[s*2.293,2.062,1.107],steel);
    panel(g,f,[.169,.089,2.302],[s*2.293,.043,1.109],satin);
    panel(g,f,[.78,3.29,.025],[s*1.819,1.658,2.113],lens);
    panel(g,f,[.052,3.306,.068],[s*1.425,1.653,2.118],satin);
    panel(g,f,[.821,.084,.088],[s*1.821,.045,2.115],bright);
    // Both pairs slide clear of a continuous level threshold.
    panel(g,f,[.887,3.101,.037],[s*1.774,1.562,.114],lens);
    panel(g,f,[.042,3.141,.086],[s*1.327,1.571,.134],satin);
    segment(k,f,bright,[s*1.486,.812,.243],[s*1.486,1.689,.243],.044,true);
    for(const y of [.837,1.664])segment(k,f,bright,[s*1.486,y,.129],[s*1.486,y,.243],.029);
  }
  // Opaque backstop at the limit of the LG2 retail unit.
  panel(g,f,[4.461,3.33,.083],[0,1.662,-.055],trim);
  panel(g,f,[4.436,.861,2.299],[0,3.722,1.108],satin);
  panel(g,f,[4.338,.026,.067],[0,3.281,1.605],opal);
  panel(g,f,[4.429,.159,.082],[0,3.22,.107],steel);
  panel(g,f,[4.429,.082,.198],[0,3.282,2.106],bright);
  panel(g,f,[2.816,.008,.149],[0,.002,2.113],satin);
}

type Bay = 'cases' | 'bands' | 'boxes' | 'mac' | 'phones' | 'pads';

function graphic(k: Kit,f: Face,art: 'mac' | 'phones' | 'pads',font: Font) {
  const {g,ink,pearl,satin,sky,rose,jade} = k;
  const title = art==='phones' ? 'iPhone' : art==='mac' ? 'Mac' : 'iPad';
  wordmark(g,f,font,title,[0,2.632,.112],art==='phones'?1.252:.796,.265,ink,
    {depth:.009,weight:0,spacing:.018,curveSegments:2});
  if(art==='mac'){
    for(let j=0;j<3;j++){
      const x=(j-1)*1.059, m=[jade,sky,rose][j];
      panel(g,f,[.344,.025,.017],[x,1.158,.121],m);
      panel(g,f,[.172,.224,.017],[x,1.264,.122],m);
      plate(k,f,m,[x,1.684,.133],.956,.741,.045,.016);
      plate(k,f,pearl,[x,1.731,.142],.948,.628,.041);
      screen(k,tilted(f,x,1.731,.142,0),.894,.579,.002,j);
    }
  }else{
    const w=art==='phones' ? .498 : .867, h=art==='phones'?1.061:1.153;
    for(let j=-1;j<=1;j++){
      const off=j*(w+.176), m=[rose,sky,jade][j+1];
      plate(k,f,j===-1?m:ink,[off,1.687,.126],w,h,.089,.026,3);
      if(j===-1){
        const x=off-w/2+.126;
        plate(k,f,satin,[x,2.066,.141],.212,.219,.05,.003);
        for(const [u,v] of [[-.048,.052],[.048,0],[-.048,-.052]])disc(k,f,ink,[x+u,2.066+v,.145],.039);
      }else screen(k,tilted(f,off,1.687,.143,0),w-.039,h-.041,.001,j+1,art==='phones');
    }
  }
}

function merchandise(k: Kit,f: Face,type: 'cases' | 'bands' | 'boxes') {
  const {g,satin,opal,pearl,ink,bright} = k;
  const colors=palette(k);
  for(let row=0;row<4;row++){
    const y=.803+.484*row;
    panel(g,f,[3.246,.028,.29],[0,y,.224],satin);
    soffit(k,f,opal,[0,y-.018,.309],3.218,.052);
    const n=type==='boxes'?8:type==='cases'?9:10;
    for(let j=0;j<n;j++){
      const x=(j-(n-1)/2)*3.094/n;
      const color=colors[(Math.floor(j/2)+2*row)%6];
      if(type==='cases'){
        panel(g,f,[.139,.21,.036],[x,y+.117,.167],pearl);
        plate(k,f,color,[x,y+.118,.186],.112,.193,.017,0,1);
        plate(k,f,ink,[x-.027,y+.183,.187],.045,.047,.006,0,1);
      }else if(type==='bands'){
        panel(g,f,[.119,.271,.026],[x,y+.149,.149],pearl);
        plate(k,f,color,[x,y+.149,.163],.042,.225,.015,0,1);
        plate(k,f,bright,[x,y+.155,.164],.056,.066,.012,0,1);
      }else{
        const h = row%2===1 ? .222 : .168;
        panel(g,f,[.215,h,.133],[x,y+h/2+.014,.205],pearl);
        if(row%2===0){
          disc(k,f,row===2?bright:color,[x,y+.113,.272],.048,.048,9);
          disc(k,f,pearl,[x,y+.113,.273],.034,.034,8);
          onFace(g,f,new THREE.PlaneGeometry(.009,.034).translate(x,y+.044,.272),satin);
        }else{
          for(const sign of [-1,1]){
            disc(k,f,satin,[x+sign*.032,y+.151,.272],.028,.023,7);
            onFace(g,f,new THREE.PlaneGeometry(.019,.054).translate(x+sign*.039,y+.103,.272),satin);
          }
        }
      }
    }
  }
  panel(g,f,[3.261,.046,.285],[0,2.786,.231],satin);
  panel(g,f,[3.144,.022,.089],[0,2.758,.292],opal);
}

function bays(k: Kit,font: Font) {
  const {g,satin,steel,reveal,pearl,opal,lens} = k;
  for(const side of [-1,1]){
    const turn=side*Math.PI/2;
    lining(k,at(side*halfX,0,turn),-halfZ,halfZ);
    const items: Bay[]=side===1
      ? ['pads','boxes','bands','mac','cases','boxes','phones']
      : ['mac','cases','boxes','phones','bands','cases','pads'];
    items.forEach((type,j)=>{
      const f=at(side*halfX,side*(j-3)*4.031,turn);
      const ad=type==='phones'||type==='mac'||type==='pads';
      panel(g,f,[3.526,2.537,.081],[0,1.779,.043],reveal);
      panel(g,f,[3.358,2.419,.041],[0,1.778,.086],ad?opal:pearl);
      for(const s of [-1,1]){
        panel(g,f,[.067,2.516,.352],[s*1.718,1.779,.187],satin);
        panel(g,f,[3.394,.061,.379],[0,1.779+s*1.227,.197],satin);
        panel(g,f,[1.675,.423,.346],[s*.847,.316,.179],steel);
      }
      if(ad){
        graphic(k,f,type,font);
        panel(g,f,[3.337,2.353,.014],[0,1.779,.201],lens);
      }else merchandise(k,f,type);
    });
  }
}

export function appleForum(lots: Lot,material: MaterialFactory,font: Font) {
  const site=block('Apple Pudong sales floor',plazaOrigin,lots,material);
  const k=store(site);
  floorAndCeiling(k);
  structure(k);
  const rear=at(0,-halfZ);
  lining(k,rear,-halfX,-14.198);
  lining(k,rear,-9.53,halfX);
  lining(k,at(0,halfZ,Math.PI),-halfX,halfX);
  lobby(k);
  bays(k,font);
  genius(k,font);
  pickup(k,font);
  tables(k);
  return site.group();
}
