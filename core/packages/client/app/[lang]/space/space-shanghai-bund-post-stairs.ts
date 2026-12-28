import * as THREE from 'three';
import { planPoint, ribbon, type Face, type Plan } from './space-shanghai-block';
import { signs, threshold, trading, turn, type PostOffice } from './space-shanghai-bund-post-kit';

const axis=-6.55,start=.643,end=Math.PI-.489,steps=30;
const inner=3.326,outer=5.681;
const angle=(i: number)=>start+(end-start)*i/steps;
const yAt=(i: number)=>threshold+i*(trading-threshold)/steps;
const run=(s: number,t: number,r: number): [number,number] =>
  [s*r*Math.sin(t),axis+r*Math.cos(t)];

// Use exactly the same two curves for the slab opening, handrails and treads.
// The landing edge follows the final pair of radial risers.
export function stairwell(door: Face): Plan {
  const path: Plan=[[-4.276,-.652],[4.276,-.652]];
  const curve=(s: number)=>Array.from({length:steps+1},(_,i)=>run(s,angle(i),outer));
  path.push(...curve(1),run(1,end,inner),run(-1,end,inner),...curve(-1).reverse());
  return path.map(([u,d])=>planPoint(door,u,d));
}

function plaster(k: PostOffice) {
  const {g,m,door:f,box}=k;
  const ellipse=(t: number,y: number,a: number,b: number) => f(a*Math.cos(t),y,axis+b*Math.sin(t));
  const moulding=(a: number,b: number,y: number,w: number,h: number,mat: THREE.Material)=>{
    const angles=Array.from({length:37},(_,i)=>Math.PI*i/18);
    const ring=(r: number,z: number)=>angles.map(t=>ellipse(t,z,a+r,b+r));
    ribbon(g,ring(0,y),ring(w,y),mat);
    ribbon(g,ring(0,y+h),ring(0,y),mat);
    ribbon(g,ring(w,y),ring(w,y+h),mat);
  };
  // Mint-painted scrollwork and paired pink rosettes from the restored
  // original plaster cove. The central electric fitting hangs below it.
  moulding(3.512,4.241,10.767,.841,.52,m.mint);
  moulding(3.374,4.096,10.674,.174,.631,m.white);
  moulding(4.314,5.049,10.634,.227,.69,m.white);
  moulding(3.134,3.867,11.028,.085,.29,m.rose);
  for(let i=0;i<28;i++) {
    const a=i*Math.PI/14;
    for (const d of [-1,0,1]) {
      const [x,y,z]=ellipse(a+d*.034,d?10.72:10.698,d?3.765:3.996,d?4.476:4.711);
      const flower=new THREE.CircleGeometry(d?.097:.169,12);
      const p=flower.attributes.position;
      for(let l=1;l<p.count;l++) {
        const r=l%2?1:.54;
        p.setXYZ(l,p.getX(l)*r,p.getY(l)*r,-.089*r);
      }
      flower.computeVertexNormals();
      g.add(flower.rotateX(Math.PI/2),m.rose,[x,y,z]);
    }
    for(const s of signs) {
      const p=ellipse(a+s*.074,10.76,3.97,4.673);
      g.add(new THREE.OctahedronGeometry(.134).scale(1.91,.51,.764).rotateY(-a-s*.621),m.mint,p);
    }
  }
  box(f,0,11.249,axis,10.16,.122,12.474,m.white);
}

