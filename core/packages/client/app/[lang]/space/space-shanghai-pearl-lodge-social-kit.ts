import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, localFace, panel, type Face, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export const tau = 2*Math.PI, pair = [-1,1] as const;
export const axis = -.145, first = 219.55, third = 225.15, clear = 2.65;
export const rugHeight = .011;
// At a zero bearing, +u points at the eastern concrete shaft. +v is south.
const tower = localFace(0,0,axis);
export function frame(f: Face, u: number, y: number, v: number, a = 0): Face {
  const c = Math.cos(a), s = Math.sin(a);
  return (x,h,z=0) => f(u+c*x-s*z,y+h,v+s*x+c*z);
}
export const theatre = frame(tower,0,first,0);
export const salon = frame(tower,0,third,0);
export const along = (f: Face, [x,z]: Point, [u,v]: Point) =>
  frame(f,(x+u)/2,0,(z+v)/2,Math.atan2(v-z,u-x));

export function socialKit(lots: Lot, material: MaterialFactory) {
  const site = block('Pearl hotel cinema and glass salon',[-365,1280],lots,material);
  const { g, finish } = site;
  const room = (title: string, role: PeaceInteriorRole, color: number, metal = .035, rough = .66) =>
    peaceInteriorFinish(finish(title,color,metal,rough,.09),role);
  const m = {
    acoustic: room('Smoke taupe panels','silk',0x9b8786),
    soffit: room('Cove plaster','plaster',0xd8d4ce),
    velvet: room('Ink velvet','silk',0x222130),
    cream: room('Oat upholstery','silk',0xe5d4be,.031,.54),
    ink: room('Slate leather','silk',0x35303b,.047,.41),
    stone: room('Deep stone','nero',0x262932,.124,.227),
    porcelain: room('Honed porcelain','marble',0xeae6dc,.062,.41),
    gilt: room('Brushed gilt','brass',0xc59053,.6,.23),
    frost: finish('Ice white shells',0xeceae6,.106,.262,.193),
    black: finish('Graphite edges',0x161924,.184,.32,.085),
    silver: finish('Polished steel',0xc7ccd2,.72,.162,.213),
    nickel: finish('Satin metal',0x858995,.516,.307,.143),
    red: finish('Garnet enamel',0xb11e2a,.255,.187,.213),
    screen: finish('Blank projection surface',0xb2b4be,.102,.586,.186),
    leaf: room('Felt','silk',0x185450),
    blue: finish('Cobalt blue racks',0x2f87af,.08,.285,.181),
    wine: finish('Lacquered wine red',0x712546,.17,.255,.137),
    clear: regentGlass(finish('Clear glass',0xc8deeb,.078,.143,.002)),
    blush: regentGlass(finish('Blush glass',0xff64ab,.095,.159,.037)),
    wineGlass: regentGlass(finish('Glassware',0xe1eff8,.115,.127,.024)),
    warm: galleryLight(finish('Warm reveal',0xffdeb0,.052,.293,.947)),
    cool: galleryLight(finish('Cool reveal',0xc8eeff,.05,.25,.851)),
    iris: galleryLight(finish('Iris glass lamps',0xb979ee,.086,.218,.794)),
    lilac: galleryLight(finish('Cove floor',0xe99edc,.062,.31,.573)),
  };
  const batches = new Map<Mat, Members>();
  function batch(mat: Mat) {
    let b = batches.get(mat);
    if (!b) { b = new Members(g,mat); batches.set(mat,b); }
    return b;
  }
  const beam = (mat: Mat, a: Vec3, b: Vec3, w: number, count = 4, d = w) =>
    batch(mat).strut(a,b,w,count,d);
  const quad = (mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) =>
    batch(mat).quad(a,b,c,d);
  function add(f: Face, mat: Mat, centre: Vec3, geo: THREE.BufferGeometry, lean = 0) {
    if (lean) geo.rotateX(lean);
    const p = f(0,0,0), q = f(1,0,0);
    geo.rotateY(-Math.atan2(q[2]-p[2],q[0]-p[0]));
    g.add(geo,mat,f(...centre));
  }
  function box(f: Face, mat: Mat, size: Vec3, centre: Vec3, radius = 0, lean = 0) {
    if (!radius && !lean) return panel(g,f,size,centre,mat);
    const shape = radius ? new RoundedBoxGeometry(...size,1,Math.min(radius,.474*Math.min(...size)))
      : new THREE.BoxGeometry(...size);
    add(f,mat,centre,shape,lean);
  }
  function drum(mat: Mat, p: Vec3, r: number, h: number, n = 16, top = r) {
    g.add(new THREE.CylinderGeometry(top,r,h,n),mat,p);
  }
  function orb(f: Face, mat: Mat, p: Vec3, radii: Vec3, n = 12, lean = 0) {
    add(f,mat,p,new THREE.SphereGeometry(1,n,Math.ceil(n*.55)).scale(...radii),lean);
  }
  function lathe(f: Face, mat: Mat, p: Vec3, section: Point[], n = 20, stretch = 1) {
    const line = section.map(([r,y])=>new THREE.Vector2(r,y));
    add(f,mat,p,new THREE.LatheGeometry(line,n).scale(1,1,stretch));
  }
  // Thin inlaid rings and cylindrical fascias without redundant end caps.
  function strip(f: Face, mat: Mat, [x,y,z]: Vec3, r: number, w: number, n = 36,
    start = 0, end = tau, down = false) {
    const q = (d: number,t: number) => f(x+d*Math.cos(t),y,z+d*Math.sin(t));
    for (let i=0;i<n;i++) {
      const a = start+(end-start)*i/n, b = start+(end-start)*(i+1)/n;
      const s = down ? b : a, t = down ? a : b;
      quad(mat,q(r-w,s),q(r-w,t),q(r,t),q(r,s));
    }
  }
  const lights: Vec3[] = [], feet: Array<[Vec3,number,number]> = [];
  const light = (p: Vec3) => lights.push(p);
  const shade = (p: Vec3, u: number, v = u) => feet.push([p,u,v]);
  // UVs in the existing interior finishes carry incident sky and fixture
  // light. Keep the lower room's indirect light isolated from the mezzanine.
  function build() {
    for (const b of batches.values()) b.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,Mat>[]) {
      if (!mesh.material.userData.spaceShaderKey?.startsWith('bund-peace-interior-')) continue;
      const { position:p, normal:n, uv } = mesh.geometry.attributes;
      for (let i=0;i<p.count;i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const upper = y > third-.25;
        const h = y-(upper ? third : first);
        let glow = 0, contact = 1;
        for (const [lx,ly,lz] of lights) {
          if ((ly>third-.25)!==upper) continue;
          const dx=lx-x, dy=ly-y, dz=lz-z, d=dx*dx+dy*dy+dz*dz;
          if (d>14) continue;
          const dot=dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i);
          if (dot>0) glow+=dot*(1-d/14)/Math.pow(.39+d,1.5);
        }
        if (n.getY(i)>.81 && h<.093) for (const [[u,w,v],rx,rz] of feet) {
          if (Math.abs(y-w)>.1) continue;
          const d=((u-x)/rx)**2+((v-z)/rz)**2;
          contact=Math.min(contact,1-.84/(1+.56*d*d));
        }
        const exposure = (upper ? .68+.04*Math.max(0,Math.hypot(x,z)-2) : .583)
          * (1+.069*n.getY(i)-.181*Math.exp(-5*Math.max(h,0)));
        uv.setXY(i,exposure*contact,Math.min(.57,glow*(upper ? .22 : .27)));
      }
    }
    return group;
  }
  return { g, m, batch, beam, quad, box, add, drum, orb, lathe, strip, light, shade, build };
}
export type SocialKit = ReturnType<typeof socialKit>;
