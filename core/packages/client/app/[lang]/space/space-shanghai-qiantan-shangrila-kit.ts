import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Vec3 } from './space-state';
import { block, length, planPoint, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bedding } from './space-shanghai-garden';
import { curtain } from './space-shanghai-curtain';
import { regentGlass, reflectivePool } from './space-shanghai-glass';
import { exteriorFinish } from './space-shanghai-finishes';
import { regentFinish } from './space-bund-regent-interiors-finish';

export const pi = Math.PI;
export const pair = [-1, 1] as const;
export const grade = .21;
export const garden = 24.2;
export const firstDeck = 29.2;
export const pitch = 3.54;
export const room = { x: 7.8 + 6 * 4.45, z: -1.25, w: 4.45, h: firstDeck + 14 * pitch };
export const lobby = { x: 51.2, z: 1.2, h: .04, ceiling: 7.94, left: 28.2, right: 74.2, rear: 24.2 };
export type Finish = THREE.Material;
export const samples = (n: number, f: (t: number) => Point): Plan =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));
export function quad(a: Point, b: Point, c: Point, n = 6) {
  return samples(n, t => [0, 1].map(i => (1-t)**2*a[i] + 2*t*(1-t)*b[i] + t*t*c[i]) as Point);
}
export function oval(x: number, z: number, u: number, v: number, n = 24) {
  return samples(n, t => [x + u*Math.cos(t*2*pi), z + v*Math.sin(t*2*pi)]).slice(0, -1);
}
export function closed(ring: Plan) { return ring.concat([ring[0]]); }

export function at(f: Face, x: number, y: number, z: number, a = 0): Face {
  const c = Math.cos(a), s = Math.sin(a);
  return (u,h,v = 0) => f(x+u*c-v*s, y+h, z+u*s+v*c);
}

// Survey U follows Haiyang West Road eastwards. Positive V is inland from
// the forecourt. All tools accept heights above the finished pavement.
export function shangriLaSite(lots: Lot, material: MaterialFactory, font: Font, section: 'facade'|'lobby'|'room'|{suffix:string; anchor:Point; glazing:number}) {
  const suffix = typeof section==='object' ? ' '+section.suffix : { facade: '', lobby: ' Lobby', room: ' River king' }[section];
  const anchor: Point = typeof section==='object' ? section.anchor : section === 'facade' ? [-2080,11142] : [-2161,11140];
  const site = block('Shangri-La Qiantan Shanghai' + suffix, anchor, lots, material);
  const { g, finish } = site;
  const base = site.outline(1546451607);
  const origin = base[9], w = length(base[5],base[4]);
  const c = (base[4][0]-base[5][0])/w, s = (base[4][1]-base[5][1])/w;
  const f: Face = (u,h,v=0) => [origin[0]+u*c-v*s,grade+h,origin[1]+u*s+v*c];
  const toSurvey = (p: Point): Point => {
    const x = p[0]-origin[0], z = p[1]-origin[1];
    return [x*c+z*s,z*c-x*s];
  };
  const interior = (role: Parameters<typeof regentFinish>[1], name: string, color: number,
    glow=.32, rough=.55, metal=.028) => regentFinish(finish(name,color,metal,rough,glow),role);
  const m = {
    pearl: exteriorFinish(finish('Folded aluminium',0xf1f2eb,.19,.33,.15),'aluminium'),
    shadow: finish('Cool aluminium return',0xafb9c5,.28,.36,.087),
    metal: finish('Mullions',0x39444b,.49,.34,.052),
    champagne: finish('Champagne accents',0xcda670,.52,.3,.173),
    script: finish('Gold letters',0xf5c374,.48,.29,1.32),
    panes: curtain(finish('Rippling curtain wall',0x365977,.25,.27,.003),'guestbay'),
    retail: curtain(finish('Podium storefront',0x49575e,.26,.29,.003),'entrance'),
    louvre: exteriorFinish(finish('Crown screen',0x697888,.47,.41,.072),'louvre'),
    clear: regentGlass(finish('Clear laminated glass',0xbccecd,.1,.17,.001)),
    water: reflectivePool(finish('Reflecting pool',0x263a3e,.18,.21,.005)),
    pavers: exteriorFinish(finish('Light granite paving',0xbab8b2,.04,.72,.074),'court'),
    road: exteriorFinish(finish('Drop off paving',0x706d68,.025,.79,.057),'tarmac'),
    decking: exteriorFinish(finish('Terrace',0xad825e,.024,.67,.089),'timber'),
    plant: bedding(finish('Hedges',0x46642b,0,.95,.073)),
    meadow: bedding(finish('Lawn',0x88ad45,0,.9,.09)),
    line: finish('Linear lighting',0xffdb9d,.015,.37,1.43),
    dark: interior('lacquer','Espresso lacquer',0x312423,.18,.34),
    oak: interior('oak','Tanned oak',0xc29971,.34,.49),
    walnut: interior('walnut','Walnut joinery',0x7d4e36,.27,.47),
    ivory: interior('solid','Warm plaster',0xf6ecdb,.39,.57),
    marble: interior('calacatta','Pale marble',0xf3ede5,.39,.31),
    stone: interior('tile','Terrazzo',0xd0c4b6,.34,.51),
    fabric: interior('cloth','Natural linen',0xd7c5ab,.37,.79),
    saddle: interior('velvet','Saddle leather',0xae633a,.32,.7),
    sage: interior('velvet','Sage silk',0x81966a,.33,.64),
    blue: interior('velvet','Blue grey velvet',0x7b9299,.31,.7),
    floor: interior('rug','River carpet',0xa2b0b0,.32,.8),
    cotton: interior('bed','Bedlinen',0xfff9f4,.41,.75),
    light: interior('shade','Opaline shades',0xffefd0,.91,.38),
    pink: interior('crystal','Magnolia glass',0xf3b7b7,.51,.28),
    mirror: interior('mirror','Mirror',0x51605e,.185,.147,.34),
    chrome: interior('metal','Plated fittings',0xc2c7c5,.23,.23,.59),
    terracotta: interior('lacquer','Tea service',0x9d3537,.25,.29),
  };
  const batch = () => {
    const group = site.group();
    for (const child of group.children as THREE.Mesh<THREE.BufferGeometry,Finish>[]) {
      if (!child.material.userData.spaceShaderKey?.startsWith('bund-regent-') || child.material===m.clear) continue;
      const { uv, normal, position } = child.geometry.attributes;
      for (let i=0;i<uv.count;i++) {
        // Indoor shaders use UV as diffuse visibility and local bounce.
        const [,d] = toSurvey([position.getX(i),position.getZ(i)]);
        const fromGlass = Math.abs(d-(typeof section==='object'?section.glazing:section==='room' ? room.z : lobby.z));
        const sky = Math.exp(-fromGlass/(section==='room'?3.2:9.1));
        uv.setXY(i,.77+.14*normal.getY(i)+.085*sky,.078+.081*sky);
      }
    }
    return group;
  };
  return { g, m, f, font, batch, toSurvey, base, hotel:site.outline(1546451606).map(toSurvey) };
}

