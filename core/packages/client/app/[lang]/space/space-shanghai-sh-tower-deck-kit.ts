import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, panel, planPoint, wordmark, type Face, type Lot } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { polar, towerCentre } from './space-shanghai-tower-layout';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The crown's inner ring girders pass through the 552.00 m structural
// slab. Finish the raised floor above the 552.10 m ties and their 120 mm radius.
export const lower = 546.5, platform = 547.475, upper = 552.243;
export const degree = Math.PI / 180;
// XZ bearing runs east, south, west, north. The local front faces the window.
export function radial(r: number, degrees: number) {
  const t = degrees * degree;
  return localFace(...polar(r,t), t-Math.PI/2);
}

export function frame(face: Face, u: number, d: number, turn = 0) {
  const [x,z] = planPoint(face,u,d);
  const [a,b] = planPoint(face,u+1,d);
  return localFace(x,z,Math.atan2(b-z,a-x)+turn);
}

export function deckKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Shanghai Tower observatory',towerCentre,lots,material);
  const { g,finish } = site;
  const m = {
    // The upholstery, porcelain and inlaid veneer share the ordinary Shanghai
    // finish family. Only the small backlit signs remain bright in daylight.
    porcelain: finish('ivory enamel',0xeee8de,.134,.313,.246),
    ceiling: exteriorFinish(finish('perforated aluminium',0x777b7a,.337,.426,.118),'aluminium'),
    stone: exteriorFinish(finish('polished stone',0x4c5052,.236,.239,.08),'marble'),
    pier: finish('pearl cladding',0xc8c7c3,.244,.386,.137),
    steel: finish('satin steel',0x969d9e,.526,.311,.14),
    shadow: finish('blackened steel',0x1a2024,.293,.411,.072),
    brass: finish('champagne brass',0xd3a465,.538,.294,.234),
    glass: regentGlass(finish('clear balustrades',0xb3cccd,.162,.164,.001)),
    cove: galleryLight(finish('opal lenses',0xffe5be,.112,.37,1.83)),
    white: galleryLight(finish('backlit letters',0xfff9ed,.083,.349,1.29)),
    leather: finish('saddle leather',0xbc6037,.037,.523,.177),
    oak: finish('oiled beech',0xc1925b,.099,.466,.137),
    walnut: finish('stained ash',0x50302b,.093,.382,.127),
    red: finish('vermilion',0xd64230,.116,.447,.212),
    orange: finish('apricot',0xf58a2f,.122,.434,.265),
    yellow: finish('lemon',0xf5d859,.081,.491,.228),
    blue: finish('sky blue',0x609aca,.092,.391,.251),
    mauve: finish('wisteria',0xc9adcd,.069,.451,.252),
    sage: finish('foliage',0x78914b,.036,.747,.131),
    leaf: finish('fern',0x395839,.026,.746,.098),
  };
  const tubes = new Map<THREE.Material,Members>();
  function member(mat: THREE.Material) {
    if (!tubes.has(mat)) tubes.set(mat,new Members(g,mat));
    return tubes.get(mat)!;
  }
  function box(f: Face, mat: THREE.Material, w: number, h: number, d: number,
    u: number, y: number, z = 0) {
    panel(g,f,[w,h,d],[u,y,z],mat);
  }
  function cylinder(f: Face, mat: THREE.Material, u: number, y: number, z: number,
    bottom: number, top: number, h: number, sides = 16) {
    g.add(new THREE.CylinderGeometry(top,bottom,h,sides),mat,f(u,y,z));
  }
  function sign(f: Face, mat: THREE.Material, text: string, p: Vec3, w: number, h: number) {
    wordmark(g,f,font,text,p,w,h,mat,{weight:0,depth:.007,curveSegments:h < .08 ? 1 : 2,spacing:.053});
  }
  function fixture(p: Vec3, r = .082) {
    const [x,y,z] = p;
    const ring = member(m.shadow), lens = member(m.cove);
    ring.strut([x,y,z],[x,y-.042,z],2*r,12);
    const point = (i: number, scale: number): Vec3 =>
      [x+r*scale*Math.cos(i*Math.PI/6),y-.042,z+r*scale*Math.sin(i*Math.PI/6)];
    for (let i=0; i<12; i++) {
      ring.quad(point(i,1),point(i+1,1),point(i+1,.68),point(i,.68));
      lens.triangle(point(i,0),point(i,.68),point(i+1,.68));
    }
  }
  return { g,m,member,box,cylinder,sign,fixture, build() {
    for (const batch of tubes.values()) batch.flush();
    return site.group();
  } };
}
export type DeckKit = ReturnType<typeof deckKit>;
