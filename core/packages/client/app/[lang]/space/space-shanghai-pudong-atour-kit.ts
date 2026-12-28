import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, wordmark, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Vec3 } from './space-state';

// Along Pucheng Road to the south-east, then out towards the pavement.
// The west wall of this particular parcel is the street elevation.
export const pavement = .21;
export const foyer = pavement + 8 * .145;
export const second = 5.35;
export const garden = 8.58;
export const guestX = 10.36;
export const guestZ = -8.36;
export const roomWidth = 3.89;
export const roomDepth = 6.52;
export const roomHeight = 2.69;
export const way = 1429697292;

export function atourKit(lots: Lot, material: MaterialFactory, font: Font) {
  const base = lots.get('way/' + way)!.points[0];
  const site = block('Atour X Pucheng Road', base, lots, material);
  const { g, finish } = site;
  const outline = site.outline(way);
  const [dx, dz] = outline[1], heading = Math.atan2(dz,dx);
  const c = Math.cos(heading), s = Math.sin(heading);
  const ring: Plan = outline.map(([x,z]) => [c*x+s*z,c*z-s*x]);
  if (ring.length !== 6 || Math.abs(ring[1][0]-39.34) > .2 || Math.abs(ring[4][1]+34.44) > .2) {
    throw Error('Pucheng Road shopfront and hotel return no longer match the lot');
  }
  const inside = (name:string, role:PeaceInteriorRole, color:number, metal:number, rough:number, light=.12) =>
    peaceInteriorFinish(finish(name, color, metal, rough, light), role);
  const m = {
    stucco: heritageFinish(finish('Light grey rendered walls', 0xcacacc, .02, .74, .036), 'trim'),
    stone: heritageFinish(finish('Basalt entrance', 0x55505a, .13, .56, .07), 'granite'),
    path: heritageFinish(finish('Pucheng sidewalk', 0x938d87, .023, .65, .058), 'paving'),
    shadow: finish('Shadow gaps and roof felt', 0x27292f, .09, .68, .039),
    pane: heritageFinish(finish('Blue grey window', 0x304353, .23, .26, .025), 'window'),
    occupied: heritageFinish(finish('Curtained room', 0x665746, .21, .24, .43), 'window'),
    glass: regentGlass(finish('Clear sliding panels', 0xbccfdc, .065, .109, .001)),
    frame: finish('Charcoal powder coat', 0x323339, .48, .33, .075),
    leaf: finish('Hedge and canopy', 0x48683e, .012, .83, .099),
    twig: finish('Plane tree bark', 0x655038, .021, .91, .06),
    sage: finish('Sunlit foliage', 0x899966, .015, .8, .115),
    steel: inside('Brushed stainless steel','brass',0x9ca4b0,.71,.23),
    rose: inside('Rose gold trim','brass',0xd4a070,.63,.24,.17),
    wall: inside('Warm white plaster','plaster',0xf4ede5,.04,.64),
    tile: inside('Terrazzo floor','marble',0xdcd9d6,.06,.34),
    grey: inside('Grey terrazzo stripes','marble',0x8d8e96,.08,.32),
    oak: inside('Pale oak grain','walnut',0xd7c6b7,.05,.44),
    textile: inside('Dove grey soft furnishings','silk',0xbab5ba,.015,.83,.155),
    linen: inside('White linen','silk',0xfffdfa,.01,.84,.16),
    plum: inside('Violet lacquer','plaster',0x885792,.22,.29,.18),
    citrus: inside('Amber upholstery','silk',0xe88743,.04,.61,.22),
    midnight: inside('Dark piano finish','plaster',0x33313e,.34,.26,.086),
    white: inside('White channel letters','wick',0xf4f1ff,.065,.22,1.62),
    warm: inside('Warm white diffuser','opal',0xffdaaa,.052,.28,1.53),
    uv: inside('Orchid linear lights','opal',0xaf55ff,.055,.25,1.48),
  };
  // Diffuse lamp return for the existing interior finishes, stored in UV0.
  // No extra scene lights, network assets or new material bindings.
  const spots: Vec3[] = [];
  const build = () => {
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const { geometry, material: mat } = mesh;
      if (String(mat.userData.spaceShaderKey).startsWith('bund-peace-interior-')) {
        const { position:p, normal:n, uv } = geometry.attributes;
        for (let i=0;i<p.count;i++) {
          const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
          const floor = y>garden-.1 ? garden : foyer;
          let bounce=0;
          for (const a of spots) {
            const dx=a[0]-x, dy=a[1]-y, dz=a[2]-z;
            const d=dx*dx+dy*dy+dz*dz;
            if (d>14 || (a[1]>garden)!==(y>garden-.1)) continue;
            const incidence=dx*n.getX(i)+dy*n.getY(i)+dz*n.getZ(i);
            bounce+=Math.max(0,incidence)*(1-d/14)/Math.pow(.52+d,1.5);
          }
          const contact = .12*Math.exp(-Math.abs(y-floor)*4.7);
          const day = floor===garden ? .125*Math.max(0,1-Math.abs(z-guestZ)*.2) : 0;
          uv.setXY(i, Math.min(1,.87+.068*n.getY(i)-contact+day), Math.min(.5,.026+bounce*.26));
        }
      }
      geometry.rotateY(-heading);
    }
    return group;
  };
  return { g, m, ring, font, spots, build };
}
export type Hotel = ReturnType<typeof atourKit>;
type Mat = THREE.Material;

