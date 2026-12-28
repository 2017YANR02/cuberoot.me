import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { museumKit, seq, tau, type Finish, type Mat } from './space-bund-astor-kit';
import { astorFinish, type AstorSurface } from './space-bund-astor-finish';
import { onFace, ribbon, type Face, type Point } from './space-shanghai-block';
import { regentGlass } from './space-shanghai-glass';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { CityGeometry } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export function readingKit(finish: Finish, font: Font, clearBatch: CityGeometry) {
  const k = museumKit(finish, font);
  const tint = (name: string, color: number, surface: AstorSurface, metal = .036, rough = .586) =>
    astorFinish(finish(name, color, metal, rough, .001), surface);
  const glass = regentGlass(finish('clear lights', 0xb2cbd3, .116, .122, .001));
  const slate = tint('vestibule terrazzo', 0x868287, 'marble', .087, .341);
  const m = {
    ...k.m,
    goldStone: tint('honey scagliola', 0xe9b665, 'marble', .078, .3),
    plaster: k.m.ivory,
    blue: k.m.ink,
    sky: tint('painted sky', 0x639fd1, 'paper'),
    mist: tint('blue cartouches', 0xabcacc, 'plaster'),
    russet: tint('exposed brick', 0xc26b46, 'paper'),
    curtains: tint('dusty rose curtains', 0x9a6662, 'pile'),
    pine: tint('bottle green', 0x335f44, 'paper', .092, .284),
    tan: tint('maple shelving', 0xdcb388, 'lacquer', .05, .482),
    leather: tint('saddle leather', 0x573126, 'paper', .181, .392),
    cloth: tint('wheat linen', 0xdfc5a1, 'paper', .012, .824),
    silver: tint('antiqued silver', 0x9b998a, 'polish', .76, .166),
    terrazzo: slate, cool: slate,
    mirror: regentFinish(finish('latticed looking glass', 0xbcb6ac, .83, .134, .09), 'vanity'),
    glass,
  };
  // Keep clear sheets away from the opaque UV contact-light bake.
  const sheet = (f: Face, x: number, y: number, z: number, w: number, h: number) =>
    onFace(clearBatch, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), glass);
  const cutout = (f: Face, path: Point[], z: number, mat: Mat) => {
    const outline = new THREE.Shape(path.map(([x, y]) => new THREE.Vector2(x, y)));
    const geo = new THREE.ShapeGeometry(outline).translate(0, 0, z);
    // A reflected half of a painted scroll still faces the viewer.
    const o = new THREE.Vector3(...f(0,0));
    const vector = (x: number, y: number, v: number) => new THREE.Vector3(...f(x,y,v)).sub(o);
    if (vector(1,0,0).cross(vector(0,1,0)).dot(vector(0,0,1)) < 0) {
      const idx = geo.index!.array;
      for (let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]] = [idx[i+1],idx[i]];
    }
    onFace(mat === glass ? clearBatch : k.g, f, geo, mat);
  };
  // Profiles are specified from the top down. Every turn can change both
  // ellipse radii. The ends fit into the next ferrule, shelf or cushion.
  const profile = (f: Face, rings: [number, number, number?][], mat: Mat, n = 10, arc = tau) => {
    let previous: Vec3[] | undefined;
    for (const [h, a, b = a] of rings) {
      const path = seq(n + 1).map(i => {
        const t = (arc === tau ? i/n : i/n-.5) * arc;
        return f(a*Math.sin(t), h, b*Math.cos(t));
      });
      if (previous) ribbon(k.g, previous, path, mat);
      previous = path;
    }
  };
  const diamond = (p: Vec3, width: number, height: number, mat: Mat) =>
    k.g.add(new THREE.OctahedronGeometry(1).scale(width, height, width), mat, p);
  // Single-sided ink strokes sit just above the paper or painted panel.
  const stroke = (f: Face, a: Point, b: Point, z: number, width: number, mat: Mat) => {
    const dx=b[0]-a[0], dy=b[1]-a[1], scale=width/(2*Math.hypot(dx,dy));
    const x=dy*scale, y=-dx*scale;
    cutout(f,[[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]],z,mat);
  };
  // Continuous raised arch moulding. The two short ends sit on the
  // jambs. The wall behind it closes the back of the profile.
  const arch = (f: Face, inner: Point[], outer: Point[], z: number, d: number, mat: Mat) => {
    const at = (path: Point[], v: number) => path.map(([x,y]) => f(x,y,v));
    const a = at(inner,z+d), b = at(outer,z+d);
    ribbon(k.g,b,a,mat);
    ribbon(k.g,a,at(inner,z),mat);
    ribbon(k.g,at(outer,z),b,mat);
  };
  // A row of sloping brackets under a rail. The narrow rear edge
  // embeds in the fascia, so only the carved face, top and ends remain.
  const brackets = (f: Face, count: number, pitch: number, width: number, height: number, depth: number, mat: Mat) => {
    const xyz: number[] = [];
    for (let i=0; i<count; i++) {
      const x=(i-(count-1)/2)*pitch;
      const a=x-width/2, b=x+width/2;
      const l=f(a,0,0), r=f(b,0,0);
      const u=f(a,0,depth), v=f(b,0,depth);
      const p=f(a,-height,0), q=f(b,-height,0);
      xyz.push(...u,...p,...v, ...v,...p,...q, ...u,...l,...p, ...v,...q,...r,
        ...u,...v,...l, ...r,...l,...v);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
    geo.setAttribute('uv',new THREE.BufferAttribute(new Float32Array(xyz.length*2/3),2));
    geo.computeVertexNormals();
    k.g.add(geo,mat);
  };
  return { ...k, m, sheet, cutout, profile, diamond, stroke, arch, brackets, clearBatch };
}
export type ReadingKit = ReturnType<typeof readingKit>;
