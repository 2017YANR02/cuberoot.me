import * as THREE from 'three';
import { block, localFace, onFace, removeCollinearCaps, type Face, type Lot, type Plan } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

// Local X runs along East Daming Road, Z from the street to the river.
// The surviving office's 28.08 x 38.18 m survey excludes the west tower.
export const halfWidth = 14.04, halfDepth = 19.09;
export const towerX = -14.48, towerZ = -5.32, towerRadius = 2.72;
export const moonZ = 15.72;
export const paving = .228, floor = .276, levels = [floor, 4.626, 9.05, 13.52, 17.32];
export const lightwell = -3.21;
export const plan = localFace(0, 0, 0);
export const west = (x: number, z = 0) => localFace(x, z, Math.PI / 2);
export const east = (x: number, z = 0) => localFace(x, z, -Math.PI / 2);
export const south = (z: number, x = 0) => localFace(x, z, 0);
export const north = (z: number, x = 0) => localFace(x, z, Math.PI);
export const pair = [-1, 1] as const;
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const rect = (x: number, z: number, a: number, b: number): Plan =>
  [[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]];
export type Mat = THREE.Material;
export type Yard = ReturnType<typeof yesongYard>;

export function arc(x: number, y: number, rx: number, ry: number, count = 16, start = 0, end = Math.PI): Plan {
  return seq(count+1).map(i => {
    const t = start + (end-start)*i/count;
    return [x+rx*Math.cos(t),y+ry*Math.sin(t)];
  });
}

export function yesongBlock(name: string, lots: Lot, material: MaterialFactory) {
  const { points: [ne,se,sw,nw] } = lots.get('way/446939505')!;
  const site = block(name, [
    (ne[0]+nw[0]+se[0]+sw[0])/4, (ne[1]+nw[1]+se[1]+sw[1])/4,
  ], lots, material);
  const angle = Math.atan2(ne[1]-nw[1]+se[1]-sw[1], ne[0]-nw[0]+se[0]-sw[0]);
  return { ...site, angle };
}

