import * as THREE from 'three';
import { localFace } from './space-shanghai-block';
import { bakeryBay, both, deck, levels } from './space-shanghai-super-brand-plan';
import type { Atrium } from './space-shanghai-super-brand-kit';
import type { Vec3 } from './space-state';

const {side,front,back,end}=bakeryBay;
const y=levels[2],top=levels[3]-deck;
const axis=63.24,entry=localFace(side,axis,Math.PI/2);
const mid=(side+end)/2;
const cakeX=5.398,cakeZ=62.385;

// SLT's mirrored portal, observation ports and the streaks of light that
// run through the tunnel. Its clear centreline leads to the meteor bar.
function hatch(k:Atrium) {
  const {m,rect,pane,label}=k;
  for(const [a,b] of [[front-axis,-4.24],[4.24,back-axis]]){
    rect(m.metal,entry,[(a+b)/2,(y+top)/2,0],[b-a,top-y,.149]);
    const u=(a+b)/2;
    const ring=(j:number,r:number,d:number):Vec3=>{
      const t=j*Math.PI/12;
      return entry(u+Math.cos(t)*r,y+1.783+Math.sin(t)*r,d);
    };
    for(let j=0;j<24;j++){
      m.charcoal.quad(ring(j,1.349,.083),ring(j+1,1.349,.083),ring(j+1,1.133,.154),ring(j,1.133,.154));
      m.lamp.quad(ring(j,1.068,.171),ring(j,1.111,.171),ring(j+1,1.111,.171),ring(j+1,1.068,.171));
      m.sky.triangle(entry(u,y+1.783,.117),ring(j,1.068,.164),ring(j+1,1.068,.164));
    }
    for(const x of [a+.15,b-.15])pane(m.lamp,entry,x-.037,x+.037,y+.156,top-.158,.085);
  }
  rect(m.tread,entry,[0,y+3.769,.026],[8.48,1.039,.192]);
  label(m.lamp,entry,'HOLILAND TRAVEL',[0,y+3.722,.135],6.623,.49,.096);
  const profile=[[-4.24,0],...Array.from({length:13},(_,j)=>{
    const t=j*Math.PI/12;return [-4.24*Math.cos(t),1.617+1.63*Math.sin(t)];
  }),[4.24,0]];
  const p=(i:number,d:number,inset=0)=>entry(profile[i][0]*(1-inset),y+profile[i][1]*(1-inset),d);
  for(let j=1;j<profile.length;j++){
    m.metal.quad(p(j-1,.03),p(j,.03),p(j,-5.9),p(j-1,-5.9));
    if(j>1&&j<profile.length-1){
      m.metal.quad(p(j-1,.086),p(j,.086),entry(profile[j][0],y+3.256,.086),entry(profile[j-1][0],y+3.256,.086));
    }
    for(let i=0;i<6;i++){
      const d=-.08-1.12*i;
      m.lamp.quad(p(j-1,d,.004),p(j,d,.004),p(j,d-.085,.004),p(j-1,d-.085,.004));
    }
    if(j>1 && j%2===0)m.sky.strut(p(j-1,.01,.007),p(j-1,-5.91,.007),.045);
  }
  for(const s of both){
    const u=3.76*s;
    rect(m.tread,entry,[u,y+.364,-3.43],[.85,.719,4.374]);
    rect(m.metal,entry,[u,y+.784,-3.43],[.968,.146,4.499]);
    rect(m.lamp,entry,[u-s*.486,y+.744,-3.43],[.038,.048,4.46]);
    rect(m.tread,entry,[u,y+1.146,-3.774],[.573,.405,.142]);
    rect(m.sky,entry,[u,y+1.149,-3.687],[.521,.345,.026]);
    m.metal.strut(entry(u,y+.79,-3.78),entry(u,y+1.07,-3.78),.065);
    rect(m.metal,entry,[u,y+.028,-.5],[.081,.011,1.002]);
  }
}

function meteor(k:Atrium,x:number,h:number,z:number,size:number,spin:number){
  const rock=new THREE.IcosahedronGeometry(size,0).scale(1.17,.842,.933);
  rock.rotateZ(spin).rotateY(.2+spin);
  k.g.add(rock,k.m.charcoal.material,[x,h,z]);
}