// Place a set of fittings in its own orthogonal room or on an angled return.
// All transforms act on the geometry, never on separate scene graph nodes.
export function room(h: Hotel, ox=0, oy=0, oz=0, heading=0) {
  const {g,m,font,spots} = h;
  const basis=localFace(ox,oz,heading);
  const p=(x:number,y:number,z:number):Vec3 => basis(x,oy+y,z);
  const add=(mat:Mat, geo:THREE.BufferGeometry, x:number,y:number,z:number, turn=0) => {
    if (turn+heading) geo.rotateY(-turn-heading);
    g.add(geo,mat,p(x,y,z));
  };
  function box(mat:Mat,w:number,h:number,d:number,x:number,y:number,z:number,r=0,turn=0) {
    const geo = r ? new RoundedBoxGeometry(w,h,d,1,Math.min(r,Math.min(w,h,d)*.44)) :
      new THREE.BoxGeometry(w,h,d);
    add(mat,geo,x,y,z,turn);
  }
  function span(mat:Mat,x0:number,x1:number,y0:number,y1:number,z0:number,z1:number) {
    box(mat,x1-x0,y1-y0,z1-z0,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5);
  }
  function extrude(mat:Mat,plan:Plan,y:number,depth:number) {
    const points=plan.map(([x,z]):[number,number]=>{
      const [u,,v]=p(x,0,z);
      return [u,v];
    });
    g.extrude({points},oy+y,depth,mat);
  }
  function disc(mat:Mat,r:number,height:number,x:number,y:number,z:number,n=12,top=r) {
    add(mat,new THREE.CylinderGeometry(top,r,height,n),x,y,z);
  }
  function orb(mat:Mat,rx:number,ry:number,rz:number,x:number,y:number,z:number,detail=0) {
    add(mat,new THREE.IcosahedronGeometry(1,detail).scale(rx,ry,rz),x,y,z);
  }
  function pane(mat:Mat,w:number,height:number,x:number,y:number,z:number,turn=0) {
    add(mat,new THREE.PlaneGeometry(w,height),x,y,z,turn);
  }
  function rod(mat:Mat,a:Vec3,b:Vec3,d:number,round=false) {
    g.beam(p(...a),p(...b),d,mat,d,round);
  }
  function text(mat:Mat, label:string, x:number,y:number,z:number,w:number,height:number,depth=.018) {
    wordmark(g,basis,font,label,[x,y+oy,z],w,height,mat,{depth,weight:0,curveSegments:3,spacing:.045});
  }
  function spot(x:number,y:number,z:number) { spots.push(p(x,y,z)); }
  function down(x:number,y:number,z:number,r=.063) {
    disc(m.midnight,r,.017,x,y-.008,z,12);
    disc(m.warm,r*.76,.008,x,y-.02,z,12);
    spot(x,y-.14,z);
  }
  // Low, flared metal foot, single stem, circular top.
  function table(x:number,y:number,z:number,r:number,top:Mat) {
    disc(m.midnight,.227,.033,x,y+.017,z,16,.189);
    disc(m.steel,.043,.677,x,y+.363,z,10,.028);
    disc(top,r,.039,x,y+.713,z,24);
  }
  function flowers(x:number,y:number,z:number,scale=1) {
    disc(m.steel,.071*scale,.144*scale,x,y+.072*scale,z,8,.043*scale);
    for(let i=0;i<5;i++) {
      const u=x+.122*scale*Math.sin(i*2.4),v=z+.091*scale*Math.cos(i*2.4);
      const t=y+(.301+i*.029)*scale;
      rod(m.leaf,[x,y+.097*scale,z],[u,t,v],.006*scale);
      orb(m.sage,.031*scale,.018*scale,.024*scale,(x+u)/2,t-.074*scale,(z+v)/2);
      orb(i%3 ? m.wall : m.citrus,.039*scale,.031*scale,.038*scale,u,t,v);
    }
  }
  return {g,m,p,add,box,span,extrude,disc,orb,pane,rod,text,spot,down,table,flowers};
}
export type Fittings = ReturnType<typeof room>;

