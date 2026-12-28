import { localFace } from './space-shanghai-block';
import { office, pi, shaft, signs, type Ocean } from './space-shanghai-bund-ocean-kit';
import type { Vec3 } from './space-state';

// Three opposing pairs of doors serve the lobby, upper gallery and office.
// The central passage stays level, with a continuous view to the river.
export function lifts(k:Ocean,y:number,h:number) {
  const {m,box,part,sheet} = k;
  for (const s of signs) {
    const f=localFace(s*1.944,1.43,s*pi/2);
    box(m.stone,s*3.695,y+h*.5,1.43,3.502,h,8.62);
    for (const t of signs) {
      part(m.brass,f,t*4.235,y+h*.49,.061,.092,h*.967,.16);
      box(m.walnut,s*3.68,y+h*.495,1.43+t*4.337,3.446,h*.985,.083);
      for (let j=0;j<8;j++) {
        box(m.brass,s*(2.16+j*.447),y+h*.53,1.43+t*4.392,.028,h*.823,.039);
      }
      box(m.brass,s*3.68,y+.089,1.43+t*4.39,3.526,.164,.042);
    }
    part(m.plinth,f,0,y+.059,.069,8.52,.118,.159);
    for (const u of [-2.687,0,2.687]) {
      part(m.dark,f,u,y+1.121,.073,1.69,2.242,.159);
      for (const side of signs) {
        part(m.brass,f,u+side*.857,y+1.115,.098,.092,2.23,.211);
        part(m.silver,f,u+side*.386,y+1.064,.166,.755,2.119,.034);
        part(m.sash,f,u+side*.428,y+.149,.184,.675,.049,.01);
      }
      part(m.brass,f,u,y+2.218,.097,1.826,.095,.209);
      part(m.dark,f,u,y+2.358,.036,.419,.124,.093);
      m.lamp.triangle(f(u-.073,y+2.326,.087),f(u+.073,y+2.326,.087),f(u,y+2.397,.087));
      part(m.sash,f,u+1.047,y+1.113,.048,.137,.337,.118);
      sheet(m.lamp,f,.071,y+1.13,y+1.192,.114,u+1.047);
      sheet(m.opal,f,.071,y+1.028,y+1.089,.114,u+1.047);
    }
    box(m.brass,s*1.683,y+h-.106,1.43,.277,.215,8.233);
    box(m.lamp,s*1.639,y+h-.227,1.43,.118,.035,8.062);
  }
  for (let i=-3;i<=3;i++) {
    box(m.walnut,0,y+h-.093,1.43+i*1.2,3.26,.199,.108);
  }
}

export function lounge(k:Ocean,x:number,y:number,z:number,yaw:number,wide=false) {
  const {part,m} = k;
  const f=localFace(x,z,yaw);
  const width=wide?2.25:1.067;
  const upholstery=wide?m.leather:m.saddle;
  part(m.dark,f,0,y+.161,-.044,width-.111,.189,.857);
  part(upholstery,f,0,y+.336,-.05,width,.209,.956);
  part(upholstery,f,0,y+.682,-.441,width,.55,.184);
  for (const s of signs) {
    const side=s*(width/2-.075);
    part(upholstery,f,side,y+.535,.013,.149,.322,.884);
    part(m.walnut,f,side,y+.711,.023,.148,.033,.85);
    for (const t of signs) part(m.brass,f,side*.855,y+.092,t*.32,.056,.183,.064);
  }
  const n=wide?2:1;
  for(let i=0;i<n;i++) {
    const u=(width-.34)*((i+.5)/n-.5),w=(width-.353)/n;
    part(upholstery,f,u,y+.45,.04,w,.113,.739);
    part(upholstery,f,u,y+.704,-.277,w,.456,.149);
  }
}

