import * as THREE from 'three';
import { localFace, ribbon, type Plan } from './space-shanghai-block';
import { pavedLot } from './space-shanghai-plaza';
import { GROUND, LEVELS, guard, type Museum } from './space-shanghai-power-art-kit';
import { lift, member } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// Zhang Ming describes a 16.8 m base and a 5.4 m mouth. The 2010
// thermometer was taken down in 2023. Keep the weathered shaft, the
// maintenance crown and the open sky at the end of the flue.
export function powerArtStack(k:Museum) {
  const { g, mat, shaft:[cx,cz], court, depth } = k;
  const radius = (y:number) => 8.4 - (y-GROUND)*5.7/165;
  const bore = (y:number) => radius(y)-.52+.26*(y-GROUND)/165;
  const point = (t:number,y:number,r:number):Vec3 => [cx+r*Math.sin(t), y, cz+r*Math.cos(t)];
  const tau=Math.PI*2, segments=48, jamb=tau*2/segments;
  const arc = (y:number,r:number,begin=0,n=segments) =>
    Array.from({length:n+1},(_,i)=>point(begin+i*tau/segments,y,r));

  // The irregular apron of way 835404105 surrounds the stack. Keep it
  // open to the sky so all three bridges clear the rear court.
  const paving:Plan = court.map(([x,z])=>[x,z>-40?-depth-.002:z]);
  g.extrude({points:paving},-.09,GROUND+.09,mat.floor);
  // Return the side pavements onto the trapezoidal bridge court, without
  // laying a second horizontal surface under it.
  for(const side of [-1,1]) {
    const [a,b]=paving.filter(p=>p[0]*side>0).sort((u,v)=>v[1]-u[1]);
    const back=-depth-8.641, outer=side*(k.half+9.498);
    const end=a[0]+(b[0]-a[0])*(back-a[1])/(b[1]-a[1]);
    pavedLot(g,[[a[0]+side*.002,a[1]],[outer,a[1]],[outer,back],[end+side*.002,back]],
      mat.paving,GROUND-.027,localFace(0,-depth-1,0),8.52);
  }
  const shell = (lo:number,hi:number,cut=false) => {
    const count=segments-(cut?4:0);
    for (const inside of [false,true]) {
      const r=inside?bore:radius;
      const geo = new THREE.CylinderGeometry(r(hi),r(lo),hi-lo,count,1,true,cut?jamb:0,tau*count/segments);
      if (inside) {
        const ix=geo.index!.array;
        for (let i=0;i<ix.length;i+=3) [ix[i],ix[i+2]]=[ix[i+2],ix[i]];
        const normal=geo.getAttribute('normal');
        for (let i=0;i<normal.count;i++) normal.setXYZ(i,-normal.getX(i),-normal.getY(i),-normal.getZ(i));
      }
      g.add(geo,inside?mat.flue:mat.shaft,[cx,(lo+hi)/2,cz]);
    }
    if (!cut) return;
    for (const sign of [-1,1]) {
      const outer=[lo,hi].map(y=>point(sign*jamb,y,radius(y)));
      const inner=[lo,hi].map(y=>point(sign*jamb,y,bore(y)));
      ribbon(g,sign>0?inner:outer,sign>0?outer:inner,mat.flue);
    }
    ribbon(g,arc(hi,radius(hi),-jamb,4),arc(hi,bore(hi),-jamb,4),mat.flue);
  };

  // Each floor meets the south-facing opening at the same azimuth. Two
  // turns between floors keep headroom for the inner exhibition walk.
  for (let i=0;i<LEVELS.length;i++) {
    const y=LEVELS[i], next=LEVELS[i+1];
    shell(y,y+3.18,true);
    shell(y+3.18,next??GROUND+165);
    const r=bore(y), inner=r-1.88;
    const landing=arc(y,r,-jamb,4);
    if (i) {
      const width=3.08, start=cz+9.37;
      const join=landing.map((_,n):Vec3=>[cx+(n-2)*width/4,y,start]);
      ribbon(g,landing,join,mat.floor);
      ribbon(g,join.map(([x,h,z]):Vec3=>[x,h-.24,z]),landing.map(([x,h,z]):Vec3=>[x,h-.24,z]),mat.frame);
      const entrance=k.portals[i], endZ=-depth+.129;
      const edgeAt=(side:number):Vec3=>[entrance+side*width/2,y,endZ];
      const entry=[edgeAt(-1),edgeAt(1)];
      ribbon(g,[join[0],join[4]],entry,mat.floor);
      ribbon(g,entry.map(p=>lift(p,-.24)),[lift(join[0],-.24),lift(join[4],-.24)],mat.frame);
      for (const side of [-1,1]) {
        const x=cx+side*(width/2-.06);
        const edge=landing[side<0?0:4];
        const end=edgeAt(side);
        const beam0:Vec3=[edge[0],y-.17,edge[2]];
        const beam1:Vec3=[x,y-.17,start];
        g.beam(beam0,beam1,.217,mat.frame);
        member(g,mat.enamel,beam1,lift(end,-.17),.195,.318);
        // Folded white bridge parapets cover the steel pan. A continuous
        // rail and intermittent joints mark out their inner face.
        const corner:Vec3=[x,y,start];
        for (const [a,b] of [[edge,corner],[corner,end]]) {
          member(g,mat.enamel,lift(a,.402),lift(b,.402),.116,1.432);
          member(g,mat.silver,lift(a,1.128),lift(b,1.128),.147,.052);
        }
        for (let j=1;j<6;j++) {
          const t=j/6;
          g.box([.167,1.412,.026],[x+t*(end[0]-x),y+.408,start+t*(endZ-start)],mat.silver);
        }
        g.beam([x-side*.07,y+.933,start],[end[0]-side*.07,y+.933,endZ],.038,mat.lamp);
      }
    }
    if (!i) {
      const r0=inner-.03;
      // The base is part of the apron. A low circular ring marks the view
      // up the shaft without putting a second cap over the walk surface.
      ribbon(g,arc(y+.012,r0-.085),arc(y+.012,r0),mat.amber);
    }
    const outside=arc(y+.002,r,-jamb,4), inside=arc(y+.002,inner,-jamb,4);
    if (next!==undefined) {
      const n=72;
      for (let j=1;j<=n;j++) {
        const h=y+(next-y)*j/n;
        const t=jamb+(2*tau-2*jamb)*j/n;
        outside.push(point(t,h,bore(h)+.018));
        inside.push(point(t,h,bore(h)-1.88));
      }
    }
    const shift = (path:Vec3[],dy:number)=>path.map(([x,h,z]):Vec3=>[x,h+dy,z]);
    ribbon(g,inside,outside,mat.frame,(u,v)=>[u,v*1.88]);
    ribbon(g,shift(outside,-.152),shift(inside,-.152),mat.flue);
    ribbon(g,shift(inside,-.152),inside,mat.silver);
    const guardLine=i ? inside : inside.slice(4);
    ribbon(g,shift(guardLine,.052),shift(guardLine,1.016),mat.mesh);
    // A continuous folded handrail edge catches light from the opening.
    const rail = shift(guardLine,1.043);
    const lip = rail.map(([x,h,z]):Vec3=>[x+(x-cx)*.017,h,z+(z-cz)*.017]);
    ribbon(g,rail,lip,mat.silver);
    ribbon(g,shift(rail,-.051),rail,mat.silver);
    ribbon(g,lip,shift(lip,-.051),mat.silver);
    for (let j=0;j<guardLine.length-1;j+=2) {
      g.beam(guardLine[j],rail[j],.049,mat.silver);
      if (j%8===0) g.beam(lift(guardLine[j],-.16),lift(guardLine[j+1],-.16),.043,mat.lamp);
    }
    if (next===undefined) guard(k,inside[4],outside[4],mat.silver);
  }

  const top=GROUND+165, ledge=top-4.82, ring=radius(ledge)+.747;
  ribbon(g,arc(top,bore(top)),arc(top,radius(top)),mat.dark);
  ribbon(g,arc(ledge,radius(ledge)-.015),arc(ledge,ring),mat.frame);
  ribbon(g,arc(ledge-.151,ring),arc(ledge-.151,radius(ledge)),mat.dark);
  for (const h of [ledge,ledge+1.18,top-.81,top]) {
    const r=h>ledge+2?radius(h)+.11:ring;
    const outer=arc(h,r), base=arc(h-.138,r);
    ribbon(g,outer,base,mat.dark);
    ribbon(g,arc(h,r-.105),outer,mat.frame);
  }
  for (let i=0;i<24;i++) {
    const a=tau*i/24;
    g.beam(point(a,ledge-.075,ring),point(a,ledge+1.211,ring),.078,mat.frame);
    if (i%2) continue;
    g.beam(point(a,ledge-.035,ring),point(a,ledge-1.12,radius(ledge)+.047),.116,mat.frame);
    g.beam(point(a,ledge,radius(ledge)+.056),point(a,top,radius(top)+.054),.109,mat.frame);
    if (i%6===0) {
      const p=point(a,ledge+1.33,ring);
      g.add(new THREE.CylinderGeometry(.113,.147,.315,10),mat.red,p);
    }
  }
}
