import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, removeCollinearCaps, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass, regentGlass } from './space-shanghai-glass';
import { bedding } from './space-shanghai-garden';
import { sheetMetal } from './space-shanghai-masonry';
import { heritageFinish } from './space-bund-heritage-finish';
import { bundFlag } from './space-bund-flag';
import type { Vec3 } from './space-state';

export type Club = ReturnType<typeof clubKit>;
export type Mat = THREE.Material;
type Pool = { x: number; y: number; span: number; reach: number };
export const street = localFace(0, 0, 0);
export const pair = [-1, 1];
export const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
export const pi = Math.PI;
export const pavement = .21, landing = 1.01, hallFloor = 3.47;
export const cornice = 8.31, wing = 14.74, pitch = 4.12;
export const shift = (f: Face, x: number, z = 0): Face => (u, y, d = 0) => f(x + u, y, z + d);
export const rect = (x: number, w: number, lo: number, hi: number): Plan =>
  [[x - w / 2, lo], [x + w / 2, lo], [x + w / 2, hi], [x - w / 2, hi]];
export const arc = (x: number, y: number, rx: number, ry = rx, n = 14, start = 0, end = pi): Plan =>
  seq(n + 1).map(i => {
    const a = start + (end - start) * i / n;
    return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
  });
export const circle = (x: number, y: number, r: number, n = 24) => arc(x, y, r, r, n, 0, 2 * pi).slice(0, -1);
export function arch(x: number, r: number, sill: number, spring: number, rise = r, n = 14): Plan {
  const head = arc(x, spring, r, rise, n);
  return sill < spring ? [[x - r, sill], [x + r, sill], ...head] : head;
}

