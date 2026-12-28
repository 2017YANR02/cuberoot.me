import * as THREE from 'three';
import { localFace, type Face, type Plan } from './space-shanghai-block';
import { centreZ, frontPlane, pair, range, type BankKit } from './space-bund-bank-china-kit';
import type { Vec3 } from './space-state';

// Square tiled canopy with upturned eaves, a short hip at every corner
// and a stepped central cap. Roof sections are in actual metres. This is
// also the UV frame for the finer glazed barrel tiles and overlap joints.
const edge=10.742, neck=.943;
const eaveY=62.483;
function height(t: number, q: number) {
  return eaveY+2.761*t**1.57+.634*Math.abs(q)**6*(1-t)**3;
}
function skirt(k: BankKit, f: Face, half: number, span: number) {
  const {m,quad,box,g}=k;
  const point=(q: number, t: number, lift=0) => {
    const r=edge+(neck-edge)*t;
    return f(q*r,height(t,q)+lift,r);
  };
  const slices=40, course=8;
  for (const i of range(slices)) {
    const p=2*i/slices-1, q=2*(i+1)/slices-1;
    for (const j of range(course)) {
      const t=j/course, u=(j+1)/course;
      const a=edge+(neck-edge)*t, b=edge+(neck-edge)*u;
      quad(point(p,t),point(q,t),point(q,u),point(p,u),m.tile,
        [[p*a,t*10.23],[q*a,t*10.23],[q*b,u*10.23],[p*b,u*10.23]]);
    }
    const lower=(u:number,d:number,h:number,w=d)=>f(u*w,height(0,u)-h,d);
    quad(lower(p,edge,.218),lower(q,edge,.218),point(q,0),point(p,0),m.copper);
    quad(lower(p,edge-.142,.322),lower(q,edge-.142,.322),lower(q,edge,.218),lower(p,edge,.218),m.carving);
    quad(lower(p,half,.529,span),lower(q,half,.529,span),lower(q,edge-.142,.322),lower(p,edge-.142,.322),m.shade);
    quad(f(p*span,61.58,half),f(q*span,61.58,half),lower(q,half,.529,span),lower(p,half,.529,span),m.base);
  }
  // Projecting clay ribs meet the hips at progressively shorter lengths.
  // A folded triangular section gives each channel a lit and a shaded side.
  for (let i=-19; i<=19; i++) {
    const u=.472*i;
    const last=Math.min(.996,(edge-Math.abs(u)-.129)/(edge-neck));
    const n=Math.max(2,Math.ceil(last*7));
    const rib=(a: number,t: number,dy: number)=>{
      const d=edge+(neck-edge)*t;
      return f(u+a,height(t,(u+a)/d)+dy,d);
    };
    for (const j of range(n)) {
      const t=last*j/n, v=last*(j+1)/n;
      quad(rib(-.047,t,-.012),rib(0,t,.072),rib(0,v,.072),rib(-.047,v,-.012),m.copper);
      quad(rib(0,t,.072),rib(.047,t,-.012),rib(.047,v,-.012),rib(0,v,.072),m.copper);
    }
    box(f,u,height(0,u/edge)+.011,edge+.017,.102,.107,.08,m.copper,true);
  }
  // One hip per side. Follow the true diagonal rather than tapering a
  // four-sided roof into a second, much steeper miniature pyramid.
  const hip=(t: number,d: number,h: number):Vec3=>{
    const r=edge+(neck-edge)*t;
    return f(r+d,height(t,1)+h,r-d);
  };
  for (const i of range(14)) {
    const a=i/14,b=(i+1)/14;
    quad(hip(a,-.143,-.032),hip(a,-.079,.183),hip(b,-.079,.183),hip(b,-.143,-.032),m.copper);
    quad(hip(a,-.079,.183),hip(a,.079,.183),hip(b,.079,.183),hip(b,-.079,.183),m.copper);
    quad(hip(a,.079,.183),hip(a,.143,-.032),hip(b,.143,-.032),hip(b,.079,.183),m.copper);
    if (i%2===1) g.beam(hip(a,-.096,.172),hip(a,.096,.172),.069,m.copper);
  }
  quad(hip(0,-.143,-.032),hip(0,.143,-.032),hip(0,.079,.183),hip(0,-.079,.183),m.copper);
  // Small dark floodlight hoods sit between the eave channels.
  for (let i=-5; i<=5; i++) {
    const q=i/6;
    const y=height(.042,q);
    box(f,q*edge,y+.12,edge-.457,.228,.205,.276,m.frame,true);
    const u=q*edge;
    quad(f(u+.085,y+.094,edge-.651),f(u-.085,y+.094,edge-.651),
      f(u-.085,y+.211,edge-.598),f(u+.085,y+.211,edge-.598),m.lamp);
  }
}

function brackets(k: BankKit, f: Face, half: number, span: number, y0: number) {
  const {m,box,cutout}=k;
  const rim: Face=(u,y,d=0)=>f(u,y,half+d);
  k.course(rim,-span,span,y0-.414,.094,-.03,.134,m.carving,[1,1]);
  k.course(rim,-span,span,y0-.234,.262,-.009,.131,m.frieze,[1,1]);
  k.course(rim,-span,span,y0-.049,.133,-.021,.235,m.carving,[1,1]);
  const pitch=(span*2-.618)/11;
  for (const i of range(12)) {
    const x=(i-5.5)*pitch, dy=.516*(Math.abs(x)/span)**6;
    const y=y0+dy;
    box(f,x,y-.526,half+.113,.176,.219,.357,m.frame,true);
    box(f,x,y-.448,half+.279,.201,.087,.118,m.lamp);
    box(f,x,y+.074,half+.154,.591,.19,.328,m.base);
    // The lower corbel spreads to a pair of square bearing blocks.
    const profile:Plan=[[-.257,.116],[-.336,.21],[-.512,.237],[-.572,.352],
      [-.572,.424],[.572,.424],[.572,.352],[.512,.237],[.336,.21],[.257,.116]];
    cutout(f,profile.map(([u,v])=>[x+u,y+v]),half-.028,.478,m.carving);
    for (const side of pair) {
      const d=edge-.385;
      box(f,x+side*.31,y+.489,d-.126,.271,.207,.797,m.relief,true);
      box(f,x+side*.31,y+.618,d-.21,.389,.093,.762,m.carving,true);
    }
  }
}

export function bankRoof(k: BankKit, half: number, top: number) {
  for (const i of range(4)) {
    const f=localFace(0,centreZ,i*Math.PI/2);
    const r=i%2 ? half : -centreZ+frontPlane;
    const span=i%2 ? -centreZ+frontPlane : half;
    skirt(k,f,r,span);
    brackets(k,f,r,span,top);
  }
  const {g,m}=k;
  g.box([1.911,.302,1.91],[0,65.31,centreZ],m.copper);
  for (const [y,h,r,rt] of [[65.603,.346,1.022,.848],[65.914,.313,.821,.797],
    [66.111,.163,.964,.962],[66.345,.319,.855,.723],[66.604,.191,.949,.941],
    [66.826,.277,.872,.702],[67.076,.225,.825,.826],[67.241,.118,.823,.644]]) {
    g.add(new THREE.CylinderGeometry(rt,r,h,16),m.copper,[0,y,centreZ]);
  }
  for (const i of range(12)) {
    const a=i*Math.PI/6;
    g.beam([.876*Math.cos(a),65.576,centreZ+.876*Math.sin(a)],
      [.794*Math.cos(a),66.111,centreZ+.794*Math.sin(a)],.061,m.frame);
  }
}
