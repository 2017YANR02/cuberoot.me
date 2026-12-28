import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  block, corners, length, localFace, panel, planPoint, wordmark,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { curtain } from './space-shanghai-curtain';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import type { Vec3 } from './space-state';

export type Hotel = ReturnType<typeof banyanSite>;
export type Finish = THREE.Material;
export const signs = [-1, 1] as const;
export const circle = 2 * Math.PI;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const ground = .24;
export const gallery = 5.28;
export const pitch = 3.8;
export const level = (n: number) => 10.65 + n * pitch;
export const roomIndex = 7;
export const guest = level(roomIndex);
export const deck = level(9);
export const radius = 24.5;
export const bearing = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const line = (a: Point, b: Point) => localFace(...a, bearing(a, b));
export const ring = (f: Face, path: Plan) => path.map(([x,z]) => planPoint(f,x,z));

// Local +Z always points out to the visitor on the facade, and towards
// the river inside the rooms. Encode rotation in geometry, never the root.
export function frame(f: Face, x: number, z: number, heading = 0, base = 0): Face {
  const [a,y,b] = f(x,base,z);
  const [u,,v] = f(x+1,base,z);
  const plane = localFace(a,b,heading+Math.atan2(v-b,u-a));
  return (s,h,out) => plane(s,h+y,out);
}