function pendant(k: PostOffice) {
  const {g,m,door:f,lathe,bead,lamps}=k;
  const p=(y: number)=>f(0,y,axis);
  lathe(p(0),[[.075,7.546],[.361,7.597],[.629,7.811],[.678,7.976],[.647,8.035]],m.lamp,16);
  lathe(p(0),[[.607,7.966],[.743,8.019],[.737,8.126],[.259,8.193],[.083,9.438],
    [.222,9.489],[.146,9.689],[.062,9.786],[.049,11.077],[.364,11.13],[.394,11.234]],m.metal);
  bead(p(7.532),.113,.136,.112,m.brass);
  for(let tier=0;tier<2;tier++) {
    const n=tier?6:10,y=tier?8.934:8.033,r=tier?.743:1.143;
    for(let j=0;j<n;j++) {
      const a=2*Math.PI*(j+.5*tier)/n;
      const arm=turn(f,0,axis,a);
      g.beam(arm(.121,y+.055,0),arm(r*.81,y-.023,0),.069,m.metal);
      g.beam(arm(r*.809,y-.017,0),arm(r,y+.17,0),.075,m.metal);
      lathe(arm(r,y,0),[[.047,.105],[.128,.211],[.129,.276],[.092,.29]],m.brass,7);
      lathe(arm(r,y,0),[[.088,.267],[.174,.347],[.153,.458],[.113,.52],[.145,.569],[.045,.616]],m.lamp,8);
      if (j%3===0) lamps.push(arm(r,y+.4,0));
    }
  }
  lamps.push(p(7.61));
}

