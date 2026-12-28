import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, front, length, onFace, panel, planPoint, removeCollinearCaps, ribbon,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';
import { heritageFinish } from './space-bund-heritage-finish';

export type Mat = THREE.Material;
export type Yard = ReturnType<typeof asiaMasonry>;
export const sides = [-1, 1];
export const each = (n: number) => Array.from({ length: n }, (_, i) => i);
export const pitch = 5.24;
export const axes = [-pitch, 0, pitch];
export const centre = 7.76; // half-width between the two projecting end bays
export const inset = -.64;
export const shadow = -3.57;
export const upperDeck = 20.36;
export const coping = 30.54;
export const bevel = 2.58;
export const plinth = .1285;

// Local x is always left to right as seen from the street. Use one outline
// for an arched opening, its deep returns, fanlight and voussoirs.
export const rect = (x: number, lo: number, hi: number, w: number): Plan =>
  [[x-w/2,lo], [x+w/2,lo], [x+w/2,hi], [x-w/2,hi]];
export function arc(x: number, y: number, r: number, a = -Math.PI/2, b = Math.PI/2, n = 16): Plan {
  return each(n+1).map(i => {
    const t = a + (b-a)*i/n;
    return [x + r*Math.sin(t), y + r*Math.cos(t)];
  });
}
export function arch(x: number, lo: number, spring: number, r: number): Plan {
  return [[x-r,lo], [x+r,lo], ...arc(x,spring,r).reverse()];
}
export function asiaMasonry(lots: Lot, material: MaterialFactory, font: Font) {
  const id = 178410323;
  const points = lots.get('way/' + id)!.points;
  const { g, outline, finish, group } = block('Asia Building', between(points[0],points[2],.5), lots, material);
  g.group.position.y = -.44;
  const [nw, sw, se, ne] = outline(id);
  // The mapping polygon ends in a square corner. In the photographs a
  // full-height, single-window 45-degree face joins the two frontages.
  const e = between(se,ne,bevel/length(se,ne));
  const s = between(se,sw,bevel/length(se,sw));
  function edge(a: Point,b: Point) {
    return { f:front(a,b), half:length(a,b)/2 };
  }
  const east = edge(ne,e), south = edge(s,sw), corner = edge(e,s);
  const west = edge(sw,nw), north = edge(nw,ne);
  // The roof slab and every moulding follow the same jog in the plan.
  const recess = (f: Face) => [
    planPoint(f,centre),planPoint(f,centre,inset),planPoint(f,-centre,inset),planPoint(f,-centre),
  ];
  const plan = [ne,...recess(east.f),e,s,...recess(south.f),sw,nw];

  const paint = (role: Parameters<typeof heritageFinish>[1], label: string, color: number,
    light = .056, metal = .022, rough = .82) => heritageFinish(finish(label,color,metal,rough,light),role);
  const m = {
    granite: paint('granite','pink granite',0xb5a293,.049),
    limestone: paint('granite','channelled wall',0xd2c9bb,.057),
    stucco: paint('granite','parapet render',0xcabfb0,.05),
    cut: paint('trim','dressed stone',0xc4b5a2,.063),
    lip: paint('trim','projecting edges',0xe0d6c3,.092),
    shaft: paint('column','Ionic order',0xd7c5b3,.061),
    shade: paint('granite','arcade walls',0x938575,.038),
    joint: finish('stone joints',0x695e55,.055,.9,.033),
    iron: paint('bronze','blackened iron',0x28282a,.038,.43,.417),
    zinc: paint('bronze','cast metal',0x625d58,.052,.42,.54),
    brass: paint('bronze','incised bronze',0xa77945,.16,.54,.34),
    cool: paint('window','steel windows',0x415465,.026,.17,.263),
    blue: paint('window','river glazing',0x5b7281,.042,.21,.297),
    lit: paint('window','occupied rooms',0x786956,.443,.17,.314),
    glass: paint('display','museum windows',0xc5bfae,.349,.114,.384),
    cream: paint('display','foyer plaster',0xefbc83,.371,.024,.721),
    light: paint('display','warm lamps',0xffe1ac,2.21,.049,.293),
    red: finish('runner',0x9b2f29,.055,.858,.18),
    white: finish('enamel',0xe9e8de,.082,.591,.39),
    enamel: finish('street numbers',0x176199,.092,.46,.551),
    aqua: finish('window inlay',0x22969a,.12,.363,.662),
    clear: architecturalGlass(finish('clear screens',0xabc3cf,.07,.143,.001)),
    roof: paint('paving','terrace pavers',0x968f84,.041,.027,.877),
  };
  const box = (f: Face, x: number,y: number,z: number,w: number,h: number,d: number,mat: Mat) =>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const pane = (f: Face,x: number,y: number,z: number,w: number,h: number,mat: Mat) =>
    onFace(g,f,new THREE.PlaneGeometry(w,h).translate(x,y,z),mat);
  const beam = (f: Face,a: Vec3,b: Vec3,w: number,mat: Mat,d = w) => g.beam(f(...a),f(...b),w,mat,d);
  const quad = (f: Face,a: Vec3,b: Vec3,c: Vec3,d: Vec3,mat: Mat) =>
    ribbon(g,[f(...a),f(...d)],[f(...b),f(...c)],mat);
  const vector = ([x,y]: Point) => new THREE.Vector2(x,y);
  function slab(f: Face, path: Plan, z: number, d: number, mat: Mat) {
    const shape = new THREE.Shape(path.map(vector));
    const geometry = new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false});
    removeCollinearCaps(geometry);
    onFace(g,f,geometry.translate(0,0,z),mat);
  }
  // The facade has actual holes. The window plane and the stone returns
  // can be set independently, including the multi-storey open loggias.
  function returns(f: Face, hole: Plan, z: number, depth: number, mat: Mat) {
    const loop = [...hole,hole[0]];
    const line = (d:number) => loop.map(([x,y])=>f(x,y,d));
    ribbon(g,line(z-depth),line(z),mat);
  }
  function skin(f: Face, path: Plan, holes: Plan[], z: number, depth: number, mat: Mat, reveal = mat,
    lining?: Mat) {
    const shape = new THREE.Shape(path.map(vector));
    for (const hole of holes) {
      shape.holes.push(new THREE.Path(hole.map(vector)));
      returns(f,hole,z,depth,reveal);
    }
    onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,z),mat);
    if (lining) {
      const back = new THREE.ShapeGeometry(shape);
      const index = back.index!.array;
      for (let i=0;i<index.length;i+=3) [index[i],index[i+2]]=[index[i+2],index[i]];
      onFace(g,f,back.translate(0,0,z-depth),lining);
    }
  }
  // A glazing bar has three exposed faces. The fourth would lie against
  // the glass, and the ends are let into the stone opening.
  function bar(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat = m.iron) {
    const a = x-w/2, b = x+w/2, lo = y-h/2, hi = y+h/2;
    const profile = (q:number) => w<h ?
      [f(a,q,z),f(a,q,z+d),f(b,q,z+d),f(b,q,z)] :
      [f(q,lo,z),f(q,lo,z+d),f(q,hi,z+d),f(q,hi,z)];
    if (w<h) ribbon(g,profile(hi),profile(lo),mat);
    else ribbon(g,profile(a),profile(b),mat);
  }
  function turn(f: Face, x: number, y: number, z: number, profile: Plan, mat: Mat, n = 16) {
    const shaft = new THREE.LatheGeometry(profile.map(vector),n);
    if (mat===m.shaft) {
      // The lathe's default V counts profile points, compressing the long
      // shaft into one interval. The column light follows physical height.
      const { position:p, uv }=shaft.attributes;
      const base=profile[0][1], h=profile.at(-1)![1]-base;
      for (let i=0;i<p.count;i++) uv.setY(i,(p.getY(i)-base)/h);
    }
    g.add(shaft,mat,f(x,y,z));
  }
  function label(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    const glyphs = new THREE.ShapeGeometry(font.generateShapes(text,1),3);
    glyphs.computeBoundingBox();
    const size = glyphs.boundingBox!.getSize(new THREE.Vector3());
    glyphs.center().scale(w/size.x,h/size.y,1);
    // Printed marks on the small enamel plaques use just the ink face.
    const p = glyphs.attributes.position, index = glyphs.index!.array;
    const kept: number[] = [];
    for (let j=0;j<index.length;j+=3) {
      const a=index[j],b=index[j+1],c=index[j+2];
      const area=(p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a))-(p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (Math.abs(area)>2e-8) kept.push(a,b,c);
    }
    glyphs.setIndex(kept);
    onFace(g,f,glyphs.translate(x,y,z),mat);
  }
  return { g, m, plan, east, south, corner, west, north, box, pane, beam, quad, slab, returns, skin, bar,
    turn, label, finish, group };
}
