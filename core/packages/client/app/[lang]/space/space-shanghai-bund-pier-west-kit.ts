import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, length, localFace, panel, wordmark,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import { bedding } from './space-shanghai-garden';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// The rear chord is diagonal to the river. Only the last telescoping
// section of the parked jetway runs parallel to the quay.
const origin: Point = [-595, 570];
export const park = .21, lobby = .29, quay = 1.13, boarding = 5.75, lawn = 10.19;
export const pairs = [-1, 1];
export const at = ([x, z]: Point, y: number): Vec3 => [x, y, z];
export const angle = (a: Point, b: Point) => Math.atan2(b[1] - a[1], b[0] - a[0]);
export const rect = (west: number, east: number, north: number, south: number): Plan =>
  [[west, north], [east, north], [east, south], [west, south]];

// The OSM ring includes the folded bridge, vertices 9 to 15. Isolate
// those jambs and the NE doors before fitting the asymmetric glass bays.
// This leaves actual openings through both the upper and lower curtains.
function facade(p: Plan) {
  const ring: Plan = [p[0]];
  const arc = (a: Point, b: Point, end: Point, count: number) => {
    const start = ring[ring.length - 1];
    for (let i = 1; i <= count; i++) {
      const t = i/count, mid = between(a,b,t);
      ring.push(between(between(between(start,a,t),mid,t),between(mid,between(b,end,t),t),t));
    }
  };
  arc([-10,-6.25],[8,-6.31],p[1],24);
  arc([21.8,-5.78],[23.8,-4.39],p[3],5);
  const entrance = ring.length - 1;
  ring.push(p[5]);
  arc([22.96,4.24],[11.18,8.25],p[7],11);
  arc([2.55,8.54],[.36,8.09],p[9],5);
  const gate = ring.length - 1;
  ring.push(p[15]);
  arc([-9.2,5.17],[-14,3.88],p[16],8);
  arc([-21.07,.61],[-23.98,-3.32],p[0],11);
  ring.pop();
  return { ring, entrance, gate };
}

export function westKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = block('North Bund Boarding Pavilion One', origin, lots, material);
  const { g, finish } = site;
  const map = site.outline(656626142);
  const bearing = angle(map[0], map[1]), c = Math.cos(bearing), s = Math.sin(bearing);
  const orient = ([x,z]: Point): Point => [c*x+s*z,c*z-s*x];
  const survey = map.map(orient);
  const local = (x: number, z: number) => orient([x-origin[0],z-origin[1]]);
  const hull = facade(survey);

  const m = {
    skin: architecturalGlass(finish('sea glass', 0x487e8a, .22, .157, .074)),
    clear: regentGlass(finish('laminated glass', 0x9fbcc6, .11, .116, .035)),
    seam: finish('dark gaskets', 0x202b30, .206, .41, .084),
    satin: finish('brushed pressure plates', 0xb5c4c8, .52, .34, .22),
    nickel: finish('handrail tubing', 0xc4ced0, .68, .237, .235),
    pale: exteriorFinish(finish('aluminium fascia', 0xc6ced0, .37, .315, .134), 'aluminium'),
    truss: finish('jetway trusses', 0x8c9ea5, .429, .402, .191),
    machinery: finish('lifting machinery', 0x4d5b62, .42, .451, .139),
    boot: finish('pleated bellows', 0x52555a, .093, .81, .115),
    rubber: finish('rubber buffers', 0x222325, .03, .79, .051),
    enamel: finish('enamel housings', 0xe4e8e5, .291, .354, .245),
    panels: finish('spandrel glass', 0x355665, .356, .226, .2),
    floor: finish('ocean carpet', 0x458196, .016, .86, .23),
    inlay: finish('deep blue carpet', 0x2b627f, .04, .831, .19),
    ceiling: finish('soffit', 0xe0e2db, .08, .557, .286),
    navy: finish('boarding signs', 0x15344b, .16, .446, .18),
    jade: finish('green columns', 0x129976, .203, .417, .253),
    vermilion: finish('port red', 0xc74837, .094, .477, .22),
    amber: finish('safety edging', 0xf2b146, .25, .382, .513),
    lamp: galleryLight(finish('porcelain shades', 0xffeece, .083, .266, 1.19)),
    led: galleryLight(finish('opal strips', 0xe2f6ff, .087, .24, 1.56)),
    paving: exteriorFinish(finish('granite aprons', 0xb2aea2, .046, .752, .125), 'court'),
    grass: bedding(finish('rooftop grass', 0x37653c, .01, .967, .076)),
    timber: exteriorFinish(finish('terrace oak', 0xac7951, .05, .56, .115), 'timber'),
    linen: finish('canvas', 0xe9dfc7, .027, .765, .26),
  };

  for (const mat of [m.boot,m.linen,m.enamel,m.truss]) mat.side = THREE.DoubleSide;
  const runs = new Map<THREE.Material, Members>();
  function lines(mat: THREE.Material) {
    let line = runs.get(mat);
    if (!line) { line = new Members(g,mat); runs.set(mat,line); }
    return line;
  }
  function strut(a: Vec3, b: Vec3, width: number, mat: THREE.Material, depth = width, sides = 4) {
    lines(mat).strut(a,b,width,sides,depth);
  }
  function lightbox(f: Face, mat: THREE.Material, at: Vec3, text: string, w: number, h: number) {
    wordmark(g,f,font,text,at,w,h,mat,{weight:0, depth:.015, curveSegments:2});
  }
  function slab(points: Plan, y: number, depth: number, mat: THREE.Material, holes?: Plan[]) {
    g.extrude({points,holes}, y-depth, depth, mat);
  }
  function disk(p: Vec3, r: number, h: number, mat: THREE.Material, count=16, top=r) {
    g.add(new THREE.CylinderGeometry(top,r,h,count),mat,p);
  }
  function bar(a: Point, b: Point, y: number, h: number, w: number, mat: THREE.Material, out=0) {
    const face = localFace(a[0],a[1],angle(a,b)), l = length(a,b);
    panel(g,face,[l,h,w],[l/2,y,out],mat);
  }
  function screen(a: Point, b: Point, y: number, top: number, glass = m.clear) {
    lines(glass).quad(at(a,y),at(a,top),at(b,top),at(b,y),0,y,length(a,b),top);
  }
  function railing(a: Vec3, b: Vec3, h: number, spacing = 1.32) {
    const p = (t: number, v: number): Vec3 => [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t+v,a[2]*(1-t)+b[2]*t];
    const span = Math.hypot(a[0]-b[0],a[2]-b[2]);
    lines(m.clear).quad(p(0,.102),p(0,h-.045),p(1,h-.045),p(1,.102),0,0,span,h);
    strut(p(0,.09),p(1,.09),.072,m.truss,.095);
    strut(p(0,h),p(1,h),.061,m.nickel,.061,8);
    const bays = Math.max(1,Math.ceil(span/spacing));
    for (let i = 0; i <= bays; i++) {
      const t = .065/span+(1-.13/span)*i/bays;
      strut(p(t,.003),p(t,h-.008),.049,m.satin);
    }
  }
  function group() {
    for (const run of runs.values()) run.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.rotateY(-bearing);
    return result;
  }
  return {g, m, hull, survey, local, disk, lines, slab, strut, screen, bar, railing, lightbox, group};
}

export type West = ReturnType<typeof westKit>;
