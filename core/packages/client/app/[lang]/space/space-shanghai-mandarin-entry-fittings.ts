import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { localFace, onFace, roundedPlan, type Face, type Plan } from './space-shanghai-block';
import { north, signFace, south, threshold, type Arrival } from './space-shanghai-mandarin-entry-frame';
import { drive } from './space-shanghai-mandarin-entry-court';

function at(f: Face, u: number, y: number, v: number, turn: number): Face {
  const [x, , z] = f(u,0,v), [a, , b] = f(u+1,0,v);
  const axis = localFace(x,z, Math.atan2(b-z,a-x)+turn);
  return (s,h,d=0) => axis(s,h+y,d);
}

function trolley({ g, box, m, disc }: Arrival, f: Face) {
  const plate = roundedPlan(f,.639,.354,6,24);
  const mat = roundedPlan(f,.603,.317,6,24);
  g.extrude({ points:plate }, threshold+.201, .087, m.nickel.material);
  g.extrude({ points:mat }, threshold+.288, .032, m.mat.material);
  m.ink.chain(plate.map(([x,z])=>[x,threshold+.233,z]),.044,6,true);
  for (const side of [-1,1]) {
    const points: Vec3[] = [
      [-.571,.276],[-.57,.774],[-.542,1.437],[-.481,1.698],[-.287,1.841],
      [0,1.894],[.287,1.841],[.481,1.698],[.542,1.437],[.57,.774],[.571,.276],
    ].map(([x,y])=>f(x,y,side*.267));
    const arc = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    g.add(new THREE.TubeGeometry(arc,36,.021,8,false),m.nickel.material);
    m.brass.strut(f(-.518,1.611,side*.267),f(.518,1.611,side*.267),.028,8);
    m.nickel.chain([f(side*.554,1.056,-.267),f(side*.616,1.056,-.206),
      f(side*.616,1.056,.206),f(side*.554,1.056,.267)],.038,8);
    m.ink.strut(f(side*.616,1.056,-.139),f(side*.616,1.056,.139),.043,8);
    for (const lane of [-1,1]) {
      const u = side*.483, d = lane*.235;
      const wheel = new THREE.CylinderGeometry(.083,.083,.066,14).rotateX(Math.PI/2).translate(u,.083,d);
      const hub = new THREE.CylinderGeometry(.047,.047,.086,12).rotateX(Math.PI/2).translate(u,.083,d);
      onFace(g,f,wheel,m.ink.material);
      onFace(g,f,hub,m.nickel.material);
      for (const k of [-1,1]) box(f,m.steel,[u,.136,d+k*.039],[.078,.123,.013]);
      box(f,m.brass,[u,.079,d+.053*lane],[.03,.03,.023]);
      disc(m.brass,f(side*.571,.344,lane*.267),.036,.069,8);
    }
  }
  m.brass.strut(f(0,1.893,-.279),f(0,1.893,.279),.047,10);
  disc(m.nickel,f(0,1.927),.033,.083);
  g.add(new THREE.SphereGeometry(.064,12,8),m.brass.material,f(0,2.003));
}

function pine({ g, disc, m }: Arrival, f: Face, scale: number, seed: number) {
  const profile: Plan = [
    [.313,.002],[.373,.025],[.378,.064],[.349,.09],[.395,.159],[.453,.271],
    [.488,.419],[.508,.587],[.526,.608],[.528,.649],[.484,.655],[.468,.581],
  ];
  g.add(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r*scale,y*scale)),28),
    m.ink.material,f(0,0));
  disc(m.bronze,f(0,.59*scale),.472*scale,.031,24);
  for (let i=0;i<43;i++) {
    const t = i*2.39+seed, r = Math.sqrt(i/43)*.436*scale;
    const p = f(r*Math.cos(t),(.61+.025*Math.sin(7*t))*scale,r*Math.sin(t));
    g.add(new THREE.IcosahedronGeometry(.067*scale).scale(1.21,.66,.915).rotateY(t),
      i%3 ? m.steel.material : m.ink.material,p);
  }
  // The pruned trunk bends twice before dividing into flattened pads.
  const pt = (x: number,y: number,z: number) => f(x*scale,y*scale,z*scale);
  const trunk = [pt(0,.592,0),pt(.143,.921,-.04),pt(-.033,1.261,.077),
    pt(-.099,1.649,.018),pt(.101,2.106,.086),pt(.016,2.592,-.027)];
  const branch = (a: Vec3,b: Vec3,base: number,tip: number) => {
    const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
    const geo = new THREE.CylinderGeometry(tip*scale,base*scale,v.length()+.027,8,1,true);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
    g.add(geo,m.bark.material,new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),.5).toArray(),q);
  };
  for (let j=1;j<trunk.length;j++) branch(trunk[j-1],trunk[j],.127-j*.017,.115-j*.018);
  for (let j=0;j<9;j++) {
    const t = seed+2.36*j;
    const r = j===8?.05:.59-j*.042, x=r*Math.cos(t),z=r*Math.sin(t);
    const y = 1.282+.179*j;
    const fork = pt(x*.64,y-.206,z*.64);
    branch(trunk[1+Math.floor(j/2)],fork,.049,.031);
    branch(fork,pt(x,y,z),.033,.015);
    for (let i=0; i<4; i++) {
      const a = i*2.399+t, radial = i===0?0:.228+.049*Math.cos(t);
      const h = y+(i===0?.088:.029*Math.sin(a));
      const p = pt(x+Math.cos(a)*radial,h,z+Math.sin(a)*radial);
      g.add(new THREE.DodecahedronGeometry(scale).scale(.291,.137,.239).rotateY(a),m.pine.material,p);
    }
    for (let i=0; i<24; i++) {
      // Off-axis tapered sprays break the silhouette of each clipped pad.
      const a = i*2.39996+t, cos=Math.cos(a), sin=Math.sin(a);
      const r0 = .055+.128*Math.sin(a*7.4)**2, r1 = .45+.145*Math.cos(a*5.92);
      const h = y+.143+.087*Math.cos(6.6*a);
      const u=.141+.063*Math.sin(4.16*a);
      m.needles.quad(pt(x+r0*cos-u*sin,y-.081,z+r0*sin+u*cos),
        pt(x+r1*cos-u*sin,h,z+r1*sin+u*cos),pt(x+r1*cos+u*sin,h+.029,z+r1*sin-u*cos),
        pt(x+r0*cos+u*sin,y-.081,z+r0*sin-u*cos),.002,.99,.445,.004);
    }
  }
}

