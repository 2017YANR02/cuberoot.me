import * as THREE from 'three';
import { block, front, planPoint, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { bakePeaceInterior, peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import type { Source } from './space-bund-regent-interiors-light';
import type { Vec3 } from './space-state';

export type Finish = THREE.Material;
export type Hall = ReturnType<typeof hallKit>;
export type Frame = ReturnType<Hall['frame']>;
export const pair = [-1, 1] as const;
export const pi = Math.PI;
export const ceiling = 4.724;
export const halfWidth = 4.668;
export const halfArch = 2.812;
export const south = 4.34;
export const north = -4.34;
export const axis = 3.157;
export const upper = 5.10;
export const midway = upper / 2;
export const well = -11.32;
export const landing = -8.54;
export const first = -4.06;
export const upperWall = -.85;
export const pitch = (first - landing) / 14;
export const rise = midway / 15;

// Local X follows the *restored* Beijing East Road frontage to the east.
// +Z points back to the street and the origin is the middle of the hall.
// The stored lot still includes the old jog across the present carriageway.
export function hallKit(lots: Lot, material: MaterialFactory) {
  const sw = lots.get('way/177930858')!.points[1];
  const a = 91.424 * pi / 180;
  const turn: Point = [-1281.8 - 3.25 + 3.25 * Math.cos(a), 1177.45 + 7.4 + 3.25 * Math.sin(a)];
  const face = front(turn, sw);
  const heading = Math.atan2(turn[1] - sw[1], turn[0] - sw[0]);
  const site = block('Glen Line south hall', planPoint(face, 0, -(south + 1.58)), lots, material);
  const { g, finish } = site;
  const paint = (label: string, kind: PeaceInteriorRole, color: number, metal = .025, rough = .62, night = .08) =>
    peaceInteriorFinish(finish(label, color, metal, rough, night), kind);
  const m = {
    plaster: paint('ceilings', 'plaster', 0xf0e6d8),
    relief: paint('cast ornament', 'plaster', 0xfff9e9, .02, .52),
    shade: paint('recesses', 'plaster', 0xb9aa93, .02, .71),
    walls: paint('limestone', 'marble', 0xe8dece, .034, .45),
    cream: paint('marble steps', 'marble', 0xeeceac, .056, .28),
    floor: paint('polished paving', 'marble', 0xf5ddc1, .067, .224),
    black: paint('black marble', 'nero', 0x1d1c20, .09, .203),
    iron: paint('cast iron', 'plaster', 0x201e21, .54, .32),
    metal: paint('chased bronze', 'brass', 0x865138, .52, .273),
    gold: paint('brass edges', 'brass', 0xcb975f, .69, .246),
    wood: paint('walnut', 'walnut', 0x70422f, .083, .36),
    dark: paint('carved walnut', 'walnut', 0x45281e, .092, .31),
    tile: paint('straw glaze', 'marble', 0xe2c48e, .029, .171),
    tileLight: paint('honey glaze', 'marble', 0xe9cb99, .029, .20),
    green: paint('bottle green glaze', 'plaster', 0x143b36, .098, .174),
    body: paint('wall displays', 'plaster', 0x111519, .128, .246),
    porcelain: paint('enamel', 'plaster', 0xfff8e4, .022, .27),
    opal: paint('blown glass', 'opal', 0xffedd4, .046, .24, 1.12),
    milk: paint('stair light well', 'frosted', 0xa8c5d9, .04, .32, .17),
    leaf: paint('foliage', 'plaster', 0x395727),
    bud: paint('new leaves', 'plaster', 0x829346),
    red: paint('clay pots', 'plaster', 0xa33120, .012, .4),
    glass: regentGlass(finish('clear lights', 0xaabfc3, .103, .145, .001)),
  };
  const sources: Source[] = [];
  function light(x: number, y: number, z: number, power: number) {
    sources.push({x, y, z, power});
  }

  function frame(x = 0, y = 0, z = 0, azimuth = 0) {
    const cos = Math.cos(azimuth), sin = Math.sin(azimuth);
    const point = (u: number, h: number, d: number): Vec3 => [x+u*cos-d*sin, y+h, z+u*sin+d*cos];
    const at = (u: number, h: number, d: number, theta = 0) => frame(...point(u,h,d), azimuth+theta);
    function add(mat: Finish, geo: THREE.BufferGeometry, u = 0, h = 0, d = 0) {
      if (azimuth) geo.rotateY(-azimuth);
      g.add(geo, mat, point(u,h,d));
    }
    function box(mat: Finish, u: number, h: number, d: number, w: number, height: number, depth: number) {
      add(mat, new THREE.BoxGeometry(w,height,depth), u,h,d);
    }
    function bar(mat: Finish, a: Vec3, b: Vec3, width: number, thick = width, round = false) {
      g.beam(point(...a),point(...b),width,mat,thick,round);
    }
    function sheet(mat: Finish, u: number, h: number, d: number, w: number, height: number, step = Infinity) {
      add(mat,new THREE.PlaneGeometry(w,height,Math.ceil(w/step)||1,Math.ceil(height/step)||1),u,h,d);
    }
    function flat(mat: Finish, u: number, h: number, d: number, w: number, depth: number, step = Infinity, down = false) {
      add(mat,new THREE.PlaneGeometry(w,depth,Math.ceil(w/step)||1,Math.ceil(depth/step)||1)
        .rotateX(down ? pi/2 : -pi/2),u,h,d);
    }
    function spin(mat: Finish, u: number, h: number, d: number, profile: Plan, n = 12) {
      add(mat,new THREE.LatheGeometry(profile.map(([r,v])=>new THREE.Vector2(r,v)),n),u,h,d);
    }
    function cylinder(mat: Finish, u: number, h: number, d: number, radius: number, height: number, top = radius, n = 12) {
      add(mat,new THREE.CylinderGeometry(top,radius,height,n),u,h,d);
    }
    function coin(mat: Finish, u: number, h: number, d: number, radius: number, depth: number, n = 16) {
      add(mat,new THREE.CylinderGeometry(radius,radius,depth,n).rotateX(pi/2),u,h,d);
    }
    function strip(mat: Finish, path: Vec3[], r: number, n: number, sides = 5) {
      const curve = new THREE.CatmullRomCurve3(path.map(v=>new THREE.Vector3(...v)));
      curve.getUtoTmapping = t => t;
      add(mat,new THREE.TubeGeometry(curve,n,r,sides));
    }
    function relief(mat: Finish, outline: Plan, d: number, depth: number) {
      const s = new THREE.Shape(outline.map(([u,h])=>new THREE.Vector2(u,h)));
      const geo = depth ? new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false}) : new THREE.ShapeGeometry(s);
      add(mat,geo,0,0,d);
    }
    // A narrow ring has one mitre at each corner and no coincident cap faces.
    function rim(mat: Finish, u: number, h: number, d: number, w: number, height: number, t: number, depth: number) {
      for (const sign of pair) {
        box(mat,u,h+sign*(height-t)/2,d,w,t,depth);
        box(mat,u+sign*(w-t)/2,h,d,t,height-2*t,depth);
      }
    }
    return {point,at,add,box,sheet,flat,bar,spin,cylinder,coin,strip,relief,rim};
  }

  function complete() {
    const result = site.group();
    // The common plaster, walnut and stone program carries contact and lamp
    // bounce in UV. The clear portico glass keeps its original coordinates.
    bakePeaceInterior(result, sources);
    for (const {geometry} of result.children as THREE.Mesh<THREE.BufferGeometry, Finish>[]) {
      geometry.rotateY(-heading).translate(0,.241,0);
      geometry.computeBoundingSphere();
    }
    return result;
  }
  return {frame,m,light,complete};
}
