import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  block, between, counterclockwise, front, length, localFace, offsetPoint, panel, planPoint, ribbon,
  roundedPlan, sides, wall, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { civicFinishes } from './space-shanghai-civic-materials';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

// 5+design L01/RF plans share the same grid. Register the two street fronts
// to the OSM envelopes in the adjacent Qiantan Center survey. The western
// edge of the forecourt is (U,V)=(0,0). V=-20 is the joint across the mews.
export const pitch = [0, 6.05, 11.84, 17.62, 23.05, 28.48, 33.91];
export const roof = pitch[3];
const bearing = Math.atan2(-45.3,255.1);
const c = Math.cos(bearing), s = Math.sin(bearing);
const zero = [120,-176];
export const anchor: Point = [-2213.2+c*zero[0]-s*zero[1],11140.5+s*zero[0]+c*zero[1]];
export const point = (x:number,z:number): Point => [(x-357)*.467-zero[0],(z-812)*.497-zero[1]];
export const plot = (points:Plan) => points.map(([x,z])=>point(x,z));
export const face = (x:number,z:number,a=0) => localFace(...point(x,z),a);
export const xyz = ([x,z]:Point,y:number): Vec3 => [x,y,z];
export const closed = (p:Plan): Plan => p.concat([p[0]]);
export const run = (p:Plan) => p.reduce((d,b,i)=>i?d+length(p[i-1],b):0,0);
export const signs = [-1,1] as const;

// Round corners by actual tangent lengths. In particular the narrow necks
// between adjoining shops retain a straight bit between opposing curves.
export function fillet(points:Plan, radius:number, steps=4): Plan {
  const ring = counterclockwise(points);
  return ring.flatMap((b,i)=>{
    const a=ring[(i+ring.length-1)%ring.length],e=ring[(i+1)%ring.length];
    const w=length(a,b),h=length(b,e),t=Math.min(w*.42,h*.42,radius);
    const p=between(b,a,t/w),q=between(b,e,t/h);
    return Array.from({length:steps+1},(_,j)=>{
      const k=j/steps;
      return between(between(p,b,k),between(b,q,k),k);
    });
  });
}
export function expand(ring:Plan,d:number) {
  const path=[ring[ring.length-1],...ring,ring[0]];
  return ring.map((_,i)=>offsetPoint(path,i+1,-d));
}
export function rect(f:Face, a:number,b:number,w:number,h:number):Plan {
  return [[-w,-h],[w,-h],[w,h],[-w,h]].map(([x,z])=>planPoint(f,a+x*.5,b+z*.5));
}
export function shift(f:Face,x:number,z:number):Face {
  return (u,h,d=0)=>f(x+u,h,z+d);
}
export function stretch(a:Point,b:Point) {
  return localFace(...between(a,b,.5),Math.atan2(b[1]-a[1],b[0]-a[0]));
}
export function edge(p:Plan, y:number, delta=0):Vec3[] {
  return p.map((a,i)=>xyz(delta ? offsetPoint(p,i,delta):a,y));
}

