import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, front, length, onFace, type Face, type Lot, type Point } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type Finish = THREE.Material;
export const signs = [-1, 1] as const;

// Keep every object in the same unrotated shell space. A face has +X
// to its right and +Z out of its front when viewed from the outside.
export function facing(f: Face, x: number, z: number, angle: number): Face {
  const c = Math.cos(angle), s = Math.sin(angle);
  return (u, h, d = 0) => f(x + u*c - d*s, h, z + u*s + d*c);
}

export function teaRoom(lots: Lot, material: MaterialFactory) {
  const { g, finish, group, outline } = block('Guangxue tea house', [-1511, 942], lots, material);
  const [, , nw, sw, joint] = outline(494084421);
  const south = front(joint, sw), west = front(sw, nw);
  const half = length(joint, sw) / 2, flank = length(sw, nw) / 2;
  // Hong Kong Road is slightly skew to Huqiu Road. x begins at the
  // southwest corner. Negative z goes into the shop. h starts at paving.
  const shop: Face = (x, h, z = 0) => south(x - half, h + .21, z);
  const huqiu: Face = (u, h, d = 0) => west(u, h + .21, d);
  const surface = (name: string, color: number, role: Parameters<typeof heritageFinish>[1],
    glow: number, rough = .73, metal = .022) => heritageFinish(finish(name, color, metal, rough, glow), role);
  const m = {
    plaster: surface('chalk vaults', 0xe6dacd, 'trim', .21),
    clay: surface('Fujian earth plaster', 0xc6a489, 'granite', .184),
    brick: surface('fired brick floor', 0xc9af9c, 'granite', .114),
    warm: surface('rose fired brick', 0xbca08a, 'granite', .107),
    joint: surface('brick bed', 0x8d7866, 'granite', .081),
    ledge: surface('limestone sills', 0xc3b6a6, 'granite', .144),
    basalt: surface('cleft boulder', 0x736253, 'granite', .09, .74),
    bronze: surface('rubbed bronze', 0x94704d, 'bronze', .172, .42, .61),
    dark: surface('antique bronze', 0x594535, 'bronze', .092, .488, .575),
    steel: finish('dark bronze rails', 0x2b2622, .39, .435, .057),
    oak: surface('waxed oak', 0xab724f, 'wood', .162),
    wood: surface('smoked oak', 0x604335, 'wood', .109),
    walnut: surface('walnut end grain', 0x45312a, 'wood', .086),
    tea: finish('steeped tea', 0x8c4b23, .045, .199, .143),
    ivory: finish('white porcelain', 0xf2e4cf, .073, .347, .268),
    celadon: finish('celadon', 0x788f83, .134, .291, .156),
    tin: finish('brushed tin', 0xafa290, .615, .343, .146),
    linen: finish('linen and rice paper', 0xd6c3a9, .008, .921, .237),
    rug: surface('woven pile', 0xa79278, 'granite', .136),
    leaf: finish('dark evergreen', 0x405038, .013, .866, .058),
    sage: finish('new growth', 0x829064, .011, .816, .076),
    light: finish('warm spots', 0xffdfae, .015, .47, 1.76),
    cove: finish('shelf light', 0xedb078, .017, .485, .693),
    glass: regentGlass(finish('clear street glazing', 0xb7c4c6, .063, .163, .002)),
  };

  // Small flat faces, in particular the floor joints, fluting and leaves,
  // share buffers before the normal per-material merge at group level.
  const layers = new Map<Finish, { xyz: number[]; uv: number[] }>();
  function quad(mat: Finish, a: Vec3, b: Vec3, c: Vec3, d?: Vec3) {
    let layer = layers.get(mat);
    if (!layer) { layer = { xyz: [], uv: [] }; layers.set(mat, layer); }
    layer.xyz.push(...a, ...b, ...c);
    layer.uv.push(0,0,1,0,1,1);
    if (d) {
      layer.xyz.push(...a, ...c, ...d);
      layer.uv.push(0,0,1,1,0,1);
    }
  }
  const rect = (f: Face, l: number, r: number, b: number, t: number, d: number, mat: Finish) =>
    quad(mat, f(l,b,d), f(r,b,d), f(r,t,d), f(l,t,d));
  const top = (f: Face, l: number, r: number, a: number, b: number, y: number, mat: Finish) =>
    quad(mat, f(l,y,b), f(r,y,b), f(r,y,a), f(l,y,a));

  function box(f: Face, x: number, y: number, z: number, width: number, height: number, depth: number, mat: Finish) {
    const l = x-width/2, r = x+width/2, b = y-height/2, t = y+height/2, n = z-depth/2, d = z+depth/2;
    const a = f(l,b,n), c = f(r,b,n), e = f(r,b,d), h = f(l,b,d);
    const A = f(l,t,n), C = f(r,t,n), E = f(r,t,d), H = f(l,t,d);
    quad(mat,h,e,E,H); quad(mat,c,a,A,C); quad(mat,a,h,H,A); quad(mat,e,c,C,E);
    quad(mat,H,E,C,A); quad(mat,a,c,e,h);
  }
  function cushion(f: Face, x: number, y: number, z: number,
    width: number, height: number, depth: number, radius: number, mat: Finish) {
    onFace(g, f, new RoundedBoxGeometry(width, height, depth, 1, radius).translate(x,y,z), mat);
  }
  function post(f: Face, x: number, y: number, z: number, r: number, height: number, mat: Finish, sides = 10) {
    g.add(new THREE.CylinderGeometry(r, r, height, sides), mat, f(x,y,z));
  }
  function lathe(f: Face, x: number, y: number, z: number, profile: Point[], mat: Finish, sides = 12) {
    g.add(new THREE.LatheGeometry(profile.map(([u,h]) => new THREE.Vector2(u,h)), sides), mat, f(x,y,z));
  }
  function sweep(f: Face, path: Vec3[], radius: number, mat: Finish, segments = 12, sides = 6) {
    const points = path.map(p => new THREE.Vector3(...f(...p)));
    const curve = new THREE.CatmullRomCurve3(points);
    g.add(new THREE.TubeGeometry(curve, segments, radius, sides), mat);
  }
  function done() {
    for (const [mat, layer] of layers) {
      const shape = new THREE.BufferGeometry();
      shape.setAttribute('position', new THREE.Float32BufferAttribute(layer.xyz, 3));
      shape.setAttribute('uv', new THREE.Float32BufferAttribute(layer.uv, 2));
      shape.computeVertexNormals();
      g.add(shape, mat);
    }
    layers.clear();
    return group();
  }
  return { g, m, shop, huqiu, flank, quad, rect, top, box, cushion, post, lathe, sweep, done };
}

export type TeaRoom = ReturnType<typeof teaRoom>;
