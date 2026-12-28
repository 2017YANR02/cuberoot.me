import * as THREE from 'three';
import type { block, Point, Plan } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { studio } from './space-bund-regent-interiors-kit';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { bakeInterior, type Source } from './space-bund-regent-interiors-light';

// Heights use the installed threshold, the balcony and third-storey
// string course, and the first phase's attic deck. World Y is in metres.
export const floors = [.414 * .94, 4.974, 9.146, 13.426];
export const riseCount = 26;
export const corner = 4.168;
export const ceiling = 17.846;
export const centre = 8.1;
export const opening = 2.49;
export const inner = .946;
export const outer = 2.396;
export const pi = Math.PI;
export const signs = [-1, 1] as const;
// 32 angles per turn. The first and last three belong to the landing.
export const turn = pi / 16;
export const polar = (radius: number, a: number): Point =>
  [radius * Math.cos(a * turn), radius * Math.sin(a * turn)];
export const point = (radius: number, a: number, y: number): Vec3 => {
  const [x, z] = polar(radius, a);
  return [x, y, z];
};
export const circle = (r: number) => Array.from({ length: 64 }, (_, i) => polar(r, i / 2));
type Mat = THREE.Material;

export function tools(site: ReturnType<typeof block>) {
  const base = studio(site);
  const { add, m, strip, slab } = base;
  m.shale = regentFinish(site.finish('Black marble', 0x252326, .147, .29, .19), 'soot');
  m.shell = regentFinish(site.finish('Limestone', 0xd5c5ab, .035, .43, .24), 'calacatta');
  m.smoke = regentFinish(site.finish('Blackened steel', 0x242327, .32, .28, .22), 'metal');
  m.gold = regentFinish(site.finish('Polished brass', 0xe7b56b, .72, .224, .31), 'metal');
  m.plaster = regentFinish(site.finish('Warm plaster', 0xece2d2, .013, .69, .31), 'solid');
  m.crystal = regentFinish(site.finish('Faceted drops', 0xdef0ed, .492, .124, .48), 'crystal');
  m.glow = regentFinish(site.finish('Warm opal', 0xffdfa6, .015, .49, .75), 'shade');

  function solid(mat: Mat, x: number, y: number, z: number, w: number, h: number,
    d: number, tilt = 0, segments: [number, number, number] = [1, 1, 1]) {
    const geo = new THREE.BoxGeometry(w, h, d, ...segments);
    if (tilt) geo.rotateX(tilt);
    add(mat, geo, x, y, z);
  }

  function section(mat: Mat, x: number, d: number, outline: Plan) {
    const shape = new THREE.Shape(outline.map(([z, y]) => new THREE.Vector2(z, y)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
    add(mat, geo.translate(0, 0, -d / 2).rotateY(-pi / 2), x);
  }

  // A radial strip follows the same angular grid as the landing and slab.
  // Its normal points up when r1 > r0. Vertical strips face in when y1 > y0.
  function band(mat: Mat, r0: number, r1: number, y0: number, y1: number, a = 0, b = 32) {
    strip(mat, Math.max(1, Math.ceil((b - a) * 2)), (t, high) =>
      point(high ? r1 : r0, a + (b - a) * t, high ? y1 : y0));
  }
  function wedge(mat: Mat, r0: number, r1: number, a: number, b: number,
    top: number, thick: number, count = Math.ceil((b - a) * 2)) {
    const row = (r: number) => Array.from({ length: count + 1 },
      (_, i) => polar(r, a + (b - a) * i / count));
    slab(mat, [...row(r0), ...row(r1).reverse()], top - thick, thick);
  }

  return { ...base, solid, section, band, wedge };
}

export type Stair = ReturnType<typeof tools>;

// Bake the upper gallery with two metres of overlap. The existing interior
// baker covers -2..12 m, so move the upper storeys to its working range,
// then restore the lower vertices' unit exposure before the normal pass.
export function bakeGallery(group: THREE.Group, lamps: Source[]) {
  const children = group.children as THREE.Mesh[];
  const shift = 10;
  for (const { geometry } of children) geometry.translate(0, -shift, 0);
  bakeInterior(group, lamps.map(l => ({ ...l, y: l.y - shift })));
  for (const mesh of children) {
    const { geometry, material } = mesh;
    geometry.translate(0, shift, 0);
    if (Array.isArray(material) || material.transparent ||
      /-(wick|shade)-v1$/.test(material.userData.spaceShaderKey)) continue;
    const { position, uv } = geometry.attributes;
    for (let i = 0; i < position.count; ++i) {
      if (position.getY(i) < 12) uv.setXY(i, 1, 0);
    }
  }
  bakeInterior(group, lamps);
}
