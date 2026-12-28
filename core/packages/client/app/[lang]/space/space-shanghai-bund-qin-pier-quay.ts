import { localFace } from './space-shanghai-block';
import { lift, spanDeck } from './space-shanghai-walkway';
import { float, quay, type Pier } from './space-shanghai-bund-qin-pier-kit';
import type { Vec3 } from './space-state';

// The 185 m facility lies on the north edge of relation/16334990. Use
// the measured direction from (1259.8,247.7) to (1446.3,253.3). Distances
// here are signed offsets up the bank from the mooring face.
export const rim = (x:number,y:number,d=0):Vec3=>[x,y,76.804+.00414*x-d];
const west=-162.30, east=22.70, high=13.11, low=8.36, land=29.16;
const ramps=[-156.13,-110.57,-96.23,-46.18,-35.57,16.936];
const hw=2.34;

function lamp({m,rod,post}:Pier, x:number) {
  // The three swan necks are set 120 degrees apart.
  const z=rim(x,0,15.311)[2];
  post(m.black,x,z,quay,quay+.532,.189,.112);
  post(m.frame,x,z,quay+.503,quay+5.334,.098,.047);
  post(m.black,x,z,quay+5.304,quay+5.617,.094,.021);
  for (let i=0;i<3;i++) {
    const f=localFace(x,z,i*2*Math.PI/3+.46);
    const pt=(j:number) => f(.568-.568*Math.cos(Math.PI*j/6),quay+4.817+.648*Math.sin(Math.PI*j/6),0);
    for (let j=0;j<6;j++) rod(m.black,pt(j),pt(j+1),.044);
    const [a,y,b]=pt(6);
    post(m.black,a,b,y-.226,y+.021,.258,.044,7);
    post(m.warm,a,b,y-.357,y-.214,.087,.186,7);
    post(m.frame,a,b,y-.413,y-.352,.035,.091,7);
  }
}

function railBed(k:Pier, x0:number, x1:number) {
  const {m,rod,parts} = k;
  const r=(x:number,h:number,d=0)=>rim(x,quay+h,high+.357-d);
  for (let j=1;j<=3;j++) rod(m.frame,r(x0,.269*j,.20*j/3),r(x1,.269*j,.20*j/3),.036);
  rod(m.black,r(x0,1.125,.299),r(x1,1.125,.299),.096);
  const n=Math.ceil((x1-x0)/1.723);
  for (let j=0;j<=n;j++) {
    const x=x0+(x1-x0)*j/n;
    rod(m.black,r(x,0),r(x,1.135,.3),.124,.158);
    if (!j) continue;
    const a=x-(x1-x0)/n+.083, b=x-.087;
    const trough = (d:number,base:number,h:number) => {
      parts(m.frame).quad(r(a,base,d),r(b,base,d),r(b,h,d),r(a,h,d));
    };
    parts(m.frame).quad(r(a,.806,.344),r(a,1.067,.344),r(b,1.067,.344),r(b,.806,.344));
    trough(.617,.812,1.082);
    parts(m.green).quad(r(a,1.096,.339),r(a,1.142,.633),r(b,1.121,.633),r(b,1.088,.339));
    const crest=(i:number,x:number)=>r(x,1.171+.127*(i%2)+.031*Math.sin(j*12+i),.494+.063*Math.cos(j+i));
    for (let i=0;i<4;i++) {
      const p=a+(b-a)*i/4, q=a+(b-a)*(i+1)/4;
      const h=crest(i,p), t=crest(i+1,q);
      parts(m.bloom).quad(r(p,1.076,.307),h,t,r(q,1.073,.328));
      parts(m.bloom).quad(r(p,1.077,.641),r(q,1.085,.648),t,h);
    }
  }
}

function gangway(k:Pier, x:number) {
  const {g,m,rod,rail} = k;
  const u=x-hw+.06, v=x+hw-.06;
  // Lower end sits on the timber float. A pair of hinge plates closes
  // each joint without introducing a second coplanar floor.
  const railEnd = (p:number) => [rim(p,quay,high),rim(p,float,low)] as const;
  spanDeck(g,m.roof,[...railEnd(v)],[...railEnd(u)],.186);
  for (const p of [u,v]) {
    const [a,b]=railEnd(p);
    rod(m.frame,lift(a,-.217),lift(b,-.217),.211,.237);
    rail(a,b,m.silver,1.083,1.648);
    rod(m.opal,lift(a,.954),lift(b,.954),.028);
  }
  for (const t of [0,.25,.5,.75,1]) {
    const y=quay+(float-quay)*t+.006, d=high+(low-high)*t;
    rod(t===0||t===1?m.amber:m.silver,rim(u,y,d),rim(v,y,d),.115,.018);
  }
}

