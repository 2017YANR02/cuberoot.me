import * as THREE from 'three';
import { counterclockwise, front, length, localFace, panel, ribbon, wall, type Plan, type Point } from './space-shanghai-block';
import { azimuth, circle, inset, polar, radius, section, tau, turn, up } from './space-shanghai-tower-layout';
import type { TowerKit } from './space-shanghai-tower-kit';
import { stairOpening } from './space-shanghai-sh-tower-deck-stairs';
import { railing, lift } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';
import sceneData from './space-shanghai-tower-crown.json';

const { service, view } = sceneData;

function viewingGallery(k: TowerKit) {
  const { g, bronze, cove, steel, porcelain }=k;
  g.extrude({points:view.core.xz as Plan},view.core.y[0],view.core.y[1]-view.core.y[0],k.charcoal);
  // F118 shares the top plate of the eighth belt truss.
  // Retain the two plates with the original tower, even while the cafe streams.
  for (const q of view.floors) {
    const holes = q === view.floors[0] ? [stairOpening] : [];
    g.extrude({points:q.outline as Plan,holes},q.low,q.height-q.low,porcelain);
  }
  const gallery=circle(17.77,128);
  for (const [i,a] of gallery.entries()) {
    const b=gallery[(i+1)%gallery.length];
    const f=front(a,b), span=length(a,b);
    const entry=i%64===63 || i%64===0;
    const low=entry?549.6:546.5;
    panel(g,f,[span+.012,561.25-low,.17],[0,(561.25+low)*.5,0],i%4===0 ? bronze.material : k.charcoal);
    if (entry) {
      panel(g,f,[span,3.08,.06],[0,548.04,-.077],k.skylight);
      bronze.strut(f(span/2,546.5),f(span/2,549.6),.061);
    }
    if (i%8===4) {
      const p=polar(19.2,tau*i/128);
      steel.strut(up(p,546.5),up(p,561.25),.337,10);
    }
  }
  for (const y of [556.01,560.79]) {
    for (const r of [18.15,19.65,20.16]) {
      const path=circle(r,112).map(p=>up(p,y));
      bronze.chain(path,.124,4,true,.21);
      cove.chain(path.map(p=>lift(p,-.098)),.075,4,true,.038);
    }
  }
  for (const rail of view.rails as Plan[]) {
    const path=rail.map(p=>up(p,546.63));
    railing(g,bronze.material,path,.98,1.16,k.skylight);
    const outside=rail.map(p=>up(polar(radius(p)+.48,azimuth(p)),546.67));
    ribbon(g,outside,path,k.coat);
  }
  for (const [lo,hi] of view.flights as Vec3[][][]) {
    for (let i=0; i<6; i++) {
      const interpolate=(j:number,s:number)=>new THREE.Vector3(...lo[j]).lerp(new THREE.Vector3(...hi[j]),s).toArray();
      const footprint: Plan = [interpolate(0,i/6),interpolate(0,(i+1)/6),interpolate(1,(i+1)/6),interpolate(1,i/6)].map(([x,,z])=>[x,z]);
      g.extrude({points:footprint},546.495,.11+.145*(i+1),k.coat);
      cove.strut(interpolate(0,i/6),interpolate(1,i/6),.037);
    }
  }
  galleryWindows(k);
}

