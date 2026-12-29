import * as THREE from 'three';
import { bead, finish, samples, skin } from '../cybercab/shell-surface';
import { box, rod } from '../vessels/kit';
import { front } from './t-hood-shell';
import type { RoadKit, XYZ } from './kit';

const out:XYZ=[0,0,-1];
const lerp=THREE.MathUtils.lerp;

export function buildLamps(k:RoadKit,lamps:THREE.Group,grille:THREE.Group) {
  const reflector=finish(0xe8eef2,.46,.18);
  const optic=finish(0x96aab9,.57,.145,0xd5eeff);
  const emitter=finish(0xdeeaf4,.15,.17,0xfff6dc);
  const housing=finish(0x31373a,.48,.24);
  const light=(on:boolean)=>{
    optic.emissiveIntensity=on?.34:0;
    emitter.emissiveIntensity=on?4.5:0;
  };
  light(false);
  k.animate(k.part('headlights'),p=>light(p.lights));

  // Work in the radiator's local coordinates so the optics follow its rake.
  function projector(s:number,x:number,v:number,r:number,depth:number,kind:'inner'|'outer'|'lower') {
    const angles=samples(0,Math.PI*2,k.ride?12:32);
    const point=(u:number,w:number,d:number)=>
      front(s*(x+r*u/.43),v+r*w/.696,depth+d*r);
    const ring=(mat:THREE.Material,profile:[number,number][])=>{
      skin(lamps,mat,profile.map(([scale,d])=>angles.map(a=>
        point(scale*Math.cos(a),scale*Math.sin(a),d))),out);
    };
    ring(housing,[[1,.012],[.94,.129],[.868,.136]]);
    ring(reflector,[[.868,.136],[.744,.051]]);
    if(!k.ride) ring(k.alloy,[[.998,.049],[.968,.148],[.949,.152]]);
    if(kind==='lower') {
      ring(optic,[[.744,.051],[.522,.144],[.296,.18]]);
      ring(emitter,[[.296,.18],[0,.19]]);
      if(!k.ride) ring(reflector,[[.34,.185],[.307,.19]]);
      return;
    }
    // JD1448 pp. 12, 39. The upper pair has horizontal reflector
    // steps. Each cut narrows at the perimeter of the circular lens.
    ring(optic,[[.744,.051],[0,.066]]);
    const across=samples(-1,1,k.ride?2:8);
    const rows=kind==='inner'?4:3;
    const split=kind==='inner'&&!k.ride;
    const section=k.ride?[[.03,.15],[.5,.09],[.97,.153]]:
      [[.025,.154],[.34,.098],[.64,.105],[.97,.173]];
    const curve=k.ride?[-1,0,1]:[-1,-.89,-.53,0,.53,.89,1];
    for(let row=0;row<rows;row++) {
      const height=(t:number)=>.68*(2*(row+t)/rows-1);
      const span=(t:number)=>Math.sqrt(.71**2-height(t)**2);
      skin(lamps,optic,section.map(([t,d])=>across.map((u,i)=>
        point(u*span(t),height(t),lerp(d,.072,u*u)-(i%2)*.012))),out);
      const width=span(.5)*(split?.28:.53);
      for(const centre of split?[-.41,.41]:[0]) {
        skin(lamps,emitter,[-1,1].map(sign=>curve.map(u=>
          point(centre*span(.5)+u*width,height(.5+sign*.152*(1-.56*u**6)),.134-.016*u*u))),out);
      }
    }
  }

  for(const s of [-1,1]) {
    const lens=(u:number,v:number,d:number):XYZ=>{
      const x=lerp(.061+.123*v*v,.982-.22*v*v,u);
      return front(s*x,.022+.308*v-.048*(2*u-1)**4*v,d);
    };
    const across=samples(0,1,k.ride?8:24);
    const down=samples(0,1,k.ride?4:10);
    const panel=(mat:THREE.Material,inset:number,d:number)=>{
      skin(lamps,mat,down.map(v=>across.map(u=>lens(lerp(inset,1-inset,u),
        lerp(1.5*inset,1-1.5*inset,v),d))),d<0?[0,0,1]:out);
    };
    panel(k.black,0,.024);
    panel(housing,.019,.032);
    panel(reflector,.038,.038);
    for(const v of [0,1]) {
      skin(lamps,housing,[-.014,.025].map(d=>across.map(u=>lens(u,v,d))),[0,1-2*v,0]);
      skin(lamps,housing,[-.014,.025].map(d=>down.map(t=>lens(v,t,d))),[s*(2*v-1),0,0]);
    }
    projector(s,.315,.169,.074,.039,'inner');
    projector(s,.658,.169,.069,.039,'outer');
    if(!k.ride) {
      panel(k.black,0,-.014);
      bead(lamps,k.alloy,across.map(u=>lens(.05+.90*u,.085,.04)),.003,6);
      for(const x of [.315,.658]) {
        const neck=(d:number)=>front(s*x,.169,d);
        rod(lamps,k.rubber,neck(-.015),neck(-.103),.062,20,.043);
        rod(lamps,housing,neck(-.101),neck(-.111),.033,20);
        rod(lamps,k.black,neck(-.109),neck(-.118),.014,8);
      }
    }

    const small=(u:number,v:number,d:number)=>front(s*(.55+(u-.5)*(.466-.247*v)),
      .574+.235*v-.021*(2*u-1)**4*v,d);
    skin(lamps,k.black,[0,.64,1].map(v=>across.map(u=>small(u,v,.029))),out);
    skin(lamps,housing,[-.012,.038].map(d=>across.map(u=>small(u,0,d))),[0,1,0]);
    for(const u of [0,1])
      skin(lamps,housing,[-.012,.029].map(d=>[0,.64,1].map(v=>small(u,v,d))),[s*(2*u-1),0,0]);
    bead(lamps,housing,across.map(u=>small(u,0,.037)),.009);
    projector(s,.55,.687,.057,.032,'lower');
    if(!k.ride) {
      skin(lamps,k.black,[0,.64,1].map(v=>across.map(u=>small(u,v,-.012))),[0,0,1]);
      skin(lamps,housing,[-.012,.029].map(d=>across.map(u=>small(u,1,d))),[0,-1,0]);
      rod(lamps,k.rubber,small(.5,.48,-.011),small(.5,.48,-.081),.051,20,.029);
      rod(lamps,housing,small(.5,.48,-.08),small(.5,.48,-.089),.023,12);
      // Keep the removable harness on the backs of the light clusters.
      bead(lamps,k.black,[[s*.282,1.517,-1.966],[s*.26,1.45,-1.978],
        [s*.257,1.28,-1.973],[s*.223,1.179,-1.966],small(.5,.48,-.086)],.008,8);
      // Bridge the locating studs to both lamp housings inside the grille.
      bead(lamps,housing,[front(.702*s,.284,-.021),front(.615*s,.38,-.068),
        front(.615*s,.52,-.068),front(.55*s,.598,-.024)],.011,8);
      for(const v of [.38,.52])
        rod(lamps,housing,front(.615*s,v,-.022),front(.615*s,v,-.074),.013,8);
    }
  }
  if(!k.ride) {
    bead(lamps,k.black,samples(-.66,.66,14).map(u=>front(u,.169,-.114)),.009,8);
    // Route the loom above the radiator back to the plug by the hinge.
    bead(lamps,k.rubber,[[.282,1.517,-1.966],[.355,1.604,-1.924],[.396,1.68,-1.799],
      [.393,1.723,-1.632],[.406,1.782,-1.353],[.43,1.822,-.909],[.439,1.845,-.466]],.008,9);
    box(lamps,k.black,[.439,1.85,-.452],[.036,.038,.063]);
    box(lamps,k.accent,[.439,1.844,-.419],[.022,.018,.006]);
  }

  // Raised enamel surround below the model designation.
  const across=samples(-1,1,k.ride?8:24);
  for(const [material,r,d] of [[k.black,1.15,.026],[k.accent,1,.033],[k.paint,.86,.036]] as const) {
    skin(grille,material,samples(-1,1,k.ride?3:8).map(v=>across.map(u=>
      front(u*r*.156*(1-.076*v*v),.439+v*r*.081*(1-.192*u*u),d))),out);
  }
}