function landing(k:Pier, a:number,b:number,index:number) {
  const {g,m,post,rod,rail,print,box} = k;
  const middle=(a+b)/2;
  // The shoreline in the city map already reaches the outer edge of the
  // landing stage. Keep the inspection recess inside that surveyed limit.
  spanDeck(g,m.oak,[rim(b,float,low),rim(b,float,.068)],[rim(a,float,low),rim(a,float,.068)],.19);
  spanDeck(g,m.frame,[rim(b-.148,float-.184,low-.11),rim(b-.148,float-.184,.179)],
    [rim(a+.148,float-.184,low-.11),rim(a+.148,float-.184,.179)],1.247);
  rod(m.black,rim(a,.358),rim(b,.358),.335,.427);
  rod(m.amber,rim(a,.764,.023),rim(b,.764,.023),.137,.098);
  const door=index===1?[middle+3.951,middle+6.748]:[middle-1.205,middle+1.205];
  for (const [u,v] of [[a+.222,door[0]],[door[1],b-.222]]) rail(rim(u,float,.222),rim(v,float,.222),m.silver,1.07,2.152);
  if (index!==1) rail(rim(door[0]+.027,float,.237),rim(door[1]-.027,float,.237),m.frame,1.067,2.7,false,false);
  for (const x of [a+.217,b-.217]) rail(rim(x,float,.267),rim(x,float,low-.126),m.silver,1.052,2.1);
  for (const [u,v] of [[a+.236,ramps[2*index]-hw],[ramps[2*index]+hw,ramps[2*index+1]-hw],[ramps[2*index+1]+hw,b-.236]]) {
    rail(rim(u,float,low-.111),rim(v,float,low-.111),m.silver,1.041,2.14);
  }
  for (let j=0;j<=11;j++) {
    const x=a+1.779+(b-a-3.558)*j/11;
    const z=rim(x,.521,-.179)[2];
    box(m.black,x,.348,z,.613,.927,.285);
    if (j%3!==0) continue;
    const u=rim(x,float,1.281)[2];
    post(m.black,x,u,float,float+.092,.297);
    post(m.frame,x,u,float+.087,float+.422,.134);
    post(m.black,x,u,float+.408,float+.495,.231);
  }
  for (const x of [a+2.36,b-2.36]) {
    const z=rim(x,0,low+.335)[2];
    post(m.frame,x,z,-.1,3.721,.264);
    post(m.paper,x,z,3.599,3.983,.276,.16);
    box(m.silver,x,1.164,z+.185,.812,.412,1.257);
    box(m.amber,x,1.572,z-.009,.561,.135,.552);
  }
  const z=rim(middle,0,low-.159)[2];
  box(m.blue,middle,float+.697,z,1.618,.561,.082);
  print(localFace(middle,z+.049,0),m.paper,'0'+(index+1),[0,float+.711,.005],.482,.326);
  k.ringBuoy(middle-1.239,float+.682,z+.137);
}

export function pierQuay(k:Pier) {
  const {g,m,rod,rail} = k;
  const sw=rim(west,quay,high), se=rim(east,quay,high);
  const nw=rim(west,quay,land), ne=rim(east,quay,land);
  spanDeck(g,m.stone,[ne,se],[nw,sw],.484);
  spanDeck(g,m.spandrel,[lift(ne,-.475),lift(se,-.475)],[lift(nw,-.475),lift(sw,-.475)],1.646);
  rod(m.black,rim(west,.1,high-.021),rim(east,.1,high-.021),.117,.328);
  // The gap between the granite and the landing stages is above dry
  // city ground here, so hide the exposed edge with a recessed dark liner.
  spanDeck(g,m.black,[rim(east,.047,high),rim(east,.047,low)],[rim(west,.047,high),rim(west,.047,low)],.12);
  for (const [a,b] of [[west,2.831],[7.043,east]]) {
    rail(rim(a,quay,land-.105),rim(b,quay,land-.105),m.frame,1.125,2.427);
  }
  for (const x of [west+.107,east-.107]) rail(rim(x,quay,land-.129),rim(x,quay,high+.391),m.frame);
  let a=west+.108;
  for (const x of ramps) {
    railBed(k,a,x-hw);
    gangway(k,x);
    a=x+hw;
  }
  railBed(k,a,east-.11);
  for (const x of [-160.751,-144.17,-125.992,-103.13,-85.91,-66.842,-51.634,-28.934,-9.858,8.342]) lamp(k,x);
  landing(k,west,-102.47,0);
  landing(k,-102.17,-40.21,1);
  landing(k,-39.91,east,2);
}
