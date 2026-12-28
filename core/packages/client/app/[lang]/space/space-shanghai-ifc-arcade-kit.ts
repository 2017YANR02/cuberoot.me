import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { block, ribbon, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import type { CityGeometry, MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { galleryLight } from './space-shanghai-jinmao-light';
import { close, inset, L1, L2, L3, L4, origin, xyz } from './space-shanghai-ifc-arcade-plan';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export function arcadeWorkshop(lots: Lot, material: MaterialFactory, font: Font,
  name = 'Shanghai IFC retail galleries') {
  const site = block(name, origin, lots, material);
  const { finish } = site;
  const lit = (name: string, colour: number, metal: number, rough: number, light: number) =>
    galleryLight(finish(name, colour, metal, rough, light));
  const m = {
    stone: regentFinish(finish('crema marble', 0xe3d7c4, .052, .268, .373), 'calacatta'),
    inlay: regentFinish(finish('smoke marble', 0x867568, .14, .289, .262), 'soot'),
    wood: regentFinish(finish('American walnut', 0x825439, .055, .46, .194), 'walnut'),
    fabric: regentFinish(finish('champagne suede', 0xc5ac8a, .01, .762, .309), 'velvet'),
    crystal: regentFinish(finish('prismatic pendants', 0xe1e9e6, .13, .157, .417), 'crystal'),
    glass: regentGlass(finish('extra clear glass', 0xa1c2c3, .195, .126, .001)),
    vault: lit('diffuse roof glass', 0xd9e9f6, .03, .509, .785),
    ivory: lit('porcelain fascia', 0xf3eee4, .146, .284, .268),
    soffit: lit('limestone soffits', 0xe0d8cb, .046, .693, .212),
    white: lit('light boxes', 0xfff8e7, .03, .367, 1.46),
    warm: lit('recessed warm white', 0xffce83, .044, .346, 1.09),
    silk: lit('gilded light sculpture', 0xdca249, .49, .223, .348),
    brass: lit('polished champagne trim', 0xd4af73, .617, .253, .178),
    nickel: lit('stainless steel', 0xb3b4b0, .642, .258, .158),
    bronze: finish('bronze door frames', 0x493932, .43, .307, .132),
    black: lit('ebony enamel', 0x242327, .295, .256, .143),
    grey: lit('silver silk', 0xadaca9, .122, .458, .153),
    claret: lit('oxblood leather', 0x7e2530, .04, .385, .248),
    cognac: lit('saddle leather', 0xb86b38, .053, .373, .248),
    jade: lit('dark aquamarine', 0x206769, .17, .274, .248),
    leaf: finish('orchid leaves', 0x496248, .029, .547, .187),
    liner: curtain(finish('upper arcade reveals', 0x735e4c, .374, .197, .001), 'boutique'),
  };
  m.silk.side = THREE.DoubleSide;
  // Only the interior material family reads occlusion and bounce in UV0.
  // The shop curtain, clear glass and cove lights keep their authored UVs.
  const baked = new Set<Mat>([m.stone, m.inlay, m.wood, m.fabric, m.crystal]);
  function finishGroup() {
    const group = site.group();
    for (const node of group.children) {
      const { geometry, material: mat } = node as THREE.Mesh<THREE.BufferGeometry, Mat>;
      if (!baked.has(mat)) continue;
      const { position, normal, uv } = geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const y = position.getY(i);
        const h = y - (y < L2 - .1 ? L1 : y < L3 - .1 ? L2 : y < L4 - .1 ? L3 : L4);
        const up = Math.max(0, normal.getY(i));
        const away = Math.min(1, Math.max(0, h) * 3.5);
        const ambient = .678 + .187 * up + .115 * away;
        const bounce = .137 + .102 * away + .143 * up;
        uv.setXY(i, ambient, mat === m.crystal ? .517 : bounce);
      }
    }
    return group;
  }
  return { ...site, font, m, finishGroup };
}
export type Arcade = ReturnType<typeof arcadeWorkshop>;

// Linear corners are mitred in plan. The direction of these strips follows
// the inner edge of a balcony, with the visible side towards the void.
export function strip(g: CityGeometry, path: Plan, low: number, high: number, d: number, m: Mat, loop = false) {
  const p = d === 0 ? path : inset(path, d, loop);
  const edge = loop ? close(p) : p;
  ribbon(g, edge.map(q => xyz(q, high)), edge.map(q => xyz(q, low)), m);
}
export function course(g: CityGeometry, path: Plan, y: number, left: number, right: number, m: Mat, loop = false) {
  const row = (d: number) => {
    const p = d === 0 ? path : inset(path, d, loop);
    return (loop ? close(p) : p).map(q => xyz(q, y));
  };
  ribbon(g, row(left), row(right), m);
}

export function section(g: CityGeometry, path: Plan, profile: Point[], m: Mat, loop = false) {
  let prior: Vec3[] = [];
  for (const [d, y] of profile) {
    const chain = inset(path, d, loop);
    const next = (loop ? close(chain) : chain).map(p => xyz(p, y));
    if (prior.length) ribbon(g, prior, next, m);
    prior = next;
  }
}

// Faces of silk-screened letters sit on the light box. Closed steel
// returns are only needed on the box itself.
export function inscription({ g, font }: Arcade, f: Face, title: string, at: Vec3, width: number, h: number, m: Mat) {
  const geo = new THREE.ShapeGeometry(font.generateShapes(title, 1), 3);
  geo.computeBoundingBox();
  const size = geo.boundingBox!.getSize(new THREE.Vector3());
  geo.center().scale(width / size.x, h / size.y, 1).translate(...at);
  // A tangential contour in the sign font can collapse to a line after
  // conversion to local Float32 coordinates. Exclude only those faces.
  const p = geo.getAttribute('position'), idx = geo.getIndex()!;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i)));
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  const keep: number[] = [];
  for (let i = 0; i < idx.count; i += 3) {
    const u = idx.getX(i), v = idx.getX(i + 1), w = idx.getX(i + 2);
    a.fromBufferAttribute(p, u);
    b.fromBufferAttribute(p, v);
    c.fromBufferAttribute(p, w);
    if (b.sub(a).cross(c.sub(a)).lengthSq() > 1e-15) keep.push(u, v, w);
  }
  geo.setIndex(keep);
  geo.computeVertexNormals();
  g.add(geo, m);
}

export function pedestal(g: CityGeometry, at: Vec3, radii: Point[], sides: number, m: Mat) {
  const curve = radii.map(([r, h]) => new THREE.Vector2(r, h));
  g.add(new THREE.LatheGeometry(curve, sides), m, at);
}