// Construction plane seen from the Bund. X increases towards Guangdong Road,
// Z points out to the water. Rotate only after batching, retaining the actual
// six-sided lot including the service court setback on its south side.
export function clubKit(lots: Lot, material: MaterialFactory, font: Font) {
  const points = lots.get('way/178410325')!.points;
  const [a, b] = [points[4], points[5]];
  const anchor: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const heading = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const { g, finish, group, outline } = block('Shanghai Club', anchor, lots, material);
  const c = Math.cos(heading), s = Math.sin(heading);
  const plan: Plan = outline(178410325).map(([x, z]) => [c * x + s * z, c * z - s * x]);
  const half = plan[5][0];
  const m = {
    ashlar: heritageFinish(finish('rusticated stone', 0xcfc9bf, .032, .83, .027), 'granite'),
    ivory: heritageFinish(finish('carved limestone', 0xded8cf, .039, .78, .054), 'trim'),
    rim: heritageFinish(finish('pale mouldings', 0xeee7de, .055, .69, .093), 'trim'),
    reveal: heritageFinish(finish('sheltered stone', 0x9c9387, .038, .84, .031), 'granite'),
    base: heritageFinish(finish('plinth granite', 0xaf9981, .048, .73, .047), 'granite'),
    shaft: heritageFinish(finish('rose granite', 0xb49f8d, .099, .47, .081), 'column'),
    return: heritageFinish(finish('rendered returns', 0xc0b7a5, .031, .87, .019), 'ashlar'),
    iron: finish('wrought iron', 0x26282b, .54, .43, .064),
    bronze: heritageFinish(finish('patinated bronze', 0x554537, .42, .41, .072), 'bronze'),
    gilt: finish('gilt details', 0xe1b566, .58, .32, .63),
    oak: heritageFinish(finish('stained oak', 0x4d3022, .13, .5, .153), 'wood'),
    zinc: sheetMetal(finish('leadwork', 0x666764, .35, .5, .064)),
    slate: heritageFinish(finish('roof tiles', 0x353b43, .119, .74, .047), 'slate'),
    pane: heritageFinish(finish('blue grey sash glass', 0x324455, .26, .278, .031), 'window'),
    lit: heritageFinish(finish('lit sashes', 0x625343, .193, .338, .537), 'window'),
    sheer: finish('golden drapery', 0xb3906d, .05, .78, .82),
    glass: regentGlass(finish('clear lights', 0x83989d, .11, .117, .001)),
    canopy: architecturalGlass(finish('canopy glass', 0x718594, .197, .191, .001)),
    marble: heritageFinish(finish('Sicilian marble', 0xe4dbc8, .064, .36, .268), 'granite'),
    tile: heritageFinish(finish('black marble', 0x322c2b, .19, .27, .059), 'granite'),
    plaster: heritageFinish(finish('ivory plaster', 0xefe1c9, .043, .79, .157), 'trim'),
    opal: finish('opal roof glass', 0xdeecf4, .093, .316, .713),
    ruby: finish('oxblood runner', 0x71362b, .065, .85, .16),
    light: finish('crystal pendants', 0xffdfa2, .051, .27, 2.29),
    leaf: bedding(finish('clipped bay', 0x4b6c2f, .03, .84, .113)),
  };

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const beam = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, d = w) =>
    g.beam(f(...a), f(...b), w, mat, d);
  // Recessed sash sections have only three exposed faces. Leave their backs
  // and ends open so the frame meets the pane and sill without double skins.
  function strip(f: Face, x: number, y: number, z: number, width: number, h: number, d: number, mat: Mat, upright: boolean) {
    const edge = (s: number) => [-1,-1,1,1].map((a,i) => f(
      x+(upright ? a:s)*width/2, y+(upright ? -s:a)*h/2, i===0 || i===3 ? z-d:z));
    ribbon(g,edge(-1),edge(1),mat);
  }
  function turn(f: Face, x: number, z: number, profile: Plan, mat: Mat, n = 14) {
    const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n);
    if (mat === m.shaft) {
      const base = profile[0][1], height = profile[profile.length-1][1]-base;
      const p = geo.getAttribute('position'), uv = geo.getAttribute('uv');
      for (let i=0; i<p.count; i++) uv.setY(i,(p.getY(i)-base)/height);
    }
    g.add(geo,mat,f(x,0,z));
  }
  const round = (f: Face, x: number, z: number, bottom: number, top: number, r: number, mat: Mat, r1 = r, n = 10) =>
    g.add(new THREE.CylinderGeometry(r1, r, top - bottom, n), mat, f(x, (bottom + top) / 2, z));
  const gem = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    onFace(g, f, new THREE.OctahedronGeometry(1, 0).scale(w / 2, h / 2, d / 2).translate(x, y, z), mat);
  const vec = ([x, y]: Point) => new THREE.Vector2(x, y);
  const shape = (path: Plan, holes: Plan[]) => {
    const result = new THREE.Shape(path.map(vec));
    for (const p of holes) result.holes.push(new THREE.Path(p.map(vec)));
    return result;
  };
  function skin(f: Face, path: Plan, z: number, mat: Mat, holes: Plan[] = [], pool?: Pool) {
    const geo = new THREE.ShapeGeometry(shape(path, holes));
    if (mat === m.lit || mat === m.pane) {
      geo.computeBoundingBox();
      const bounds = geo.boundingBox!, uv = geo.getAttribute('uv');
      for (let i=0; i<uv.count; i++) uv.setXY(i,
        (uv.getX(i)-bounds.min.x)/(bounds.max.x-bounds.min.x),
        (uv.getY(i)-bounds.min.y)/(bounds.max.y-bounds.min.y));
    } else if (pool) {
      // Heritage masonry's wall washer uses a signed metre offset around
      // (256,256). Positive reach here aims the longer cone up from a sill.
      const uv = geo.getAttribute('uv');
      for (let i=0; i<uv.count; i++) uv.setXY(i,
        256+(uv.getX(i)-pool.x)/pool.span,256+(pool.y-uv.getY(i))/pool.reach);
    }
    onFace(g, f, geo.translate(0, 0, z), mat);
  }
  function slab(f: Face, path: Plan, z: number, back: number, mat: Mat, holes: Plan[] = []) {
    const geo = new THREE.ExtrudeGeometry(shape(path, holes), { depth: z - back, bevelEnabled: false });
    removeCollinearCaps(geo);
    onFace(g, f, geo.translate(0, 0, back), mat);
  }
  // A punched face uses the aperture contour for its reveal and glazing too.
  // This leaves no opaque sheet across the door or vanishing edges in arches.
  function opening(f: Face, path: Plan, z: number, back: number, mat: Mat, glass?: Mat) {
    const loop = [...path, path[0]];
    ribbon(g, loop.map(([x,y]) => f(x,y,back)), loop.map(([x,y]) => f(x,y,z)), mat);
    if (glass) skin(f, path, back, glass);
  }
  // Follow a moulding's centre line without a separate extruded cap per joint.
  function fillet(f: Face, path: Plan, z: number, w: number, d: number, mat: Mat) {
    const offset = (i: number, amount: number): Point => {
      const [ax,ay] = path[Math.max(i-1,0)], [bx,by] = path[Math.min(i+1,path.length-1)];
      const t = amount / Math.hypot(bx-ax, by-ay);
      return [path[i][0] + (ay-by)*t, path[i][1] + (bx-ax)*t];
    };
    const line = (side: number, depth: number) => path.map((_,i) => f(...offset(i,side*w/2),depth));
    if (d>0 && w<.115) {
      const crown = line(0,z);
      ribbon(g,line(1,z-d),crown,mat);
      ribbon(g,crown,line(-1,z-d),mat);
      return;
    }
    const left = line(1,z), right = line(-1,z);
    ribbon(g,left,right,mat);
    if (d > 0) {
      ribbon(g,line(1,z-d),left,mat);
      ribbon(g,right,line(-1,z-d),mat);
    }
  }
  // Lettering printed on glass, plaques and the mat has no bevel. Use a
  // separate solid for the two stone dates, which cast a visible shadow.
  function print(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat, depth = 0) {
    const glyphs = font.generateShapes(text, 1);
    const geo = depth ? new THREE.ExtrudeGeometry(glyphs, { depth, bevelEnabled:false, curveSegments:2 })
      : new THREE.ShapeGeometry(glyphs, h<.12 ? 1:2);
    geo.computeBoundingBox();
    const bounds = geo.boundingBox!, size = bounds.getSize(new THREE.Vector3()), centre = bounds.getCenter(new THREE.Vector3());
    geo.translate(-centre.x, -centre.y, 0).scale(w / size.x, h / size.y, 1).translate(x,y,z);
    // Tiny straight runs in the font can triangulate into collinear caps.
    // Test in metres, before rotation can introduce rounding on those lines.
    const p = geo.getAttribute('position'), indices: number[] = [];
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    const at = (i: number) => geo.index ? geo.index.getX(i) : i;
    for (let i=0; i<(geo.index?.count ?? p.count); i+=3) {
      a.fromBufferAttribute(p,at(i));
      b.fromBufferAttribute(p,at(i+1));
      c.fromBufferAttribute(p,at(i+2));
      if (b.sub(a).cross(c.sub(a)).lengthSq() > 4e-16) indices.push(at(i),at(i+1),at(i+2));
    }
    geo.setIndex(indices);
    onFace(g, f, geo, mat);
  }

  function done() {
    const result = group();
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-heading);
      child.geometry.computeBoundingSphere();
    }
    // Only the attachment rotates. The shared flag follows the wind in
    // city space, and is appended after the local batches have been drained.
    const foot = new THREE.Vector3(0,23.681,-.346).applyAxisAngle(new THREE.Vector3(0,1,0),-heading);
    bundFlag(g,finish,foot.toArray(),8.16,2.72);
    return group();
  }
  return { g, m, box, beam, strip, turn, round, gem, skin, slab, opening, fillet, print, plan, half, done };
}