function island(k:Atrium) {
  const {m,circle,drum,box}=k,x=cakeX,z=cakeZ;
  // Meteorite display plinth, orbiting LED fascia and suspended engine.
  for(const r of [2.686,3.544,4.24])circle(m.tread,x,z,y+.009,r,.032);
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    const p=(r:number):Vec3=>[x+Math.cos(a)*r,y+.013,z+Math.sin(a)*r];
    m.metal.strut(p(2.811),p(3.426),.033,4,.009);
  }
  drum(m.charcoal,x,z,y+.006,.846,1.243,.907,32,true);
  drum(m.lamp,x,z,y+.202,.031,1.261,1.256,32,true);
  drum(m.metal,x,z,y+.693,.252,1.561,2.139,32);
  drum(m.tread,x,z,y+.946,.047,2.158,2.165,32);
  drum(m.metal,x,z,y+.99,.302,.971,.787,20,true);
  meteor(k,x,y+1.443,z,.721,.77);
  for(let j=0;j<9;j++){
    const a=j*Math.PI*2/9;
    const u=x+1.567*Math.cos(a),v=z+1.567*Math.sin(a);
    const icing=[m.paint,m.plum,m.warm][j%3];
    drum(m.metal,u,v,y+.995,.018,.302,.287,10);
    drum(j%2?m.timber:m.taupe,u,v,y+1.016,.129,.218,.213,10);
    drum(icing,u,v,y+1.139,.037,.225,.209,10);
    if(j%2)meteor(k,u+.046,y+1.207,v-.004,.062,j*.83);
    else box(m.red,[u+.024,y+1.203,v],[.097,.062,.068]);
  }
  drum(m.metal,x,z,top-.697,.599,3.228,3.079,32,true);
  drum(m.screen,x,z,top-.649,.502,3.243,3.133,32,true);
  circle(m.lamp,x,z,top-.701,3.235,.242);
  circle(m.metal,x,z,top-.657,3.01,.814);
  circle(m.sky,x,z,top-.692,2.211,.119);
  drum(m.tread,x,z,top-.653,.517,1.003,.65,22,true);
  drum(m.metal,x,z,top-.872,.236,.743,1.066,22,true);
  drum(m.lamp,x,z,top-.948,.116,.503,.773,22);
  for(let j=0;j<4;j++){
    const a=.397+j*1.641,u=x+1.627*Math.cos(a),v=z+1.627*Math.sin(a);
    const h=top-1.1-.13*(j%3);
    meteor(k,u,h,v,.367+j*.029,j);
    m.metal.strut([u,h,v],[u,top,v],.019);
  }
}

function cabin(k:Atrium) {
  const {m,drum,box}=k;
  // Low backed booths leave the actual window clear between the bronze
  // bands. The 3F mullions are retained by the old outside shell.
  for(const x of [-2.651,5.82,9.861]){
    const z=72.068;
    for(const s of both){
      const u=x+1.173*s;
      box(m.metal,[u,y+.26,z],[.614,.378,2.682]);
      box(m.denim,[u-s*.063,y+.477,z],[.707,.158,2.759]);
      box(m.sky,[u+s*.267,y+.852,z],[.155,.978,2.647]);
      box(m.metal,[u+s*.267,y+1.338,z],[.161,.055,2.694]);
    }
    drum(m.tread,x,z,y+.012,.109,.392,.324,12);
    drum(m.metal,x,z,y+.107,.676,.088,.088,10,true);
    drum(m.paint,x,z,y+.767,.079,.624,.629,20);
    for(const s of both)drum(m.taupe,x+s*.278,z+s*.077,y+.848,.135,.054,.075,8);
  }
  for(let i=0;i<8;i++){
    const x=side+.998+i*2.243;
    box(m.metal,[x,top-.232,71.495],[.192,.455,6.347]);
    box(m.lamp,[x,top-.486,71.495],[.084,.052,6.169]);
  }
  for(let j=0;j<4;j++)box(m.metal,[mid,top-.102,68.487+j*2.033],[17.983,.21,.157]);
  // A refrigerated conveyor with a shallow glass canopy and steel rails.
  const z=54.297;
  box(m.tread,[mid,y+.419,z],[13.05,.836,1.36]);
  box(m.metal,[mid,y+.885,z],[13.38,.113,1.529]);
  box(m.glass,[mid,y+1.205,z+.735],[13.32,.545,.071]);
  box(m.glass,[mid,y+1.497,z],[13.33,.055,1.517]);
  for(const s of both)box(m.lamp,[mid,y+1.465,z+s*.713],[13.36,.037,.034]);
  for(let j=-7;j<=7;j++){
    const x=mid+.88*j;
    box(m.charcoal,[x,y+.953,z],[.697,.033,.986]);
    for(const s of both)box(j%3===0?m.timber:m.taupe,[x,y+1.058,z+s*.232],[.443,.161,.368]);
    if((j+7)%2===0)box(m.metal,[x,y+1.213,z+.726],[.027,.55,.088]);
  }
}

export function travelBakery(k:Atrium) {
  const {box,m}=k;
  const h=top-y;
  box(m.soffit,[mid,top+.082,(front+back)/2],[end-side,.164,back-front]);
  box(m.tread,[end-.078,y+h/2,(front+back)/2],[.156,h,back-front]);
  box(m.metal,[mid,y+h/2,front+.061],[end-side,h,.122]);
  box(m.metal,[mid,y+.108,back-.007],[end-side,.216,.265]);
  box(m.metal,[mid,top-.885,back-.005],[end-side,1.768,.212]);
  box(m.warm,[mid,12.479,back-.126],[end-side-.052,.056,.085]);
  for(const [t,w] of [[side+.161,.31],[end-.064,.133]]){
    box(m.metal,[t,y+1.356,back-.038],[w,2.491,.268]);
  }
  hatch(k);
  island(k);
  cabin(k);
}