// Open runs are deliberately uncapped at the bearings of the two bridges.
// Width and grade are measured normal to the centreline, in metres.
export function taikooSite(lots: Lot, material: MaterialFactory, font: Font, wood=false) {
  const site=block('Taikoo Li Qiantan '+(wood?'Wood':'Stone'),anchor,lots,material);
  const { g,finish }=site;
  const use=civicFinishes(finish);
  const rubber=finish('Sky Loop EPDM',0xcb4c30,.013,.88,.15);
  exteriorFinish(rubber,'tarmac');
  const m={
    pearl:use('pearl-metal'),grey:use('silver-tray'),dark:use('dark-metal'),bronze:use('aged-bronze'),
    stone:use('matte-white-stone'),wood:use('dark-teak'),teak:use('hardwood'),pave:use('pale-pavers'),
    glass:use('glass-clear'),low:regentGlass(finish('Store glass',0xbdd8da,.19,.16,.001)),
    shop:use('cafe-steel'),bay:use('cafe-amber'),night:use('warm-linear'),mark:use('white-letters'),
    grass:use('park-grass'),bush:use('low-shrub'),lime:use('golden-boxwood'),turf:use('low-sedum'),
    flower:use('mixed-flowers'),vent:use('vent-louvre'),rubber,white:use('off-white-paint'),
    blue:use('ferry-glass'),ink:use('shadow-grey'),
  };
  type Mat = THREE.Material;
  const plate=(ring:Plan,top:number,thick:number,mat:Mat,holes?:Plan[])=>{
    g.extrude({points:ring,holes},top-thick,thick,mat);
  };
  const band=(ring:Plan,low:number,high:number,mat:Mat,out=0)=>{
    wall(g,out?expand(ring,out):ring,low,high,mat);
  };
  const beam=(f:Face,u:number,h:number,o:number,w:number,t:number,d:number,mat:Mat)=>{
    panel(g,f,[w,t,d],[u,h,o],mat);
  };
  // Face-fixed inlays have no concealed side faces or backs.
  const inlay=(f:Face,u:number,h:number,o:number,w:number,t:number,mat:Mat)=>{
    const a=u-w*.5,b=u+w*.5,high=h+t*.5,low=h-t*.5;
    ribbon(g,[f(a,high,o),f(b,high,o)],[f(a,low,o),f(b,low,o)],mat);
  };
  const picket=(p:Vec3,q:Vec3,r:number,mat:Mat)=>{
    const a=new THREE.Vector3(...p),b=new THREE.Vector3(...q);
    const geo=new THREE.CylinderGeometry(r,r,a.distanceTo(b),3,1,true);
    g.add(geo,mat,[(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2],new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0,1,0),b.sub(a).normalize()));
  };
  const stroke=(path:Plan,top:number,depth:number,width:number,mat:Mat,delta=0)=>{
    const w=width/2;
    const a=edge(path,top,delta-w),b=edge(path,top,delta+w);
    const p=edge(path,top-depth,delta-w),q=edge(path,top-depth,delta+w);
    ribbon(g,a,b,mat); ribbon(g,b,q,mat); ribbon(g,q,p,mat); ribbon(g,p,a,mat);
  };
  const trim=(ring:Plan,y:number,depth:number,width:number,mat:Mat,out=0)=>{
    const left=closed(expand(ring,out+width/2)), right=closed(expand(ring,out-width/2));
    const a=edge(left,y),b=edge(right,y),p=edge(left,y-depth),q=edge(right,y-depth);
    ribbon(g,a,b,mat);ribbon(g,b,q,mat);ribbon(g,q,p,mat);ribbon(g,p,a,mat);
  };
  const rail=(path:Plan,y:number,h=1.18,top=m.dark)=>{
    wall(g,path,y+.055,y+h-.025,m.glass,path,false);
    stroke(path,y+h,.067,.072,top);
    wall(g,path,y-.009,y+.101,m.grey,path,false);
  };
  const fence=(ring:Plan,y:number,h=1.16)=>{
    band(ring,y+.08,y+h,m.glass);trim(ring,y+h+.023,.072,.081,m.dark);trim(ring,y+.09,.095,.11,m.grey);
  };
  const pillar=(p:Point,y:number,h:number,r=.32,mat=m.pearl)=>{
    g.add(new THREE.CylinderGeometry(r,r,h,r<.16?6:10,1,r<.16),mat,xyz(p,y+h*.5));
  };
  const letters=(name:string,f:Face,y:number,w:number,h:number,out:number,mat=m.mark)=>{
    const letters=new THREE.ShapeGeometry(font.generateShapes(name,1),2);
    letters.computeBoundingBox();
    const box=letters.boundingBox!,span=box.getSize(new THREE.Vector3());
    letters.center().scale(w/span.x,h/span.y,1).translate(0,y,out+.012);
    const a=f(0,0),b=f(1,0);
    // This applique lies on a straight fascia. Rigidly rotating the planar
    // glyph preserves all normals, including its acute internal corners.
    letters.rotateY(-Math.atan2(b[2]-a[2],b[0]-a[0]));
    g.add(letters,mat,a);
  };
  const flowerBed=(ring:Plan,y:number,h:number,mat=m.bush)=>{
    plate(ring,y+h*.67,h*.67+.03,m.pearl);
    plate(expand(ring,-.085),y+h,h*.37,mat);
  };
  const crown=(p:Point,y:number,r:number,h:number,mat:Mat,a=0)=>{
    const geo=new THREE.IcosahedronGeometry(1,0);
    geo.scale(r,h,r*.77).rotateY(a);
    g.add(geo,mat,xyz(p,y));
  };
  const tree=(p:Point,y:number,h:number,k:number)=>{
    const split=y+.49*h;
    pillar(p,y,h*.66,.023*h,m.bronze);
    for(let j=0;j<4;j++){
      const a=k+j*2.4, r=h*(.157-.026*j), q:Point=[p[0]+Math.cos(a)*r,p[1]+Math.sin(a)*r];
      const top=y+(.635+.067*j)*h;
      picket(xyz(p,split),xyz(q,top),.013*h,m.bronze);
      crown(q,top,.218*h,.171*h,j===3?m.lime:j===1?m.bush:m.turf,a);
    }
  };
  const planting=(path:Plan,y:number,w:number,h:number,count:number,seed:number,flowers=false)=>{
    stroke(path,y+.39*h,.42*h,w,m.pearl);
    stroke(path,y+.86*h,.49*h,w-.12,m.bush);
    const poly=new THREE.CatmullRomCurve3(path.map(([x,z])=>new THREE.Vector3(x,0,z)));
    for(let j=0;j<count;j++){
      const t=(j+.5)/count,a=seed+j*2.39;
      const v=poly.getPointAt(t);
      const mat=flowers&&j%3===1?m.flower:j%3===0?m.lime:m.turf;
      crown([v.x,v.z],y+.853*h,w*(.4+.068*Math.sin(a)),h*(.18+.07*Math.cos(a)),mat,a);
    }
  };
  // Bridge footprints are also the openings in the surrounding parapets.
  const crossings:{start:Point;end:Point;level:number;width:number}[]=[];
  const group=()=>{
    const result=site.group();
    // Bake the map rotation into the batches. Shared bearings and seams use
    // identical Float32 positions in the two independently loadable sites.
    for(const part of result.children as THREE.Mesh[]){
      part.geometry.rotateY(-bearing).translate(0,.21,0);
      part.geometry.computeBoundingSphere();
    }
    return result;
  };
  return {g,m,group,wood,crossings,plate,band,beam,inlay,picket,stroke,trim,rail,fence,pillar,letters,flowerBed,crown,tree,planting};
}
export type Site = ReturnType<typeof taikooSite>;

