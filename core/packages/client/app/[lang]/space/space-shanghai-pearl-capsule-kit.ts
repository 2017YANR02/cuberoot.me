import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, ribbon, type Face, type Plan, type Point } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export const tower: Point = [-365, 1280];
export const arrival = 339;
// The visitor name of the upper deck is not a surveyed floor level.
// Two eleven-riser flights fit the photographed window course of the Ø16 m top sphere.
export const lookout = arrival + 22 * .17;
export const lowerCeiling = arrival + 2.76;
export const upperCeiling = lookout + 2.56;
export const tau = Math.PI * 2;
export const bay = tau / 24;
export const bearing = Math.PI - .145;
export const stair = { start: 20.60, landing: 22.64, end: 23.50, inside: 4.48, centre: 5.58, outside: 6.78 };
export const windowBays = new Set([0,1,2,3,4,5,6,7,8,9,10,19,20]);
export const glassLo = lookout + .70;
export const glassHi = lookout + 2.12;
export const sphereRadius = (y: number) => Math.sqrt(64 - (y - 342) ** 2);
export type Mat = THREE.Material;
export type Site = ReturnType<typeof block>;

// Positive travel is counterclockwise looking down. Zero is the west lift
// axis shared with the boarding lobby in the upper observation sphere.
export const az = (b: number) => bearing - b * bay;
export const point = (b: number, r: number, y: number): Vec3 => [Math.cos(az(b))*r, y, Math.sin(az(b))*r];
export const face = (b: number, r: number, inward = false): Face =>
  localFace(Math.cos(az(b))*r, Math.sin(az(b))*r, az(b) + (inward ? Math.PI : -Math.PI)/2);
export const cross = (b: number, r: number, forward = true): Face =>
  localFace(Math.cos(az(b))*r, Math.sin(az(b))*r, az(b) + (forward ? Math.PI : 0));

export function arc(r: number, y: number, a: number, b: number, n = Math.ceil(Math.abs(b-a)*3)): Vec3[] {
  return Array.from({ length: n+1 }, (_,i) => point(a+(b-a)*i/n, r, y));
}
export const plan = (points: Vec3[]): Plan => points.map(([x,,z]) => [x,z]);

// An open cylindrical wall, including exact start and end stations at doors.
export function surface(g: CityGeometry, m: Mat, r: number, bottom: number, top: number,
  a = 0, b = 24, inside = false, rTop = r, n = Math.ceil((b-a)*3)) {
  const low = arc(r,bottom,a,b,n), high = arc(rTop,top,a,b,n);
  ribbon(g, inside ? low : high, inside ? high : low, m);
}

// A strip of revolution. Ordered [radius, height] from the outer edge
// inwards on the top, and from the bottom upwards on the outer perimeter.
export function trim(g: CityGeometry, m: Mat, profile: Point[], a = 0, b = 24,
  n = Math.ceil((b-a)*3), ends = false) {
  let last = arc(...profile[0],a,b,n);
  for (const [r,y] of profile.slice(1)) {
    const next = arc(r,y,a,b,n);
    ribbon(g, next,last,m);
    last = next;
  }
  if (!ends || b-a >= 24) return;
  const loop = profile.slice(0,-1);
  const cap = new THREE.Shape(loop.map(([r,y]) => new THREE.Vector2(r,y)));
  for (const end of [a,b]) {
    const geo = new THREE.ShapeGeometry(cap);
    const f = cross(end,0,false);
    if (end === b) {
      const ix = geo.getIndex()!;
      for (let i=0; i<ix.count; i+=3) {
        const u=ix.getX(i); ix.setX(i,ix.getX(i+1)); ix.setX(i+1,u);
      }
    }
    onFace(g,f,geo,m);
  }
}

