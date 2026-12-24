import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import {
  front, length, localFace, panel, planPoint, wall, type Face, type Plan,
} from './space-shanghai-block';
import { arc, arrival, clubFloor, drum, floorY, move, offset, pool, rail, slab, tau, tileField, type Paint } from './space-bund-regent-kit';
import { boxwood } from './space-bund-regent-garden';
import { bar } from './space-bund-regent-bar';

const heading=Math.atan2(.55,-.835);
const deck=floorY(0);

function round(f: Face,a:number,b:number,r:number) {
  const q=tau/4;
  return [...arc(a-r,-b+r,r,-q,0), ...arc(a-r,b-r,r,0,q),
    ...arc(-a+r,b-r,r,q,2*q), ...arc(-a+r,-b+r,r,2*q,3*q)].map(([x,z])=>planPoint(f,x,z));
}

function airIntake(g: CityGeometry,f:Face,y:number,w:number,d:number,runs:number,m:Paint) {
  panel(g,f,[w,.291,d],[0,y+.146,0],m.grille);
  panel(g,f,[w-.111,.049,d-.094],[0,y+.301,0],m.reveal);
  for(let j=0;j<runs;j++) {
    const x=w*((j+.5)/runs-.5);
    const r=Math.min(d,w/runs)*.411;
    const where=f(x,y+.33,0);
    drum(g,where,r,.075,m.black,r,20);
    for(let n=0;n<8;n++) {
      const angle=tau*n/8;
      g.beam(f(x+.062*Math.cos(angle),y+.374,.062*Math.sin(angle)),
        f(x+r*.954*Math.cos(angle),y+.374,r*.954*Math.sin(angle)),.046,m.grille);
    }
    drum(g,f(x,y+.39,0),r*.226,.021,m.black,r*.226,12);
    const rim=new THREE.TorusGeometry(r,.026,4,20).rotateX(Math.PI/2);
    g.add(rim,m.nickel,f(x,y+.39,0));
  }
}

// The roof is largely empty in views from the taller hotel to the east.
// Keep the equipment low, inside a fine elevated maintenance walkway.
export function towerRoof(g:CityGeometry,m:Paint,tower:Plan) {
  const y=47.75;
  g.extrude({points:offset(tower,-.021)},y-.045,.05,m.paving);
  const service=offset(tower,-1.081);
  const parapet=offset(tower,-.179);
  g.extrude({points:parapet,holes:[offset(parapet,-.132)]},y-.012,.197,m.enamel);
  for(let j=0;j<service.length;j++) {
    const a=service[j],b=service[(j+1)%service.length],face=front(a,b),span=length(a,b);
    const posts=Math.ceil(span/2.708);
    for(let i=0;i<posts;i++) {
      panel(g,face,[.042,1.038,.042],[span*(i/posts-.5),y+.519,0],m.grille);
    }
    for(const h of [.408,1.035]) panel(g,face,[span+.015,.038,.044],[0,y+h,0],m.nickel);
  }
  for(const x of [-9.77,1.82,13.416]) {
    const face=localFace(x,-4.92,0);
    airIntake(g,face,y,4.811,1.92,3,m);
    panel(g,face,[7.12,.144,1.428],[0,y+.076,2.307],m.roof);
    for(const z of [.935,1.285,1.932]) {
      panel(g,face,[8.868,.071,.074],[0,y+.227,z],m.nickel);
    }
  }
  g.box([5.218,.344,3.515],[3.56,y+.172,-.012],m.soffit);
  g.box([5.35,.049,3.681],[3.56,y+.368,-.012],m.roof);
  for(const x of [-11.172,18.02]) {
    for(const z of [-7.724,4.189]) {
      g.box([.391,.222,.382],[x,y+.107,z],m.enamel);
      drum(g,[x,y+.993,z],.044,1.81,m.nickel,.027,8);
      drum(g,[x,y+1.874,z],.063,.129,m.warm,.063,8);
    }
  }
}

// The white portion of the east wing roof has a diagonal folded lattice.
// Clip the members in its own plane so the linework stops at the metal rim.
function skylight(g:CityGeometry,f:Face,y:number,m:Paint) {
  const w=9.216,d=5.533;
  panel(g,f,[2*w+.162,.114,2*d+.162],[0,y+.056,0],m.frame);
  panel(g,f,[2*w,.058,2*d],[0,y+.134,0],m.nickel);
  for(const direction of [-1,1]) {
    for(let j=-6;j<=6;j++) {
      const offset=j*2.171;
      const u=Math.max(-w,offset-d),v=Math.min(w,offset+d);
      const p=planPoint(f,u,direction*(u-offset));
      const q=planPoint(f,v,direction*(v-offset));
      panel(g,front(p,q),[length(p,q),.062,.058],[0,y+.17+direction*.008,0],direction===1?m.brass:m.grille);
    }
  }
}

