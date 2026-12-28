import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { between, block, length, localFace, offsetPoint, onFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { civicFinishes } from './space-shanghai-civic-materials';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { member } from './space-shanghai-walkway';
import type { Vec3 } from './space-state';

// Keep the survey in the same world XZ system as the road graph. Heights
// are measured from the common Y = -0.65 m datum used by the three lots.
const origin: Point = [276,1885];
export const local = ([x,z]: Point): Point => [x-origin[0],z-origin[1]];
export const position = ([x,z]: Point,h: number): Vec3 => [x-origin[0],h,z-origin[1]];
export const elevation = (p: Point, angle=0) => localFace(...local(p),angle);
export const offset = (path: Plan, w: number): Plan => path.map((_,i) => offsetPoint(path,i,w));
export const section = (path: Plan, left: number, right: number): Plan =>
  [...offset(path,left),...offset(path,right).reverse()];

export function walkKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('Dongtai Road three towers',origin,lots,material);
  const {g} = site, surface = civicFinishes(site.finish);
  const m = {
    pavement:surface('fine-granite'), kerb:surface('grey-granite'), road:surface('graphite-asphalt'),
    chalk:surface('road-white'), ivory:surface('off-white-metal'), metal:surface('brushed-steel'),
    iron:surface('grey-metal'), dark:surface('charcoal'), hedge:surface('low-shrub'),
    lawn:surface('park-grass'), red:surface('red-geranium'), gold:surface('signal-button'),
    blue:surface('blue'), green:surface('parasol-pine-green'), light:surface('warm-led'),
    // Polished sitting edge and the etched directory are specific to Jin Mao.
    stone:site.finish('polished black granite',0x1c2125,.21,.186,.018),
    glass:site.finish('etched jade directory',0xb8d2c9,.22,.32,.15),
  };
  const slab = (mat: THREE.Material, ring: Plan, bottom: number, top: number) =>
    g.extrude({points:ring.map(local)},bottom,top-bottom,mat);
  const inlay = (mat: THREE.Material, ring: Plan, y: number) => {
    const geo = new THREE.ShapeGeometry(shanghaiShape({points:ring.map(local)}));
    g.add(geo.rotateX(-Math.PI/2),mat,[0,y,0]);
  };
  const rail = (mat: THREE.Material, a: Point, b: Point, h: number, w: number, d=w, end=h) =>
    member(g,mat,position(a,h),position(b,end),w,d);
  const pole = (mat: THREE.Material, p: Point, a: number, b: number, diameter: number) =>
    g.beam(position(p,a),position(p,b),diameter,mat,diameter,true);
  // The letters are printed on enamel, not thick freestanding characters.
  // Planar type preserves the fine strokes and uses the existing sign font.
  const print = (face: Face, mat: THREE.Material, text: string, at: Vec3, w: number,h: number) => {
    for (const c of text) if (!font.data.glyphs[c]) throw Error('Missing Dongtai sign glyph '+c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(text,1),3);
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3());
    geo.center().scale(w/size.x,h/size.y,1).translate(...at);
    // Straight strokes in the small Roman lettering retain collinear
    // samples. Test in the print plane before rotating the face.
    const idx = geo.index!.array, p = geo.getAttribute('position'), keep:number[]=[];
    for (let i=0;i<idx.length;i+=3) {
      const a=idx[i],b=idx[i+1],c=idx[i+2];
      const x=p.getX(a),y=p.getY(a);
      const area=(p.getX(b)-x)*(p.getY(c)-y)-(p.getX(c)-x)*(p.getY(b)-y);
      if (Math.abs(area)>1e-10) keep.push(a,b,c);
    }
    if (keep.length!==idx.length) geo.setIndex(keep);
    onFace(g,face,geo,mat);
  };
  return {...site, surface, font, m, slab, inlay, rail, pole, print};
}

export type WalkKit = ReturnType<typeof walkKit>;

// Sample at constant travel distance, independent of arc tessellation.
export function measure(path: Plan) {
  const distance = [0];
  for (let j=1;j<path.length;j++) distance.push(distance[j-1]+length(path[j-1],path[j]));
  const span = distance[distance.length-1];
  const at = (s: number) => {
    let j=1;
    while (j < path.length-1 && s>distance[j]) j++;
    return between(path[j-1],path[j],(s-distance[j-1])/(distance[j]-distance[j-1]));
  };
  const part = (a: number,b: number): Plan =>
    [at(a), ...path.filter((_,i) => distance[i]>a+.002 && distance[i]<b-.002), at(b)];
  return {span, at, part};
}