// Clip the raised aprons at bridge landings in plan. A continuous belt on
// the floor below stays visible, but no strip of metal or glass blocks a
// pedestrian at the top. The same interval drives the sill and the rail.
export function apronRuns(site:Site,ring:Plan,level:number) {
  const runs:Plan[]=[];
  const gates=site.crossings.filter(g=>g.level===level).map(g=>{
    const len=length(g.start,g.end);
    const u=(g.end[0]-g.start[0])/len,v=(g.end[1]-g.start[1])/len;
    const project=(p:Point):Point=>{
      const x=p[0]-g.start[0],z=p[1]-g.start[1];
      return [x*u+z*v,z*u-x*v];
    };
    return {project,len,w:g.width/2+.095};
  });
  const face=closed(ring);
  for(let i=1;i<face.length;i++){
    const a=face[i-1],b=face[i];
    let pieces:Plan=[[0,1]];
    for(const gate of gates){
      const p=gate.project(a),q=gate.project(b);
      let enter=0,exit=1;
      for(const [axis,min,max] of [[0,-.27,gate.len+.27],[1,-gate.w,gate.w]]){
        const delta=q[axis]-p[axis];
        if(Math.abs(delta)<.000001){
          if(p[axis]<min || p[axis]>max)exit=-1;
          continue;
        }
        const from=(min-p[axis])/delta,to=(max-p[axis])/delta;
        enter=Math.max(enter,Math.min(from,to));
        exit=Math.min(exit,Math.max(from,to));
      }
      if(exit<=enter)continue;
      const keep:Plan=[];
      for(const [lo,hi] of pieces){
        if(lo<enter)keep.push([lo,Math.min(hi,enter)]);
        if(hi>exit)keep.push([Math.max(exit,lo),hi]);
      }
      pieces=keep;
    }
    for(const [lo,hi] of pieces){
      const p=between(a,b,lo),q=between(a,b,hi),prior=runs[runs.length-1];
      if(length(p,q)<.008)continue;
      if(prior&&length(p,prior[prior.length-1])<.0001)prior.push(q);
      else runs.push([p,q]);
    }
  }
  return runs;
}