// Shallow raised perimeter and dark window stool. The four breaks in
// the inner rail line coincide with the short flights to this platform.
function galleryWindows(k: TowerKit) {
  const {g,steel,bronze,cove,seal}=k;
  const outer = inset(section(549.18),.41);
  const windowEdge = inset(outer,.3);
  const trim=inset(outer,.84);
  const ledge=k.finish('charcoal sill',0x4d4c4a,.254,.38,.063);
  const plank=k.finish('gallery carpet',0x666764,.033,.923,.084);
  const ring=outer.slice(0,137).concat([outer[140]]);
  const core:Plan=[];
  for (let n=0; n<144; n++) {
    const a=tau*n/144;
    let r=21.69;
    for (const rail of view.rails as Plan[]) {
      for (let i=1; i<rail.length; i++) {
        const p=rail[i-1],q=rail[i],x=turn(a-azimuth(p)),y=turn(a-azimuth(q));
        if (x*y<=0 && Math.abs(x-y)<.47) r=(radius(q)*x-radius(p)*y)/(x-y);
      }
    }
    // Tread run in the four exit aisles.
    for (const [left,right] of view.flights as Vec3[][][]) {
      const start:Point=[left[0][0],left[0][2]],end:Point=[left[1][0],left[1][2]];
      const x=turn(a-azimuth(start)),y=turn(a-azimuth(end));
      if (x*y<=0 && Math.abs(x-y)<.47) {
        const p:Point=[right[0][0],right[0][2]],q:Point=[right[1][0],right[1][2]];
        r=(radius(q)*x-radius(p)*y)/(x-y)+.073;
      }
    }
    core.push(polar(r,a));
  }
  const deckY=547.475;
  g.extrude({points:ring,holes:[core]},546.505,deckY-546.505,plank);
  g.extrude({points:ring,holes:[circle(17.514),stairOpening]},551.09,.277,k.deck);
  const sill=outer.map(p=>up(p,547.715)), inner=windowEdge.map(p=>up(p,547.715));
  ribbon(g,[...sill,sill[0]],[...inner,inner[0]],ledge);
  wall(g,windowEdge.slice().reverse(),deckY,547.715,ledge);
  for (const r of [17.846,18.912,20.37]) {
    cove.chain(circle(r).map(p=>up(p,551.035)),.059,4,true);
  }
  for (const [i,p] of windowEdge.entries()) {
    const q=windowEdge[(i+1)%144];
    steel.strut(up(p,547.652),up(p,551.132),.11,4,.179);
    steel.strut(up(p,548.63),up(q,548.63),.062,8);
    if (i%2===0) {
      const c=trim[i];
      g.add(new THREE.CylinderGeometry(.103,.103,.081,10),seal,up(c,551.082));
      g.add(new THREE.CylinderGeometry(.076,.076,.019,10),cove.material,up(c,551.039));
    }
  }
  for (const [i,p] of view.stations.entries()) {
    const angle=azimuth(p as Point);
    // Move the two viewing scopes onto the accessible window edge.
    const near=windowEdge.reduce((a,b)=>Math.abs(turn(angle-azimuth(a)))<Math.abs(turn(angle-azimuth(b)))?a:b);
    const [x,z]=polar(radius(near)-.68,angle);
    const f=localFace(x,z,angle-Math.PI/2);
    for (const side of [-.366,.366]) {
      const light=i%3===1;
      const metal=light?steel:bronze;
      g.add(new THREE.CylinderGeometry(.187,.216,.086,18),steel.material,f(side,deckY+.042));
      metal.strut(f(side,deckY+.08),f(side,deckY+1.16),.119,10);
      panel(g,f,[.139,.287,.182],[side,deckY+1.116,-.051],metal.material);
      panel(g,f,[.102,.119,.018],[side,deckY+1.113,-.149],seal);
      for (const u of [-.068,.068]) {
        const a=side+u;
        steel.strut(f(a,548.846,-.178),f(a,548.791,.243),.114,10);
        k.truss.strut(f(a,548.846,-.208),f(a,548.844,-.114),.084,10);
        g.add(new THREE.SphereGeometry(.051,10,7),seal,f(a,548.851,-.206));
      }
    }
  }
}

