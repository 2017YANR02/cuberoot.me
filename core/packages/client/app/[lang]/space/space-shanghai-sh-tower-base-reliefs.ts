import * as THREE from 'three';
import { panel, type Face } from './space-shanghai-block';
import { exhibit, plate, type Gallery } from './space-shanghai-sh-tower-base-kit';

// Touchable fragments sit proud of the waist-height bronze rail. The middle
// examples follow the terracotta pediment, three stone coffers and gold fans
// visible together on the March 2026 visitor-route photographs.
function captions({q}:Gallery,f:Face,index:number) {
  plate(q.alabaster,f,.513,1.367,.729,1.797,.091);
  for(let j=0;j<4;j++){
    const x=.547+j*.043;
    plate(q.mortar,f,x,1.403,x+.039,1.557+.05*((j+index)%4),.094);
  }
  for(let j=0;j<7;j++){
    const y=1.839-j*.056-(j>1?.175:0);
    const left=.779,width=.112+.035*((j+index*3)%5);
    plate(j===0?q.light:q.alabaster,f,left,y,left+width,y+(j===0?.023:.01),.084);
  }
}

function gateway({g,q,m}:Gallery,f:Face) {
  panel(g,f,[1.461,.775,.123],[-.302,1.594,.044],m.mortar);
  for(let i=0;i<11;i++){
    const y=1.245+i*.068;
    plate(q.stone,f,-1.022,y,.406,y+.006,.109);
    for(let j=0;j<8;j++){
      const x=-.986+.176*j+(i%2)*.088;
      plate(q.stone,f,x,y+.006,x+.007,y+.069,.111);
    }
  }
  const arc=(j:number,r:number,d:number)=>f(-.315+r*Math.cos(j*Math.PI/24),1.486+r*Math.sin(j*Math.PI/24),d);
  for(let j=0;j<24;j++){
    q.brick.triangle(f(-.315,1.486,.129),arc(j,.482,.129),arc(j+1,.482,.129));
    q.brick.quad(arc(j,.372,.188),arc(j,.468,.188),arc(j+1,.468,.188),arc(j+1,.372,.188));
    q.brick.quad(arc(j,.468,.188),arc(j,.468,.122),arc(j+1,.468,.122),arc(j+1,.468,.188));
    q.brick.quad(arc(j,.372,.135),arc(j,.372,.188),arc(j+1,.372,.188),arc(j+1,.372,.135));
    if(j%2===0)q.bark.strut(arc(j,.382,.196),arc(j,.46,.196),.012);
  }
  for(const side of [-1,1]){
    const x=-.315+side*.391;
    panel(g,f,[.189,.255,.079],[x,1.368,.147],m.brick);
    panel(g,f,[.258,.047,.122],[x,1.491,.16],m.brick);
    for(let j=0;j<4;j++){
      const angle=.191+.286*j, r=.221;
      q.bark.strut(f(-.315,1.479,.152),f(-.315+side*r*Math.cos(angle),1.48+r*Math.sin(angle),.148),.036,6);
    }
  }
  panel(g,f,[.673,.236,.077],[-.315,1.365,.134],m.brick);
  panel(g,f,[.541,.149,.056],[-.315,1.36,.175],m.bark);
  for(let i=-1;i<=1;i++)q.brick.strut(f(-.315+i*.122,1.364,.222),f(-.315+i*.078,1.778,.216),.046,6);
}

function coffers({g,m}:Gallery,f:Face) {
  panel(g,f,[1.459,.73,.131],[-.308,1.578,.064],m.alabaster);
  for(const y of [1.223,1.918])panel(g,f,[1.497,.059,.222],[-.307,y,.11],m.white);
  for(let j=-1;j<=1;j++){
    const x=-.302+j*.478;
    for(const dir of [-1,1]){
      panel(g,f,[.061,.576,.088],[x+.194*dir,1.579,.145],m.white);
      panel(g,f,[.387,.063,.087],[x,1.579+dir*.26,.147],m.white);
    }
    panel(g,f,[.283,.393,.018],[x,1.579,.14],m.stone);
    panel(g,f,[.257,.362,.021],[x,1.579,.152],m.alabaster);
  }
}

