import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, localFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { exteriorFinish } from './space-shanghai-finishes';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// East Tower, upper south ribbon. The west jamb and angle are surveyed on
// the existing HK_G_Harbour panel, starting at the second OSM segment.
// Coordinates here run east along the windows and north into negative Z.
const anchor: Point = [431.25716370048, -122.70561315517];
const yaw = Math.atan2(13.4095993042, 34.31279945374);
const floorY = 27 + 38 * (212.5 / 46) + 1.09;
export const bay = 36.8399994551 / 23;
export const width = bay * 21;
export const library = bay * 4, salon = bay * 8, board = bay * 15;
export const height = 3.2;
export const pi = Math.PI;
export const signs = [-1, 1] as const;
export const plain = localFace(0, 0, 0);
export const profile = (x: number, z: number, a = 0) => localFace(x, z, a);
export type Paint = Members;

export function turn(f: Face, u: number, z: number, angle: number): Face {
  const [x,,v] = f(u, 0, z), [a,,b] = f(u + 1, 0, z);
  return localFace(x, v, Math.atan2(b - v, a - x) + angle);
}

export function box(m: Paint, x: number, y: number, z: number, w: number, h: number, d: number, f = plain) {
  const l = x - w/2, r = x + w/2, lo = y - h/2, hi = y + h/2, front = z + d/2, back = z - d/2;
  const a = f(l, lo, front), b = f(r, lo, front), c = f(r, hi, front), e = f(l, hi, front);
  const i = f(l, lo, back), j = f(r, lo, back), k = f(r, hi, back), p = f(l, hi, back);
  m.quad(a,b,c,e); m.quad(j,i,p,k); m.quad(b,j,k,c);
  m.quad(i,a,e,p); m.quad(e,c,k,p); m.quad(i,j,b,a);
}

export function panel(m: Paint, x: number, y: number, z: number, w: number, h: number, f = plain) {
  m.quad(f(x-w/2,y-h/2,z), f(x+w/2,y-h/2,z), f(x+w/2,y+h/2,z), f(x-w/2,y+h/2,z));
}

export function top(m: Paint, x0: number, x1: number, z0: number, z1: number, y: number, f = plain) {
  m.quad(f(x0,y,z1),f(x1,y,z1),f(x1,y,z0),f(x0,y,z0));
}

// Closed profiles for curved joinery, upholstered seats and ceramic ware.
// Profile pairs are absolute heights and scale factors, from foot to crown.
export function loft(m: Paint, f: Face, x: number, z: number, path: Point[], rows: Point[]) {
  let prev = path.map(([u,v]) => f(x+u*rows[0][1], rows[0][0], z+v*rows[0][1]));
  const foot = prev;
  const n = path.length;
  for (const [y,k] of rows.slice(1)) {
    const next = path.map(([u,v]) => f(x+u*k, y, z+v*k));
    for (let i=0; i<n; i++) {
      const j = (i+1)%n;
      m.quad(prev[i], next[i], next[j], prev[j]);
    }
    prev = next;
  }
  const a = f(x, rows[0][0], z), b = f(x, rows[rows.length-1][0], z);
  for (let i=0; i<n; i++) {
    const j = (i+1)%n;
    m.triangle(a,foot[i],foot[j]); m.triangle(b,prev[j],prev[i]);
  }
}

export function ellipse(w: number, d: number, n: number, power = 1): Point[] {
  function point(v: number) { return Math.abs(v)<1e-8 ? 0 : Math.sign(v)*Math.pow(Math.abs(v), power); }
  return Array.from({length:n}, (_,i) => {
    const t = 2*pi*i/n;
    return [w*.5*point(Math.cos(t)), d*.5*point(Math.sin(t))];
  });
}

// Unlike a scaled oval, this preserves a constant corner radius on long desks.
export function rounded(w: number, d: number, r: number, n = 3): Point[] {
  const u = w*.5-r, v = d*.5-r;
  const points: Point[] = [];
  for (let corner=0; corner<4; corner++) {
    const angle = corner*pi/2;
    for (let i=0; i<=n; i++) {
      const t = angle + i*pi/(2*n);
      const a = (corner===0 || corner===3 ? u : -u) + r*Math.cos(t);
      const b = (corner<2 ? v : -v) + r*Math.sin(t);
      points.push([a,b]);
    }
  }
  return points;
}

export function post(m: Paint, x: number, y: number, z: number, r: number, h: number, n = 10, upper = r, f = plain) {
  loft(m, f, x, z, ellipse(2*r,2*r,n), [[y-h*.5,1],[y+h*.5,upper/r]]);
}

export function pad(m: Paint, f: Face, x: number, y: number, z: number, w: number, h: number, d: number, n = 20, p = .38) {
  loft(m, f, x, z, ellipse(w,d,n,p), [
    [y-.5*h,.87], [y-.29*h,.99], [y+.18*h,1], [y+.435*h,.93], [y+.51*h,.67],
  ]);
}

// A ribbon of constant thickness around a path in plan. Both edges and
// both faces are real geometry, including the open returns at the ends.
export function upright(m: Paint, f: Face, path: Point[], y0: number, y1: number, thickness: number, rake = 0) {
  const rows = path.map(([x,z],i) => {
    const [x0,z0] = path[Math.max(0,i-1)], [x1,z1] = path[Math.min(path.length-1,i+1)];
    const k = thickness*.5/Math.hypot(x1-x0,z1-z0);
    const a = (z1-z0)*k, b = (x0-x1)*k;
    return [f(x+a,y0,z+b),f(x-a,y0,z-b),f(x-a,y1,z-b+rake), f(x+a,y1,z+b+rake)];
  });
  for (let i=1; i<rows.length; i++) for (let h=0; h<4; h++) {
    const j = (h+1)%4;
    m.quad(rows[i-1][h], rows[i][h], rows[i][j], rows[i-1][j]);
  }
  const [a,b,c,d] = rows[0], [p,q,r,s] = rows[rows.length-1];
  m.quad(a,b,c,d); m.quad(s,r,q,p);
}

