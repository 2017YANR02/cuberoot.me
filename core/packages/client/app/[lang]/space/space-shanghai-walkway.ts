import * as THREE from 'three';
import type { Vec3 } from './space-state';
import { ribbon } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

type Material = THREE.Material;
const up = new THREE.Vector3(0,1,0);
export const lift = ([x,y,z]: Vec3, h: number): Vec3 => [x,y+h,z];

// The long dimension follows the beam. Keep the flange level across ramps
// and the wide, very shallow soffit horizontal on a skew crosshead.
export function member(g: CityGeometry, m: Material, a: Vec3, b: Vec3, width: number, depth = width, round = false) {
  if (round || width === depth || (a[0] === b[0] && a[2] === b[2])) {
    g.beam(a,b,width,m,depth,round);
    return;
  }
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const y = end.clone().sub(start), span = y.length();
  if (span < .0001) return;
  y.normalize();
  const x = y.clone().cross(up).normalize(), z = x.clone().cross(y);
  const matrix = new THREE.Matrix4().makeBasis(x,y,z);
  g.add(new THREE.BoxGeometry(width,span,depth).applyMatrix4(matrix),m,start.lerp(end,.5).toArray());
}

// Corresponding left and right stations let the deck turn, widen or change
// grade without diagonal cracks at the landings. Depth is measured vertically.
export function spanDeck(g: CityGeometry, m: Material, left: Vec3[], right: Vec3[], depth: number, closed = false) {
  const low = left.map(p => lift(p,-depth)), far = right.map(p => lift(p,-depth));
  ribbon(g,left,right,m);
  ribbon(g,far,low,m);
  ribbon(g,low,left,m);
  ribbon(g,right,far,m);
  if (!closed) {
    const i = left.length - 1;
    ribbon(g,[left[0],right[0]],[low[0],far[0]],m);
    ribbon(g,[low[i],far[i]],[left[i],right[i]],m);
  }
}

export function railing(g: CityGeometry, rail: Material, points: Vec3[], h: number, pitch: number, glass?: Material, posts = new Set<string>()) {
  const lo = points.map(p => lift(p,.135)), hi = points.map(p => lift(p,h-.032));
  if (glass) ribbon(g,lo,hi,glass);
  const length = (a: Vec3,b: Vec3) => Math.hypot(b[0]-a[0],b[2]-a[2]);
  const closed = length(points[0],points[points.length-1]) < .005;
  const distance = [0];
  for (let i = 1; i < points.length; i++) {
    distance.push(distance[i-1]+length(points[i-1],points[i]));
    member(g,rail,hi[i-1],hi[i],.077,.069);
    member(g,rail,lo[i-1],lo[i],.043,.046);
    if (!glass) {
      for (const f of [.37,.65]) member(g,rail,lift(points[i-1],h*f),lift(points[i],h*f),.027);
    }
  }
  // Pitch is independent of the tessellation of the curved stair or guard.
  const total = distance[distance.length-1], bays = Math.max(1,Math.ceil(total/pitch));
  for (let j = 0, i = 1; j < bays + (closed ? 0 : 1); j++) {
    const s = total*j/bays;
    while (i < distance.length-1 && distance[i] < s) i++;
    const t = (s-distance[i-1])/Math.max(.00001,distance[i]-distance[i-1]);
    const p = new THREE.Vector3(...points[i-1]).lerp(new THREE.Vector3(...points[i]),t).toArray();
    const key = p.map(v => Math.round(v*1000)).join(',');
    if (posts.has(key)) continue;
    posts.add(key);
    g.beam(p,lift(p,h-.046),.061,rail);
    g.box([.105,.096,.105],lift(p,.046),rail);
  }
}

// A step is a cross-section [left XZ, right XZ, tread Y]. Landings can be
// longer and the next station may rotate independently around a bend.
export function stairFlight(g: CityGeometry, stone: Material, metal: Material, depth: number, rows: number[]) {
  for (let i = 0; i < rows.length-5; i+=5) {
    const y = rows[i+4];
    const at = (k: number): Vec3 => [rows[k],y,rows[k+1]];
    const l = at(i), r = at(i+2), a = at(i+5), b = at(i+7);
    spanDeck(g,stone,[l,a],[r,b],depth);
    if (i > 0 && rows[i-1] < y) member(g,metal,l,r,.043,.017);
    else if (rows[i+9] < y) member(g,metal,a,b,.043,.017);
  }
}
