import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import type { Source } from './space-bund-regent-interiors-light';
import { bakePeaceInterior, peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { peaceChandelier } from './space-bund-peace-arcade-lamp';

export const sides = [-1, 1];
export const floorY = .045, ceiling = 7.65, outerCeiling = 8.13, drumZ = 21.93;
export const hallWidth = 6.4, shoulder = hallWidth / 2;
export const bays = [11.475, 18.425];
export const origin = localFace(0,0,0);
export const offset = (f: Face, x: number, z: number, angle = 0): Face => {
  const p = localFace(x,z,angle);
  return (u,y,v) => f(...p(u,y,v));
};
export const flank = (side: number, distance: number, z: number) =>
  localFace(side * distance, z, side * Math.PI / 2);

// The old plan shows an orthogonal foyer behind the raked Nanjing Road
// wall. Its jambs stop exactly .32 m behind the masonry team's threshold.
export const facade = localFace(.00256, 28.02949, -Math.atan2(.20173756,.97943961));
export const rearZ = (x: number) => 28.02949 - (.32 + (x - .00256) * .20173756) / .97943961;

type Mat = THREE.Material;
export type Arcade = ReturnType<typeof arcadeKit>;

export function arcadeKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, finish, group } = block('Peace Hotel south arcade', [-1386,1367], lots, material);
  g.group.position.y = 0;
  const sources: Source[] = [];
  const paint = (name: string, color: number, role: PeaceInteriorRole, metal = .04, rough = .69) =>
    peaceInteriorFinish(finish(name,color,metal,rough,.001),role);
  const m = {
    ivory: paint('coffer plaster',0xf2e4cb,'plaster'),
    rose: paint('rose mouldings',0xc99375,'plaster'),
    chain: paint('coffer gilding',0xffeed5,'chain',.18,.48),
    slab: paint('cream travertine',0xe8dbc6,'marble',.042,.412),
    biscuit: paint('limestone',0xb29571,'marble',.058,.404),
    floor: paint('ivory paving',0xe1d7c5,'floor',.065,.315),
    tan: paint('paving border',0xb7956e,'floor',.065,.315),
    line: paint('paving inlay',0x38251c,'floor',.052,.324),
    nero: paint('Portoro counters',0x261d19,'nero',.086,.258),
    wood: paint('walnut panelling',0x6a3f29,'walnut',.09,.36),
    dark: paint('ebonised frames',0x321f19,'walnut',.094,.38),
    iron: paint('patinated iron',0x2f2722,'brass',.388,.39),
    oxide: paint('grille bronze',0x89633e,'brass',.357,.467),
    brass: paint('brass inlay',0xdea552,'brass',.476,.31),
    glass: regentGlass(finish('clear glass',0xbac6cc,.103,.22,.001)),
    wick: paint('lit shades',0xffe4b3,'wick',.02,.23),
    opal: paint('opal glass',0xffcd6c,'opal',.059,.328),
    amber: paint('amber lights',0xdb9d32,'opal',.074,.42),
    jade: paint('exit glass',0x54efb4,'opal',.041,.3),
    silk: paint('pearl silk',0xe7d5b6,'silk',.063,.717),
    red: paint('claret velvet',0x8f3326,'silk'),
    carpet: paint('woven roses',0x843c27,'carpet',.028,.921),
    black: paint('luggage cloth',0x231e23,'silk'),
    leaf: paint('leaf green',0x476139,'paper'),
    lime: paint('new shoots',0x829955,'paper'),
    petal: paint('alabaster',0xfff0d3,'paper'),
  };
  m.iron.side = m.leaf.side = m.lime.side = THREE.DoubleSide;
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    onFace(g,f,new THREE.BoxGeometry(w,h,d).translate(x,y,z),mat);
  const panel = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat, step = 0) => {
    const a = step ? Math.ceil(w/step) : 1, b = step ? Math.ceil(h/step) : 1;
    onFace(g,f,new THREE.PlaneGeometry(w,h,a,b).translate(x,y,z),mat);
  };
  const deck = (f: Face, x: number, y: number, z: number, w: number, d: number,
    mat: Mat, step = 0, top = true) => {
    const a = step ? Math.ceil(w/step) : 1, b = step ? Math.ceil(d/step) : 1;
    const geo = new THREE.PlaneGeometry(w,d,a,b).rotateX((top ? -1 : 1)*Math.PI/2);
    onFace(g,f,geo.translate(x,y,z),mat);
  };
  const disc = (f: Face, x: number, y: number, z: number, rx: number, ry: number, mat: Mat, n = 12) =>
    onFace(g,f,new THREE.CircleGeometry(1,n).scale(rx,ry,1).translate(x,y,z),mat);
  const cylinder = (at: Vec3, r: number, h: number, mat: Mat, rt = r, n = 12) =>
    g.add(new THREE.CylinderGeometry(rt,r,h,n),mat,at);
  const bead = (at: Vec3, r: number, h: number, mat: Mat, n = 8) =>
    g.add(new THREE.SphereGeometry(1,n,4).scale(r,h,r),mat,at);
  const cutout = (f: Face, outline: Point[], out: number, mat: Mat) => {
    const shape = new THREE.Shape(outline.map(([x,y]) => new THREE.Vector2(x,y)));
    onFace(g,f,new THREE.ShapeGeometry(shape).translate(0,0,out),mat);
  };
  const frame = (f: Face, x: number, y: number, z: number, w: number, h: number, t: number,
    depth: number, mat: Mat) => {
    for (const side of sides) {
      box(f,x+side*(w-t)/2,y,z,t,h,depth,mat);
      box(f,x,y+side*(h-t)/2,z,w-2*t,t,depth,mat);
    }
  };
  // Flat printed text on the planter and upright signs. Leave the hall's
  // sight lines clear and keep small type close to its local origin.
  const text = (f: Face, word: string, x: number, y: number, z: number,
    w: number, h: number, mat: Mat, italic = 0) => {
    const geo = new THREE.ShapeGeometry(font.generateShapes(word,1),3);
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3());
    geo.translate(-(bounds.max.x+bounds.min.x)/2,-(bounds.max.y+bounds.min.y)/2,0);
    geo.scale(w/size.x,h/size.y,1);
    const p = geo.getAttribute('position'), keep: number[] = [];
    const index = geo.index!.array;
    for (let i=0; i<index.length; i+=3) {
      const a = index[i], b = index[i+1], c = index[i+2];
      const area = (p.getX(b)-p.getX(a))*(p.getY(c)-p.getY(a)) -
        (p.getY(b)-p.getY(a))*(p.getX(c)-p.getX(a));
      if (Math.abs(area)>2e-8) keep.push(a,b,c);
    }
    geo.setIndex(keep);
    onFace(g,(u,v) => f(x+u+italic*v,y+v,z),geo,mat);
  };
  const glow = ([x,y,z]: Vec3, power: number) => sources.push({x,y,z,power});
  const pendant = (at: Vec3, scale: number, drop: number) => {
    peaceChandelier(g,at,m,scale,drop);
    glow([at[0],at[1]-drop+.29*scale,at[2]],scale*.964);
  };
  const done = () => {
    const result = group();
    bakePeaceInterior(result,sources);
    return result;
  };
  return {g,m,box,panel,deck,disc,cylinder,bead,cutout,frame,text,glow,pendant,done};
}