function palmettes({q,g,m}:Gallery,f:Face,count:number) {
  panel(g,f,[1.453,.781,.089],[-.312,1.59,.041],count===3?m.gold:m.stone);
  for(let j=0;j<count;j++) {
    const x=-.31+(j-(count-1)*.5)*1.4/count;
    const mat=j%2?q.alabaster:count===3?q.yellow:q.white;
    for(let i=-4;i<=4;i++){
      const a=i*.305,r=1-.081*Math.abs(i);
      const p=(theta:number,t:number,d:number)=>f(x+Math.sin(theta)*.866*t/count,1.256+Math.cos(theta)*.663*t,d);
      mat.quad(p(a,.078,.103),p(a+.138,r*.793,.126),p(a,r,.167),p(a-.138,r*.793,.126));
      q.bark.triangle(p(a-.018,.023,.137),p(a+.019,.023,.137),p(a,.781*r,.179));
    }
    q.gold.strut(f(x,1.235,.117),f(x,1.343,.142),.063,8);
  }
}

function balustrade({g,m,q}:Gallery,f:Face) {
  for(let j=0;j<7;j++) {
    const x=-.93+j*.211;
    const form=[[.097,0],[.097,.054],[.052,.058],[.083,.158],[.051,.278],
      [.045,.342],[.062,.391],[.086,.461],[.086,.5]].map(([u,v])=>new THREE.Vector2(u,v));
    g.add(new THREE.LatheGeometry(form,8),m.alabaster,f(x,1.314,.124));
  }
  for(const y of [1.267,1.858]){
    panel(g,f,[1.486,.102,.228],[-.301,y,.111],m.stone);
    q.white.strut(f(-1.06,y+.067,.222),f(.451,y+.067,.222),.03);
  }
}

function moulding({g,m,q}:Gallery,f:Face,index:number) {
  const left=-1.037,right=.415;
  panel(g,f,[right-left,.766,.072],[(left+right)/2,1.589,.021],index===0?m.alabaster:m.stone);
  for(let i=0;i<3;i++){
    const x=-.796+i*.489;
    for(const side of [-1,1]){
      const path=Array.from({length:19},(_,j)=>{
        const r=.103*(1-j/23),a=j*.392;
        return f(x+side*(.101+r*Math.cos(a)),1.671+r*Math.sin(a),.164);
      });
      q.white.chain([f(x,1.284,.099),f(x+side*.112,1.463,.128),...path],.032);
    }
    q.alabaster.strut(f(x,1.295,.168),f(x,1.761,.121),.061,6);
    for(let j=0;j<4;j++){
      const y=1.337+.112*j;
      q.alabaster.quad(f(x-.113,y,.092),f(x,y+.013,.175),f(x+.11,y,.092),f(x,y+.116,.209));
    }
  }
  for(const y of [1.234,1.902])panel(g,f,[1.489,.039,.23],[-.313,y,.081],m.white);
}

function lattice({q,g,m}:Gallery,f:Face) {
  panel(g,f,[1.454,.742,.121],[-.31,1.581,.027],m.bark);
  for(let j=-2;j<=2;j++) {
    const x=-.31+j*.281;
    for(const y of [1.437,1.737]){
      plate(q.ink,f,x-.112,y-.116,x+.112,y+.117,.096);
      for(const side of [-1,1]) {
        q.alabaster.strut(f(x,y-.128,.131),f(x+side*.129,y,.131),.019);
        q.alabaster.strut(f(x,y+.128,.131),f(x+side*.129,y,.131),.019);
        q.brick.strut(f(x+side*.137,y-.147,.142),f(x+side*.137,y+.147,.142),.019);
      }
    }
  }
}

export function galleryReliefs(k:Gallery) {
  const centres=[18.398,20.559,22.714,24.869,27.024,29.179,31.334,33.49];
  for(const [i,s] of centres.entries()){
    const f=exhibit(s,-1,.061);
    captions(k,f,i);
    if(i===4)gateway(k,f);
    else if(i===5)coffers(k,f);
    else if(i===3||i===6)palmettes(k,f,i===3?5:3);
    else if(i===1)lattice(k,f);
    else if(i===2)balustrade(k,f);
    else moulding(k,f,i);
  }
}