function servicePlant(g:CityGeometry,m:Paint) {
  const f=move(arrival,-16.821,-7.968);
  const ring=round(f,9.138,6.119,2.112);
  const toe=round(move(arrival,-16.821,-4.807),9.138,2.958,2.112);
  g.extrude({points:toe},deck-.018,clubFloor-deck+.023,m.vent);
  g.extrude({points:ring},clubFloor-.02,deck+5.444-clubFloor,m.vent);
  const band=offset(ring,.08);
  wall(g,offset(toe,.08),deck+.052,deck+.198,m.brass);
  wall(g,band,deck+5.044,deck+5.173,m.frame);
  wall(g,band,deck+5.371,deck+5.492,m.trim);
  g.extrude({points:band},deck+5.402,.094,m.roof);
  for(let i=0;i<7;i++) {
    const x=2.356*(i-3);
    panel(g,f,[2.271,.124,3.08],[x,deck+5.524,4.095],m.grille);
    for(let j=-5;j<=5;j++) {
      panel(g,f,[.047,.031,3.072],[x+.195*j,deck+5.599,4.095],m.nickel);
    }
  }
  // A few larger service grilles are visible beside the upper roof.
  for(let j=0;j<3;j++) {
    const x=-6.319+3.707*j;
    panel(g,f,[3.533,.114,2.856],[x,deck+5.549,.823],m.reveal);
    for(let i=0;i<8;i++) {
      panel(g,f,[3.463,.082,.184],[x,deck+5.621,-.335+i*.332],m.grille);
    }
  }
}

function upperRoof(g:CityGeometry,m:Paint) {
  const f=move(arrival,-18.86,-15.606);
  const ring=round(f,10.44,13.24,3.131);
  slab(g,ring,16.943,.513,m);
  g.extrude({points:offset(ring,-.253)},16.879,.078,m.roof);
  const inner=offset(ring,-.734);
  g.extrude({points:inner,holes:[offset(inner,-.086)]},16.941,.096,m.nickel);
  skylight(g,move(f,0,-6.362),16.958,m);
  for(const x of [-6.635,-2.21,2.21,6.635]) {
    for(const z of [2.495,5.681,8.87]) {
      const section=move(f,x,z);
      panel(g,section,[4.223,.091,3.031],[0,17.003,0],m.reveal);
      for(let i=0;i<12;i++) {
        panel(g,section,[.174,.063,2.944],[(i-5.5)*.349,17.061,0],m.grille);
      }
    }
  }
}

export function riversideClub(g:CityGeometry,m:Paint,edge:Plan) {
  const path:Plan=[...edge,[29.226,11.18],planPoint(arrival,-7.309,-21.3),
    planPoint(arrival,-7.309,-12.61),[14.247,-13.335],[13.355,-18.94]];
  g.extrude({points:path},deck-.028,.028,m.deck);
  const platform:Plan=[planPoint(arrival,-29.628,-36.623),planPoint(arrival,-7.421,-36.623),
    planPoint(arrival,-7.421,-7.71),planPoint(arrival,-29.628,-7.71)];
  g.extrude({points:platform},clubFloor-.18,.17,m.boards);
  tileField(g,arrival,clubFloor,m.boards,[[-29.628,-36.623],[-7.421,-36.623]],
    [[-29.628,-7.71],[-7.421,-7.71]],.411);
  wall(g,[...platform.slice(1),platform[0]],deck-.018,clubFloor-.12,m.vent,undefined,false);
  wall(g,offset(platform,.027),clubFloor-.173,clubFloor-.059,m.gold);
  rail(g,[platform[3],platform[0],platform[1],platform[2]],clubFloor,m,1.05,1.62);
  const fence=[...edge];
  rail(g,fence,deck,m,1.124,1.711);
  // The short green screen appears between the tower and the screened
  // plant, directly above the porte-cochere.
  for(let j=0;j<4;j++) {
    const f=move(arrival,2.038-2.247*j,-1.386);
    boxwood(g,f,2.226,deck,1.08,m,j,.724);
  }
  for(const z of [-13.128,-16.727,-20.329]) {
    boxwood(g,move(arrival,-27.803,z),1.824,clubFloor,1.211,m,5,.585);
  }
  const corner=move(arrival,-26.61,-3.283);
  boxwood(g,corner,2.52,deck,1.037,m,8,.426);
  for(const u of [-1.07,0,1.07]) {
    drum(g,corner(u,deck+.052,.591),.095,.09,m.light,.095,8);
    pool(m,corner(u,deck+.347,.746),.211,1.434);
  }
  servicePlant(g,m);
  upperRoof(g,m);
  bar(g,m,heading);
}
