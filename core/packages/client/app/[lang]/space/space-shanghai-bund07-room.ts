import * as THREE from 'three';
import { ceiling, frontWall, pi, rearWall, row, signs, wallX, type Bank, type Frame } from './space-shanghai-bund07-kit';

const span=frontWall-rearWall;
const middle=(rearWall+frontWall)/2;
export const pier=3.927;

function stoneFloor({m,room}:Bank) {
  // The floor meets the existing bronze threshold without a step. Use a
  // single continuous support under the thin inlaid stone borders.
  room.box(m.stone,0,-.068,middle,wallX*2+.09,.136,span,.395);
  for(const [w,d,y,b,mat] of [
    [6.259,5.548,.0019,.09,m.green],[6.146,5.435,.002,.016,m.brass],
    [2.282,5.166,.0021,.035,m.bronze],[2.188,5.072,.002,.021,m.sand],
  ] as const) {
    for(const s of signs){
      room.box(mat,s*w,y,middle,b,.0034,2*d+b);
      room.box(mat,0,y,middle+s*d,2*w-b,.0034,b);
    }
  }
  for(const s of signs){
    for(const p of signs){
      const x=2.03*s,z=middle+p*4.88;
      room.add(m.green,new THREE.BoxGeometry(.121,.003,.121).rotateY(pi/4),x,.002,z);
      room.add(m.brass,new THREE.BoxGeometry(.068,.003,.068).rotateY(pi/4),x,.0052,z);
    }
  }
  room.round(m.bronze,0,.008,-2.201,2.364,.017,1.493,.079);
  room.round(m.mat,0,.018,-2.201,2.305,.014,1.441,.052);
  for(const i of row(25))room.box(m.iron,0,.0255,-2.201+(i-12)*.055,2.187,.002,.01);
}

function wallMouldings(k:Bank,f:Frame,width:number) {
  const {m}=k;
  f.box(m.chalk,0,ceiling/2,-.097,width,ceiling+.018,.194,.47);
  f.box(m.dark,0,.509,.026,width,1.024,.059);
  for(const [y,h,d,mat] of [
    [.089,.177,.107,m.green],[.192,.028,.134,m.bronze],[.247,.078,.085,m.walnut],
    [.98,.072,.09,m.walnut],[1.044,.064,.127,m.dark],[1.082,.014,.14,m.brass],
    [4.14,.041,.059,m.ivory],[4.25,.162,.079,m.sand],[4.346,.047,.12,m.ivory],
    [4.398,.059,.148,m.ivory],[4.438,.018,.159,m.brass],[4.502,.109,.195,m.ivory],
    [4.604,.113,.233,m.chalk],[4.661,.063,.304,m.ivory],
  ] as const)f.box(mat,0,y,d*.5-.004,width,h,d);
  const n=Math.floor(width/1.13);
  const pitch=width/n;
  for(const i of row(n)){
    const u=(i-(n-1)*.5)*pitch;
    f.box(m.walnut,u,.617,.059,pitch-.114,.557,.029);
    for(const s of signs) {
      f.box(m.bronze,u+s*(pitch-.077)*.5,.618,.074,.014,.617,.011);
      f.box(m.bronze,u,.618+s*.308,.073,pitch-.077,.013,.016);
    }
  }
}

function post(k:Bank,x:number,z:number) {
  const {m,room}=k;
  const f=room.at(x,0,z);
  for(const [w,lo,hi,surface] of [
    [.68,.003,.141,m.green],[.637,.145,.187,m.bronze],[.629,.184,.243,m.sand],
    [.571,.237,.924,m.green],[.613,.921,.969,m.bronze],[.647,.958,1.042,m.sand],
    [.614,1.047,1.082,m.brass],[.519,1.077,3.927,m.stone],[.557,3.921,3.975,m.sand],
    [.598,3.97,3.995,m.brass],[.581,3.99,4.037,m.sand],[.634,4.02,4.171,m.ivory],
    [.731,4.156,4.229,m.sand],[.777,4.215,4.26,m.ivory],[.836,4.248,4.376,m.ivory],
  ] as const)f.box(surface,0,(lo+hi)/2,0,w,hi-lo,w,.67);
  for(const i of row(4)) {
    const side=f.at(0,0,0,i*pi/2);
    for(const s of signs) {
      side.box(m.sand,s*.194,2.509,.264,.018,2.652,.01);
      side.box(m.sand,0,2.509+s*1.317,.265,.374,.019,.015);
    }
    for(const j of row(5))side.box(m.sand,(j-2)*.108,4.105,.321,.066,.096,.052);
  }
  for(const s of signs)for(const t of signs) {
    f.drum(m.brass,.252*s,2.493,.252*t,.014,2.848,.014,7);
  }
}

