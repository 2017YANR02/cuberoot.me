import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, planPoint, wordmark, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// SN-3, the short northern tower. Its 41 m end faces Century Avenue.
// Use the four vertices of way/899205734 without the closing point.
// All components share a single metre frame. Only bake the map rotation once.
export const anchor: Point = [1196.35, 2125.525];
export const azimuth = Math.atan2(8.65, 40);
export const pi = Math.PI, signs = [-1, 1] as const;
export const grade = .21, crown = grade + 100;
export const halfX = 20.46, halfZ = 28.155;
export const pitch = 4.5;
export const tourEnd = 3 * (2*halfZ/38);
export const floorAt = (physical: number) => grade + 10.8 + (physical - 3) * pitch;
// The registered 17F address is physically the 15th storey.
export const publicFloor = floorAt(15), studioFloor = floorAt(14);
export const lobbyHeight = 9.82;
export const steps = 25, rise = pitch / steps, tread = .302;
export const stairX = -14.15, stairWidth = 2.82, stairStart = -11.77;
export const stairEnd = stairStart - steps * tread;
export const well: Plan = [
  [stairX - 1.82, stairEnd], [stairX + 1.82, stairEnd],
  [stairX + 1.82, stairStart + .25], [stairX - 1.82, stairStart + .25],
];

export type Kit = ReturnType<typeof atelier>;
export type Frame = ReturnType<Kit['frame']>;
export type Batch = Members;

