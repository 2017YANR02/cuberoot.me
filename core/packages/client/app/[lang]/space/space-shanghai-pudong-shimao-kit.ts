import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import {
  block, corners, front, length, localFace, planPoint, wordmark,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { outlineLight } from './space-shanghai-outline-light';
import { plantMaterial } from './space-shanghai-planting';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

const origin: Point = [1137,3155];
const bearing = -22.8 * Math.PI/180;
export const pi = Math.PI, sides = [-1,1] as const;
export const ground = .30, plaza = .255;
export const storey = 4.2, level = (n: number) => 8.72+(n-3)*storey;
export const officeLevel = 17, office = level(officeLevel);
export const parapet = level(24)+1.54;
export const at = (p: Point, y: number): Vec3 => [p[0],y,p[1]];
export const range = (n: number) => Array.from({length:n}, (_,i)=>i);
export const polar = (x: number, z: number, r: number, a: number): Point => [x+r*Math.cos(a),z+r*Math.sin(a)];
export const ring = (x: number,z: number,r: number,n: number) => range(n).map(i=>polar(x,z,r,2*pi*i/n));
export const identity = localFace(0,0,0);

// The arc in front of the tree and three returns share tangents. Work in
// axes parallel to the two straight elevations. Each sample is a real
// transom junction, not a scaled copy of the triangular ground outline.
function profiles(survey: Plan) {
  const north = (survey[0][1]+survey[1][1])/2;
  const east = (survey[3][0]+survey[4][0])/2;
  const cx=19.96, cz=-13.93; // least squares centre through OSM stations 7 to 13
  const profile = (n: number) => {
    // The entrance is recessed. The overhang on the straight office sides
    // retreats more quickly than the rippling south face as the tower rises.
    const k = (24-n)/21;
    const x = east + (n ? .21+2.35*k : 0);
    const z = north - (n ? .33+2.75*k : 0);
    const radius = 39 + (n ? 1.37*k-.27 : 0);
    const nw=4.62, se=5.28, ne=6.45;
    const wz=z+nw, wx=cx-Math.sqrt((radius-nw)**2-(wz-cz)**2);
    const ex=x-se, ez=cz+Math.sqrt((radius-se)**2-(ex-cx)**2);
    const a=Math.atan2(ez-cz,ex-cx), b=Math.atan2(wz-cz,wx-cx)+2*pi;
    const line = (count: number,x0: number,z0: number,x1: number,z1: number): Plan =>
      range(count).map(i=>[x0+(x1-x0)*i/count,z0+(z1-z0)*i/count]);
    const arc = (count: number,x0: number,z0: number,r: number,t: number,end: number) =>
      range(count).map(i=>polar(x0,z0,r,t+(end-t)*i/count));
    const plan: Plan = [
      ...line(18,wx,z,x-ne,z),
      ...arc(8,x-ne,z+ne,ne,-pi/2,0),
      ...line(24,x,z+ne,x,ez),
      ...arc(7,ex,ez,se,0,a),
      ...arc(38,cx,cz,radius,a,b),
      ...arc(5,wx,wz,nw,b,1.5*pi),
    ];
    return {plan, radius, cx, cz, north:z, east:x};
  };
  return profile;
}

export function shimaoKit(lots: Lot, material: MaterialFactory, font: Font) {
  const {g,finish,group,outline} = block('Shanghai Shimao Tower',origin,lots,material);
  const survey = outline(1429697263);
  if (survey.length!==15 || Math.abs(length(survey[3],survey[4])-35.56)>.25 ||
      Math.abs(survey[9][1]-16.8)>.2) throw Error('Review the Shimao Tower footprint and the southern tree circle');
  const c=Math.cos(bearing), s=Math.sin(bearing);
  const toLocal=([x,z]: Point): Point => [x*c+z*s,z*c-x*s];
  const profile=profiles(survey.map(toLocal));
  const base=profile(0).plan;
  // Circumcentre of the existing footway 1429697267. The path stays in
  // the shared road layer. Keep the new tree and bronze work inside it.
  const tree=toLocal([1132.892-origin[0],3183.30-origin[1]]);
  const batch=(mat: THREE.Material)=>new Members(g,mat);
  const m={
    curtain:batch(curtain(finish('Low E blue grey glass',0x698599,.31,.21,.004),'laminate')),
    clear:batch(regentGlass(finish('Clear vision glass',0xb7d7de,.10,.116,.001))),
    pearl:batch(exteriorFinish(finish('Pearl aluminium ribbons',0xe1e3dc,.32,.34,.118),'aluminium')),
    bevel:batch(finish('Grey anodised reveals',0x818e95,.44,.36,.075)),
    edge:batch(outlineLight(finish('Grazing line on folds',0xfff1d2,.064,.43,1.54))),
    bronze:batch(heritageFinish(finish('Champagne bronze',0xae7655,.53,.275,.30),'bronze')),
    gold:batch(finish('Brushed gold channels',0xd9aa64,.57,.265,.97)),
    steel:batch(finish('Stainless steel',0xb8c2c6,.62,.217,.17)),
    frame:batch(finish('Charcoal anodised frames',0x28343b,.348,.34,.093)),
    dark:batch(finish('Carbon and dark leather',0x212325,.054,.433,.12)),
    marble:batch(exteriorFinish(finish('Grey cream marble',0xd4c8b8,.093,.29,.237),'marble')),
    white:batch(finish('Satin white panels',0xf3f0e8,.064,.396,.46)),
    ivory:batch(finish('Warm ivory lacquer',0xe0d8c9,.109,.44,.32)),
    light:batch(finish('Warm recessed light',0xffecd0,.035,.28,2.05)),
    oak:batch(heritageFinish(finish('Natural oak',0xd4af84,.069,.48,.295),'wood')),
    walnut:batch(heritageFinish(finish('Polished walnut',0x77452c,.058,.359,.255),'wood')),
    carpet:batch(finish('Pebble wool carpet',0x96918c,.019,.814,.187)),
    weave:batch(finish('Cross grain wool',0xaaa5a0,.016,.838,.176)),
    mat:batch(finish('Graphite entrance mat',0x565657,.014,.88,.137)),
    screen:batch(finish('Amber welcome screen',0xf0b45a,.063,.34,.843)),
    court:batch(exteriorFinish(finish('Paved forecourt',0xc1c0ba,.061,.645,.13),'court')),
    bark:batch(finish('Umber bark and mulch',0x68523f,.014,.886,.087)),
    green:batch(finish('Evergreen foliage',0x466231,.027,.756,.116)),
    lime:batch(finish('Ginkgo foliage',0x809b42,.018,.722,.118)),
    leaf:batch(plantMaterial(finish('Ginkgo branch cards',0xb5ce75,.019,.73,.118))),
  };
  m.green.material.side=m.lime.material.side=THREE.DoubleSide;
  function slab(mat: Members, p: Plan, bottom: number, top: number, holes?: Plan[]) {
    g.extrude({points:corners(p),holes},bottom,top-bottom,mat.material);
  }
  function frame(f: Face = identity) {
    const point=(x:number,z:number) => planPoint(f,x,z);
    function sub(x: number,z: number,angle=0): Frame {
      const t=localFace(x,z,angle);
      return frame((u,y,d=0)=>f(...t(u,y,d)));
    }
    function box(mat: Members,x: number,y: number,z: number,w: number,h: number,d: number) {
      const low=y-h/2, high=y+h/2;
      const plan: Plan=[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]];
      const p=plan.map(([u,v])=>f(u,low,v)), q=plan.map(([u,v])=>f(u,high,v));
      for(let i=0;i<4;i++) {
        const j=(i+1)%4;
        mat.quad(p[i],q[i],q[j],p[j]);
      }
      mat.quad(p[0],p[1],p[2],p[3]);
      mat.quad(q[3],q[2],q[1],q[0]);
    }
    function pane(mat: Members,left: number,right: number,low: number,high: number,z: number) {
      mat.quad(f(right,low,z),f(right,high,z),f(left,high,z),f(left,low,z));
    }
    function rod(mat: Members,a: Vec3,b: Vec3,d: number,steps=6) {
      mat.strut(f(...a),f(...b),d,steps);
    }
    function round(mat: Members,x: number,y: number,z: number,r: number,h: number,top=r,n=12) {
      g.add(new THREE.CylinderGeometry(top,r,h,n),mat.material,f(x,y,z));
    }
    function text(mat: Members,label: string,x: number,y: number,z: number,w: number,h: number,depth=.036) {
      wordmark(g,f,font,label,[x,y,z],w,h,mat.material,{depth,weight:0,curveSegments:3});
    }
    function floor(mat: Members,p: Plan,low: number,high: number) {
      slab(mat,p.map(([x,z])=>point(x,z)),low,high);
    }
    return {f,point,box,pane,rod,round,text,sub,floor};
  }
  type Frame = ReturnType<typeof frame>;
  function complete() {
    Object.values(m).forEach(b=>b.flush());
    const result=group();
    for(const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    result.userData.reconstruction = 'Shanghai Shimao Tower, 55 West Weifang Road. 23 storeys. Floor setbacks, crown height and interior fit-out estimated from site and leasing photographs.';
    return result;
  }
  return {g,m,tree,base,profile,frame,slab,complete,entry:frame(front(base[67],base[71]))};
}

export type Tower = ReturnType<typeof shimaoKit>;
export type Frame = ReturnType<Tower['frame']>;