export function yesongYard(lots: Lot, material: MaterialFactory) {
  const site = yesongBlock('Yesong Shanghai Dock and Engineering Co', lots, material);
  const { g, finish, angle } = site;
  const heritage = (name: string, role: Parameters<typeof heritageFinish>[1], color: number,
    metal: number, rough: number, glow: number) => heritageFinish(finish(name,color,metal,rough,glow),role);
  const m = {
    brick: heritage('cleaned stock brick','brick',0xad644d,.022,.846,.061),
    red: heritage('pressed brick reveals','brick',0x904933,.022,.8,.045),
    voussoir: heritage('rubbed arch bricks','trim',0xb25c3a,.028,.812,.046),
    stone: heritage('buff cast stone','trim',0xd1bea3,.04,.68,.081),
    soffit: heritage('painted soffits','trim',0xe6d8c6,.033,.77,.123),
    iron: finish('black steel glazing bars',0x2c2929,.38,.41,.029),
    drain: finish('rainwater goods',0x493831,.38,.45,.023),
    roof: finish('black stainless roof sheet',0x46484f,.279,.54,.028),
    seams: finish('light on folded metal',0x54575b,.29,.52,.044),
    window: heritage('steel sash glass','window',0x3e4851,.227,.24,.061),
    sheer: heritage('daylit blinds','window',0x7f8485,.19,.31,.136),
    frosted: heritage('lantern glass','window',0xcacdc5,.17,.32,.219),
    occupied: heritage('evening desks','window',0x5c5852,.21,.29,.72),
    clear: regentGlass(finish('clear lights and doors',0x91acb8,.184,.128,.022)),
    glaze: finish('celadon glazed clay',0x638c79,.21,.29,.105),
    roll: finish('glazed roll tiles',0x83a08b,.231,.255,.152),
    jade: finish('painted bracket sets',0x305341,.1,.49,.098),
    lacquer: finish('oxblood lacquer',0x842e23,.15,.402,.138),
    brass: heritage('cast brass','bronze',0xc5995e,.548,.3,.27),
    paving: heritage('court flags','paving',0xbfb2a4,.04,.78,.084),
    pale: heritage('lime plaster','trim',0xe8ddc9,.017,.74,.18),
    floor: heritage('terrazzo','granite',0xc9bca7,.104,.467,.164),
    ebony: heritage('black marble inlay','granite',0x3b3c39,.137,.355,.147),
    timber: heritage('varnished teak','wood',0x804526,.056,.453,.195),
    navy: finish('blue porcelain and upholstery',0x28485a,.153,.37,.123),
    opal: finish('milk glass lights',0xffe6ba,.022,.35,1.72),
    light: finish('warm soffit lamps',0xffd69c,.07,.49,1.3),
    leaf: finish('palm fronds',0x47643b,.022,.84,.053),
  };
  m.leaf.side = THREE.DoubleSide;
  const batches = new Map<Mat, { p: number[]; uv: number[] }>();
  function patch(mat: Mat) {
    let b = batches.get(mat);
    if (!b) { b = {p:[],uv:[]}; batches.set(mat,b); }
    return b;
  }
  function tri(mat: Mat, a: Vec3, b: Vec3, c: Vec3) {
    const sheet = patch(mat);
    sheet.p.push(...a,...b,...c);
    sheet.uv.push(0,0, 1,0, .5,1);
  }
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3, u=0, v=0, w=1, h=1) {
    const sheet = patch(mat);
    sheet.p.push(...a,...b,...c,...a,...c,...d);
    sheet.uv.push(u,v, u+w,v, u+w,v+h, u,v, u+w,v+h, u,v+h);
  }
  // Positive width looks outward. Negative width gives an interior lining.
  function panel(f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat, lightY?: number, lightOffset=0) {
    const a = x-w/2, b = x+w/2, l = y-h/2, r = y+h/2;
    if (lightY === undefined) quad(mat, f(a,l,z), f(b,l,z), f(b,r,z), f(a,r,z));
    else quad(mat, f(a,l,z), f(b,l,z), f(b,r,z), f(a,r,z),256-w/2+lightOffset,256+l-lightY,w,h);
  }
  function top(f: Face, x: number, y: number, z: number, w: number, d: number, mat: Mat) {
    const a=x-w/2, b=x+w/2, l=z-d/2, r=z+d/2;
    quad(mat,f(a,y,r),f(b,y,r),f(b,y,l),f(a,y,l));
  }
  // Use only visible surfaces for repeated casement bars and relief bands.
  function box(f: Face, x: number, y: number, z: number, w: number, h: number, d: number,
    mat: Mat, faces: 'all'|'relief'|'rail'|'post'|'pier'|'beam' = 'all') {
    const a=x-w/2, b=x+w/2, l=y-h/2, r=y+h/2, near=z+d/2, far=z-d/2;
    panel(f,x,y,near,w,h,mat);
    if (faces==='all' || faces==='pier' || faces==='beam') panel(f,x,y,far,-w,h,mat);
    if (faces!=='post' && faces!=='pier') {
      top(f,x,r,z,w,d,mat);
      top(f,x,l,z,-w,d,mat);
    }
    if (faces!=='rail' && faces!=='beam') for (const side of pair) {
      const u=side===1?b:a, front=z+side*d/2, back=z-side*d/2;
      quad(mat,f(u,l,front),f(u,l,back),f(u,r,back),f(u,r,front));
    }
  }
  function skin(f: Face, profile: Plan, back: number, front: number, mat: Mat, holes: Plan[] = []) {
    const path = (p: Plan) => p.map(([x,y])=>new THREE.Vector2(x,y));
    const shape = new THREE.Shape(path(profile));
    for (const hole of holes) shape.holes.push(new THREE.Path(path(hole)));
    const geo = new THREE.ExtrudeGeometry(shape,{depth:front-back,bevelEnabled:false});
    removeCollinearCaps(geo);
    onFace(g,f,geo.translate(0,0,back),mat);
  }
  function arch(f: Face, x: number, y: number, z: number, rx: number, ry: number,
    w: number, d: number, mat: Mat, count=14, start=0, end=Math.PI) {
    const first=arc(x,y,rx,ry,count,start,end), last=arc(x,y,rx+w,ry+w,count,start,end);
    skin(f,[...first,...last.reverse()],z,z+d,mat);
  }
  function drum(f: Face, x: number, y: number, z: number, r: number, h: number,
    mat: Mat, upper=r, n=10) {
    g.add(new THREE.CylinderGeometry(upper,r,h,n),mat,f(x,y,z));
  }
  function ball(f: Face, x: number, y: number, z: number, rx: number, ry: number, rz: number, mat: Mat) {
    const l=f(0,0), r=f(1,0);
    const shape=new THREE.IcosahedronGeometry(1,mat===m.opal || mat===m.jade || mat===m.stone ? 1 : 0).scale(rx,ry,rz);
    g.add(shape.rotateY(-Math.atan2(r[2]-l[2],r[0]-l[0])),mat,f(x,y,z));
  }
  function finishSite() {
    for (const [mat,{p,uv}] of batches) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeVertexNormals();
      g.add(geo,mat);
    }
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.rotateY(-angle);
      mesh.geometry.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,quad,tri,panel,top,box,skin,arch,drum,ball,finishSite};
}
