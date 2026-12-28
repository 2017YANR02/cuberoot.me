import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { studio, pi } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, type Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';

export type Woodwork = ReturnType<typeof workshop>;
export type Finish = THREE.Material;
export const door = 18.648;
export const barFront = 2.87;
export const bays = [12.6, 23.4, 34.2];
export const salonEnd = 42.22;

// U is distance back from the riverside facade, D is distance north from the
// -15 m line in the old club frame. All heights here start at the stair landing.
export function workshop(site: ReturnType<typeof block>, font: Font) {
  const k = studio(site);
  const { add, strip, m } = k;
  function surface(name: string, color: number, glow: number, rough = .4,
    metal = 0, role: Parameters<typeof regentFinish>[1] = 'solid') {
    return regentFinish(site.finish(name, color, metal, rough, glow), role);
  }
  m.walnut = surface('French polished mahogany',0x81503a,.55,.31,0,'walnut');
  m.wenge = surface('Fumed oak',0x593d31,.43,.36,0,'walnut');
  m.maple = surface('Raised oak mouldings',0xb3774c,.54,.34,0,'walnut');
  m.oak = surface('Parquet fingers',0x98623f,.34,.4,0,'walnut');
  m.ochre = surface('Saddle leather',0xbb724c,.52,.46,0,'cloth');
  m.grey = surface('Cream leather',0xe4b58f,.49,.45,0,'cloth');
  m.olive = surface('Bottle green',0x39815d,.43,.21,.21);
  m.tea = surface('Amber glass',0xbd6225,.51,.17,.14);
  m.aqua = surface('Eau de nil',0x8dbebb,.58,.16,.21);
  m.cabernet = surface('Wine velvet',0x8f4241,.47,.7,0,'velvet');
  m.petal = surface('Orchids',0xf1ca69,.52,.59);
  m.silver = surface('Cocktail shakers',0xd1cdcc,.43,.18,.61,'metal');
  m.piano = surface('Black lacquer',0x30292c,.33,.2,.11);
  m.washed = surface('Warm limewash',0xe9c59e,.52,.84);
  m.shell = surface('Marble slab',0xffefe0,.56,.23,0,'calacatta');
  m.glow = surface('Alabaster pendants',0xffd09a,.64,.42,0,'shade');
  m.frost = surface('Lit etched glass',0xcd9f72,.42,.49,0,'shade');
  m.gold = surface('Warm brass',0xe5b574,.62,.29,.41,'metal');
  m.bronze = surface('Bronze',0x916844,.53,.34,.47,'metal');
  m.plaster = surface('Moulded plaster',0xfef5e0,.58,.81);
  const box = (mat: Finish, x: number, y: number, z: number, w: number, h: number, d: number) =>
    add(mat,new THREE.BoxGeometry(w,h,d),x,y,z);
  const sheet = (mat: Finish, x: number, y: number, z: number, w: number, h: number,
    horizontal = false, step = Infinity) => {
    const pane = new THREE.PlaneGeometry(w,h,Math.max(1,Math.ceil(w/step)),Math.max(1,Math.ceil(h/step)));
    if (horizontal) pane.rotateX(-pi/2);
    add(mat,pane,x,y,z);
  };
  const point = ([x,y]: number[]) => new THREE.Vector2(x,y);
  function plaque(mat: Finish, outline: Plan, z: number, holes: Plan[] = []) {
    const shape = new THREE.Shape(outline.map(point));
    shape.holes = holes.map(h => new THREE.Path(h.map(point)));
    add(mat,new THREE.ShapeGeometry(shape),0,0,z);
  }
  function line(mat: Finish, a: Vec3, b: Vec3, w = .02, d = w) {
    k.rod(mat,a,b,w,d,false);
  }
  function sign(name: string, x: number, y: number, z: number, w: number, h: number) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(name,1),2);
    geo.computeBoundingBox();
    const b = geo.boundingBox!, c = b.getCenter(new THREE.Vector3());
    geo.translate(-c.x,-c.y,0).scale(w/(b.max.x-b.min.x),h/(b.max.y-b.min.y),1);
    add(m.gold,geo,x,y,z);
  }
  // The bevel has an outer slope and a separate inner return. Leaving the
  // invisible back open avoids four closed boxes surrounding each field.
  function border(mat: Finish, x: number, y: number, z: number, w: number, h: number,
    width = .032, rise = .018) {
    const verts = [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];
    const band = (inset: number, depth: number, n: number): Vec3 =>
      [x+(w/2-inset)*verts[n][0],y+(h/2-inset)*verts[n][1],z+depth];
    strip(mat,4,(t,r)=>band(r ? width*.56:0,r ? rise:0,Math.round(4*t)));
    strip(mat,4,(t,r)=>band(r ? width:width*.56,r ? 0:rise,Math.round(4*t)));
  }
  function carving(mat: Finish, x: number, y: number, z: number, r: number, n = 8) {
    const geo = new THREE.OctahedronGeometry(r).scale(.89,1.26,.44);
    add(mat,geo,x,y,z);
    for (let i=0; i<n; ++i) {
      const a = 2*pi*i/n;
      add(mat,new THREE.OctahedronGeometry(r).scale(.35,.77,.35).rotateZ(-a),
        x+r*Math.sin(a)*1.35,y+r*Math.cos(a)*1.35,z);
    }
  }
  function archTrim(mat: Finish, x: number, spring: number, z: number,
    r: number, rise: number, w: number, n = 18) {
    const ring = (t: number, d: number, h: number): Vec3 =>
      [x+(r+d)*Math.cos(pi*t),spring+(rise+d)*Math.sin(pi*t),z+h];
    strip(mat,n,(t,r)=>ring(t,r ? 0:w,r ? w*.51:0));
    strip(mat,n,(t,r)=>ring(t,r ? -w*.56:0,r ? .001:w*.51));
  }
  function band(mat: Finish, x: number, z: number, y: number, w: number, d: number,
    edge = .036, drop = .032) {
    const corner = [[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]];
    const at = (t: number, s: number): Vec3 => {
      const [u,v] = corner[4*t];
      return [x+u*(w+s*edge)/2,y+(s===0 ? -.5:.5)*drop,z+v*(d+s*edge)/2];
    };
    strip(mat,4,(t,e)=>at(t,e ? 0:1));
    strip(mat,4,(t,e)=>at(t,e ? -1:0));
  }
  return { ...k, box, sheet, line, sign, plaque, border, carving, archTrim, band };
}
