import { localFace, type Plan } from './space-shanghai-block';
import { both, cinemaLanding, cinemaWell, levels, radius, spiral, sweep } from './space-shanghai-super-brand-plan';
import type { Atrium } from './space-shanghai-super-brand-kit';
import type { Vec3 } from './space-state';

// CINEVERSE, East Wing 8F-04. The public stair and the short approach
// above it share a real cut in the existing low roof, behind the high
// east perimeter. No movie images or invented auditoria behind the doors.
const low=levels[7],high=cinemaLanding,top=40.883;
const risers=30,rise=(high-low)/risers,inner=2.076,outer=5.598;
const at=(j:number,r:number,y:number):Vec3=>{
  const [x,z]=sweep(Math.PI*(j/20-.5),r);return [x,y,z];
};

function stair(k:Atrium) {
  const {m}=k;
  const innerHand:Vec3[]=[],outerHand:Vec3[]=[],landingHand:Vec3[]=[];
  for(let i=0;i<=40;i++){
    const y=low+Math.min(i,risers)*rise;
    innerHand.push(at(i,inner,y+1.092));
    if(i<=risers){
      outerHand.push(at(i,outer-.062,y+1.083));
      landingHand.push(at(i,radius+.057,high+1.111));
    }
    if(i===40)break;
    const step=i<risers,h=step?rise:0,r=step?outer:radius;
    const t=y+h;
    // Positive winding upwards on all walking surfaces, with the lip of
    // the last tread turning seamlessly into the level quarter landing.
    m.stone.quad(at(i,inner,t),at(i+1,inner,t),at(i+1,r,t),at(i,r,t));
    m.soffit.quad(at(i,r,y-.239),at(i+1,r,t-.239),at(i+1,inner,t-.239),at(i,inner,y-.239));
    m.taupe.quad(at(i,inner,y-.239),at(i+1,inner,t-.239),at(i+1,inner,t+1.074),at(i,inner,y+1.074));
    m.warm.quad(at(i,inner-.011,y+.882),at(i+1,inner-.011,t+.882),at(i+1,inner-.011,t+.939),at(i,inner-.011,y+.939));
    if(!step)continue;
    m.paint.quad(at(i,inner,y),at(i,inner,t),at(i,outer,t),at(i,outer,y));
    m.gold.strut(at(i,inner,t+.007),at(i,outer,t+.007),.043,4,.018);
    m.taupe.quad(at(i,r,y-.239),at(i+1,r,t-.239),at(i+1,r,t+.274),at(i,r,y+.274));
    m.glass.quad(at(i,r-.062,y+.203),at(i+1,r-.062,t+.203),at(i+1,r-.062,t+1.079),at(i,r-.062,y+1.079));
    if(i%2===0)m.metal.strut(at(i,r-.062,y+.162),at(i,r-.062,y+1.08),.047);
    m.glass.quad(at(i,radius+.057,high),at(i+1,radius+.057,high),
      at(i+1,radius+.057,high+1.089),at(i,radius+.057,high+1.089));
    if(i%2===0)m.metal.strut(at(i,radius+.057,high),at(i,radius+.057,high+1.094),.055);
  }
  m.gold.chain(innerHand,.132);
  m.metal.chain(outerHand,.093);
  m.gold.chain(landingHand,.102);
  // Close the free edge above the start of the flight, leaving the
  // outer radius of the upper landing clear for the corridor.
  m.taupe.quad(at(40,inner,high-.239),at(40,radius,high-.239),at(40,radius,high+1.083),at(40,inner,high+1.083));
  m.gold.strut(at(40,inner,high+1.092),at(40,radius,high+1.092),.129);
}

function cactus(k:Atrium,x:number,z:number,y:number,h:number,turn:number) {
  const {m,drum}=k;
  const f=localFace(x,z,turn);
  const p=(a:number,b:number)=>f(a*h,y+.415+b*h);
  drum(m.paint,x,z,y+.016,.406,.31,.424,12,true);
  drum(m.timber,x,z,y+.403,.047,.395,.417,12);
  const stalk=(h0:number,h1:number,u:number,w:number)=>{
    const [a,b,c]=p(u,h0);
    drum(m.sage,a,c,b,(h1-h0)*h,w*h,w*h,9,true);
    drum(m.leaf,a,c,y+.415+h1*h,.083*h,w*h,w*.293*h,9);
  };
  stalk(0,.92,0,.092);
  for(const s of both){
    const l=s<0?.264:.51;
    const c=s*.232;
    m.sage.chain([p(0,l),p(s*.132,l),p(s*.207,l+.037),p(c,l+.116)],h*.126,7);
    stalk(l+.097,l+.327,c,.064);
  }
}

function portico(k:Atrium){
  const {m,drum}=k;
  // Eight shallow plaster arches picked out by inset cove lighting.
  const p=(j:number,r:number,y:number):Vec3=>{
    const [x,z]=sweep(Math.PI*(j/4-145/180),r);return [x,y,z];
  };
  for(let j=0;j<8;j++){
    const [x,,z]=p(j,6.84,low);
    drum(m.taupe,x,z,low+.015,3.986,.428,.372,14,true);
    drum(m.stone,x,z,low+.008,.178,.485,.465,14,true);
    drum(m.warm,x,z,low+2.061,.07,.416,.413,14,true);
    const arch=(i:number,r:number,h=0)=>{
      const a=i*Math.PI/12;
      return p(j+.5-.449*Math.cos(a),r,low+2.11+1.481*Math.sin(a)+h);
    };
    for(let i=0;i<12;i++){
      const a=arch(i,6.662),b=arch(i+1,6.662),c=arch(i+1,7.018),d=arch(i,7.018);
      const head=([x,,z]:Vec3):Vec3=>[x,36.526,z];
      m.taupe.quad(a,b,head(b),head(a));m.taupe.quad(d,head(d),head(c),c);
      m.paint.quad(a,d,c,b);
      m.warm.quad(arch(i,6.811,-.019),arch(i+1,6.811,-.019),arch(i+1,6.877,-.019),arch(i,6.877,-.019));
    }
  }
}