function octagonalTrusses(k: TowerKit) {
  const { g, steel, truss, seal, deck }=k;
  g.extrude({points:service.core.xz as Plan},service.core.y[0],service.core.y[1]-service.core.y[0],k.charcoal);
  const drum=circle(17.77);
  wall(g,drum,561.25,592.25,seal);
  for (const [lo,hi] of service.floors) g.extrude({points:drum},lo,hi-lo,deck);
  const framing=service.octagons as Plan[];
  for (const [i,y] of service.levels.entries()) {
    // The architectural section has a double-height central room. The
    // upper octagons are outside the public volume behind its bronze lining.
    if (i===0) steel.chain(framing[0].map(p=>up(p,y)),.39,6,true);
    steel.chain(framing[1].map(p=>up(p,y)),.39,6,true);
    for (let j=0; j<8; j++) {
      const a=framing[0][j], b=framing[1][j];
      if (i<2) truss.strut(up(a,y-.26),up(b,y-.26),.44,6);
      if (i===0) continue;
      const previous=service.levels[i-1];
      truss.strut(up(b,previous),up(b,y),.845,8);
      truss.strut(up(b,previous),up(framing[1][(j+1)%8],y),.516,8);
      if (i===1) truss.strut(up(a,previous),up(a,y),.56,8);
    }
  }
  for (let j=0;j<42;j++) {
    const a=polar(17.79,j*tau/42);
    steel.strut(up(a,561.25),up(a,592.25),.172);
  }
  g.extrude({points:drum,holes:[circle(9.31)]},591.92,.33,deck);
  for (const [i,q] of service.coolers.entries()) {
    g.extrude({points:q.xz as Plan},q.y[0],q.y[1]-q.y[0],k.blades.material);
    const a=i*tau/8, [x,z]=polar(12.46,a);
    const f=localFace(x,z,a-Math.PI*.5);
    for (let n=0; n<18; n++) {
      panel(g,f,[4.517,.087,.224],[0,593.12+.321*n,2.126],k.steel.material);
    }
    g.add(new THREE.CylinderGeometry(1.533,1.677,.44,24),seal,[x,599.414,z]);
    for (let n=0; n<4; n++) {
      const t=n*Math.PI/4;
      const [u,v]=polar(1.52,t);
      k.alloy.strut([x-u,599.65,z-v],[x+u,599.65,z+v],.066);
    }
  }
}

// Keep both the 4 m well through the structural roof and the smaller
// hole in the raised service cap. The cap clears the adjacent trusses.
function rooftop(k: TowerKit) {
  const { g, seal, steel, stays }=k;
  const roof=circle(9.22,96), eye=circle(1.46,64);
  g.extrude({points:roof,holes:[circle(2)]},600.72,.33,k.deck);
  wall(g,circle(2).reverse(),600.42,605.815,k.seal);
  wall(g,roof,592.25,605.97,seal);
  g.extrude({points:roof,holes:[eye]},605.81,.18,seal);
  g.extrude({points:circle(1.57,64),holes:[eye]},605.981,.32,k.blades.material);
  for (const radius of [2.08,8.95]) steel.chain(circle(radius).map(p=>up(p,606.063)),.089,4,true);
  const f=localFace(0,0,.674);
  for (let n=-6; n<=6; n++) {
    const x=n*1.326, z=Math.sqrt(8.88**2-x**2);
    const inner=Math.sqrt(Math.max(0,2.11**2-x**2));
    for (const side of [-1,1]) {
      for (const axis of [false,true]) {
        const p=(t:number)=>axis?f(side*t,606.008,x):f(x,606.008,side*t);
        k.blades.strut(p(inner),p(z),.049);
      }
    }
  }
  for (const [x,z] of [[5.81,-1.74],[-2.82,-5.6],[4.1,4.52]]) {
    panel(g,f,[1.24,.232,1.52],[x,606.144,z],k.blades.material);
    for (let n=-3; n<=3; n++) panel(g,f,[1.02,.079,.059],[x,606.281,z+n*.17],k.truss.material);
  }
  const route: Point[]=[[-6.732,1.22],[-3.62,1.22],[-3.62,2.74],[5.547,2.74],[5.547,-.68]];
  for (let i=0;i<3;i++) stays.chain(route.map(([x,z])=>f(x+i*.122,606.158,z+i*.122)),.065,6);
  const edge=counterclockwise(circle(8.79,72));
  for (const [i,p] of edge.entries()) if (i%2===0) steel.strut(up(p,606),up(p,606.76),.047);
  steel.chain(edge.map(p=>up(p,606.76)),.048,4,true);
}

export function observatory(k: TowerKit) {
  viewingGallery(k);
  octagonalTrusses(k);
  rooftop(k);
}
