import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { between, block, type Lot, type Plan } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Bakery = ReturnType<typeof bakeryKit>;
export const both = [-1, 1] as const;
export const east = Math.PI / 2;
export const paving = .2975;

// The original YWCA kit uses the east elevation for its datum. Here the
// centre of the south door is more useful: x runs right along its sill,
// v goes in, h is height over the finished floor (world Y = -.3525).
export function bakeryKit(lots: Lot, material: MaterialFactory, font: Font) {
  const [, , c, , , f] = lots.get('way/11636772')!.points;
  const { g, finish, group } = block('Rockbund Luneurs', between(c, f, .5), lots, material);
  const angle = Math.atan2(c[1] - f[1], c[0] - f[0]);
  const C = Math.cos(angle), S = Math.sin(angle);
  const point = (x: number, h: number, v: number): Vec3 => [x*C + v*S, h + paving, x*S - v*C];
  const m = {
    plaster: finish('rough lime plaster', 0xded6c4, .016, .897, .124),
    enamel: finish('porcelain', 0xefeadd, .069, .376, .175),
    steel: heritageFinish(finish('galvanised cabinets', 0xa1a6a5, .46, .426, .112), 'bronze'),
    black: heritageFinish(finish('japanned steel', 0x35302f, .38, .397, .047), 'bronze'),
    night: finish('eclipse gloss laminate', 0x352d2a, .115, .174, .062),
    brass: heritageFinish(finish('aged gold', 0xbf914f, .44, .344, .206), 'bronze'),
    ply: heritageFinish(finish('natural ply', 0xcf9c69, .027, .41, .137), 'wood'),
    walnut: heritageFinish(finish('bentwood', 0x59372b, .05, .51, .088), 'wood'),
    leather: finish('oxblood upholstery', 0x852e29, .031, .47, .096),
    ox: finish('vermilion fascia', 0x9f4333, .035, .582, .132),
    malachite: finish('blue green paint', 0x335755, .043, .57, .106),
    ochre: finish('ochre inlay', 0xcf9a56, .046, .518, .135),
    terrazzo: heritageFinish(finish('cream terrazzo', 0xcbb697, .029, .52, .07), 'granite'),
    granite: heritageFinish(finish('dove grey granite', 0xaca99e, .031, .73, .065), 'granite'),
    slate: heritageFinish(finish('charcoal inserts', 0x747371, .024, .654, .076), 'granite'),
    glass: regentGlass(finish('shop glazing', 0xbdced4, .057, .16, .001)),
    bulb: finish('opal bulbs', 0xffdda7, .024, .34, 2.51),
    linen: finish('unbleached linen', 0xe7dcca, .018, .841, .145),
    lamp: finish('washi lanterns', 0xffebc7, .013, .66, 1.11),
    leaf: finish('rubber plant leaves', 0x456039, .037, .63, .105),
    crumb: finish('wheat', 0xe7af6b, .009, .74, .183),
    crust: finish('brioche', 0xb86025, .011, .568, .142),
    silver: finish('brushed steel face', 0x819093, .512, .19, .094),
    mirror: finish('silvered wall', 0xb6c2c1, .812, .118, .071),
    blush: finish('raspberry', 0xc95968, .008, .685, .119),
  };
  m.leaf.side = m.linen.side = THREE.DoubleSide;

  // A positive turn faces the east cross-aisle. Nested offsets use the
  // same x,h,v convention so chair feet and tray contents follow the top.
  function frame(x: number, v: number, turn = 0) {
    const c = Math.cos(turn), s = Math.sin(turn);
    return (u: number, y: number, t = 0): Vec3 => [x + c*u - s*t, y, v + s*u + c*t];
  }

  function put(geo: THREE.BufferGeometry, mat: Mat, at: Vec3, turn = 0) {
    if (mat === m.ply || mat === m.walnut) {
      const p = geo.getAttribute('position'), uv = geo.getAttribute('uv');
      for (let i = 0; i < p.count; i++) {
        uv.setXY(i, at[0] + p.getX(i) - p.getZ(i)*.413, at[1] + p.getY(i) + p.getZ(i)*.786);
      }
    }
    g.add(geo.rotateY(turn - angle), mat, point(...at));
  }
  function box(mat: Mat, at: Vec3, size: Vec3, turn = 0) {
    put(new THREE.BoxGeometry(...size), mat, at, turn);
  }
  function shaft(mat: Mat, at: Vec3, r: number, height: number, bottom = r, n = 10) {
    put(new THREE.CylinderGeometry(r, bottom, height, n), mat, at);
  }
  function rod(mat: Mat, a: Vec3, b: Vec3, d: number, round = false) {
    g.beam(point(...a), point(...b), d, mat, d, round);
  }
  function disk(mat: Mat, at: Vec3, r: number, n = 10, down = false) {
    put(new THREE.CircleGeometry(r, n).rotateX(down ? east : -east), mat, at);
  }
  function cushion(mat: Mat, at: Vec3, size: Vec3, radius: number, turn = 0, rake = 0) {
    const geo = new THREE.BoxGeometry(...size, 3, 3, 3);
    const position = geo.getAttribute('position'), normal = geo.getAttribute('normal');
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const xyz = [position.getX(i), position.getY(i), position.getZ(i)];
      n.set(0, 0, 0);
      for (let j = 0; j < 3; j++) {
        if (Math.abs(xyz[j]) > size[j]*.375) n.setComponent(j, Math.sign(xyz[j]));
        xyz[j] = Math.sign(xyz[j])*(size[j]*.5 - radius);
      }
      n.normalize();
      position.setXYZ(i, xyz[0] + n.x*radius, xyz[1] + n.y*radius, xyz[2] + n.z*radius);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    put(geo.rotateX(rake), mat, at, turn);
  }

  // Inlays, curtain folds and pastry cases need only a single visible
  // surface. Vertex order is explicit for both floor and soffit faces.
  const sheets = new Map<Mat, { pos: number[], uv: number[] }>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    let data = sheets.get(mat);
    if (!data) {
      data = { pos: [], uv: [] };
      sheets.set(mat, data);
    }
    const A = point(...a), B = point(...b), C = point(...c), D = point(...d);
    data.pos.push(...A, ...B, ...C, ...A, ...C, ...D);
    const width = Math.hypot(b[0]-a[0], b[1]-a[1], b[2]-a[2]);
    const height = Math.hypot(d[0]-a[0], d[1]-a[1], d[2]-a[2]);
    data.uv.push(0,0, width,0, width,height, 0,0, width,height, 0,height);
  }
  function tile(mat: Mat, at: Vec3, w: number, d: number, turn = 0, down = false) {
    const [x, y, v] = at, f = frame(x, v, turn), a = w*.5, b = d*(down ? -.5 : .5);
    quad(mat, f(-a,y,-b), f(a,y,-b), f(a,y,b), f(-a,y,b));
  }
  function slab(mat: Mat, ring: Plan, b: number, t: number, holes: Plan[] = []) {
    const local = ([x,v]: [number, number]): [number, number] => [x*C + v*S, x*S - v*C];
    g.extrude({ points: ring.map(local), holes: holes.map(r => r.map(local)) }, b + paving, t-b, mat);
  }
  function lettering(mat: Mat, at: Vec3, text: string, width: number, height: number, turn = 0, tilt = 0) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox!;
    geo.translate(-(min.x + max.x)/2, -(min.y + max.y)/2, 0);
    geo.scale(width/(max.x-min.x), height/(max.y-min.y), 1);
    put(geo.rotateX(tilt), mat, at, turn);
  }
  function finishRoom() {
    for (const [mat, data] of sheets) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
      geo.computeVertexNormals();
      g.add(geo, mat);
    }
    return group();
  }

  return { m, frame, put, box, shaft, rod, disk, cushion, quad, tile, slab, lettering, finishRoom };
}
