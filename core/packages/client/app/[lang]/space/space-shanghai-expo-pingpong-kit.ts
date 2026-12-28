import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { waitanyuanFinish } from './space-bund-waitanyuan-finish';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';

export type Skin = THREE.Material;
export const ground = .21;
export const mezzanine = 4.76;
export const upper = 7.51;
export const roof = 18.85;
export const tau = Math.PI * 2;
export const origin: Point = [-2134.625, 6478.65];
// Museum coordinates follow the western edge of way/985832361. South is
// towards Jumen Road. The oblique entrance is a different line from the kerb.
export const yaw = Math.atan2(13.1, 61.8);
export const fall = 13.45 / 41.18;
export const southZ = (x: number) => 28.04 - fall*x;
export const entranceZ = (x: number) => 25.25 - fall*x;
export const facing = -Math.atan(fall);
export const facade = (x: number) => localFace(x, entranceZ(x), facing);
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 =>
  [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
export const lift = ([x,y,z]: Vec3, h: number): Vec3 => [x,y+h,z];
export const line = (n: number, at: (t: number) => Vec3) =>
  Array.from({length:n+1}, (_,i) => at(i/n));

export function museumKit(lots: Lot, material: MaterialFactory, font: Font, name = 'ITTF and China Table Tennis Museum') {
  const site = block(name, origin, lots, material);
  const {g, finish} = site;
  // The coloured aperture positions and the green approach are parcel-specific.
  // Do not silently apply this detailing to an updated or displaced outline.
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const outline = site.outline(985832361).map(([x,z]): Point => [c*x-s*z, s*x+c*z]);
  const corners: Plan = [[-20.57,-28.23],[-20.57,34.94],[20.62,21.49],[20.62,-28.19]];
  if (corners.some(([x,z])=>!outline.some(([u,v])=>Math.hypot(x-u,z-v)<.25))) {
    throw Error('Check the Jumen Road entrance against the revised museum footprint');
  }
  const m = {
    shell: exteriorFinish(finish('satin facade panels',0xd0d5da,.32,.403,.101),'aluminium'),
    steel: finish('aluminium edge trims',0xaebbc7,.48,.33,.147),
    chrome: exteriorFinish(finish('polished silver',0xe7e4db,.58,.25,.216),'silver'),
    gold: finish('openwork globe and gilding',0xd6a349,.53,.29,.29),
    slate: finish('ramp fascia and framing',0x425261,.33,.425,.122),
    dark: finish('recesses and track heads',0x191c25,.15,.73,.144),
    smoke: finish('solar control glass',0x335366,.38,.199,.137),
    clear: regentGlass(finish('shopfront and showcase glass',0xb4d1df,.098,.156,.038)),
    mint: finish('fritted balcony band',0x9cc3cb,.32,.286,.19),
    white: finish('plaster and mounts',0xedeae1,.053,.6,.279),
    stone: exteriorFinish(finish('polished foyer stone',0xc3bdb1,.15,.382,.3),'marble'),
    plaza: exteriorFinish(finish('granite approach',0xb8b7b3,.032,.74,.108),'terrace'),
    pool: reflectivePool(finish('sculpture basin',0x243943,.24,.2,.073)),
    turf: waitanyuanFinish(finish('bank planting',0x627d32,.015,.91,.068),'lawn'),
    green: finish('jade glazing and leaves',0x15895e,.134,.52,.258),
    red: finish('vermilion rubber and glass',0xc92d33,.111,.473,.291),
    blue: finish('ultramarine enamel',0x1262a0,.12,.435,.343),
    oak: finish('boxwood and pale oak',0xc6925c,.07,.54,.34),
    brown: finish('walnut and relief blocks',0x774733,.148,.542,.353),
    wine: finish('baize and velvet',0x842539,.051,.74,.297),
    dais: finish('gallery charcoal',0x34313b,.126,.584,.215),
    matte: finish('display panels',0x666977,.127,.518,.276),
    opal: galleryLight(finish('museum light boxes',0xffebcc,.063,.377,.96)),
    ice: galleryLight(finish('cool case lights',0xb2dcff,.063,.297,1.13)),
    amber: galleryLight(finish('lit relief tiles',0xedb16e,.057,.443,.561)),
  };
  for (const mat of Object.values(m)) mat.side = THREE.DoubleSide;

  // Thin sheets and sculptural folds share a single triangle buffer per
  // material. Orthogonal, metre-scaled UVs keep the slope and reveal faces
  // non-degenerate even on vertical and rounded portions of the facade.
  const batches = new Map<Skin, {pos:number[]; uv:number[]}>();
  function tri(mat: Skin, a: Vec3, b: Vec3, d: Vec3) {
    let batch = batches.get(mat);
    if (!batch) { batch = {pos:[],uv:[]}; batches.set(mat,batch); }
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2];
    const vx=d[0]-a[0], vy=d[1]-a[1], vz=d[2]-a[2];
    const width=Math.hypot(ux,uy,uz);
    const area=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx);
    if (!(area>1e-10)) throw Error('Invalid sheet in '+mat.name);
    batch.pos.push(...a,...b,...d);
    batch.uv.push(0,0,width,0,(ux*vx+uy*vy+uz*vz)/width,area/width);
  }
  function quad(mat: Skin, a: Vec3, b: Vec3, d: Vec3, e: Vec3) {
    tri(mat,a,b,e); tri(mat,e,b,d);
  }
  function strip(mat: Skin, a: Vec3[], b: Vec3[]) {
    for (let i=1;i<a.length;i++) quad(mat,a[i-1],a[i],b[i],b[i-1]);
  }
  function plane(mat: Skin, face: Face, x: number, y: number, z: number, w: number, h: number) {
    quad(mat,face(x-w/2,y-h/2,z),face(x+w/2,y-h/2,z),face(x+w/2,y+h/2,z),face(x-w/2,y+h/2,z));
  }
  function box(mat: Skin, x: number, y: number, z: number, w: number, h: number, d: number) {
    g.box([w,h,d],[x,y,z],mat);
  }
  function beam(mat: Skin, a: Vec3, b: Vec3, w: number, d=w) {
    g.beam(a,b,w,mat,d);
  }
  function tube(mat: Skin, points: Vec3[], radius: number, segments=points.length-1, sides=5, closed=false) {
    const curve = new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)),closed);
    g.add(new THREE.TubeGeometry(curve,segments,radius,sides,closed),mat);
  }
  function cylinder(mat: Skin, at: Vec3, r: number, h: number, n=12, top=r) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,at);
  }
  function orb(mat: Skin, at: Vec3, rx: number, ry=rx, rz=rx, n=10) {
    g.add(new THREE.SphereGeometry(1,n,Math.max(4,Math.floor(n*.6))).scale(rx,ry,rz),mat,at);
  }
  function finishMuseum() {
    for (const [mat,{pos,uv}] of batches) {
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    batches.clear();
    const group = site.group();
    for (const child of group.children as THREE.Mesh[]) child.geometry.rotateY(yaw);
    return group;
  }
  return {g,m,font,tri,quad,strip,plane,box,beam,tube,cylinder,orb,finishMuseum};
}
export type Museum = ReturnType<typeof museumKit>;
