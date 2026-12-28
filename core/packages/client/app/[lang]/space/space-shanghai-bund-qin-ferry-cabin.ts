import * as THREE from 'three';
import { localFace, type Face } from './space-shanghai-block';
import { boatZ as Z, pair, pontoon as lower, upper, type FerryKit } from './space-shanghai-bund-qin-ferry-kit';
import { print } from './space-shanghai-bund-qin-ferry-signs';

function stair(k:FerryKit,z:number) {
  const {box,m,bar,guard}=k;
  const n=17,start=-2.36,end=2.343;
  const run=(end-start)/n,rise=(upper-lower)/n;
  for(let j=0;j<n;j++) {
    const x=start+(j+.5)*run,y=lower+(j+1)*rise;
    box(m.wood,x,y-.091,z,run+.002,.182,1.548);
    box(m.steel,x-run*.5+.018,y+.002,z,.034,.007,1.461);
    if(j===0||j===n-1)for(let i=-5;i<=5;i++)box(i%2?m.black:m.amber,x+.052,y+.007,z+i*.136,.045,.011,.131);
  }
  for(const s of pair){
    const edge=z+s*.725;
    const a=lower+rise;
    bar(m.iron,[start,a-.209,edge],[end,upper-.218,edge],.131,.203);
    guard([[start,a,edge],[end,upper,edge]],m.steel,.963,.908,m.wood,3);
    guard([[start-.034,upper,edge+.074*s],[end,upper,edge+.074*s]],m.steel,1.022,.911,m.wood,3);
  }
  guard([[start-.052,upper,z-.779],[start-.052,upper,z+.779]],m.steel,1.023,.933,m.wood);
  box(m.navy,start-.043,upper-.427,z,.136,.353,1.597);
  print(k,localFace(start-.119,z,Math.PI/2),m.trim,'UPPER DECK',0,upper-.421,.005,1.296,.147);
}

function seats(k:FerryKit,f:Face,y:number,n:number,priority=false) {
  const {m,plate,bar}=k;
  const w=n*.557;
  plate(m.wood,f,0,y+.322,.044,w+.056,.086,.369);
  for(const s of pair) {
    const x=s*(w*.5-.037);
    plate(m.oak,f,x,y+.195,.233,.041,.39,.045);
    plate(m.oak,f,x,y+.197,-.171,.039,.395,.047);
    plate(m.oak,f,x,y+.044,.031,.043,.052,.456);
    bar(m.oak,f(s*w*.497,y+.347,.184),f(s*w*.497,y+.634,.171),.033);
    plate(m.teal,f,s*w*.497,y+.646,.047,.059,.04,.412);
  }
  plate(m.wood,f,0,y+.085,.02,w,.028,.359);
  for(let i=0;i<n;i++){
    const material=priority&&i===0?m.red:m.teal;
    const u=(i-(n-1)*.5)*.557;
    plate(material,f,u,y+.406,.031,.533,.074,.484);
    bar(material,f(u,y+.418,-.178),f(u,y+.99,-.308),.535,.074);
    plate(m.iron,f,u,y+.991,-.306,.537,.032,.082);
    if(priority&&i===0){
      plate(m.trim,f,u,y+.891,-.232,.205,.102,.019);
      for(let j=-1;j<=1;j++)plate(m.navy,f,u+j*.052,y+.891,-.218,.039,.057,.017);
    }
  }
}

function fixtures(k:FerryKit) {
  const {box,m,disk,bar}=k;
  for(const x of [-7.104,7.336]) {
    const d=x<0?1:-1;
    const f=localFace(x,Z,-d*Math.PI/2);
    for(const [v,w] of [[1.19,.092],[-1.19,.092],[2.32,.18],[-2.32,.18]]) {
      box(m.iron,x,upper+1.184,Z+v,.131,2.384,w);
    }
    for(const s of pair){
      box(m.steel,x,upper+.407,Z+s*3.178,.283,.798,.583);
      box(m.red,x+d*.169,upper+.411,Z+s*3.178,.057,.743,.518);
      box(m.trim,x+d*.203,upper+.411,Z+s*3.178,.023,.107,.393);
    }
    box(m.black,x,upper+2.394,Z,.353,.371,3.739);
    print(k,f,m.led,'上海轮渡',0,upper+2.391,.184,1.754,.213);
    if(x<0){
      box(m.white,x,upper+1.144,Z,.219,2.312,2.338);
      box(m.dark,x+.116,upper+1.474,Z,.062,.633,1.161);
      k.pane(f,-.51,.51,upper+1.247,upper+1.736,.17);
    }else{
      for(const s of pair) {
        k.pane(f,1.27*s,2.358*s,upper+.073,upper+2.173,.124);
        box(m.zinc,x-.149,upper+.997,Z+s*1.363,.056,.613,.042);
        box(m.steel,x-.167,upper+.172,Z+s*1.797,.045,.188,1.071);
      }
    }
  }
  for(let i=-2;i<=2;i++){
    const x=i*2.647;
    for(const z of [-3.299,-1.006,1.006,3.299]){
      disk(m.zinc,x,upper+2.636,Z+z,.117,.047,.116,10);
      disk(m.lamp,x,upper+2.604,Z+z,.083,.022,.096,10);
    }
    for(const z of [-2.138,0,2.138]) {
      box(m.steel,x,upper-.271,Z+z,.903,.079,.19);
      box(m.lamp,x,upper-.314,Z+z,.878,.038,.149);
    }
  }
  for(let i=-4;i<=4;i++)box(m.wall,i*1.532,upper+2.647,Z,.013,.021,9.602);
  for(const s of pair) {
    const z=Z+s*1.886;
    for(const x of [-7.138,7.128]){
      bar(m.steel,[x,lower,z],[x,upper-.21,z],.063,.063,8);
      disk(m.iron,x,lower+.046,z,.126,.093,.111,8);
      disk(m.red,x,lower+1.313,z,.044,.28,.044,8);
    }
    bar(m.steel,[-7.126,upper-.763,z],[7.122,upper-.763,z],.063,.063,8);
    for(let i=-5;i<=5;i++){
      const x=i*1.24;
      bar(m.dark,[x,upper-.75,z],[x,upper-.894,z],.039);
      k.batch(m.amber).chain([[x,upper-.884,z],[x-.092,upper-1.043,z],
        [x+.092,upper-1.043,z],[x,upper-.884,z]],.031);
      box(m.iron,x,lower+.009,Z+s*2.232,.454,.014,.041);
    }
    for(const x of [-4.634,4.966]){
      box(m.trim,x,upper+2.597,Z+s*1.954,.616,.139,.793);
      for(let i=-2;i<=2;i++)box(m.zinc,x+i*.077,upper+2.512,Z+s*1.954,.021,.031,.561);
    }
  }
}

