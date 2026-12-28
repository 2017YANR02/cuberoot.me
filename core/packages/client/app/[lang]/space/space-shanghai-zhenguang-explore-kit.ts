import * as THREE from 'three';
import { block, front, length, onFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
type Finish = Parameters<typeof heritageFinish>[1];

// Right-handed frames. Positive Z points out of a cabinet, positive X
// runs to the right when looking at it. No rotations on exported groups.
export function frame(f: Face, x: number, z: number, yaw = 0): Face {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (u, y, d = 0) => f(x + u*c - d*s, y, z + u*s + d*c);
}

export function trueLightRooms(lots: Lot, material: MaterialFactory) {
  const { g, finish, group, outline } = block('True Light ground floor', [-1511, 942], lots, material);
  const [joint, , , , ne, se] = outline(446934740);
  const hongKong = front(joint, se), east = front(ne, se), half = length(se, joint) / 2;
  // The original Hudec shell uses street datum -.44. Keep the block's
  // standard -.65 parent and lift these local coordinates by .21 m.
  // floor(w, y, n) starts at the southeast corner, heading west and north.
  const floor: Face = (w, y, n = 0) => hongKong(w - half, y + .21, n);
  const portal: Face = (u, y, d = 0) => east(u, y + .21, d);
  const surface = (name: string, color: number, role: Finish, light: number, metal = .025, rough = .76) =>
    heritageFinish(finish(name, color, metal, rough, light), role);
  const m = {
    earth: surface('untinted clay', 0xb48a78, 'granite', .162),
    lightClay: surface('rose slip', 0xd2aa96, 'granite', .213),
    darkClay: surface('deep reveals', 0x835948, 'granite', .076),
    fired: surface('iron rich terracotta', 0x995938, 'granite', .122, .036, .46),
    paving: surface('clay matrix', 0x876253, 'granite', .097),
    brick: surface('pressed inlay', 0x9d7060, 'granite', .117),
    old: surface('salvaged inlay', 0x744934, 'granite', .071),
    brass: surface('aged brass', 0xbb9056, 'bronze', .128, .58, .328),
    bronze: surface('honed bronze', 0x71503d, 'bronze', .099, .52, .445),
    nickel: finish('satin nickel', 0xb1a9a0, .72, .34, .188),
    black: finish('black enamel', 0x282326, .17, .38, .036),
    amber: finish('smoked amber', 0x562916, .205, .182, .076),
    paper: finish('uncoated stock', 0xe5d9c6, .017, .67, .251),
    sage: finish('sage cartons', 0x999e7e, .03, .782, .163),
    wine: finish('madder cartons', 0xae5a54, .025, .719, .159),
    opal: finish('opal diffusers', 0xffddad, .029, .48, 1.794),
    cove: finish('indirect wash', 0xf3b67c, .014, .665, .665),
    limestone: surface('warm plaster', 0xd9cbb4, 'trim', .166),
    terrazzo: surface('honed terrazzo', 0xb6a58e, 'granite', .133, .066, .47),
    salt: surface('ivory mosaic', 0xe0cdb0, 'granite', .125),
    pepper: surface('charcoal mosaic', 0x474748, 'granite', .063),
    steel: finish('lift doors', 0x8b8176, .502, .365, .083),
    glass: regentGlass(finish('inner door glass', 0xadc4c8, .08, .149, .003)),
    water: finish('glazed bowl', 0x95978b, .212, .204, .135),
  };

  // Batch the repeated labels, bottle shoulders, cabinet panels and tile
  // inserts by material. A UV quad is enough for each discrete exposed face.
  type Batch = { xyz: number[]; uv: number[] };
  const layers = new Map<Mat, Batch>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d?: Vec3) {
    let batch = layers.get(mat);
    if (!batch) { batch = { xyz: [], uv: [] }; layers.set(mat, batch); }
    batch.xyz.push(...a,...b,...c);
    batch.uv.push(0,0,1,0,1,1);
    if (d) {
      batch.xyz.push(...a,...c,...d);
      batch.uv.push(0,0,1,1,0,1);
    }
  }
  const rect = (f: Face, l: number, r: number, b: number, t: number, d: number, mat: Mat) =>
    quad(mat, f(l,b,d),f(r,b,d),f(r,t,d),f(l,t,d));
  const top = (f: Face, l: number, r: number, near: number, far: number, y: number, mat: Mat) =>
    quad(mat, f(l,y,far),f(r,y,far),f(r,y,near),f(l,y,near));

  function box(f: Face, x: number, y: number, z: number, width: number, height: number, depth: number, mat: Mat) {
    const l = x-width/2, r = x+width/2, b = y-height/2, t = y+height/2, n = z-depth/2, d = z+depth/2;
    const a = f(l,b,n), c = f(r,b,n), e = f(r,b,d), h = f(l,b,d);
    const A = f(l,t,n), C = f(r,t,n), E = f(r,t,d), H = f(l,t,d);
    quad(mat,h,e,E,H); quad(mat,c,a,A,C); quad(mat,a,h,H,A); quad(mat,e,c,C,E);
    quad(mat,H,E,C,A); quad(mat,a,c,e,h);
  }
  function post(f: Face, x: number, y: number, z: number, radius: number, h: number, mat: Mat, sides = 12) {
    g.add(new THREE.CylinderGeometry(radius,radius,h,sides), mat, f(x,y,z));
  }
  function curve(f: Face, path: Vec3[], radius: number, mat: Mat, segments = 14, facets = 6) {
    const spine = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...f(...p))));
    g.add(new THREE.TubeGeometry(spine, segments, radius, facets, false), mat);
  }
  function lathe(f: Face, x: number, y: number, z: number, profile: Point[], mat: Mat, sides = 14) {
    const ring = profile.map(p => new THREE.Vector2(...p));
    g.add(new THREE.LatheGeometry(ring, sides), mat, f(x,y,z));
  }
  function stud(f: Face, x: number, y: number, z: number, r: number, h: number, mat: Mat, sides = 10) {
    const cylinder = new THREE.CylinderGeometry(r,r,h,sides).rotateX(Math.PI/2).translate(x,y,z);
    onFace(g, f, cylinder, mat);
  }
  function done() {
    for (const [mat, data] of layers) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(data.xyz, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
      geo.computeVertexNormals();
      g.add(geo, mat);
    }
    layers.clear();
    return group();
  }
  return { m, g, floor, portal, half, box, rect, top, quad, post, stud, curve, lathe, done };
}

export type TrueLightRooms = ReturnType<typeof trueLightRooms>;