export function ring(g: CityGeometry, m: Mat, r: number, y: number, thickness: number,
  height: number, a = 0, b = 24, n = Math.ceil((b-a)*3)) {
  const ri=r-thickness/2, ro=r+thickness/2, low=y-height/2, high=y+height/2;
  trim(g,m,[[ri,low],[ro,low],[ro,high],[ri,high],[ri,low]],a,b,n,true);
}

export function strip(g: CityGeometry, m: Mat, p: Vec3[], width: number, round = false) {
  for (let i=1; i<p.length; i++) g.beam(p[i-1],p[i],width,m,width,round);
}

export function medallion(g: CityGeometry, f: Face, m: Mat, p: Vec3, r: number, depth: number, n = 18) {
  const disk = new THREE.CylinderGeometry(r,r,depth,n).rotateX(Math.PI/2).translate(...p);
  onFace(g,f,disk,m);
}

export function lozenge(w: number, h: number, r: number, n = 5): Point[] {
  const points: Point[] = [];
  for (let i=0; i<4; i++) {
    const x = (i === 0 || i === 3 ? 1 : -1)*(w/2-r);
    const y = (i < 2 ? 1 : -1)*(h/2-r);
    for (let j=0; j<=n; j++) {
      const angle = (i+j/n)*Math.PI/2;
      points.push([x+r*Math.cos(angle),y+r*Math.sin(angle)]);
    }
  }
  return points;
}

export function badge(g: CityGeometry, f: Face, m: Mat, points: Point[], at: Vec3, depth: number) {
  const s = new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
  const geo = new THREE.ExtrudeGeometry(s,{ depth,bevelEnabled:false });
  geo.translate(at[0],at[1],at[2]-depth/2);
  onFace(g,f,geo,m);
}

export function trace(g: CityGeometry, f: Face, m: Mat, pts: Point[], at: Vec3, width: number, closed = false) {
  const line = pts.map(([u,y]) => f(at[0]+u,at[1]+y,at[2]));
  if (closed) line.push(line[0]);
  strip(g,m,line,width);
}

export function capsuleRoom({g,finish}: Site, font: Font) {
  const m = {
    ink: finish('Shadow recess',0x0a1628,.17,.47,.18),
    deck: finish('Blue resin floor',0x1b3454,.28,.27,.22),
    blue: finish('Marine cobalt lining',0x234674,.19,.40,.39),
    iris: finish('Anodised cornice',0x426392,.30,.36,.31),
    satin: finish('Pearl ceramic',0xb8cbe4,.18,.40,.20),
    chrome: finish('Cool brushed steel',0x899ebb,.59,.29,.22),
    lens: regentGlass(finish('Specimen case',0x9baecc,.18,.16,.001)),
    cyan: regentFinish(finish('Ice channel',0x59c1f1,.03,.36,.17),'shade'),
    frost: regentFinish(finish('Cabin diffusers',0xd7e2f9,.02,.37,.18),'shade'),
    violet: regentFinish(finish('Spectrum violet',0x9581d9,.10,.39,.13),'shade'),
    coral: finish('Planet red',0xd3644c,.16,.5,.42),
    gold: finish('Protective foil',0xd0a05d,.48,.35,.39),
    leaf: finish('Hydroponics',0x67b596,.04,.65,.38),
    black: finish('Exhibit surround',0x0b1124,.26,.21,.12),
    bronze: finish('Mineral samples',0x776657,.17,.66,.19),
  };
  const box = (f: Face, mat: Mat, w:number, h:number, d:number, x:number, y:number, z:number) =>
    panel(g,f,[w,h,d],[x,y,z],mat);
  const rock = (f: Face, mat: Mat, at: Vec3, radii: Vec3, axis = 0, detail = 0) => {
    const geo = new THREE.IcosahedronGeometry(1,detail).scale(...radii).rotateZ(axis).translate(...at);
    onFace(g,f,geo,mat);
  };
  return { g, m, font, box, rock };
}
export type Capsule = ReturnType<typeof capsuleRoom>;
