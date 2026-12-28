import * as THREE from 'three';
import { entryZ, exhibit, landingZ, lintel, north, pi, signs, sphereR, sphereX, sphereY, sphereZ, type Kit } from './space-shanghai-info-tower-kit';
import type { Vec3 } from './space-state';

const opening = 1.897, mouth = landingZ-.31;
type Halfspace = [axis:'x'|'y'|'z', boundary:number, direction:number];

// Trim the geodesic facets to the exact opening. Throwing away entire
// panels at an escalator landing would leave a serrated hole overhead.
function clip(poly: THREE.Vector3[], [axis,boundary,direction]: Halfspace) {
  const kept: THREE.Vector3[] = [], other: THREE.Vector3[] = [];
  let a = poly[poly.length-1];
  for (const b of poly) {
    const u = (a[axis]-boundary)*direction, v = (b[axis]-boundary)*direction;
    if (u*v<0) {
      const cut = a.clone().lerp(b,u/(u-v));
      kept.push(cut);
      other.push(cut);
    }
    if (v>=0) kept.push(b);
    if (v<=0) other.push(b);
    a = b;
  }
  return { kept, other };
}

function facets(k: Kit) {
  const { m } = k;
  const source = new THREE.IcosahedronGeometry(sphereR,10).rotateY(.232).rotateZ(.161);
  source.translate(sphereX,sphereY,sphereZ);
  const points = source.getAttribute('position');
  const portal: Halfspace[] = [['x',sphereX-opening,1],['x',sphereX+opening,-1],
    ['z',mouth,1],['z',entryZ,-1],['y',exhibit+.09,-1]];
  const centre = new THREE.Vector3(), normal = new THREE.Vector3(), edge = new THREE.Vector3();
  const lit = new Set<string>();
  function plate(face: THREE.Vector3[]) {
    if (face.length<3) return;
    centre.set(0,0,0);
    for (const p of face) centre.add(p);
    centre.divideScalar(face.length);
    const a = face[0];
    normal.subVectors(face[1],a).cross(edge.subVectors(face[2],a));
    if (normal.lengthSq()<.00000004) return;
    normal.normalize();
    // A continuous bevel around the perimeter avoids placing two whole
    // shells a few millimetres apart at distant skyline camera depths.
    const inset = face.map(v=>v.clone().lerp(centre,.027).addScaledVector(normal,.012).toArray());
    for (let j=1; j<face.length-1; j++) {
      m.shell.triangle(inset[0],inset[j],inset[j+1]);
    }
    for (let j=0; j<face.length; j++) {
      const next = (j+1)%face.length;
      m.inlay.quad(face[j].toArray(),face[next].toArray(),inset[next],inset[j]);
    }
    // Pin lights are shared by the facets meeting at a node. The dark
    // joint below stays visible even when the sphere lights are on.
    const key = a.toArray().map(v=>Math.round(v*1000)).join(',');
    if (face.length===3 && !lit.has(key) && a.y<31.5) {
      lit.add(key);
      const point = (p: THREE.Vector3, d: number) => a.clone().lerp(p,d).addScaledVector(normal,.023).toArray();
      m.lamp.triangle(a.toArray(),point(face[1],.063),point(face[2],.063));
      m.glow.triangle(point(a,.0),point(face[1],.141),point(face[2],.141));
    }
  }
  for (let i=0; i<points.count; i+=3) {
    const cell = [0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(points,i+j));
    if (cell.every(v=>v.y>lintel)) continue;
    if (cell.some(v=>v.y>lintel)) {
      plate(clip(cell,['y',lintel,-1]).kept);
      continue;
    }
    if (portal.some(([axis,boundary,direction])=>cell.every(p=>(p[axis]-boundary)*direction<0))) {
      plate(cell);
      continue;
    }
    let remaining = cell;
    for (const plane of portal) {
      const { kept, other } = clip(remaining,plane);
      plate(other);
      remaining = kept;
      if (!remaining.length) break;
    }
  }
  source.dispose();
}

function openingLiner(k: Kit) {
  const { m, box, mark, rail } = k;
  const bottom = (dx:number,z:number) =>
    sphereY - Math.sqrt(sphereR*sphereR - dx*dx - (z-sphereZ)**2);
  for (const s of signs) {
    const x = sphereX+s*opening;
    for (let j = 0; j<12; j++) {
      const a = mouth + (entryZ-mouth)*j/12, b = mouth + (entryZ-mouth)*(j+1)/12;
      const p: Vec3 = [x,bottom(opening,a)-.076,a], q: Vec3 = [x,bottom(opening,b)-.076,b];
      m.spine.quad(p,q,[x,exhibit,b],[x,exhibit,a]);
      m.frame.strut(p,q,.141);
    }
    rail([[x,exhibit,entryZ-.041],[x,exhibit,mouth]]);
  }
  for (const z of [mouth,entryZ]) {
    const y = bottom(0,z)-.049;
    box(m.spine,sphereX,(y+exhibit)/2,z,opening*2,exhibit-y,.105);
    box(m.steel,sphereX,y,z,opening*2+.113,.154,.143);
  }
  rail([[sphereX-opening+.04,exhibit,mouth],[sphereX+opening-.04,exhibit,mouth]]);
  box(m.spine,sphereX,9.509,mouth-.233,3.895,1.226,.414);
  box(m.lamp,sphereX,8.926,mouth-.234,3.68,.107,.333);
  mark(m.teal,north,'iS',-sphereX-.995,9.464,-mouth+.462,.762,.647);
  mark(m.seam,north,'INFO SPACE',-sphereX+.34,9.443,-mouth+.474,1.874,.238);
}

export function infoSphere(k: Kit) {
  const { m } = k;
  facets(k);
  openingLiner(k);
  for (const i of [-1,0,1]) {
    const y = 22.81 + i*7.26;
    for (const s of signs) {
      const d = Math.sqrt(sphereR**2 - (y-sphereY)**2);
      const z = sphereZ + s*d;
      m.frame.strut([sphereX,y,z-s*.224],[sphereX,y,sphereZ+s*16.61],.224,8);
    }
  }
  const points = Array.from({length:56},(_,i):[number,number] => [
    sphereX + 10.326 * Math.cos(2*pi*i/56), sphereZ + 10.326 * Math.sin(2*pi*i/56),
  ]);
  const a = sphereX-opening, b = sphereX+opening;
  k.g.extrude({points,holes:[[[a,mouth],[a,entryZ],[b,entryZ],[b,mouth]]]},exhibit-.126,.126,m.floor.material);
}