// Shop groups around the lanes have independent roofs. The wrapping
// parapet shifts with each recessed floor. Shop glazing ends at the
// underside of the next slab rather than running through balconies.
export function retail(k:Site, outline:Plan, levels:number, options:{
  radius?:number; tones?:number[]; bronze?:boolean; ledge?:number[]; garden?:boolean; lift?:number;
}={}) {
  const {m,g,plate,band}=k;
  const {radius=2.7,tones=[0,1,2],bronze=false,ledge=[.74,1.16,1.52],garden=true,lift=0}=options;
  const raw=fillet(outline,radius,3);
  let topRing=raw;
  for(let j=0;j<levels;j++){
    const low=lift+pitch[j], high=lift+pitch[j+1];
    const e=ledge[Math.min(j,ledge.length-1)];
    const edge=expand(raw,e);
    const skin=expand(raw,j===0?0:Math.min(.25,e-1.67));
    const decor=tones[j%tones.length];
    const apron=bronze?m.wood:m.pearl;
    const mat=[m.shop,m.bay,m.blue][decor%3];
    band(skin,low-.03,high-.55,mat);
    sides(skin,(a,b,i,w)=>{
      if(w<3.9)return;
      const f=front(a,b);
      const width=decor===2?w*.31:Math.min(3.95,w*.26);
      const x=(i%2===0?-1:1)*(w*.5-width*.61);
      const clad=bronze?m.wood:(decor===1?m.stone:m.ink);
      panel(g,f,[width,high-low-.76,.17],[x,(low+high-.76)/2,.025],clad);
      if(w>11.5){
        const number=Math.round(w/5.2);
        for(let n=1;n<number;n++){
          const u=w*(n/number-.5);
          if(Math.abs(x-u)>width*.5)panel(g,f,[.102,high-low-.62,.13],[u,(low+high-.62)/2,.042],m.dark);
        }
      }
    });
    plate(edge,high,.71,apron);
    // Three fine shadow lines in the white ceramic rainscreen.
    band(edge,high-.53,high-.484,m.grey,.023);
    band(edge,high-.082,high-.045,m.grey,.027);
    band(edge,high-.69,high-.648,m.night,.026);
    for(const path of apronRuns(k,edge,high)){
      k.stroke(path,high+.59,.633,.163,apron,.078);
      const line=path.map((_,i)=>offsetPoint(path,i,-.018));
      wall(g,line,high+.19,high+.227,bronze?m.bronze:m.grey,line,false);
      if(j===levels-1)continue;
      wall(g,path,high+.556,high+1.19,m.glass,path,false);
      wall(g,path,high+1.177,high+1.238,m.dark,path,false);
    }
    topRing=edge;
  }
  const top=lift+pitch[levels];
  if(garden)plate(expand(topRing,-.47),top+.13,.15,m.turf);
  return {ring:topRing,top};
}

export function service(k:Site,f:Face,y:number,w:number,d:number,h=2.05) {
  const {m,beam,plate}=k;
  const a=fillet(rect(f,0,0,w,d),Math.min(1.3,d*.21),3);
  plate(a,y+h,h+.02,m.vent);
  plate(expand(a,.14),y+h+.155,.2,m.pearl);
  const count=Math.max(1,Math.floor(w/4.2));
  for(let j=0;j<count;j++){
    const x=w*((j+.5)/count-.5);
    beam(f,x,y+h+.27,0,Math.min(2.7,w/count-.38),.27,d*.63,m.grey);
    beam(f,x,y+h+.42,0,Math.min(2.4,w/count-.6),.08,d*.5,m.ink);
  }
}

// The elongated rooflight is open to the arcade below. Set steel bars
// across the real rim and retain transparent panes inside the grid.
export function lantern(k:Site,f:Face,y:number,a:number,b:number,power=2.5) {
  const {m,g,trim,plate}=k;
  const ring=roundedPlan(f,a,b,power,48);
  k.band(ring,y-.55,y+.42,m.pearl);
  trim(ring,y+.53,.22,.31,m.dark);
  plate(expand(ring,-.065),y+.397,.063,m.low);
  const bars=(l:number,t:number,turn:boolean)=>{
    const count=Math.ceil(l/1.22);
    for(let i=1-count;i<count;i++){
      const u=l*i/count, v=t*Math.pow(1-Math.pow(Math.abs(i/count),power),1/power);
      const b1=turn?f(-v,y+.443,u):f(u,y+.44,-v);
      const b2=turn?f(v,y+.443,u):f(u,y+.44,v);
      g.beam(b1,b2,.087,m.dark);
    }
  };
  bars(a,b,false);bars(b,a,true);
  return ring;
}
