import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import {
  block,corners,front,lettering,localFace,onFace,panel,planPoint,wall,wordmark,
  type Face,type Lot,type Plan,type Point,
} from './space-shanghai-block';
import { hotelLobbyShell } from './space-shanghai-conference-lobby-cuts';
import { glassBase, glassHead } from './space-shanghai-conference-lobby-plan';
import { glassEarth } from './space-shanghai-globes';
import { archedBay, masonry } from './space-shanghai-masonry';
import { curtain } from './space-shanghai-curtain';
import { retailFinishes } from './space-shanghai-ifc-mall';
import { entrance } from './space-shanghai-retail';
import { bedding } from './space-shanghai-garden';
import { plantMaterial,tree } from './space-shanghai-planting';
import { airHandler } from './space-shanghai-roofs';
import { conventionEntrance,entranceFinish,hotelSeal } from './space-shanghai-convention-entrance';
import { openOrientalHotelRoom } from './space-shanghai-oriental-hotel-room-window';
import plan from './space-shanghai-convention-plan.json';
import labels from './space-shanghai-inscriptions.json';

const {river,rear}=plan;
const rad=Math.PI/180;
export const CONVENTION_STONE='pudong-sicc-piers-v1';

export function columnLight(m:THREE.Material) {
  masonry(m);
  const compile=m.onBeforeCompile;
  m.userData.spaceShaderKey=CONVENTION_STONE;
  m.customProgramCacheKey=()=>CONVENTION_STONE;
  m.onBeforeCompile=(shader,renderer)=>{
    compile.call(m,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
      float siccH=stoneXYZ.y;
      float siccBeam=1.11*exp(-.15*abs(siccH-5.6))+.31*exp(-.298*abs(siccH-33.4));
      float siccFront=max(0.,dot(normalize(stoneXYZ.xz-vec2(77.8572,49.1759)),stoneAxis.xz));
      vec3 siccTint=mix(vec3(.67,.47,.34),vec3(.715,.803,.966),siccFront);
      totalEmissiveRadiance+=cityNight*siccTint*(.117+siccBeam)*(.44+.56*siccFront);
    `);
  };
  return m;
}

function finishes(finish:ReturnType<typeof block>['finish']) {
  return {
    ...retailFinishes(finish),
    block:masonry(finish('pale shell limestone',0xd5c5b1,.052,.672,.083)),
    pier:columnLight(finish('pilaster wash',0xe0cfc0,.068,.57,.027)),
    profile:finish('limestone profiles',0xecdfce,.126,.559,.279),
    frame:finish('pearl mullions',0xe4e1d5,.483,.297,.129),
    verde:curtain(finish('rotunda glazing',0x477780,.459,.144,.001),'riverclub'),
    salon:curtain(finish('ballroom glass',0x42595a,.341,.182,.001),'salon'),
    rooms:curtain(finish('hotel window',0x4a646c,.449,.165,.001),'room'),
    granite:entranceFinish(finish('landing stone',0x867e70,.185,.378,.01)),
    anodised:entranceFinish(finish('flared columns',0xeddcc0,.416,.329,.03)),
    foliage:bedding(finish('potted shrubs',0x426a3d,.026,.756,.113)),
    bedding:bedding(finish('garden lawns',0x507b32,.027,.853,.067)),
    hedge:bedding(finish('clipped yew',0x385e2a,.034,.815,.082)),
    leaves:plantMaterial(finish('riverside canopy',0xffffff,0,.81,.02)),
    bark:finish('garden trunks',0x58493a,.041,.831,.061),
    roof:finish('roof membrane',0xdcd8cb,.067,.769,.072),
    coping:finish('green copper apron',0x62ae8a,.147,.516,.129),
    opal:finish('fritted panels',0x83b4ae,.287,.222,.123),
    blue:finish('blue arch',0x2c7ede,.228,.149,2.18),
    seal:finish('hotel insignia',0xe32227,.185,.25,1.27),
    soffit:finish('sheltered stone',0x9b9184,.162,.631,.097),
    whiteLed:finish('porcelain lettering',0xf8fbff,.149,.34,2.32),
  };
}
export type ConventionMaterials=ReturnType<typeof finishes>;

// All ten axes, including the curved attic signs, share the centre of the
// long river arc. A positive distance moves the section out to the Huangpu.
function arcFace(bay:number):Face {
  const {bearings:[a,b],center:[x,z],radius:r}=river;
  const az=(a+(b-a)*bay/10)*rad;
  return (u,y,d=0)=>[x+(r+d)*Math.cos(az-u/r),y,z+(r+d)*Math.sin(az-u/r)];
}
function tangent(face:Face,u=0,d=0):Face {
  return front(planPoint(face,u+.1,d),planPoint(face,u-.1,d));
}

function capital(g:CityGeometry,m:ConventionMaterials,face:Face) {
  const part=(width:number,d:number):Plan=>[
    planPoint(face,-width/2,d),planPoint(face,width/2,d),
    planPoint(face,width/2,-1.42),planPoint(face,-width/2,-1.42),
  ].reverse();
  const section=river.pilaster;
  for(let i=1;i<section.length;i++) {
    const [y,w,d]=section[i-1],[top,W,D]=section[i];
    wall(g,part(w,d),y,top,m.pier,part(W,D));
  }
  panel(g,face,[3.127,.486,2.735],[0,.26,-.123],m.block);
  for(const [h,w,d,t] of [[5.67,3.265,1.19,.166],[6.55,2.97,1.09,.175],
    [6.8,2.688,.847,.144],[32.33,2.745,.86,.169],[32.66,2.89,.94,.115],
    [35.25,4.22,1.28,.198],[35.53,4.46,1.4,.172],[36.41,4.57,1.48,.177]]) {
    panel(g,face,[w,t,d+1.61],[0,h,(d-1.61)*.5],m.profile);
  }
  // Carved leaf fans, two corner volutes, and a narrower returning bead.
  for(let i=-3;i<=3;i++) {
    const x=i*.435, h=1.385+Math.abs(i)*.142;
    const leaf=new THREE.Shape();
    leaf.moveTo(-.068,0);
    leaf.quadraticCurveTo(-.376,h*.64,0,h);
    leaf.quadraticCurveTo(.376,h*.64,.068,0);
    leaf.closePath();
    const geo=new THREE.ExtrudeGeometry(leaf,{depth:.193,bevelEnabled:false,curveSegments:4});
    geo.rotateX(.193).rotateZ(-i*.071).translate(x,32.822,.923);
    onFace(g,face,geo,m.profile);
    g.beam(face(x,32.904,1.169),face(x+i*.093,32.72+h,1.386),.076,m.pier);
  }
  for(const sign of [-1,1]) {
    const x=sign*1.657;
    onFace(g,face,new THREE.TorusGeometry(.253,.099,5,14).translate(x,34.797,1.264),m.profile);
    panel(g,face,[.095,25.73,.079],[sign*1.166,19.517,.751],m.profile);
  }
}

function fanlight(g:CityGeometry,m:ConventionMaterials,f:Face) {
  const y=32.55;
  archedBay(g,f,{stone:m.block,glass:m.salon,frame:m.frame,trim:m.profile},4.8,24.1,10.85,.747,2.4,6,5);
  for(const side of [-1,1])panel(g,f,[1.057,29.01,1.516],[side*2.928,20.985,-.749],m.block);
  for(const [r,width,d] of [[1.103,.051,-.597],[1.94,.037,-.599],[2.76,.081,.023],[2.874,.041,.05]]) {
    onFace(g,f,new THREE.TorusGeometry(r,width,5,22,Math.PI).translate(0,y,d),r>2.4?m.profile:m.frame);
  }
  for(let n=1;n<8;n++){
    const a=n*Math.PI/8,dx=Math.cos(a),dy=Math.sin(a);
    g.beam(f(1.11*dx,y+1.11*dy,-.556),f(dx*2.399,y+dy*2.399,-.556),.061,m.frame);
  }
  for(const [base,top,n] of [[6.56,12.96,4],[14.02,23.16,6]]) {
    panel(g,f,[4.87,top-base,.126],[0,(base+top)/2,-.729],m.salon);
    for(let i=-3;i<=3;i++) {
      panel(g,f,[i%3?.066:.118,top-base,.173],[i*.8,(base+top)/2,-.599],m.frame);
    }
    for(let i=0;i<=n;i++)panel(g,f,[4.936,.066,.14],[0,base+(top-base)*i/n,-.563],m.frame);
    for(const s of [-1,1])panel(g,f,[.182,top-base,.146],[s*2.493,(base+top)/2,.051],m.profile);
  }
  for(const h of [6.56,14.02,24.1]) {
    panel(g,f,[5.014,.183,.602],[0,h+.056,-.159],m.profile);
    panel(g,f,[4.986,.126,.21],[0,h+.761,-.139],m.profile);
    for(let i=-8;i<=8;i++){
      const u=i*.275;
      panel(g,f,[.074,.574,.108],[u,h+.418,-.131],m.frame);
      g.add(new THREE.OctahedronGeometry(.116).scale(.96,1.8,.83),m.profile,f(u,h+.444,-.131));
    }
  }
  panel(g,f,[.842,.39,.36],[0,35.118,.162],m.profile);
}

function riverElevation(g:CityGeometry,m:ConventionMaterials,font:Font) {
  const arc=arcFace(5);
  const half=river.radius*(river.bearings[0]-river.bearings[1])*rad*.5;
  const line=(offset:number)=>Array.from({length:61},(_,i)=>planPoint(arc,half*(i/30-1),offset));
  for(const [y,top,back,face] of river.cornices) {
    const points=line(face).concat(line(back).reverse());
    g.extrude({points},y,top-y,top<=24.17?m.block:m.profile);
  }
  for(let i=0;i<=10;i++){
    capital(g,m,tangent(arcFace(i)));
    if(i===10)break;
    const f=tangent(arcFace(i+.5));
    fanlight(g,m,f);
    const window=tangent(arcFace(i+.5),0,-1.92);
    if(i===4) {
      g.extrude({points:river.landing as Plan},.016,.164,m.paving);
      entrance(g,window,.18,5.25,3,4.05,1.41,m);
    } else {
      panel(g,window,[6.731,5.115,.13],[0,2.74,.082],m.verde);
      for(let j=-2;j<=2;j++)panel(g,window,[.119,5.253,.188],[j*1.291,2.779,.186],m.metal);
      for(const y of [.52,3.79,4.829])panel(g,window,[6.71,.132,.195],[0,y,.21],m.metal);
    }
    for(let j=-4;j<=4;j++)panel(g,f,[.424,.338,.454],[j*.983,35.34,.315],m.profile);
  }
  for(const [bay,w,cn,en] of [
    [1.942,23.004,labels.sicc,labels.siccEn],[7.636,21.313,labels.orientalHotel,labels.orientalHotelEn],
  ] as const) {
    const sign=arcFace(bay);
    lettering(g,sign,font,cn,[1.4,38.595,.182],w,1.669,m.whiteLed,.178);
    wordmark(g,sign,font,en,[1.4,37.13,.151],w,.571,m.whiteLed,{weight:0,depth:.099});
    const logo=tangent(sign,-w*.5-.48,.09);
    if(bay<5) {
      for(const [i,span] of [[0,1.27],[1,1.012],[2,.765]]) {
        const arc=new THREE.TorusGeometry(span,.094,6,24,Math.PI);
        onFace(g,logo,arc.scale(1.22,1.08,1).translate(0,37.936,.126),m.blue);
        panel(g,logo,[.173,1.213,.209],[-span*1.22,37.356,.126],m.blue);
        panel(g,logo,[.173,.506+i*.155,.209],[span*1.22,37.722-i*.08,.126],m.blue);
      }
      panel(g,logo,[2.41,.185,.177],[.785,37.358,.167],m.blue);
    } else hotelSeal(g,logo,m.seal,0,38.097,.195,2.38);
  }
}

function rotunda(g:CityGeometry,m:ConventionMaterials,wing:typeof plan.wings[number]) {
  const {center:[x,z],angles:[from,to],pitch,phase,bays,radius,glass,postRange:[base,top]}=wing;
  const axis=(angle:number,r:number)=>localFace(x+r*Math.cos(angle*rad),z+r*Math.sin(angle*rad),angle*rad-Math.PI/2);
  const ring=(r:number):Plan=>Array.from({length:93},(_,i)=>planPoint(axis(to+(from-to)*i/92,r),0));
  for(const [y,h,out] of wing.eaves){
    const points=ring(radius+out).concat(ring(radius-1.029).reverse());
    g.extrude({points},y,h-y,h===17.13||h-y<.382?m.profile:m.block);
    if(h-y>.71)wall(g,ring(radius+out+.013),y+.13,y+.19,m.soffit,undefined,false);
  }
  for(const [y,h] of wing.bands) {
    wall(g,ring(glass),y,h,m.verde,undefined,false);
    for(const level of [y+.11,h-.512,h-.057]){
      wall(g,ring(glass+.049),level-.044,level+.044,m.frame,undefined,false);
    }
  }
  for(let i=-160;i<=160;i++){
    const a=phase+i*pitch/bays;
    if(a>from||a<to)continue;
    const f=axis(a,glass);
    for(const [y,h] of wing.bands){
      const heavy=i%bays===0;
      panel(g,f,[heavy?.233:.078,h-y,heavy?.49:.143],[0,(y+h)*.5,heavy?.132:.037],heavy?m.profile:m.frame);
    }
  }
  // Two bands of external louvres above the covered colonnade.
  const seat=Math.sqrt(wing.sphere.r**2-(17.13-wing.sphere.y)**2);
  const cap=ring(radius+.183).concat(ring(seat-.309).reverse());
  g.extrude({points:cap},17.111,.097,m.coping);
  const collar=ring(seat+.311).concat(ring(seat-.083).reverse());
  g.extrude({points:collar},17.201,.192,m.profile);
  for(const level of [17.073,13.434]){
    for(let i=0;i<3;i++){
      const r=radius+.447+i*.231;
      g.extrude({points:ring(r+.089).concat(ring(r-.066).reverse())},level,.092,m.frame);
    }
    for(let i=0;i<=40;i++)panel(g,axis(to+(from-to)*i/40,radius),[.095,.072,1.484],[0,level-.027,.364],m.frame);
  }
  const recess=radius>22?24.574:17.04;
  if (wing === plan.wings[1]) {
    // The 1F dining room has a clear arc behind the original 47 uprights.
    // Preserve the two side returns, the sill and the entire clerestory.
    for (const [r,lo,hi,skin] of [[recess,.254,top,m.opal],[recess+.029,.26,top*.633,m.verde]] as const) {
      const curve=ring(r), glazing=curve.slice(4,84);
      wall(g,curve.slice(0,5),lo,hi,skin,undefined,false);
      const offset=(end:number)=>curve.slice(1,end+1).reduce((d,[x,z],i)=>d+Math.hypot(x-curve[i][0],z-curve[i][1]),0);
      wall(g,curve.slice(83),lo,hi,skin,undefined,false,offset(83));
      wall(g,glazing,lo,glassBase,skin,undefined,false,offset(4));
      wall(g,glazing,glassHead,hi,skin,undefined,false,offset(4));
      if (skin===m.verde) wall(g,glazing,glassBase,glassHead,m.clear,undefined,false);
    }
  } else {
    wall(g,ring(recess),.254,top,m.opal,undefined,false);
    wall(g,ring(recess+.029),.26,top*.633,m.verde,undefined,false);
  }
  wall(g,ring(recess+.074),top*.633-.088,top*.633+.08,m.frame,undefined,false);
  for(let i=0;i<47;i++) {
    const f=axis(to+(from-to)*i/46,recess);
    panel(g,f,[.109,top-.254,.175],[0,(top+.254)*.5,.061],m.metal);
  }
  for(const [a,b] of wing.piers){
    const r=wing.post;
    g.add(new THREE.CylinderGeometry(r,r,top-base,20),m.pier,[a,(base+top)*.5,b]);
    g.add(new THREE.CylinderGeometry(r*1.35,r*1.47,.526,20),m.block,[a,.27,b]);
    g.add(new THREE.CylinderGeometry(r*1.614,r*1.064,.418,20),m.profile,[a,top-.192,b]);
  }
  const points=ring(radius+.29).concat(ring(recess-.781).reverse());
  g.extrude({points},.009,base-.009,m.paving);
  const soffit=ring(radius+.196).concat(ring(recess-.38).reverse());
  g.extrude({points:soffit},top-.116,.28,m.soffit);
}

// Narrow planted strip beside the stone piers and the larger garden
// between the service road and Binjiang Avenue. Distances use the mapped
// intersections of the pier axes with the two road centrelines.
function riverside(g:CityGeometry,m:ConventionMaterials) {
  const service=[3.46,3.17,3.66,4.81,5.9,6.51,6.78,7.17,7.73,8.01,7.93];
  const avenue=[17.71,17.57,18.13,19.42,21.47,24.13,26.99,30.76,35.18,38.63,39.38];
  const offset=(line:number[],t:number)=>{
    const k=Math.min(9,Math.floor(t));
    return THREE.MathUtils.lerp(line[k],line[k+1],t-k);
  };
  const strip=(start:number,end:number,inner:(u:number)=>number,outer:(u:number)=>number,top:number,mat:THREE.Material)=>{
    const line=(at:(u:number)=>number)=>Array.from({length:31},(_,i)=>{
      const u=start+(end-start)*i/30;
      return planPoint(arcFace(u),0,at(u));
    });
    g.extrude({points:line(inner).concat(line(outer).reverse())},.008,top-.008,mat);
  };
  const kerb=(t:number)=>offset(service,t)+2.414;
  const border=(t:number)=>offset(avenue,t)-3.927;
  strip(3.43,4.04,()=>1.34,t=>offset(service,t)-2.278,.398,m.hedge);
  strip(4.936,9.865,()=>1.419,t=>offset(service,t)-2.296,.18,m.bedding);
  strip(5.03,9.84,()=>1.509,t=>offset(service,t)-3.159,.49,m.hedge);
  for(const [start,end]of [[.774,3.964],[4.858,7.542],[8.198,9.94]]) {
    strip(start,end,kerb,border,.157,m.bedding);
    strip(start+.05,end-.054,t=>kerb(t)+.37,t=>kerb(t)+1.237,.646,m.hedge);
    strip(start+.171,end-.157,t=>border(t)-1.87,t=>border(t)-.21,.497,m.hedge);
    for(let j=0;j<8;j++){
      const u=start+.191+(end-start-.382)*j/7;
      const at=arcFace(u)(0,.491,kerb(u)+1.436);
      g.add(new THREE.IcosahedronGeometry(1.013,1).scale(1.222,.763,1.165),m.hedge,at);
    }
  }
  for(const [u,h,d]of [[1.23,5.81,9.51],[2.54,6.62,11.49],[3.52,5.24,13.632],
    [5.42,6.53,13.26],[5.917,7.514,20.46],[6.786,6.793,17.691],[7.052,5.118,22.848],
    [8.936,6.264,16.453],[9.327,7.622,26.173],[9.534,5.825,31.177]]){
    tree(g,arcFace(u)(0,.099,d),h,h*.394,m.bark,m.leaves);
    g.add(new THREE.CylinderGeometry(.143,.196,.297,12),m.lamps,arcFace(u)(.567,.291,d+.486));
  }
}

const [west,east]=rear.axis;
const roofFace=localFace(west[0],west[1],Math.atan2(east[1]-west[1],east[0]-west[0]));
const voidPlan:Plan=[[119.71,-43.698],[134.298,-41.732],[134.774,-10.453],[119.217,-9.708]]
  .map(([u,v])=>planPoint(roofFace,u,v));

// The east plant well is cut through the attic parapet. The ballroom
// has a continuous light membrane, with the service units at the edges.
function plant(g:CityGeometry,m:ConventionMaterials) {
  const f=roofFace;
  const roof=corners(plan.body[5][1] as Plan);
  g.extrude({points:roof,holes:[voidPlan]},40.003,.046,m.roof);
  g.extrude({points:voidPlan},36.26,2.219,m.soffit);
  for(const outline of [roof,voidPlan]) {
    outline.forEach((a,i)=>{
      const b=outline[(i+1)%outline.length];
      panel(g,front(a,b),[Math.hypot(b[0]-a[0],b[1]-a[1])+.019,.324,.24],[0,40.172,0],m.profile);
    });
  }
  for(const u of [122.915,132.332]){
    for(let i=0;i<10;i++){
      airHandler(g,f,u,38.479,-12.465-i*3.007,3.381,1.231,2.677,m.metal,m.dark);
    }
    for(const h of [38.647,38.929])panel(g,f,[.147,.148,30.522],[u+(u>130?-1.979:1.979),h,-26.912],m.steel);
  }
  for(const [u,v]of [[4.12,-2.434],[6.594,-2.434],[9.015,-2.434],[116.124,-7.99],[116.124,-12.32],[116.124,-17.627]]) {
    airHandler(g,f,u,40.052,v,1.977,.992,2.313,m.metal,m.dark);
  }
  for(let i=0;i<16;i++){
    const u=7.25+i*6.675;
    panel(g,f,[.047,.018,u>74?37.21:41.53],[u,40.054,-21.712],m.profile);
  }
  for(const [centerX,centerZ,r]of [[29.2016,-52.7751,20.97],[-44.3592,47.545,14.59]]) {
    const isEast=r>20;
    const start=isEast?-9:282;
    const arc=(radius:number):Plan=>Array.from({length:42},(_,i)=>{
      const a=(start+(isEast?133:123)*i/41)*rad;
      return [centerX+radius*Math.cos(a),centerZ+radius*Math.sin(a)];
    });
    g.extrude({points:arc(r+.441).concat(arc(r-.447).reverse())},39.867,.44,m.profile);
  }
}

export function conventionCenter(lots:Lot,material:MaterialFactory,font:Font) {
  const site=block('Shanghai International Convention Center',plan.anchor as Point,lots,material);
  const {g}=site,m=finishes(site.finish);
  for(const [[bottom,top],ring] of plan.body) {
    const points=corners(ring as Plan);
    if (Number(bottom)<36.25) {
      hotelLobbyShell(g,m.block,points,Number(bottom),Number(top));
      continue;
    }
    const holes=Number(bottom)>=36.25?[voidPlan]:undefined;
    g.extrude({points,holes},Number(bottom),Number(top)-Number(bottom),m.block);
  }
  for(const wing of plan.wings) {
    glassEarth(site,wing);
    rotunda(g,m,wing);
  }
  riverElevation(g,m,font);
  riverside(g,m);
  conventionEntrance(g,m,font,site.finish);
  plant(g,m);
  return openOrientalHotelRoom(site.group(), m.block, m.verde);
}
