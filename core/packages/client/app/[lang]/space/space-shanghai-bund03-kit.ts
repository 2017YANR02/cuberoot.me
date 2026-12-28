import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { block, counterclockwise, length, localFace, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';
import { galleryStreetDatum } from './space-shanghai-bund03-cut';

export const pair = [-1, 1] as const;
export const pi = Math.PI;
export const origin = localFace(0, 0, 0);
export const ceiling = 4.38;
// Survey grids D1 and E1. Centre the shaft under the existing eastern rooflight.
export const shaft: Point = [16.377, 16.965];
export const ax = shaft[0], az = shaft[1];
export const grid = [8.427, 11.607, 14.787, 17.967, 21.147, 24.327];
export type Mat = THREE.Material;
export type Kit = ReturnType<typeof galleryKit>;
const clamp = (x: number) => Math.min(1, Math.max(0, x));

export function galleryKit(lots: Lot, material: MaterialFactory) {
  return bund03Room(lots, material, 'SGA Three on the Bund', galleryStreetDatum,
    (paint, clear) => ({
      chalk: paint('Lime walls', 'solid', 0xf0eee7, .79, .49),
      white: paint('Porcelain enamel', 'solid', 0xfffaf2, .38, .43),
      bone: paint('Concrete cores', 'soot', 0xbeb7a8, .74, .33),
      deck: paint('Polished screed', 'soot', 0x817f7d, .31, .29),
      basalt: paint('Lobby basalt', 'calacatta', 0x34383d, .24, .23),
      marble: paint('Clouded grey marble', 'calacatta', 0x88918d, .24, .41),
      green: paint('Green breccia', 'jade', 0x627570, .24, .39),
      travertine: paint('Stone thresholds', 'calacatta', 0xd3c8b7, .39, .36),
      wood: paint('Atrium pearwood', 'walnut', 0xb25f34, .39, .55),
      dark: paint('Oiled mahogany', 'walnut', 0x653323, .36, .42),
      brass: paint('Drawn brass', 'metal', 0xc7965c, .28, .45, .56),
      steel: paint('Galvanised steel', 'metal', 0x999b99, .4, .3, .38),
      iron: paint('Gunmetal', 'metal', 0x454547, .39, .23, .34),
      black: paint('Graphite', 'solid', 0x1e2026, .62, .21),
      shade: paint('Opaline diffuser', 'shade', 0xffdfb1, .42, .71),
      lamp: paint('Track luminaires', 'wick', 0xffedcf, .39, .95),
      amber: paint('Atrium blinds', 'solid', 0xe8b67e, .44, .91),
      ocean: paint('Indigo pigment', 'linen', 0x275c78, .54, .41),
      celadon: paint('Celadon pigment', 'linen', 0x70abac, .63, .42),
      vermilion: paint('Cinnabar lacquer', 'solid', 0xbe412b, .33, .46),
      flax: paint('Raw canvas', 'linen', 0xe1cb9d, .83, .4),
      moss: paint('Leaf green', 'solid', 0x506331, .75, .38),
      glass: clear('Vitrine glass'),
    }), paintLight);
}

type Paint = (name: string, role: Parameters<typeof regentFinish>[1], color: number,
  rough?: number, glow?: number, metal?: number) => Mat;

// Other rooms in this building use exactly the same registration to the
// five street edges. Keep the chosen materials and light field per room.
export function bund03Room<M extends { glass: Mat }>(lots: Lot, material: MaterialFactory,
  name: string, streetDatum: number, palette: (paint: Paint, clear: (label: string) => Mat) => M,
  illuminate: (geometry: THREE.BufferGeometry) => void) {
  const site = block(name, [-1226.85, 1916.55], lots, material);
  const { g, finish } = site;
  // Use the same five sides as the historic shell. The room coordinates run
  // east and south from the midpoint of the Guangdong Road frontage.
  const poly = counterclockwise(site.outline(178408816)).reverse();
  const sizes = poly.map((a, i) => length(a, poly[(i + 1) % poly.length]));
  const start = (sizes.indexOf(Math.min(...sizes)) + 2) % poly.length;
  const form = [...poly.slice(start), ...poly.slice(0, start)];
  if (form.length !== 5) throw Error('Room expects the chamfered Union Building footprint');
  const [a, b] = [form[0], form[4]];
  const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const co = Math.cos(angle), si = Math.sin(angle);
  const plan = form.map(([x, z]): Point => [co * x + si * z, co * z - si * x]);
  if (Math.abs(plan[4][0] - 31.438) > .01 || Math.abs(plan[2][1] - 30.97) > .01) {
    throw Error('Check room columns and window reveals against the revised Bund footprint');
  }
  // Local 5.10–9.48 is the 4.38 m public-hall band of the shared shader.
  const floor = 5.1;
  g.group.position.y = -.44 + streetDatum - floor;
  const paint = (name: string, role: Parameters<typeof regentFinish>[1], color: number,
    rough = .68, glow = .36, metal = 0) => regentFinish(finish(name, color, metal, rough, glow), role);
  const m = palette(paint, label => regentGlass(finish(label, 0xb6c6c8, .17, .14, .009)));
  const faces = new Map<Mat, number[]>();
  function quad(mat: Mat, a: Vec3, b: Vec3, c: Vec3, d: Vec3) {
    let array = faces.get(mat);
    if (!array) { array = []; faces.set(mat, array); }
    array.push(...a, ...b, ...c, ...c, ...d, ...a);
  }
  // A facing is one-sided. Use it for flush mouldings and closed piers.
  function sheet(mat: Mat, f: Face, u: number, y: number, v: number, width: number,
    height: number, nx = 1, ny = 1) {
    const p = (i: number, j: number) => f(u + (i / nx - .5) * width, y + (j / ny - .5) * height, v);
    for (let i = 0; i < nx; ++i) for (let j = 0; j < ny; ++j)
      quad(mat, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1));
  }
  function panel(mat: Mat, f: Face, u: number, y: number, v: number, w: number, h: number, d: number) {
    const back = v - d / 2, near = v + d / 2;
    const corners = (t: number) => [
      f(u - w / 2, y - h / 2, t), f(u + w / 2, y - h / 2, t),
      f(u + w / 2, y + h / 2, t), f(u - w / 2, y + h / 2, t),
    ] as const;
    const a = corners(near), b = corners(back);
    quad(mat, ...a);
    quad(mat, b[3], b[2], b[1], b[0]);
    for (let i = 0; i < 4; ++i) {
      const j = (i + 1) % 4;
      quad(mat, b[i], b[j], a[j], a[i]);
    }
  }
  const box = (mat: Mat, x: number, y: number, z: number, w: number, h: number, d: number) =>
    panel(mat, origin, x, y, z, w, h, d);
  const rounded = (mat: Mat, at: Vec3, size: Vec3, radius: number) =>
    g.add(new RoundedBoxGeometry(...size, 1, radius), mat, at);
  const disc = (mat: Mat, at: Vec3, base: number, h: number, top = base, n = 12) =>
    g.add(new THREE.CylinderGeometry(top, base, h, n), mat, at);
  const turn = (mat: Mat, at: Vec3, profile: Plan, n = 16) =>
    g.add(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), n), mat, at);
  function ball(mat: Mat, at: Vec3, size: Vec3, n = 10) {
    g.add(new THREE.SphereGeometry(1, n, Math.max(4, Math.floor(n * .6))).scale(...size), mat, at);
  }
  function rod(mat: Mat, p: Vec3, q: Vec3, r: number, n = 6, r2 = r) {
    const start = new THREE.Vector3(...p), end = new THREE.Vector3(...q);
    const dy = end.clone().sub(start);
    g.add(new THREE.CylinderGeometry(r2, r, dy.length(), n, 1, true), mat, start.lerp(end, .5).toArray(),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dy.normalize()));
  }

  function finishRoom() {
    for (const [mat, list] of faces) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
      const uv = new Float32Array(list.length * 2 / 3);
      if (mat === m.glass) for (let i = 0; i < uv.length; i += 12) {
        uv.set([0,0,1,0,1,1,1,1,0,1,0,0], i);
      }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      g.add(geo, mat);
    }
    faces.clear();
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const geo = mesh.geometry;
      if (mesh.material !== m.glass) illuminate(geo);
      geo.rotateY(-angle).translate(0, floor, 0);
      geo.computeBoundingSphere();
    }
    return group;
  }
  return { g, m, plan, quad, panel, sheet, box, rounded, disc, turn, rod, ball, finishRoom };
}