export function table(k:Ocean,x:number,y:number,z:number) {
  const {m,cylinder,box} = k;
  cylinder(m.brass,x,y+.045,z,.289,.088,.336);
  cylinder(m.sash,x,y+.243,z,.073,.338,.098);
  cylinder(m.walnut,x,y+.427,z,.615,.094,.599,20);
  cylinder(m.brass,x,y+.444,z,.619,.014,.619,20);
  box(m.leather,x-.129,y+.493,z,.239,.039,.325,.137);
  box(m.porcelain,x-.112,y+.521,z-.036,.213,.017,.267,-.285);
  cylinder(m.porcelain,x+.267,y+.535,z-.035,.061,.125,.053);
  cylinder(m.dark,x+.267,y+.602,z-.035,.054,.01,.053);
}

// Shallow brass and stone relief mounted against the *inside* face of
// the fluted southwest shaft. The curved glass has no backing for artwork.
function relief(k:Ocean,y:number) {
  const {m,part} = k;
  const wall=(u:number,v:number,d=0)=>shaft(-u,y+v,-.037-d);
  const height=y===office?1.518:1.919;
  const at=(u:number,v:number,d=.104)=>wall(u,v+height,d);
  part(m.walnut,at,0,0,.048,4.706,1.495,.095);
  part(m.brass,at,0,0,.094,4.508,1.372,.016);
  part(m.fins,at,0,0,.104,4.46,1.331,.009);
  const sun=(i:number)=>at(1.115+.271*Math.cos(i*pi/10),.223+.271*Math.sin(i*pi/10),.118);
  for(let i=0;i<20;i++) m.brass.triangle(at(1.115,.223,.118),sun(i),sun(i+1));
  for(const [x,r] of [[-.693,.998],[.078,.667]]) {
    const p=(u:number,v:number)=>at(x+r*u,-.214+v*r,.133);
    m.stone.triangle(p(-.302,.086),p(-.052,.072),p(-.052,.744));
    m.porcelain.triangle(p(-.013,.078),p(.393,.1),p(-.008,.671));
    m.brass.quad(p(-.26,-.043),p(.329,-.043),p(.466,.049),p(-.361,.038));
  }
  for(let j=0;j<3;j++) {
    const path=Array.from({length:24},(_,i)=>at((i-11.5)*.181,-.501+.079*j+.034*Math.sin(.67*i+j*.63),.122));
    for(let i=1;i<path.length;i++) {
      const a=path[i-1],b=path[i];
      (j===1?m.brass:m.stone).quad(a,b,[b[0],b[1]+.027,b[2]],[a[0],a[1]+.027,a[2]]);
    }
  }
  part(m.brass,at,0,.832,.139,3.796,.042,.282);
  part(m.lamp,at,0,.794,.247,3.749,.036,.047);
}

export function cornerGroup(k:Ocean,x:number,y:number,z:number,sign:number) {
  if (sign<0) relief(k,y);
  if (y!==office) {
    k.box(k.m.carpet,x,y+.005,z,4.731,.01,3.982);
    for(const s of signs) {
      k.box(k.m.brass,x+s*2.224,y+.011,z,.028,.003,3.766);
      k.box(k.m.brass,x,y+.012,z+s*1.874,4.428,.003,.026);
    }
  }
  lounge(k,x+sign*1.789,y,z,sign*pi/2,true);
  for (const side of signs) lounge(k,x-sign*1.12,y,z+side*1.107,-sign*(pi/2+side*.49));
  table(k,x,y,z);
  k.plant(x+sign*1.864,y,z+1.754,1.168);
}

export function downlights(k:Ocean,x:number,y:number,z:number,n:number,d:number) {
  for (let j=0;j<n;j++) {
    const centre=x+(j-(n-1)/2)*d;
    const rim=(i:number,r:number,dy:number):Vec3=>[centre+r*Math.cos(i*pi/4),y-dy,z+r*Math.sin(i*pi/4)];
    for (let i=0;i<8;i++) {
      const a=rim(i,.122,.084),b=rim(i+1,.122,.084);
      k.m.sash.quad(a,rim(i,.159,0),rim(i+1,.159,0),b);
      k.m.lamp.triangle([centre,y-.089,z],a,b);
    }
  }
}