export function doubleStair(k: PostOffice) {
  const {g,m,door:f,box,lathe,disc,bead,lamps}=k;
  for(const s of signs) {
    const path=(t: number,r: number,y: number)=>{
      const [x,d]=run(s,t,r);
      return f(x,y,d);
    };
    const floor=(t: number,r: number)=>planPoint(f,...run(s,t,r));
    for(let i=0;i<steps;i++) {
      const a=angle(i),b=angle(i+1),y=yAt(i+1);
      // Radial terrazzo steps, each with the surviving brass nosing.
      g.extrude({points:[floor(a,inner),floor(a,outer+.017),floor(b,outer+.017),floor(b,inner)]},
        threshold-.014,y-threshold+.014,m.marble);
      g.beam(path(a+.014,inner+.028,y+.005),path(a+.014,outer-.034,y+.005),.017,m.brass,.053);
      const post=turn(f,...run(s,(a+b)/2,inner+.054),-s*(a+b)/2);
      box(post,0,y+.45,0,.05,.913,.047,m.brass);
      box(post,0,y+.454,.003,.1,.55,.078,m.brass);
      if(i%2===0) {
        for(const h of [.745,.173]) g.add(new THREE.OctahedronGeometry(.084).scale(.963,1.11,.723),
          m.brass,post(0,y+h,-.049));
      }
      for(const h of [.083,.839,.979]) {
        const wood=h>.9;
        g.beam(path(a,inner+.052,yAt(i)+h+.066),path(b,inner+.052,y+h+.066),
          wood?.112:.037,wood?m.teak:m.brass,wood?.142:.041);
      }
    }
    const foot=path(start,inner+.034,threshold);
    lathe(foot,[[.192,0],[.201,.123],[.114,.162],[.088,.426],[.102,.46],[.106,.866],
      [.133,.928],[.056,1.071],[.036,1.908],[.114,1.99]],m.brass,10);
    const globe=path(start,inner+.034,threshold+2.121);
    lamps.push(globe);
    bead(globe,.144,.167,.144,m.lamp);
    const last=path(end,inner+.06,trading);
    lathe(last,[[.126,0],[.131,.148],[.066,.202],[.081,.828],[.121,.881],[.117,1.087]],m.brass,8);
    const crown=(r: number,y: number) =>Array.from({length:31},(_,i)=>path(angle(s<0?i:steps-i),r,y));
    // The wall faces inward. Black base trim rises below a level cornice.
    ribbon(g,crown(outer,10.21),crown(outer,threshold),m.marble);
    ribbon(g,crown(outer,11.309),crown(outer,10.205),m.white);
    ribbon(g,crown(outer-.013,9.639),crown(outer-.013,9.522),m.nero);
    ribbon(g,crown(outer-.068,9.872),crown(outer-.068,9.721),m.rose);
    ribbon(g,crown(outer-.121,10.21),crown(outer-.121,9.891),m.white);
    for(let i=0;i<steps;i+=2) g.beam(path(angle(i),outer-.017,yAt(i)+.263),
      path(angle(i+2),outer-.017,yAt(i+2)+.263),.132,m.nero,.063);
    const [x,d]=run(s,start,outer);
    const finish=(a: number,y: number,z: number,h: number,w: number)=>{
      const u=s*a;
      const edge=turn(f,(u+x)/2,(d+z)/2,Math.atan2(d-z,x-u));
      box(edge,0,y,0,Math.hypot(d-z,x-u)+.05,h,w,m.marble);
    };
    finish(4.265,6.09,-.745,10.116,.264);
    box(f,s*3.238,5.71,-.931,2.757,9.467,.201,m.marble);
    box(f,s*1.867,3.011,-.988,.218,4.241,.336,m.nero);
  }
  const [x,d]=run(1,end,inner);
  const [xb,db]=run(1,end,outer);
  box(f,0,3.422,d-.176,2*x+.037,4.957,.386,m.marble);
  box(f,0,3.351,d+.056,2.254,2.954,.125,m.white);
  box(f,0,3.412,d+.132,1.823,2.58,.091,m.marble);
  box(f,0,5.781,d-.172,2*x+.261,.461,.587,m.white);
  for(let j=-7;j<=7;j++) {
    box(f,j*x/7,trading+.482,d-.061,.041,.974,.051,m.brass);
    if (j%2) box(f,j*x/7,trading+.466,d-.048,.119,.539,.069,m.brass);
  }
  box(f,0,trading+.823,d-.051,2*x+.056,.042,.066,m.brass);
  box(f,0,trading+1.017,d-.054,2*x+.173,.111,.152,m.teak);
  disc(f,0,trading+.509,d+.041,.427,.109,m.brass,20);
  disc(f,0,trading+.509,d+.107,.354,.042,m.teak,20);
  disc(f,0,trading+.509,d+.141,.32,.041,m.brass,16);
  // A deeper half-landing connects to the trading hall on the left, the
  // east corridor to the right and the glazed courtyard straight ahead.
  for(const s of signs) {
    box(f,s*(xb+.671),8.36,db-.025,1.422,5.308,.364,m.marble);
    box(f,s*(xb-.043),8.482,db+.131,.211,5.093,.379,m.nero);
  }
  const arch=(rise: number):Plan=>Array.from({length:21},(_,i)=>{
    const t=i*Math.PI/20;
    return [(xb-.133+rise)*Math.cos(t),8.926+(1.769+rise)*Math.sin(t)];
  });
  k.relief(f,[[-xb-.077,11.362],[xb+.077,11.362],...arch(0)],db-.282,.457,m.marble);
  k.relief(f,[...arch(.153),...arch(0).reverse()],db+.142,.164,m.nero);
  k.relief(f,[...arch(.224),...arch(.179).reverse()],db+.149,.154,m.brass);
  const seal:Plan=Array.from({length:32},(_,i)=>{
    const t=i*Math.PI/16,r=i%2?.223:.294;
    return [Math.cos(t)*r,trading+.509+Math.sin(t)*r];
  });
  k.relief(f,seal,d+.164,0,m.teak);
  disc(f,0,trading+.509,d+.172,.162,0,m.brass,16);
  // Bronze reverse and inset teak disc face visitors on the upper landing.
  const reverse=turn(f,0,d-.127,Math.PI);
  disc(reverse,0,trading+.509,0,.391,.058,m.brass,20);
  disc(reverse,0,trading+.509,.035,.344,0,m.teak,20);
  k.relief(reverse,seal,.041,0,m.brass);
  disc(reverse,0,trading+.509,.048,.174,0,m.teak,16);
  disc(reverse,0,trading+.509,.05,.117,0,m.brass,16);
  plaster(k);
  pendant(k);
}