function laneCone({ g, box, m }: Arrival, f: Face) {
  box(f,m.ink,[0,.031,0],[.381,.062,.381]);
  box(f,m.steel,[0,.065,0],[.336,.031,.336]);
  // Four tapered faces and black/yellow chevrons wrapped over their seams.
  for (let i=0;i<4;i++) {
    const axis = at(f,0,0,0,i*Math.PI/2);
    const p = (side: number,y: number,v=0) => {
      const size = .136-.132*(y-.079);
      return axis(side*size,y,size+v);
    };
    m.ink.quad(p(-1,.079),p(1,.079),p(1,.618),p(-1,.618));
    for (let j=0;j<3;j++) {
      const h = .097+j*.163;
      const l = i%2===0?h:h+.091, r=i%2===0?h+.091:h;
      m.yellow.quad(p(-1,l,.004),p(1,r,.004),p(1,r+.076,.004),p(-1,l+.076,.004));
    }
  }
  box(f,m.ink,[0,.613,0],[.132,.03,.132]);
  const geo = new THREE.TorusGeometry(.041,.012,5,13);
  const [x,,z] = f(1,0), [a,,b] = f(0,0);
  g.add(geo.rotateY(-Math.atan2(z-b,x-a)),m.ink.material,f(0,.662));
}

function kerbLamp({ g, m, disc }: Arrival, x: number, z: number) {
  const p = (y: number,d=0) => north(x,y,z-d);
  disc(m.steel,p(.192),.165,.248,12);
  disc(m.nickel,p(.338),.132,.069);
  disc(m.steel,p(2.762),.068,4.95,12);
  m.steel.strut(p(4.921),p(5.086,.597),.054,8);
  disc(m.steel,p(5.205,.527),.121,.236);
  g.add(new THREE.CylinderGeometry(.59,.167,.158,20),m.nickel.material,p(5.31,.527));
  disc(m.lamp,p(5.293,.527),.495,.029,20);
  disc(m.steel,p(5.388,.527),.602,.044,20);
}

function valet({ m, box, disc }: Arrival, f: Face) {
  box(f,m.steel,[0,.127,0],[.414,.254,.406]);
  box(f,m.nickel,[0,.604,0],[.362,.891,.393]);
  box(f,m.bronze,[0,1.055,0],[.533,.084,.49]);
  box(f,m.ink,[0,1.098,0],[.472,.018,.433]);
  for (let i=0; i<4; i++) {
    box(f,m.steel,[0,.281+.209*i,.197],[.345,.012,.009]);
    box(f,m.ink,[0,.43+.209*i,.202],[.087,.025,.018]);
  }
  disc(m.steel,f(-.114,1.134,.12),.06,.061);
  disc(m.brass,f(-.114,1.173,.12),.041,.042);
}

export function arrivalFittings(site: Arrival) {
  for (const [i,[x,v,s]] of [[-9.738,1.606,1.041],[7.034,1.589,1.105],[-15.79,2.099,.978]].entries()) {
    pine(site,at(north,x,threshold,v,.18),s,i*.927);
  }
  pine(site,at(south,-5.884,threshold,1.406,0),.909,1.24);
  pine(site,at(south,3.058,threshold,1.21,.13),.85,2.13);
  trolley(site,at(north,-7.894,threshold,1.621,.069));
  trolley(site,at(north,-6.513,threshold,1.584,-.108));
  valet(site,at(north,-6.836,threshold,4.263,-.274));
  for (const [i,v] of [6.516,8.364,10.238,12.019,14.127].entries()) {
    laneCone(site,at(north,11.587+i*.17,drive+.007,v,.044*i));
  }
  for (const [i,u] of [-9.55,-8.146,-6.724,-5.291].entries()) {
    laneCone(site,at(signFace,u,drive+.002,2.492,-.046*i));
  }
  kerbLamp(site,-20.32,20.889);
  kerbLamp(site,3.593,20.279);
}