function roomShell(k:Bank) {
  const {m,room}=k;
  stoneFloor(k);
  for(const s of signs) {
    wallMouldings(k,room.at(s*wallX,0,middle,s*pi/2),span+.01);
    post(k,s*pier,-4.715);
    for(const z of [-4.715,-8.733]){
      const f=room.at(s*wallX,0,z,s*pi/2);
      f.box(m.sand,0,2.608,.062,.457,3.106,.138);
      f.box(m.ivory,0,2.618,.149,.351,2.856,.062);
      f.box(m.bronze,0,1.151,.075,.531,.112,.16);
      f.box(m.ivory,0,4.086,.089,.566,.152,.185);
      f.box(m.sand,0,4.172,.102,.612,.063,.224);
    }
  }
  wallMouldings(k,room.at(0,0,rearWall),2*wallX);
  // The original facade already contains the plaster returns of all bays.
  // Close only the gap above the old windows, leaving every reveal clear.
  room.box(m.chalk,0,4.48,frontWall-.041,2*wallX,.431,.087);
  room.box(m.ivory,0,4.32,frontWall-.086,2*wallX,.068,.077);
  room.box(m.sand,0,4.515,frontWall-.122,2*wallX,.112,.118);
  for(const s of signs){
    room.box(m.sand,s*3.927,2.147,frontWall-.042,.478,4.283,.098);
    room.box(m.ivory,s*3.927,2.183,frontWall-.098,.348,3.876,.038);
    room.box(m.sand,s*1.419,2.116,frontWall-.036,.337,4.215,.081);
    room.box(m.green,s*3.904,.111,frontWall-.059,5.1,.218,.121);
  }
}

function ceilingTray(k:Bank,centerX:number,centerZ:number,w:number,d:number,lit:boolean){
  const {room,m}=k;
  const f=room.at(centerX,0,centerZ);
  const step=(width:number,depth:number,y:number,b:number,h:number,surface:THREE.Material)=>{
    for(const s of signs) {
      f.box(surface,0,y,s*(depth-b)/2,width,h,b);
      f.box(surface,s*(width-b)/2,y,0,b,h,depth-2*b);
    }
  };
  step(w,d,4.597,.133,.174,m.chalk);
  step(w-.148,d-.148,4.544,.092,.104,m.ivory);
  step(w-.289,d-.289,4.567,.039,.036,m.brass);
  step(w-.352,d-.352,4.612,.043,.064,m.sand);
  step(w-.461,d-.461,4.642,.061,.051,lit?m.cream:m.ivory);
  if(lit)for(const side of signs){
    f.light(side*(w-.53)/2,4.53,0,.16);
  }
}

function ceilingLamp(k:Bank,f:Frame) {
  const {m}=k;
  f.drum(m.bronze,0,4.627,0,.287,.11,.313,24);
  f.drum(m.brass,0,4.543,0,.185,.061,.205,24);
  f.drum(m.bronze,0,4.308,0,.025,.438,.024,10);
  f.turned(m.brass,0,4.05,0,[[.088,0],[.103,.018],[.092,.058],[.041,.088],[.031,.198]],16);
  // Tapered opal bowl, spun underside and three suspension wires.
  f.turned(m.cream,0,3.574,0,[[.057,.014],[.178,.06],[.321,.126],[.472,.234],[.547,.309],[.571,.401]],32);
  f.drum(m.bronze,0,3.983,0,.583,.075,.596,32);
  f.drum(m.brass,0,3.938,0,.588,.026,.591,32);
  f.drum(m.brass,0,4.02,0,.601,.018,.6,32);
  f.turned(m.brass,0,3.534,0,[[.006,.001],[.048,.018],[.08,.059],[.111,.092]],16);
  for(const i of row(3)){
    const a=i*(2*pi/3), x=Math.cos(a),z=Math.sin(a);
    f.beam(m.brass,[x*.49,4.005,z*.49],[x*.083,4.54,z*.083],.014,.014,true);
    f.drum(m.brass,x*.499,4.054,z*.499,.026,.071,.03,8);
  }
  f.light(0,3.467,0,.61);
}

function soffit(k:Bank) {
  const {m,room}=k;
  room.box(m.chalk,0,ceiling+.068,middle,wallX*2+.1,.136,span+.061,.56);
  for(const s of signs){
    room.box(m.ivory,s*pier,4.517,middle,.493,.331,span);
    room.box(m.sand,s*pier,4.345,middle,.411,.029,span-.063);
  }
  for(const [z,d] of [[-2.988,3.122],[-6.715,3.588],[-10.694,3.501]]) {
    ceilingTray(k,0,z,7.382,d,true);
    for(const s of signs){
      ceilingTray(k,s*5.228,z,1.924,d,false);
      for (const h of [-.759,.759]){
        room.drum(m.bronze,s*5.228,4.646,z+h,.106,.067,.119,12);
        room.drum(m.cream,s*5.228,4.61,z+h,.089,.012,.084,12);
        room.light(s*5.228,4.536,z+h,.355);
      }
    }
  }
  for(const z of [-4.715,-8.733]){
    room.box(m.ivory,0,4.502,z,7.368,.387,.372);
    room.box(m.sand,0,4.294,z,7.371,.031,.296);
    for(const s of signs)room.box(m.chalk,s*5.287,4.518,z,2.208,.326,.397);
  }
  ceilingLamp(k,room.at(0,0,-2.988));
  ceilingLamp(k,room.at(0,0,-6.715));
}

export function bankingRoom(k:Bank) {
  roomShell(k);
  soffit(k);
}