export function atelier(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Pudong Financial Plaza Tower 3', anchor, lots, material);
  const { g, finish } = site;
  const batch = (mat: THREE.Material) => new Members(g, mat);
  const m = {
    vision: batch(curtain(finish('Blue low-e insulated units', 0x52788b, .28, .233, .001), 'bluecap')),
    frit: batch(curtain(finish('Shadow box glass', 0x364f61, .36, .212, .002), 'laminate')),
    clear: batch(regentGlass(finish('View glass', 0xb6d1d9, .14, .12, .001))),
    silver: batch(finish('Anodised brise soleil', 0xc2ccd0, .41, .318, .086)),
    edge: batch(finish('Brushed stainless', 0xe1e3df, .48, .246, .222)),
    graphite: batch(finish('Gaskets and channels', 0x293640, .35, .307, .067)),
    louvre: batch(exteriorFinish(finish('Air intakes', 0x3b484e, .34, .423, .083), 'louvre')),
    glow: batch(finish('Ice white grazers', 0xb3e0f1, .094, .29, 1.03)),
    neon: batch(finish('Red channel lettering', 0xf12519, .082, .34, 1.76)),
    tile: batch(exteriorFinish(finish('Pale granite', 0xb3b1aa, .048, .61, .078), 'square')),
    black: batch(heritageFinish(finish('Basalt paving', 0x403f3e, .12, .35, .181), 'granite')),
    stone: batch(exteriorFinish(finish('Honed limestone', 0xe3dcd0, .073, .334, .252), 'marble')),
    timber: batch(heritageFinish(finish('Quarter cut oak', 0xbd9369, .049, .523, .22), 'wood')),
    ceiling: batch(finish('Chalk painted soffits', 0xe1e2df, .037, .686, .352)),
    lamp: batch(finish('Opal diffusers', 0xffebcd, .045, .236, 1.53)),
    ink: batch(finish('Black lacquer', 0x20212a, .153, .294, .21)),
    pearl: batch(finish('White enamel', 0xf7f6f1, .137, .198, .38)),
    chrome: batch(finish('Polished alloy', 0x869199, .632, .155, .162)),
    gold: batch(finish('Brass and trophies', 0xc4995a, .641, .24, .356)),
    red: batch(finish('Racing red', 0xb61f2b, .179, .33, .34)),
    rug: batch(regentFinish(finish('Graphite weave', 0x626771, .018, .832, .279), 'rug')),
    fabric: batch(regentFinish(finish('Dove grey cloth', 0xb7b4ae, .023, .782, .31), 'cloth')),
    ochre: batch(regentFinish(finish('Ochre upholstery', 0xdd9b33, .021, .76, .312), 'cloth')),
    leaf: batch(finish('Lobby foliage', 0x517440, .015, .782, .25)),
    display: batch(finish('Screens and instruments', 0x407081, .239, .189, .56)),
  };
  m.leaf.material.side = THREE.DoubleSide;
  m.frit.material.side = THREE.DoubleSide;
  m.silver.material.side = THREE.DoubleSide;
  function frame(x = 0, y = 0, z = 0, angle = 0) {
    const axis = localFace(x, z, angle);
    const p = (u: number, h: number, v = 0): Vec3 => axis(u, h+y, v);
    function at(u: number, h: number, v: number, turn = 0) {
      return frame(...p(u, h, v), angle+turn);
    }
    function add(b: Batch, shape: THREE.BufferGeometry, u = 0, h = 0, v = 0) {
      if (angle) shape.rotateY(-angle);
      g.add(shape, b.material, p(u,h,v));
    }
    function panel(b: Batch, l: number, r: number, low: number, high: number, v = 0,
      col = 0, row = 0, cols = 1, rows = 1) {
      b.quad(p(r,low,v),p(r,high,v),p(l,high,v),p(l,low,v),col,row,col+cols,row+rows);
    }
    // The same construction is used for lintels, casework and small fittings.
    // Constructing faces in the batch avoids thousands of BufferGeometry allocations.
    function box(b: Batch, u: number, h: number, v: number, w: number, height: number, depth: number) {
      const l=u-w/2, r=u+w/2, a=h-height/2, c=h+height/2, near=v+depth/2, far=v-depth/2;
      const A=p(l,a,far), B=p(r,a,far), C=p(r,a,near), D=p(l,a,near);
      const E=p(l,c,far), F=p(r,c,far), G=p(r,c,near), H=p(l,c,near);
      b.quad(A,E,F,B); b.quad(B,F,G,C); b.quad(C,G,H,D); b.quad(D,H,E,A);
      b.quad(E,H,G,F); b.quad(A,B,C,D);
    }
    function line(b: Batch, a: Vec3, c: Vec3, dia: number, sides = 4, depth = dia) {
      b.strut(p(...a), p(...c), dia, sides, depth);
    }
    function disk(b: Batch, u: number, h: number, v: number, radius: number, height: number,
      n = 12, base = radius) {
      add(b, new THREE.CylinderGeometry(radius, base, height, n), u,h,v);
    }
    function slab(b: Batch, points: Plan, base: number, height: number, holes: Plan[] = []) {
      const toSite = (q: Point) => planPoint(axis, q[0], q[1]);
      g.extrude({ points: points.map(toSite), holes: holes.map(ring => ring.map(toSite)) }, y+base, height, b.material);
    }
    function rounded(b: Batch, u: number, h: number, v: number, w: number, height: number, depth: number,
      radius: number, n = 2) {
      const ring: Plan = [];
      for (let j=0; j<4; j++) {
        const cx=u+(j===0 || j===3 ? 1 : -1)*(w/2-radius);
        const cz=v+(j<2 ? 1 : -1)*(depth/2-radius);
        for (let i=0; i<=n; i++) {
          const t=(j+i/n)*pi/2;
          ring.push([cx+radius*Math.cos(t),cz+radius*Math.sin(t)]);
        }
      }
      slab(b, ring, h-height/2, height);
    }
    function text(b: Batch, label: string, u: number, h: number, v: number, w: number, height: number, depth = .016) {
      wordmark(g,p,font,label,[u,h,v],w,height,b.material,{depth,curveSegments:2,weight:0,spacing:.058});
    }
    return { p, at, add, panel, box, line, disk, slab, rounded, text };
  }
  function assemble() {
    for (const part of Object.values(m)) part.flush();
    const group = site.group();
    const soft = new Set([m.fabric.material,m.rug.material,m.ochre.material]);
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, THREE.Material>[]) {
      if (soft.has(mesh.material)) {
        // The shared hotel cloth shader encodes ambient and bounce in UV.
        const {normal,uv} = mesh.geometry.attributes;
        for (let i=0; i<uv.count; i++) uv.setXY(i,.84+.092*normal.getY(i),.104+.035*normal.getY(i));
      }
      mesh.geometry.rotateY(azimuth);
    }
    return group;
  }
  return { frame, m, assemble };
}