export type ShangriLa = ReturnType<typeof shangriLaSite>;

export function tools(k: ShangriLa, f: Face = k.f) {
  const { g, m } = k;
  const [x,,z] = f(0,0), [u,,v] = f(1,0);
  const rotation = -Math.atan2(v-z,u-x);
  function solid(mat: Finish, pos: Vec3, geo: THREE.BufferGeometry) {
    g.add(geo.rotateY(rotation),mat,f(...pos));
  }
  function box(mat: Finish, pos: Vec3, size: Vec3, radius=0, angle=0, tilt=0) {
    const geo = radius>0 ?
      new RoundedBoxGeometry(...size,1,Math.min(radius,Math.min(...size)*.47)) : new THREE.BoxGeometry(...size);
    solid(mat,pos,geo.rotateX(tilt).rotateY(-angle));
  }
  const plate = (mat: Finish, ring: Plan, h: number, thickness: number, holes?: Plan[]) => {
    const project = (plan: Plan) => plan.map(([a,b])=>planPoint(f,a,b));
    g.extrude({points:project(ring),holes:holes?.map(project)},f(0,h-thickness)[1],thickness,mat);
  };
  function rod(mat: Finish, start: Vec3, end: Vec3, width: number, round=false, depth=width) {
    g.beam(f(...start),f(...end),width,mat,depth,round);
  }
  function drum(mat: Finish, pos: Vec3, r: number, h: number, base=r, n=14, aspect=1) {
    solid(mat,pos,new THREE.CylinderGeometry(r,base,h,n).scale(1,1,aspect));
  }
  function orb(mat: Finish, pos: Vec3, dims: Vec3, n=8) {
    solid(mat,pos,new THREE.SphereGeometry(1,n,Math.max(4,Math.floor(n*.65))).scale(...dims));
  }
  function strip(mat: Finish, path: Plan, bottom: number, top: number, unit=1, row=0, offset=0) {
    const track = (h:number)=>path.map(([a,b])=>f(a,h,b));
    ribbon(g,track(bottom),track(top),mat,(s,t)=>[offset+s/unit,row+t]);
  }
  function guard(path: Plan, h: number, height=1.17, spacing=2.3) {
    strip(m.clear,path,h+.024,h+height-.028);
    strip(m.metal,path,h,h+.079);
    for (let i=1;i<path.length;i++) {
      const a=path[i-1], b=path[i], n=Math.ceil(length(a,b)/spacing);
      rod(m.metal,[a[0],h+height,a[1]],[b[0],h+height,b[1]],.061);
      for(let j=0;j<n;j++) {
        const x=a[0]+(b[0]-a[0])*j/n, z=a[1]+(b[1]-a[1])*j/n;
        rod(m.metal,[x,h,z],[x,h+height,z],.041);
      }
    }
  }
  return { solid,box,plate,rod,drum,orb,strip,guard };
}
