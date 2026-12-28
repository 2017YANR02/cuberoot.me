import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { indochineFinish } from './space-bund-indochine-finish';
import { localFace, type block, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';

type Site = ReturnType<typeof block>;
type Mat = THREE.Material;
export const pair = [-1, 1] as const;
export const seq = (count: number) => Array.from({ length: count }, (_, i) => i);

// Elevation coordinates run left to right seen from the street. Positive
// depth is towards the camera, including on the two flanking elevations.
export function move(face: Face, u: number, z = 0, angle = 0): Face {
  const offset = localFace(u, z, angle);
  return (x, y, out) => face(...offset(x, y, out));
}

export function bankKit({ g, finish }: Site, font: Font) {
  const stone = (name: string, color: number, role: Parameters<typeof heritageFinish>[1],
    metal = .036, rough = .8, wash = .055) => heritageFinish(finish(name, color, metal, rough, wash), role);
  const bank = (name: string, color: number, role: Parameters<typeof indochineFinish>[1],
    metal = .036, rough = .8, wash = .055) => indochineFinish(finish(name, color, metal, rough, wash), role);
  const m = {
    block: bank('bush hammered stone', 0xb3a698, 'ashlar'),
    edge: bank('cut arrises', 0xd3c5b3, 'cornice', .03, .69, .096),
    carving: bank('carved relief', 0xc4b5a2, 'ashlar', .039, .72, .082),
    shade: stone('rebates', 0x786553, 'granite', .04, .85, .03),
    shaft: bank('polished Qingdao granite', 0xb29a91, 'shaft', .089, .31, .065),
    aggregate: stone('washed aggregate', 0xa69c8e, 'granite', .019, .91, .024),
    iron: stone('blackened iron', 0x403e38, 'bronze', .49, .45, .026),
    zinc: stone('zinc and lead', 0x888277, 'bronze', .46, .43, .04),
    copper: bank('copper doors', 0x9e6751, 'bronze', .56, .365, .04),
    gold: bank('brass trim', 0xf5cb76, 'bronze', .45, .32, .092),
    roof: bank('waterproofing', 0x454644, 'membrane', .041, .91, .009),
    glass: stone('deep reveals', 0x263943, 'window', .188, .24, .025),
    sky: stone('river light', 0x446172, 'window', .235, .22, .054),
    blinds: stone('linen blinds', 0x586c69, 'window', .128, .331, .072),
    room: stone('occupied rooms', 0x524b3e, 'window', .156, .31, .493),
    rose: bank('vermilion', 0xb42b2b, 'lacquer', .13, .566, .124),
    leaf: finish('sill planting', 0x304324, .06, .82, .038),
    logo: bank('striped emblem', 0xf42e32, 'channel', .088, .46, 1.75),
    violet: bank('violet channels', 0x854495, 'channel', .096, .401, 1.79),
    white: bank('illuminated letters', 0xfffbf3, 'channel', .028, .563, 1.67),
    teak: bank('teak', 0x603420, 'teak', .094, .436, .062),
    cream: bank('marble and plaster', 0xe2c9af, 'plaster', .066, .53, .066),
    vault: bank('opal glazing', 0xffdd9b, 'diffuser', .06, .28, .034),
    lamp: finish('amber fittings', 0xffcc77, .081, .29, 3.48),
  };
  // The bank has profile mouldings in three planes. Turn each solid in
  // its own tangent frame before batching so normals stay smooth on rolls.
  function place(f: Face, geo: THREE.BufferGeometry, at: Vec3, mat: Mat) {
    const a = f(0, 0), b = f(1, 0);
    g.add(geo.rotateY(-Math.atan2(b[2] - a[2], b[0] - a[0])), mat, f(...at));
  }
  // Intersect the two actual offset facade planes at each end of a
  // course. The river wall is not quite perpendicular to either return.
  // Keep the end cap on one wall only, including on the cornice soffits.
  const joints = new Map<Face, { at: number; slope: number; cap: boolean }[]>();
  function join(main: Face, flank: Face) {
    for (const [a,b] of [[main,flank],[flank,main]]) {
      const [x,,z] = b(0,0), [dx,,dz] = b(0,0,1);
      const dist = (u: number, out = 0) => {
        const [p,,q] = a(u,0,out);
        return (p-x)*(dx-x)+(q-z)*(dz-z);
      };
      const origin = dist(0), step = dist(1)-origin;
      const cut = { at: -origin/step, slope: (1-dist(0,1)+origin)/step, cap: a===main };
      joints.set(a,[...(joints.get(a)??[]),cut]);
    }
  }
  function mitre(geo: THREE.BufferGeometry, f: Face, x: number, z: number, w: number, left = -w/2) {
    if (w<.73 || z<-.975) return;
    for (const {at,slope,cap} of joints.get(f)??[]) {
      const p = geo.getAttribute('position'), edge = at<0?left:left+w;
      const overhang = Math.sign(at)*(x+edge-at);
      if (overhang<-.015 || overhang>.71) continue;
      const atEdge = (i: number) => Math.abs(p.getX(i)-edge)<.00001;
      if (!cap) {
        const index = geo.index?.array ?? seq(p.count), keep: number[] = [];
        for (let i=0; i<index.length; i+=3) {
          const a=index[i], b=index[i+1], c=index[i+2];
          if (!atEdge(a) || !atEdge(b) || !atEdge(c)) keep.push(a,b,c);
        }
        geo.setIndex(keep);
      }
      for (let i=0; i<p.count; i++) if (atEdge(i)) p.setX(i,at+slope*(z+p.getZ(i))-x);
      geo.computeVertexNormals();
    }
  }
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) => {
    const geo = new THREE.BoxGeometry(w,h,d);
    mitre(geo,f,x,z,w);
    place(f,geo,[x,y,z],mat);
  };
  const pane = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    place(f, new THREE.PlaneGeometry(w, h), [x, y, z], mat);
  // Window beads are let into both jambs and a projecting stone course
  // is bonded to its backing. Build only the outward and reveal faces.
  function strip(f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat,
    axis: 'x' | 'y' | 'both' = 'both') {
    const shell = new THREE.BoxGeometry(w, h, d);
    const index = shell.index!.array;
    const sides = axis === 'both' ? [0,1,2,3,4] : axis === 'x' ? [2,3,4] : [0,1,4];
    shell.setIndex(sides.flatMap(i => Array.from(index.slice(i*6, i*6+6))));
    mitre(shell,f,x,z,w);
    place(f, shell, [x,y,z], mat);
  }
  const shape = (p: Point[]) => new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)));
  const relief = (f: Face, pts: Point[], z: number, depth: number, mat: Mat) => {
    const geo = new THREE.ExtrudeGeometry(shape(pts), { depth, bevelEnabled: false });
    const normal = geo.getAttribute('normal'), keep: number[] = [];
    for (let i=0; i<normal.count; i+=3) {
      if (normal.getZ(i) > -.99) keep.push(i,i+1,i+2);
    }
    geo.setIndex(keep);
    place(f, geo, [0,0,z], mat);
  };
  // A cornice section is written as [height above datum, projection].
  const course = (f: Face, x: number, y: number, z: number, width: number, yz: Point[], mat: Mat) => {
    const solid = new THREE.ExtrudeGeometry(shape(yz), { depth: width, bevelEnabled: false });
    solid.applyMatrix4(new THREE.Matrix4().set(0,0,1,0, 1,0,0,0, 0,1,0,0, 0,0,0,1));
    mitre(solid,f,x-width/2,z,width,0);
    place(f, solid, [x - width / 2, y, z], mat);
  };
  // Profiles terminate inside a plinth and a cap. No coincident end disks.
  const lathe = (f: Face, x: number, y: number, z: number, profile: Point[], mat: Mat, n = 12) =>
    g.add(new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), n), mat, f(x, y, z));
  const oval = (f: Face, x: number, y: number, z: number, rx: number, ry: number, rz: number,
    mat: Mat, n = 10, tilt = 0) => place(f, new THREE.SphereGeometry(1, n, 5)
    .scale(rx, ry, rz).rotateZ(tilt), [x, y, z], mat);
  const thread = (f: Face, points: Vec3[], radius: number, mat: Mat, n: number, facets = 4) => {
    const spline = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    place(f, new THREE.TubeGeometry(spline, n, radius, facets), [0, 0, 0], mat);
  };
  const annulus = (f: Face, x: number, y: number, z: number, r: number, size: number, mat: Mat,
    stretch = 1, count = 16, arc = 2 * Math.PI) => {
    place(f, new THREE.TorusGeometry(r, size, count<12?4:5, count, arc).scale(1, stretch, 1), [x, y, z], mat);
  };
  const arch = (f: Face, x: number, y: number, z: number, r: number, width: number, depth: number,
    mat: Mat, count = 18) => {
    const line = (radius: number): Point[] => seq(count + 1).map(i =>
      [x + radius * Math.cos(i * Math.PI / count), y + radius * Math.sin(i * Math.PI / count)]);
    relief(f, [...line(r + width), ...line(r).reverse()], z, depth, mat);
  };
  const spot = (f: Face, x: number, y: number, z: number, w = .3) => {
    box(f, x, y + .037, z, w * .64, .081, .144, m.iron);
    place(f, new THREE.BoxGeometry(w, .084, .152).rotateX(.46), [x, y + .101, z + .012], m.zinc);
    place(f, new THREE.PlaneGeometry(w - .04, .108).rotateX(-1.11), [x, y + .144, z + .033], m.lamp);
  };
  return { g, m, font, join, place, box, pane, strip, relief, course, lathe, oval, thread, annulus, arch, spot };
}

export type BankKit = ReturnType<typeof bankKit>;
