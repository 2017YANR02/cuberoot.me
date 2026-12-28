import * as THREE from 'three';
import { block, type Lot, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { Members } from './space-shanghai-tower-members';
import type { Vec3 } from './space-state';

// Chainage zero is the midpoint of the north return of way/48759637.
// Keep the city transform translation-only, near the centre of the long site.
const azimuth = Math.atan2(-161.25, 863.4);
const station = 420;
const centre: Point = [-1136.8 - station * Math.sin(azimuth), 7087.45 + station * Math.cos(azimuth)];
// Structural levels in the Shanghai Civil Engineering Society section
// are absolute elevations. The +4.42 slab, not the datum, meets the road.
// https://www.cnssce.org/50/201308/1225.html
export const grade=.21, datum=grade-4.42;
export const lower=datum-6.8, concourse=datum-1.08, promenade=datum+10.40, rim=datum+35;
export const worldXZ = ([x,z]:Point):Point => [centre[0]+Math.cos(azimuth)*x-Math.sin(azimuth)*(z-station),
  centre[1]+Math.sin(azimuth)*x+Math.cos(azimuth)*(z-station)];
export const tau = 2 * Math.PI;
export const around = (n: number, at: (angle: number, i: number) => Vec3) =>
  Array.from({length: n}, (_, i) => at(i * tau / n, i));
export const mix = (a: Vec3, b: Vec3, t: number): Vec3 =>
  [a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, a[2]+(b[2]-a[2])*t];
export const lift = (p: Vec3, h: number): Vec3 => [p[0], p[1]+h, p[2]];
export const atHeight = (p: Vec3, y: number): Vec3 => [p[0], y, p[2]];

export function axisKit(name: string, lots: Lot, material: MaterialFactory) {
  const site = block(name, centre, lots, material);
  const batches: Members[] = [];
  const batch = (surface: THREE.Material) => {
    surface.side = THREE.DoubleSide;
    const part = new Members(site.g, surface);
    batches.push(part);
    return part;
  };
  const group = () => {
    for (const part of batches) part.flush();
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh[]) {
      mesh.geometry.translate(0,0,-station).rotateY(-azimuth);
    }
    return result;
  };
  return {...site, batch, group};
}

// One ring can be translated or tilted relative to the next. The join has
// no interior caps, so neighbouring sections meet on the same vertices.
export function join(m: Members, a: Vec3[], b: Vec3[], close = true) {
  for (let i=0; i<a.length-(close ? 0:1); i++) {
    const j=(i+1)%a.length;
    m.quad(a[i], b[i], b[j], a[j], i/a.length,0,(i+1)/a.length,1);
  }
}

export function drum(m: Members, x: number, z: number, levels: [number,number][], n=12, cover=false) {
  let ring: Vec3[] | undefined;
  for (const [y,r] of levels) {
    const path = around(n, a => [x+r*Math.cos(a),y,z+r*Math.sin(a)]);
    if (ring) join(m, ring, path);
    ring = path;
  }
  if (cover && ring) for (let i=1; i<n-1; i++) m.triangle(ring[0],ring[i+1],ring[i]);
}

// Continuous floor-to-floor outline. Most poles and pieces of joinery
// meet horizontal slabs at each end. They need no invisible contact faces.
export function rect(m: Members, x: number, y: number, z: number, w: number, h: number, d: number,
  caps: 'both'|'top'|'none'='both') {
  const l=x-w/2, r=x+w/2, n=z-d/2, s=z+d/2, b=y-h/2, t=y+h/2;
  m.quad([l,b,n],[l,t,n],[r,t,n],[r,b,n],l,b,r,t);
  m.quad([r,b,s],[r,t,s],[l,t,s],[l,b,s],r,b,l,t);
  m.quad([r,b,n],[r,t,n],[r,t,s],[r,b,s],n,b,s,t);
  m.quad([l,b,s],[l,t,s],[l,t,n],[l,b,n],s,b,n,t);
  if (caps!=='none') m.quad([l,t,n],[l,t,s],[r,t,s],[r,t,n],l,n,r,s);
  if (caps==='both') m.quad([r,b,n],[r,b,s],[l,b,s],[l,b,n],r,n,l,s);
}