export function officeKit(lots: Lot, material: MaterialFactory, font: Font) {
  const lot = lots.get('way/730914401');
  if (!lot || lot.points.length!==11 || lot.points[9][0]!==429.6 || lot.points[8][1]!==-109.5) {
    throw Error('Review East Tower window alignment');
  }
  const { g, finish, group } = block('Raffles East high office', anchor, lots, material);
  const all: Members[] = [];
  function batch(mat: THREE.Material) {
    const member = new Members(g,mat);
    all.push(member);
    return member;
  }
  const paint = (name:string, rgb:number, light:number, metal=.04, rough=.54) =>
    batch(galleryLight(finish(name,rgb,metal,rough,light)));
  const cloth = (name:string, rgb:number, role:Parameters<typeof regentFinish>[1], power=.32, rough=.7) =>
    batch(regentFinish(finish(name,rgb,.035,rough,power), role));
  const m = {
    porcelain: paint('Porcelain lacquer',0xf7f5ee,.155,.052,.364),
    plaster: paint('Mineral plaster',0xe5e2dd,.172,.028,.777),
    taupe: paint('Clay grey panels',0xb3a399,.16,.066,.562),
    ink: paint('Matte graphite',0x1c2026,.097,.21,.383),
    charcoal: paint('Shadow joints',0x4a4e54,.112,.246,.31),
    nickel: paint('Satin nickel',0xbcc2c5,.142,.543,.329),
    bronze: paint('Smoked champagne',0xaa8766,.207,.44,.297),
    walnut: cloth('Quarter cut walnut',0xb0896f,'walnut',.344,.457),
    wenge: cloth('Stained walnut',0x634637,'walnut',.3,.381),
    travertine: batch(exteriorFinish(finish('Core travertine',0xdac8b2,.094,.276,.268),'marble')),
    stone: cloth('Pale stone',0xf6f2e9,'calacatta',.328,.217),
    darkStone: cloth('Charcoal marble',0x696566,'calacatta',.304,.245),
    floor: cloth('Slate carpet tiles',0x777889,'rug',.247,.882),
    ivory: cloth('Boucle',0xfff7e8,'linen',.33),
    rust: cloth('Fired clay',0xce7452,'velvet',.344),
    amber: cloth('Saffron',0xe5aa67,'cloth',.323),
    leather: cloth('Graphite leather',0x38373d,'cloth',.33,.424),
    leaf: paint('Ficus foliage',0x49683b,.139,.021,.741),
    glass: batch(regentGlass(finish('Insulated glazing',0xbcd5da,.137,.124,.015))),
    mist: cloth('Etched screen',0xb7b8b8,'frost',.337,.287),
    warm: paint('Shelf light',0xffdcac,1.28,.072,.31),
    opal: paint('Opal light',0xfffaf0,1.14,.078,.268),
    screen: paint('Liquid crystal',0x172234,.337,.109,.189),
    cyan: paint('Blue inlay',0x168ba4,.71,.128,.321),
    coral: paint('Vermilion inlay',0xbf333b,.762,.126,.32),
  };
  m.leaf.material.side = THREE.DoubleSide;
  function digits(f:Face, word:string, x:number, y:number, z:number, w:number, h:number, ink:Paint) {
    const glyph = new THREE.ShapeGeometry(font.generateShapes(word,1),3);
    glyph.computeBoundingBox();
    const {min,max} = glyph.boundingBox!, p = glyph.getAttribute('position'), ix = glyph.index!;
    const at = (i:number):Vec3 => f(x+w*((p.getX(i)-min.x)/(max.x-min.x)-.5), y+h*((p.getY(i)-min.y)/(max.y-min.y)-.5),z);
    for (let k=0;k<ix.count;k+=3) {
      const a = at(ix.getX(k)), b = at(ix.getX(k+1)), c = at(ix.getX(k+2));
      const cross = Math.hypot((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]),
        (b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]));
      if (cross > 2e-7) ink.triangle(a,b,c);
    }
    glyph.dispose();
  }
  function done() {
    for (const member of all) member.flush();
    const result = group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry,THREE.Material>[]) {
      const geo = mesh.geometry;
      // In this project's indoor shader UV holds soft sky and luminaire
      // contributions. Glazing is strongest along the actual southern edge.
      if (mesh.material.userData.spaceShaderKey?.startsWith('bund-regent-') && mesh.material!==m.glass.material) {
        const uv = geo.getAttribute('uv'), pos = geo.getAttribute('position');
        for (let i=0; i<uv.count; i++) {
          const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
          const sky = Math.max(0,1+z/9);
          const display = Math.max(0,1-Math.hypot((x-6.68)*1.5,(z+1.49)*.54));
          uv.setXY(i,.862+.117*sky,.115+.066*sky+.16*display+.04*Math.min(1,y/2.85));
        }
      }
      geo.rotateY(-yaw).translate(0,floorY,0);
      geo.computeBoundingSphere();
    }
    return result;
  }
  return {g,m,digits,done};
}
export type Studio = ReturnType<typeof officeKit>;