function constellation(k:Atrium) {
  const {m,drum,circle}=k,[x,z]=spiral;
  drum(m.metal,x,z,top-.314,.309,5.534,5.517,40,true);
  drum(m.denim,x,z,top-.329,.083,5.461,5.461,40);
  circle(m.blue,x,z,top-.345,5.612,.142);
  circle(m.lamp,x,z,top-.348,5.139,.056);
  // A static starlit frame in the circular screen, with different
  // luminances and angular sizes. No live or downloaded image.
  for(let j=0;j<93;j++){
    const a=j*2.399963,r=4.955*Math.sqrt((j+.3)/93);
    const [u,v]=sweep(a,r);
    const s=j%11===0?.163:.024+(j*13%19)*.0031;
    const dot=j%3?m.lamp:m.sky;
    const t=top-.371;
    dot.quad([u-s,t,v],[u,t,v-s],[u+s,t,v],[u,t,v+s]);
    if(j%11===0)dot.quad([u-s*.062,t-.008,v],[u,t-.008,v-2*s],[u+s*.062,t-.008,v],[u,t-.008,v+2*s]);
  }
}

function foyer(k:Atrium) {
  const {m,drum,box,label,rect}=k;
  const sign=localFace(-.38,24.692,Math.PI);
  rect(m.taupe,sign,[0,low+3.531,0],[12.75,.978,.638]);
  rect(m.tread,sign,[0,low+3.514,.335],[11.942,.938,.047]);
  label(m.lamp,sign,'SHOW TIME',[0,low+3.527,.367],7.474,.623,.112);
  for(const s of both){
    const x=-.38+s*6.06;
    drum(m.taupe,x,24.692,low+.007,3.064,.339,.338,16,true);
    drum(m.warm,x,24.692,low+2.965,.061,.362,.362,16,true);
    for(let i=0;i<4;i++)rect(m.warm,sign,[s*(4.391+.324*i),low+3.52,.376],[.104,.122,.033]);
  }
  const circleX=-8.366,circleZ=33.412;
  drum(m.taupe,circleX,circleZ,low+.007,.387,2.283,2.191,24);
  drum(m.timber,circleX,circleZ,low+.392,.122,2.242,2.208,24);
  drum(m.paint,circleX,circleZ,low+.519,.404,1.481,1.572,24);
  drum(m.charcoal,circleX,circleZ,low+.925,.04,1.461,1.461,24);
  cactus(k,circleX-.484,circleZ,low+.951,1.673,.191);
  cactus(k,circleX+.592,circleZ+.41,low+.951,.944,-.43);
  cactus(k,11.531,27.632,low,1.958,-.57);
  cactus(k,10.396,27.489,low,1.027,.213);
  // Channel letters at the upper public gallery also identify the cinema
  // from the court. Fit within the guard and the existing 8F plate.
  const face=localFace(.9,14.101,Math.PI);
  rect(m.denim,face,[0,low-.684,.088],[7.497,1.178,.164]);
  label(m.blue,face,'IMAX',[0,low-.671,.187],4.816,.834,.063);
  for(const s of both)box(m.tread,[.9+s*2.89,low-.243,14.661],[.119,.216,1.165]);
}

function approach(k:Atrium) {
  const {m,box,label,pane,rect}=k;
  const x=-12.383,r=13.86,z=25.2,b=41.8;
  const upper:Plan=[[x,z],[r,z],[r,b],[x,b]];
  k.slab(m.stone,upper,high,.061,[cinemaWell()]);
  const center=(r+x)/2,depth=(b+z)/2,h=top-high;
  box(m.soffit,[center,top+.094,depth],[r-x,.188,b-z]);
  for(const u of [x,r])box(m.taupe,[u,(top+high)/2,depth],[.179,h,b-z]);
  for(const v of [z,b])box(m.taupe,[center,(top+high)/2,v],[r-x,h,.188]);
  const sign=localFace(-7.311,z+.12,0);
  rect(m.charcoal,sign,[0,high+1.716,.061],[7.54,2.601,.112]);
  label(m.blue,sign,'IMAX',[0,high+1.729,.142],5.362,1.165,.123);
  for(const s of both){
    const d=s*.84;
    const f=localFace(x+.114,31.411,-Math.PI/2);
    rect(m.tread,f,[d,high+1.308,.026],[1.656,2.612,.109]);
    pane(m.metal,f,d-.773,d+.773,high+.072,high+.296,.099);
    rect(m.metal,f,[d-s*.566,high+1.229,.144],[.083,.716,.086]);
    rect(m.lamp,f,[d,high+2.715,.088],[1.636,.066,.133]);
  }
  cactus(k,-10.14,26.573,high,1.728,-.24);
  cactus(k,-8.766,26.592,high,.893,.627);
  cactus(k,-10.881,35.128,high,1.83,.254);
  cactus(k,-5.934,34.911,high,1.134,-.412);
  for(let j=0;j<4;j++){
    const u=-10.938+j*2.141;
    box(m.stone,[u,top-.11,29.721],[.267,.218,8.875]);
    box(m.lamp,[u,top-.232,29.721],[.118,.035,8.647]);
  }
}

export function cinema(k:Atrium){
  foyer(k);
  portico(k);
  stair(k);
  approach(k);
  constellation(k);
}
