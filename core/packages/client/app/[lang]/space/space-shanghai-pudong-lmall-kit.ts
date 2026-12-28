import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { block, localFace, planPoint, wordmark, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The eastern 155 m wall is the long straight datum. In plan its midpoint is
// 42 m east of the origin. All fittings share the same axes as the skylight.
export const azimuth = Math.atan2(29.2, 152.7);
const c = Math.cos(azimuth), s = Math.sin(azimuth);
export const anchor: Point = [1190.7-42*c, 2247.75+42*s];
export const grade = .21, crown = grade + 74;
export const pi = Math.PI, signs = [-1, 1] as const;
export type Shop = ReturnType<typeof concourse>;
export type Frame = ReturnType<Shop['frame']>;
export type Batch = Members;

export function ellipse(x: number, z: number, a: number, b: number, n = 40): Plan {
  return Array.from({length:n}, (_,i) => [x+a*Math.cos(2*pi*i/n),z+b*Math.sin(2*pi*i/n)]);
}

export function concourse(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Lujiazui Centre L+Mall', anchor, lots, material);
  const {g, finish} = site;
  const outline: Plan = site.outline(899205736).map(([x,z]) => [x*c-z*s,x*s+z*c]);
  const batch = (m: THREE.Material) => new Members(g, m);
  const m = {
    folded: batch(exteriorFinish(finish('Folded silver alloy',0xc2c8c9,.44,.316,.136),'aluminium')),
    return: batch(exteriorFinish(finish('Anodised folds',0x98a6b1,.38,.386,.106),'aluminium')),
    bright: batch(finish('Satin stainless steel',0xdee3e6,.46,.219,.189)),
    frame: batch(finish('Metal framing',0x34404b,.323,.318,.104)),
    vent: batch(exteriorFinish(finish('Plant screens',0x61717b,.354,.439,.096),'louvre')),
    dark: batch(heritageFinish(finish('Honed charcoal stone',0x323539,.13,.333,.17),'granite')),
    paving: batch(exteriorFinish(finish('Forecourt granite',0xb6b4ae,.057,.627,.106),'square')),
    showcase: batch(curtain(finish('Shopfront units',0x586e79,.262,.198,.002),'boutique')),
    clear: batch(regentGlass(finish('Laminated glazing',0xbed9de,.139,.168,.008))),
    brass: batch(finish('Champagne bronze',0xd1a667,.567,.233,.304)),
    stone: batch(exteriorFinish(finish('Polished limestone',0xe0dcd4,.076,.297,.283),'marble')),
    sky: batch(finish('Pearl white cladding',0xf5f5f0,.127,.295,.379)),
    ceiling: batch(finish('Suspended ceiling',0xdadbd7,.043,.613,.299)),
    ink: batch(finish('Ebony lacquer',0x22212a,.208,.247,.19)),
    oak: batch(heritageFinish(finish('French oak',0xb48c66,.045,.481,.286),'wood')),
    gold: batch(finish('Warm edge light',0xffde9f,.081,.311,1.107)),
    lamp: batch(finish('Opal luminaires',0xffefdc,.068,.263,1.64)),
    ice: batch(finish('Cool white glints',0xc2ecff,.074,.263,1.252)),
    blue: batch(finish('Sky vault',0x203868,.179,.406,.539)),
    azure: batch(finish('Cerulean enamel',0x4089bb,.19,.297,.508)),
    coral: batch(finish('Vermilion lacquer',0xcc3f33,.12,.364,.394)),
    rose: batch(finish('Rose leather',0xe4a598,.11,.442,.32)),
    leaf: batch(finish('Glossy foliage',0x497248,.025,.628,.214)),
    sage: batch(finish('New growth',0x93a764,.023,.673,.214)),
    teak: batch(exteriorFinish(finish('Garden deck',0xa79177,.048,.548,.119),'timber')),
  };
  m.leaf.material.side = m.sage.material.side = m.showcase.material.side = THREE.DoubleSide;
  function frame(x = 0, y = 0, z = 0, angle = 0) {
    const axis = localFace(x,z,angle);
    const p = (u: number, h: number, v = 0): Vec3 => axis(u,h+y,v);
    function at(u: number, h: number, v: number, turn = 0) {
      return frame(...p(u,h,v),angle+turn);
    }
    function add(b: Batch, geo: THREE.BufferGeometry, u: number, h: number, v: number) {
      if (angle) geo.rotateY(-angle);
      g.add(geo,b.material,p(u,h,v));
    }
    function sheet(b: Batch, left: number, right: number, low: number, high: number, v = 0) {
      b.quad(p(right,low,v),p(right,high,v),p(left,high,v),p(left,low,v),left,low,right,high);
    }
    function box(b: Batch, u: number, h: number, v: number, w: number, height: number, depth: number) {
      const l=u-w/2, r=u+w/2, a=h-height/2, c=h+height/2, near=v+depth/2, far=v-depth/2;
      const A=p(l,a,far), B=p(r,a,far), C=p(r,a,near), D=p(l,a,near);
      const E=p(l,c,far), F=p(r,c,far), G=p(r,c,near), H=p(l,c,near);
      b.quad(A,E,F,B); b.quad(B,F,G,C); b.quad(C,G,H,D); b.quad(D,H,E,A);
      b.quad(E,H,G,F); b.quad(A,B,C,D);
    }
    function line(b: Batch, a: Vec3, c: Vec3, dia: number, sides = 4, depth = dia) {
      b.strut(p(...a),p(...c),dia,sides,depth);
    }
    function disk(b: Batch, u: number, h: number, v: number, radius: number, height: number,
      n = 12, base = radius, open = false) {
      add(b,new THREE.CylinderGeometry(radius,base,height,n,1,open),u,h,v);
    }
    function slab(b: Batch, points: Plan, base: number, height: number, holes: Plan[] = []) {
      const toSite = (q: Point) => planPoint(axis,q[0],q[1]);
      g.extrude({points:points.map(toSite),holes:holes.map(ring => ring.map(toSite))},y+base,height,b.material);
    }
    function text(b: Batch, label: string, u: number, h: number, v: number, w: number,
      height: number, depth = .028, slant = 0) {
      wordmark(g,p,font,label,[u,h,v],w,height,b.material,{depth,slant,curveSegments:2,weight:0,spacing:.041});
    }
    return {p,at,add,sheet,box,line,disk,slab,text};
  }
  // This particular way winds clockwise. The street is on the positive v
  // side of each shop front. Entrances, glass and paving use the same cut.
  const faces = outline.map(([x,z],i) => {
    const [a,b] = outline[(i+1)%outline.length];
    const span = Math.hypot(a-x,b-z);
    return { f:frame((x+a)/2,grade,(z+b)/2,Math.atan2(b-z,a-x)), span };
  });
  function assemble() {
    for (const b of Object.values(m)) b.flush();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh[]) mesh.geometry.rotateY(azimuth);
    return group;
  }
  return {m,outline,faces,frame,assemble};
}
