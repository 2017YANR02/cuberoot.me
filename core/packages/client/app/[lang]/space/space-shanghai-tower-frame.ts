import * as THREE from 'three';
import sceneData from './space-shanghai-tower-gardens.json';
import { corners, counterclockwise, wall, type Plan } from './space-shanghai-block';
import { azimuth, belts, circle, h, hangers, section, turn, up, zones } from './space-shanghai-tower-layout';
import { jhotelSuiteWindow } from './space-shanghai-jhotel-suite-plan';
import { jhotelSkyWindow } from './space-shanghai-jhotel-sky-plan';
import type { TowerKit } from './space-shanghai-tower-kit';
import type { Vec3 } from './space-state';

const { gardens } = sceneData;

export function transferFloors(k: TowerKit) {
  const { g, truss, deck, coat, charcoal }=k;
  for (const b of belts) {
    const core = counterclockwise(b.core.xz as Plan);
    wall(g,core,b.core.y[0],b.core.y[1],charcoal);
    for (const col of b.columns) {
      const p=col.xz as Plan, reversed=counterclockwise(p)!==p;
      wall(g,reversed?p.slice().reverse():p,col.y[0],col.y[1],coat,reversed?col.cap.slice().reverse() as Plan:col.cap as Plan);
    }
    for (const [a,z] of b.truss as Vec3[][]) truss.strut(a,z,.46,4,.52);
    for (const [i,[u,v,a,z]] of (b.bracing as Vec3[][]).entries()) {
      const w=b.bracing.length>20 && i<8 ? .8 : .34;
      truss.chain([v,u,z,a],w,4,false,w+.08);
    }
    for (const [i,[lo,hi]] of b.slabs.entries()) {
      const plate=section(hi,.39);
      // The two inner returns are straight. Keep their three corners
      // without triangulating rounded coordinates on a straight segment.
      const points=plate.slice(0,137).concat([plate[140]]);
      g.extrude({points},lo,hi-lo,i===2 ? k.porcelain : deck);
    }
    for (const p of b.beacons as Vec3[]) g.add(new THREE.SphereGeometry(.086,8,5),k.beacon,p);
  }
}

// Flexible curtain wall support. Two inclined rods per station stop at
// the transfer floors. A saddle at P141 carries both short return ties.
export function suspension(k: TowerKit) {
  const { g, steel, stays, deck }=k;
  for (const [n,zone] of zones.entries()) {
    let last: Vec3[]=[];
    for (let f=zone.first; f<=zone.last+1; f++) {
      const { ring, pairs, inner, outer, landings, links }=hangers(h[f],zone.radius);
      const y=h[f]-.176;
      steel.chain(ring.map(p=>up(p,y)),.356,6,true);
      const current=pairs.flat().map(p=>up(p,y));
      if (last.length) current.forEach((p,i)=>stays.strut(last[i],p,n<2 ? .08 : n<5 ? .07 : .06));
      if (f===zone.first || f===zone.last+1) {
        const dy=f===zone.first ? .46 : -.46;
        current.forEach(p=>steel.strut(p,[p[0],y+dy,p[2]],.21,6));
      } else {
        for (const [i,j] of links) steel.strut(up(outer[i],y),up(inner[j],y),.219,6);
        for (const plan of landings) g.extrude({points:corners(plan)},y-.135,.305,deck);
      }
      last=current;
    }
  }
}

export function innerWalls(k: TowerKit) {
  const { g, drum, coat, deck, seal } = k;
  for (const zone of zones) {
    for (let f=zone.first; f<=zone.last; f++) {
      const h0=h[f], h1=h[f+1], first=f===zone.first;
      const r=first ? zone.lobby : zone.radius;
      const [low,high]=zone.clear[f-zone.first].map(offset=>h0+offset);
      const units=first && f===jhotelSkyWindow.floor ? jhotelSkyWindow.units : zone.count;
      const line=circle(r,units/2);
      const posts=zone.posts;
      const doors=first ? gardens.filter(q=>q.floor===f) : [];
      if (!first) {
        const plan=circle(r-.09,80);
        g.extrude({points:plan},h0-.155,.155,deck);
      }
      const base=first ? h0 : h0-.11;
      wall(g,line,base,low,seal);
      wall(g,line,high,h1-.11,coat);
      for (const [i,p] of line.entries()) {
        // The guest suite installs clear leaves on these same chords.
        if (f===jhotelSuiteWindow.floor && i>=jhotelSuiteWindow.start && i<jhotelSuiteWindow.end) continue;
        // Level 101 continues past the drum onto a raised tea terrace.
        if (f===jhotelSkyWindow.floor && i>=jhotelSkyWindow.start && i<jhotelSkyWindow.end) continue;
        const q=line[(i+1)%line.length];
        const door=doors.find(d=>Math.abs(turn(azimuth(p)+Math.PI/line.length-d.angle*Math.PI/180))*r<1.34);
        const base=door?door.doorY[1]:low;
        drum.quad(up(p,base),up(p,high),up(q,high),up(q,base),i*2,f+.001+(base-low)*.998/(high-low),i*2+2,f+.999);
      }
      for (const p of posts) k.truss.strut(up(p,h0),up(p,h1),zone.post*2,8);
    }
  }
}
