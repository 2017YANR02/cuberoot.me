import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { type Lot, block, localFace, type Point, type Face } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';
import { peaceJazzFinish } from './space-bund-peace-jazz-finish';
import type { Vec3 } from './space-state';
import { shadeJazz } from './space-bund-peace-jazz-shade';

export const sides = [-1, 1];
export const pi = Math.PI;
export const room = localFace(0, 0, 0);
export const frame = (base: Face, x: number, y: number, z: number, angle = 0): Face => {
  const at = localFace(x, z, angle);
  return (u, h, d) => base(...at(u, h + y, d));
};
type Mat = THREE.Material;

export function jazzKit(lots: Lot, material: MaterialFactory, font: Font) {
  // The north wall centres on the band's inscription. +Z faces the public
  // corridor. The landing shares the .045 m datum of the octagonal lobby.
  const { g, finish, group } = block('Peace Hotel Jazz Bar', [-1363, 1350], lots, material);
  g.group.position.y = .045;
  const paint = (name: string, hex: number, role: Parameters<typeof peaceJazzFinish>[1],
    metal = .035, rough = .65) => peaceJazzFinish(finish(name, hex, metal, rough, .001), role);
  const m = {
    stone: paint('limestone', 0xdacbb0, 'stone'),
    trim: paint('moulded ashlar', 0xc8b598, 'fine'),
    plaster: paint('plaster', 0xe2c199, 'fine'),
    pavers: paint('fired herringbone', 0x845045, 'clinker', .079, .438),
    oak: paint('black oak beams', 0x433330, 'wood', .041, .48),
    walnut: paint('walnut joinery', 0x663023, 'wood', .058, .35),
    redwood: paint('polished chairs', 0x783722, 'wood', .064, .296),
    satin: paint('French polish', 0x6c3324, 'polish', .112, .183),
    chestnut: paint('varnished maple', 0xc66223, 'polish', .051, .249),
    piano: paint('ebony', 0x181418, 'polish', .086, .186),
    ink: paint('flock and iron', 0x211f23, 'fine', .143, .57),
    bronze: paint('bronzed iron', 0x7a4524, 'metal', .61, .279),
    gold: paint('bell brass', 0xefad4c, 'metal', .667, .202),
    silver: paint('nickel fittings', 0xccc7c1, 'metal', .75, .238),
    leather: paint('saddle leather', 0xb75129, 'hide', .032, .382),
    honey: paint('concert chairs', 0xc47c3b, 'hide', .019, .41),
    ivory: paint('ivory', 0xf7ead7, 'fine', .048, .377),
    curtain: paint('scroll brocade', 0x5a221e, 'brocade'),
    rug: paint('drum carpet', 0x857467, 'hide'),
    pane: paint('reeded glazing', 0x706352, 'frost', .19, .28),
    green: paint('bottle green', 0x205345, 'polish', .095, .171),
    glass: paint('etched stemware', 0xe8e5d7, 'glass', .21, .134),
    candle: paint('table candles', 0xff9d36, 'wick', .05, .298),
    spot: paint('spot lamps', 0xffe8c4, 'wick', .04, .272),
    shade: paint('lanterns', 0xffa33b, 'shade', .052, .409),
    display: paint('lighting panels', 0x9ba3c1, 'display', .043, .416),
    vermilion: paint('seal and felt', 0xae2013, 'fine', .036, .59),
  };
  const lights: Source[] = [];
  const light = ([x, y, z]: Vec3, power: number) => lights.push({ x, y, z, power });

  // Each frame is rigid. Apply only its Y rotation and translation so the
  // smooth normal seams on the bells, drums and turned wood remain intact.
  function add(f: Face, mat: Mat, geo: THREE.BufferGeometry, x = 0, y = 0, z = 0) {
    const a = f(0, 0), b = f(1, 0);
    const angle = Math.atan2(a[2] - b[2], b[0] - a[0]);
    if (angle) geo.rotateY(angle);
    g.add(geo, mat, f(x, y, z));
  }
  const box = (f: Face, mat: Mat, x: number, y: number, z: number,
    w: number, h: number, d: number, tilt = 0, roll = 0) => {
    const shape = new THREE.BoxGeometry(w, h, d);
    if (tilt) shape.rotateX(tilt);
    if (roll) shape.rotateZ(roll);
    add(f, mat, shape, x, y, z);
  };
  const sheet = (f: Face, mat: Mat, x: number, y: number, z: number,
    w: number, h: number, pitch = 1, tilt = 0) =>
    add(f, mat, new THREE.PlaneGeometry(w, h, Math.ceil(w / pitch), Math.ceil(h / pitch))
      .rotateX(tilt), x, y, z);
  const cyl = (f: Face, mat: Mat, x: number, y: number, z: number,
    r: number, h: number, n = 10, rt = r, tilt = 0) =>
    add(f, mat, new THREE.CylinderGeometry(rt, r, h, n).rotateX(tilt), x, y, z);
  const turn = (f: Face, mat: Mat, x: number, y: number, z: number,
    profile: Point[], n = 12, tilt = 0) =>
    add(f, mat, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), n)
      .rotateX(tilt), x, y, z);
  const ball = (f: Face, mat: Mat, x: number, y: number, z: number, a: number, b = a, c = a, n = 8) =>
    add(f, mat, new THREE.SphereGeometry(1, n, Math.max(4, Math.floor(n / 2))).scale(a, b, c), x, y, z);
  const line = (f: Face, mat: Mat, points: Vec3[], r: number, n = points.length * 2, facets = 4) => {
    const path = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...f(...p))));
    g.add(new THREE.TubeGeometry(path, n, r, facets), mat);
  };
  const beam = (f: Face, mat: Mat, a: Vec3, b: Vec3, w: number, d = w) =>
    g.beam(f(...a), f(...b), w, mat, d);
  const profile = (f: Face, mat: Mat, points: Point[], z: number, d: number) => {
    const shape = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
    add(f, mat, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), 0, 0, z);
  };
  function type(f: Face, mat: Mat, text: string, x: number, y: number, z: number,
    w: number, h: number, depth = 0) {
    for (const letter of text) if (!font.data.glyphs[letter])
      throw new Error('Missing Peace Hotel Jazz Bar glyph ' + letter);
    const shapes = font.generateShapes(text, 1);
    const geo = depth ? new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: false, curveSegments: 3 }) :
      new THREE.ShapeGeometry(shapes, 3);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w / size.x, h / size.y, 1);
    // The sign font contains collinear joins. Omit only the collapsed
    // triangles while the fine print is still in its own coordinate frame.
    const p = geo.attributes.position, idx = geo.index;
    const keep: number[] = [];
    const a = new THREE.Vector3(), b = a.clone(), c = a.clone();
    for (let i = 0; i < (idx?.count ?? p.count); i += 3) {
      const ia = idx?.getX(i) ?? i, ib = idx?.getX(i + 1) ?? i + 1, ic = idx?.getX(i + 2) ?? i + 2;
      a.fromBufferAttribute(p, ia);
      b.fromBufferAttribute(p, ib).sub(a);
      c.fromBufferAttribute(p, ic).sub(a);
      if (b.cross(c).lengthSq() > 4e-16) keep.push(ia, ib, ic);
    }
    geo.setIndex(keep);
    add(f, mat, geo, x, y, z + depth * .5);
  }

  function build() {
    const result = group();
    for (const child of result.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const uv = child.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 1, 0);
      if (child.material.transparent) child.castShadow = false;
    }
    bakeInterior(result, lights);
    shadeJazz(result);
    return result;
  }
  return { m, light, add, box, sheet, cyl, turn, ball, line, beam, profile, type, build };
}
export type JazzKit = ReturnType<typeof jazzKit>;
