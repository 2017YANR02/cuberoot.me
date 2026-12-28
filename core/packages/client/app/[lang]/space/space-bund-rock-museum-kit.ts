import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { architecturalGlass, reflectivePool } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import { heritageFinish } from './space-bund-heritage-finish';
import type { Vec3 } from './space-state';

// Section BB and the west elevation in the architect's ROCKBUND drawing set.
// x runs south across Huqiu Road, -z east into the court. Y=0 is the pavement.
export const half = 6.2, depth = 31.66;
export const street = localFace(0, 0, 0);
export const court = localFace(0, -depth, Math.PI);
export const south = localFace(half, 0, -Math.PI / 2);
export const north = localFace(-half, 0, Math.PI / 2);
export const floors = [.54, 4.49, 9.94, 14.24, 18.36, 21.96, 25.56] as const;
export const pair = [-1, 1];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const rect = (x0: number, y0: number, x1: number, y1: number): Plan =>
  [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
export const arc = (x: number, y: number, r: number, a: number, b: number, n: number): Plan =>
  range(n + 1).map(i => {
    const angle = a + (b - a) * i / n;
    return [x + r * Math.cos(angle), y + r * Math.sin(angle)];
  });
export type Mat = THREE.Material;
type WallWash = { x: number; y: number; across: number; rise: number };

export function rockMuseumKit(lots: Lot, material: MaterialFactory, font: Font) {
  const { g, outline, finish, group } = block('Rockbund Art Museum', [-1519.25, 1136.62], lots, material);
  const [nw, ne, , , , sw] = outline(446934758);
  // Keep the mapped street edge and long north party line. The OSM notch
  // does not follow the rectangular seven-bay extension on Museum Plaza.
  const length = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]);
  const basis = new THREE.Matrix4().set(
    (sw[0] - nw[0]) / (2 * half), 0, (nw[0] - ne[0]) / length, (sw[0] + nw[0]) / 2,
    0, 1, 0, .21,
    (sw[1] - nw[1]) / (2 * half), 0, (nw[1] - ne[1]) / length, (sw[1] + nw[1]) / 2,
    0, 0, 0, 1);
  const inv = basis.clone().invert();
  const project = ([x,z]: Point): Point => {
    const p = new THREE.Vector3(x - g.group.position.x, .21, z - g.group.position.z).applyMatrix4(inv);
    return [p.x, p.z];
  };
  const complete = () => {
    const result = group();
    for (const mesh of result.children as THREE.Mesh[]) mesh.geometry.applyMatrix4(basis);
    return result;
  };

  const m = {
    brick: heritageFinish(finish('Huqiu buff brick', 0xb9a78d, .025, .9, .045), 'brick'),
    biscuit: heritageFinish(finish('golden brick soldier courses', 0xc4b194, .026, .81, .072), 'granite'),
    stone: heritageFinish(finish('limestone plinth', 0xada69d, .03, .83, .039), 'ashlar'),
    trim: heritageFinish(finish('carved lintels', 0xb9b1a4, .04, .75, .054), 'trim'),
    chalk: heritageFinish(finish('worn coping edges', 0xcac2b6, .047, .68, .072), 'granite'),
    relief: heritageFinish(finish('recessed stone carving', 0x796755, .031, .87, .039), 'granite'),
    lime: heritageFinish(finish('Shanghai plaster', 0xafa493, .032, .86, .043), 'granite'),
    black: heritageFinish(finish('ebonised iron', 0x2b2c2e, .44, .41, .025), 'bronze'),
    zinc: heritageFinish(finish('fluted spandrels', 0x65717e, .38, .48, .061), 'bronze'),
    brass: heritageFinish(finish('old brass', 0xc49d4b, .42, .38, .086), 'bronze'),
    oxide: finish('standpipes', 0x963f36, .27, .54, .055),
    glass: architecturalGlass(finish('double height glazing', 0x96bedc, .245, .12, .003)),
    smoke: heritageFinish(finish('smoked gallery windows', 0x425565, .21, .285, .065), 'window'),
    sky: heritageFinish(finish('recessed sky glass', 0x708699, .18, .28, .04), 'window'),
    warm: heritageFinish(finish('lit exhibition windows', 0x776f63, .135, .32, .39), 'window'),
    ink: finish('black lacquer', 0x1f1c1b, .15, .49, .038),
    ivory: heritageFinish(finish('porcelain lettering', 0xfffaed, .12, .25, .765), 'granite'),
    light: heritageFinish(finish('warm opal lamps', 0xffe3b1, .039, .14, 2.38), 'granite'),
    floor: heritageFinish(finish('terrazzo', 0xb9ae9e, .106, .55, .098), 'granite'),
    plaster: heritageFinish(finish('gallery limewash', 0xf0efef, .017, .41, .126), 'granite'),
    wood: heritageFinish(finish('maple fittings', 0xaf8b66, .07, .5, .19), 'wood'),
    paving: heritageFinish(finish('stone alley', 0x9b998f, .028, .83, .08), 'paving'),
    slab: heritageFinish(finish('plaza flags', 0xbeb9ac, .036, .78, .078), 'granite'),
    basin: heritageFinish(finish('brushed reflecting bowl', 0xc7bfb1, .42, .27, .134), 'granite'),
    hedge: heritageFinish(finish('courtyard hedge', 0x3d5140, .06, .79, .02), 'granite'),
    water: reflectivePool(finish('Museum Plaza water', 0x284052, .39, .145, .001)),
    pink: finish('rose exhibition lightbox', 0xda8499, .02, .64, .48),
    blue: finish('cobalt exhibition lightbox', 0x27599b, .02, .64, .51),
    amber: finish('saffron exhibition lightbox', 0xe4b257, .02, .64, .43),
  };

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const sheet = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat) =>
    onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), mat);
  const cyl = (p: Vec3, r: number, h: number, mat: Mat, rt = r, n = 12) =>
    g.add(new THREE.CylinderGeometry(rt, r, h, n), mat, p);
  const points = (plan: Plan) => plan.map(([u,v]) => new THREE.Vector2(u,v));
  const profile = (border: Plan, holes: Plan[]) => {
    const shape = new THREE.Shape(points(border));
    shape.holes = holes.map(hole => new THREE.Path(points(hole)));
    return shape;
  };
  const cut = (f: Face, border: Plan, z: number, d: number, mat: Mat, holes: Plan[] = [], wash?: WallWash) => {
    const geo = new THREE.ExtrudeGeometry(profile(border,holes), { depth: d, bevelEnabled: false });
    if (wash) {
      // The heritage material projects a sconce at UV (256,256). Keep
      // its throw on this front face, leaving the return unlit.
      const {position:p,normal:n,uv}=geo.attributes;
      for(let i=0;i<p.count;i++) if(n.getZ(i)>.99) {
        const u=(p.getX(i)-wash.x)*wash.across, v=(p.getY(i)-wash.y)*wash.rise;
        uv.setXY(i,256+u,256+v);
      }
    }
    onFace(g, f, geo.translate(0, 0, z), mat);
  };
  // The inside face has its own lime finish. Reuse the openings without
  // adding a second set of solid joints, caps and overlapping reveals.
  const lining = (f: Face, border: Plan, z: number, holes: Plan[]) => {
    const reverse = (path: Plan):Plan => path.map(([u,v])=>[-u,v]);
    const geo = new THREE.ShapeGeometry(profile(reverse(border),holes.map(reverse)));
    onFace(g,(u,v)=>f(-u,v,z),geo,m.plaster);
  };
  const band = (f: Face, x: number, y: number, z: number, r: number, width: number, d: number,
    a: number, b: number, n: number, mat: Mat) =>
    cut(f, [...arc(x,y,r,a,b,n), ...arc(x,y,r+width,b,a,n)], z, d, mat);
  // Incised lettering, lattice and lintel lines follow their own tangent
  // plane. Crossing strokes are joined at their actual mitres.
  const line = (f: Face, path: Plan, z: number, w: number, d: number, mat: Mat) => {
    const edge = (i: number): Point => {
      const [x,y] = path[i], [u,v] = path[i+1], h = Math.hypot(u-x,v-y);
      return [(v-y)/h,(x-u)/h];
    };
    const offset = (s: number): Plan => path.map(([x,y],i) => {
      const a = edge(Math.max(i-1,0)), b = edge(Math.min(i,path.length-2));
      const t = s * w / (2 * Math.max(.24,1 + a[0]*b[0] + a[1]*b[1]));
      return [x+t*(a[0]+b[0]), y+t*(a[1]+b[1])];
    });
    cut(f, [...offset(1), ...offset(-1).reverse()], z, d, mat);
  };
  const print = (f: Face, label: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) => {
    for (const c of label) if (!font.data.glyphs[c]) throw new Error('Missing RAM sign glyph: ' + c);
    const geo = new THREE.ShapeGeometry(font.generateShapes(label,1), 3);
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    geo.translate(-(max.x+min.x)/2, -(max.y+min.y)/2, 0);
    geo.scale(w/(max.x-min.x), h/(max.y-min.y), 1);
    // Drop collinear cap samples while the type is still near the origin.
    // A single digit in the enamel plaques can be only 25 mm high.
    const p=geo.getAttribute('position'), triangles=geo.index!, keep:number[]=[];
    for (let i=0; i<triangles.count; i+=3) {
      const a=triangles.getX(i), b=triangles.getX(i+1), c=triangles.getX(i+2);
      const u=p.getX(b)-p.getX(a), v=p.getY(b)-p.getY(a);
      const r=p.getX(c)-p.getX(a), s=p.getY(c)-p.getY(a);
      if (u*s-r*v>1e-5*Math.max(Math.hypot(u,v),Math.hypot(r,s))) keep.push(a,b,c);
    }
    geo.setIndex(keep);
    const origin=f(0,0), across=f(1,0);
    geo.rotateY(-Math.atan2(across[2]-origin[2],across[0]-origin[0]));
    g.add(geo,mat,f(x,y,z));
  };
  return { g, m, font, box, sheet, cyl, profile, cut, lining, band, line, print, project, complete };
}

export type Kit = ReturnType<typeof rockMuseumKit>;