// Commuters push their bicycles through the wide gates. Parked bikes leave
// the stair approaches, the central aisle and both boarding tongues clear.
function bicycle(k:FerryKit,x:number,z:number,red:boolean) {
  const {m,g,bar,box}=k;
  const f=localFace(x,z,0);
  const p=(u:number,h:number,d=0)=>f(u,lower+h,d);
  for(const u of [-.518,.518]){
    const hub=p(u,.336);
    g.add(new THREE.TorusGeometry(.315,.022,5,21),m.black,hub);
    g.add(new THREE.TorusGeometry(.292,.009,4,17),m.steel,hub);
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5;
      bar(m.steel,hub,p(u+.292*Math.cos(a),.336+.292*Math.sin(a)),.006);
    }
    bar(m.iron,p(u,.336,-.052),p(u,.336,.052),.057);
  }
  const mat=red?m.red:m.sky;
  for(const s of pair){
    k.batch(mat).chain([p(-.108,.754),p(-.518,.336,.041*s),p(.021,.307,.042*s)],.025);
    bar(mat,p(.518,.336,.039*s),p(.401,.737),.024);
    bar(m.steel,p(.021,.308,.066*s),p(.119*s,.308+.127*s,.082*s),.017);
    box(m.black,x+s*.119,lower+.31+.128*s,z+s*.131,.062,.02,.113);
  }
  k.batch(mat).chain([p(-.12,.839),p(.021,.307),p(.401,.737),p(-.083,.633)],.042);
  bar(m.steel,p(-.096,.744),p(-.133,.899),.036);
  box(m.black,x-.141,lower+.907,z,.225,.053,.151);
  bar(m.steel,p(.402,.739),p(.354,1.053),.037);
  bar(m.steel,p(.354,1.053,-.259),p(.354,1.053,.259),.026);
  for(const s of pair)bar(m.black,p(.354,1.053,s*.174),p(.354,1.053,s*.273),.045);
  bar(m.dark,p(-.013,.317),p(-.157,.013,-.148),.018);
  bar(m.iron,p(-.518,.37,.043),p(-.532,.669,.042),.017);
  box(m.iron,x-.451,lower+.672,z,.421,.024,.124);
  g.add(new THREE.TorusGeometry(.093,.011,4,12),m.iron,p(.021,.307,.054));
}

export function passengerDecks(k:FerryKit) {
  const {m,box}=k;
  for(const s of pair) {
    stair(k,Z+s*3.688);
    for(const x of [-5.447,-3.262,-1.076,1.112,5.207]) {
      for(const d of pair)seats(k,localFace(x+.305*d,Z+s*1.482,-d*Math.PI/2),upper,3,s>0&&x>4&&d<0);
    }
    seats(k,localFace(-8.917,Z+s*4.529,s>0?Math.PI:0),lower,4);
    seats(k,localFace(9.071,Z+s*4.623,s>0?Math.PI:0),lower,4);
    box(m.iron,-9.023,lower+2.409,Z+s*3.789,2.267,.166,.239);
    box(m.lamp,-9.023,lower+2.322,Z+s*3.789,2.11,.029,.137);
  }
  for(const s of pair)seats(k,localFace(10.082,Z+s*2.513,Math.PI/2),lower,4);
  box(m.trim,10.013,lower+1.201,Z,1.12,2.384,2.147);
  for(const z of [-.526,.526]){
    box(m.wall,9.426,lower+1.192,Z+z,.058,2.271,1.031);
    box(m.teal,9.382,lower+1.449,Z+z,.051,.226,.33);
    box(m.steel,9.355,lower+.861,Z+z+.352,.079,.121,.075);
  }
  bicycle(k,-.487,Z+2.327,false);
  bicycle(k,1.185,Z-2.382,true);
  fixtures(k);
}