export function banyanSite(lots: Lot, material: MaterialFactory, font: Font) {
  // The 24.5 m arc is tangent to the two long sides of way/534041279.
  // The six surveyed river points lie within 24 cm of these tangents
  // and the circular arc. The hotel's narrow ends are deliberately unequal.
  const anchor:Point = [277.511076902,187.991316018];
  const site = block('Banyan Tree Shanghai On The Bund',anchor,lots,material);
  const { g, finish } = site;
  const p = site.outline(534041279);
  if (p.length !== 21 || Math.abs(length(p[1],p[2])-40.95) > .02 ||
      Math.abs(length(p[5],p[6])-41.53) > .02 || Math.abs(Math.hypot(...p[3])-radius) > .24) {
    throw Error('Review Banyan Tree guest wings against the updated Haiping Road survey');
  }
  const westAngle = bearing(p[1],p[2]), eastAngle = bearing(p[5],p[6]);
  const west = localFace(0,0,westAngle), east = localFace(0,0,eastAngle);
  const fan = (westAngle-eastAngle)/3;
  const arc = (i: number) => localFace(0,0,westAngle-fan*i);
  const hall = arc(1.5);
  const w = length(p[1],planPoint(west,0,radius))/7;
  const e = length(p[6],planPoint(east,0,radius))/6;
  const m = {
    river: curtain(finish('angled guest glazing',0x48606a,.31,.221,.015),'room'),
    dining: curtain(finish('restaurant windows',0x3e4c53,.32,.217,.023),'apartment'),
    clear: regentGlass(finish('clear vista glass',0x9fbfc7,.245,.157,.007)),
    water: reflectivePool(finish('dipping pools',0x7bb8b1,.27,.156,.389)),
    iron: finish('blackened mullions',0x252529,.421,.376,.043),
    bronze: heritageFinish(finish('braided bronze',0x6c4731,.387,.43,.119),'bronze'),
    brass: heritageFinish(finish('satin brass',0xca9e5c,.465,.362,.191),'bronze'),
    nickel: finish('bright metal',0xc9c5b8,.627,.194,.174),
    dark: heritageFinish(finish('honed basalt',0x3f3933,.093,.297,.112),'granite'),
    stone: heritageFinish(finish('warm cut stone',0xb68665,.055,.65,.067),'ashlar'),
    deck: heritageFinish(finish('teak flooring',0x886046,.038,.667,.134),'deck'),
    paving: heritageFinish(finish('forecourt',0xb5a58b,.051,.68,.102),'paving'),
    amber: heritageFinish(finish('backlit corridor',0x967552,.141,.398,.771),'display'),
    gold: finish('low amber light',0xffbe61,.091,.311,2.72),
    lamp: finish('rice paper light',0xffe6ba,.046,.438,2.18),
    mist: finish('mist blue reeds',0x3685ff,.219,.273,1.963),
    leaf: finish('bamboo',0x3b5735,.015,.823,.156),
    sage: finish('fresh shoots',0x84964d,.012,.826,.142),
    jade: finish('celadon glaze',0x29675c,.107,.486,.424),
    rose: finish('azaleas',0xc32c5e,.023,.567,.396),
    cane: heritageFinish(finish('woven cane',0xa27753,.044,.68,.162),'wood'),
    canvas: finish('parasol canvas',0xeee4cd,.029,.794,.165),
    walnut: regentFinish(finish('ebony panelling',0x673f2b,.066,.467,.385),'walnut'),
    maple: regentFinish(finish('blond timber',0xd3ae79,.04,.599,.467),'oak'),
    marble: regentFinish(finish('veined marble',0xf4e6ce,.044,.346,.561),'calacatta'),
    bed: regentFinish(finish('cotton and linen',0xfffaf2,.018,.816,.605),'bed'),
    linen: regentFinish(finish('tea silk',0xd1bba2,.021,.75,.501),'cloth'),
    rug: regentFinish(finish('woven runner',0xbda484,.025,.876,.387),'rug'),
  };
  for (const finish of [m.amber,m.leaf,m.sage,m.canvas,m.mist,m.rose]) finish.side = THREE.DoubleSide;

  const sources:Source[] = [];
  const light = ([x,y,z]: Vec3, power: number) => sources.push({x,y,z,power});
  const planes = new Map<Finish,{p:number[];uv:number[]}>();
  function quad(mat: Finish, a: Vec3,b: Vec3,c: Vec3,d: Vec3,u = 0,v = 0,w = 1,h = 1) {
    let batch = planes.get(mat);
    if (!batch) { batch = {p:[],uv:[]}; planes.set(mat,batch); }
    batch.p.push(...a,...b,...c,...a,...c,...d);
    batch.uv.push(u,v,u+w,v,u+w,v+h,u,v,u+w,v+h,u,v+h);
  }
  function wall(f: Face, x0: number,x1: number,y0: number,y1: number,z: number,mat: Finish,
    u = 0,v = 0,w = 1,h = 1) {
    quad(mat,f(x0,y0,z),f(x1,y0,z),f(x1,y1,z),f(x0,y1,z),u,v,w,h);
  }
  function top(f: Face, x0: number,x1: number,z0: number,z1: number,y: number,mat: Finish,
    cols = 1,rows = 1) {
    const w = (x1-x0)/cols, d = (z1-z0)/rows;
    for (let i=0;i<cols;i++) for (let j=0;j<rows;j++) {
      const x=x0+w*i,z=z0+d*j;
      quad(mat,f(x,y,z+d),f(x+w,y,z+d),f(x+w,y,z),f(x,y,z),x,z,w,d);
    }
  }
  // A capped railing or a post embedded in a slab only exposes four
  // long sides. Construct those faces directly to omit buried end caps.
  function post(f: Face,x: number,y: number,z: number,w: number,h: number,d: number,mat: Finish) {
    const a=x-w/2,b=x+w/2,left=z-d/2,right=z+d/2,u=y-h/2,v=y+h/2;
    wall(f,a,b,u,v,right,mat);
    wall(f,b,a,u,v,left,mat);
    quad(mat,f(a,u,left),f(a,u,right),f(a,v,right),f(a,v,left));
    quad(mat,f(b,u,right),f(b,u,left),f(b,v,left),f(b,v,right));
  }
  function plate(path: Plan, y: number, h: number, mat: Finish, holes: Plan[] = []) {
    g.extrude({points:corners(path),holes},y,h,mat);
  }
  function lid(path: Plan,y: number,mat: Finish,holes: Plan[] = []) {
    g.add(new THREE.ShapeGeometry(shanghaiShape({points:corners(path),holes})).rotateX(-Math.PI/2),mat,[0,y,0]);
  }
  function box(f: Face,x: number,y: number,z: number,w: number,h: number,d: number,mat: Finish) {
    panel(g,f,[w,h,d],[x,y,z],mat);
  }
  function beam(f: Face,a: Vec3,b: Vec3,w: number,mat: Finish,d = w) {
    g.beam(f(...a),f(...b),w,mat,d);
  }
  function detail(f: Face,x: number,y: number,z: number,geo: THREE.BufferGeometry,mat: Finish) {
    const yaw = bearing(planPoint(f,0),planPoint(f,1));
    g.add(geo.rotateY(-yaw),mat,f(x,y,z));
  }
  function soft(f: Face,x: number,y: number,z: number,w: number,h: number,d: number,r: number,
    mat: Finish,tip = 0, roll = 0) {
    const shape = new RoundedBoxGeometry(w,h,d,1,r).rotateX(tip).rotateZ(roll);
    detail(f,x,y,z,shape,mat);
  }
  function drum(f: Face,x: number,y: number,z: number,r: number,h: number,mat: Finish,
    upper = r,n = 12,open = false) {
    g.add(new THREE.CylinderGeometry(upper,r,h,n,1,open),mat,f(x,y,z));
  }
  function turn(f: Face,x: number,y: number,z: number,profile: Point[],mat: Finish,n = 18) {
    const lathe = new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),n);
    g.add(lathe,mat,f(x,y,z));
  }
  function logo(f: Face,text: string,x: number,y: number,z: number,w: number,h: number,
    mat: Finish = m.lamp,d = .033) {
    wordmark(g,f,font,text,[x,y,z],w,h,mat,{spacing:.119,weight:0,depth:d,curveSegments:2});
  }
  function finishHotel() {
    for (const [mat,{p,uv}] of planes) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const group = site.group();
    // Only the lobby, mezzanine and sample rooms use the two interior
    // radiance grids. The rest retain facade, glass and deck UVs in metres.
    const lit = new Set([m.walnut,m.maple,m.marble,m.bed,m.linen,m.rug]);
    const inside = new THREE.Group();
    for (const object of group.children as THREE.Mesh<THREE.BufferGeometry,Finish>[]) {
      if (!lit.has(object.material)) continue;
      const { position,uv } = object.geometry.attributes;
      for (let i=0;i<position.count;i++) {
        const y = position.getY(i);
        if (y<0 || (y>=12 && y<37) || y>=42.655) throw Error('Banyan light grid exceeded by '+object.name);
        uv.setXY(i,1,0);
      }
      inside.children.push(object);
    }
    bakeInterior(inside,sources);
    return group;
  }
  return { p,g,m,west,east,arc,hall,fan,w,e,light,quad,wall,top,plate,lid,box,post,beam,detail,
    soft,drum,turn,logo,finishHotel };
}