// The shader reads two scalars. Keep the shaft bright across its full height,
// and darken the joints under the deep stone piers and the exposed services.
function paintLight(geo: THREE.BufferGeometry) {
  const { position: p, normal: n, uv } = geo.attributes;
  for (let i = 0; i < p.count; ++i) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const u = Math.abs(x - ax), v = Math.abs(z - az);
    const inShaft = u < 8.65 && v < 3.22;
    const h = Math.max(0, y);
    const wall = 1 - Math.abs(n.getY(i));
    const edge = Math.max(0, 1 - Math.min(Math.abs(h), Math.abs(ceiling - h)) / .24);
    const piers = Math.abs((u / 3.18 % 1) - .5);
    const skirt = clamp(1 - piers * 4.6) * clamp(1 - Math.abs(v - 2.62) * 1.26);
    const occlusion = .96 - .19 * wall * edge - .25 * skirt * clamp(1.15 - h) - .12 * clamp(h - 3.42);
    const cove = inShaft ? .09 + .15 * clamp((h - 3.15) / 2) + .14 * clamp((h - 15) / 2) : .017;
    const pool = Math.max(0, 1 - Math.abs(3.18 * piers)) * clamp(1 - Math.abs(v - 2.25) / 1.44);
    const window = clamp((3.6 - Math.min(z, 37.43 + .127 * z - x)) / 3.26);
    uv.setXY(i, clamp(occlusion + window * .046), clamp(cove + .19 * pool + window * .072));
  }
}
