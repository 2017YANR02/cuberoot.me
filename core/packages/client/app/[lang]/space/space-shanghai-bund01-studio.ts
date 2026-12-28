import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, front, length, onFace, panel, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import { bevel } from './space-bund-asia-masonry';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { regentGlass } from './space-shanghai-glass';
import type { MaterialFactory } from './space-shanghai-geometry';
import type { Vec3 } from './space-state';

export type Paint = THREE.Material;
export type Gallery = ReturnType<typeof museumStudio>;
export const station = 178410323;
export const both = [-1, 1];
export const museumGrade = -.44;
export const bay = (count: number) => Array.from({ length: count }, (_, i) => i);
export const secondFloor = 4.23;

// Plan coordinates count metres from the north-west corner of the original
// footprint, with east to the right, south at the bottom. Window coordinates
// use the exact same axes as the historic shell, including the cut corner.
export function museumStudio(lots: Lot, material: MaterialFactory, font: Font, name: string,
  floor: number, height: number, columns: Plan) {
  const lot = lots.get('way/' + station)!;
  const origin = between(lot.points[0], lot.points[2], .5);
  const site = block(name, origin, lots, material);
  const { g, finish } = site;
  const [nw, sw, se, ne] = site.outline(station);
  const width = length(nw, ne), depth = length(nw, sw);
  if (Math.abs(width - 39.673) > .03 || Math.abs(depth - 40.4) > .03) {
    throw Error('Unexpected Asia Building footprint for Jiushi Art Museum');
  }
  const e = between(se, ne, bevel / depth), s = between(se, sw, bevel / width);
  // Use the Regent gallery shader's 4.38 metre vertical light band.
  const base = 5.1;
  g.group.position.y = museumGrade + floor - base;
  const ex = (ne[0] - nw[0]) / width, ez = (ne[1] - nw[1]) / width;
  const sx = (sw[0] - nw[0]) / depth, sz = (sw[1] - nw[1]) / depth;
  const frame: Face = (x, y, z = 0) => [
    nw[0] + ex * x + sx * z, base + y, nw[1] + ez * x + sz * z,
  ];
  const street = (a: Point, b: Point) => {
    const facade = front(a, b);
    const f: Face = (x, y, d) => facade(x, y + base, d);
    return { f, half: length(a, b) / 2 };
  };
  const faces = {
    east: street(ne, e), corner: street(e, s), south: street(s, sw),
    west: street(sw, nw), north: street(nw, ne),
  };
  const paint = (label: string, colour: number, light: number,
    role: Parameters<typeof regentFinish>[1] = 'solid', metalness = .01, roughness = .66) =>
    regentFinish(finish(label, colour, metalness, roughness, light), role);
  const m = {
    white: paint('Limewash', 0xf2ede6, .475),
    trim: paint('Plaster mouldings', 0xfffaf0, .505),
    shadow: paint('Window soffits', 0xcac3b7, .34),
    iron: paint('Black steel', 0x242528, .227, 'metal', .27, .38),
    lacquer: paint('Ink lacquer', 0x383638, .232, 'lacquer', .112, .32),
    brass: paint('Brushed brass', 0xc89a61, .363, 'metal', .52, .32),
    nickel: paint('Brushed aluminium', 0xbab6ad, .363, 'metal', .44, .361),
    grid: paint('Acoustic mesh', 0xaca9a3, .339, 'linen', .053, .762),
    opal: paint('Recessed light membrane', 0xfff5e5, .64, 'shade'),
    bulb: paint('Projector diffuser', 0xffe1bc, .81, 'wick'),
    stone: paint('Pale terrazzo', 0xd3caba, .35, 'calacatta'),
    clear: regentGlass(finish('Restored window glass', 0xdbe7eb, .048, .135, .003)),
    timber: [
      paint('Oak marquetry face', 0xd8b38a, .359, 'walnut', .02, .54),
      paint('Oak marquetry return', 0xd0a37a, .354, 'walnut', .02, .51),
      paint('Oak marquetry end grain', 0xc29771, .346, 'walnut', .02, .52),
    ],
    walnut: paint('Smoked wood', 0x694936, .284, 'walnut'),
    ink: paint('Indigo glass', 0x234373, .382, 'solid', .14, .145),
    lake: paint('Aquamarine', 0x179eae, .442, 'solid', .151, .133),
    clay: paint('Ruby glass', 0xd44222, .412, 'solid', .12, .114),
    gold: paint('Amber glass', 0xe5a028, .429, 'solid', .139, .144),
    pale: paint('Rice paper', 0xe3d7bd, .427, 'linen'),
    mist: paint('Celadon', 0x96b88a, .406, 'solid', .064, .136),
    chalk: paint('Cut crystal', 0xd9dedb, .335, 'crystal', .19, .113),
  };
  function box(mat: Paint, x: number, y: number, z: number, w: number, h: number, d: number,
    f: Face = frame) {
    panel(g, f, [w, h, d], [x, y, z], mat);
  }
  function pane(mat: Paint, f: Face, x: number, y: number, z: number, w: number, h: number) {
    onFace(g, f, new THREE.PlaneGeometry(w, h).translate(x, y, z), mat);
  }
  const edge = (x: number, z: number, a: number): Face => {
    const c = Math.cos(a), s = Math.sin(a);
    return (u, y, d = 0) => frame(x + u * c - d * s, y, z + u * s + d * c);
  };
  const points = (list: Plan) => list.map(([x, y]) => new THREE.Vector2(x, y));
  function cut(mat: Paint, f: Face, outline: Plan, holes: Plan[], z: number, back = false) {
    const shape = new THREE.Shape(points(outline));
    shape.holes = holes.map(hole => new THREE.Path(points(hole)));
    const geo = new THREE.ShapeGeometry(shape);
    const index = geo.index!.array;
    if (back) for (let i = 0; i < index.length; i += 3) {
      [index[i], index[i + 2]] = [index[i + 2], index[i]];
    }
    onFace(g, f, geo.translate(0, 0, z), mat);
  }
  function beam(mat: Paint, a: Vec3, b: Vec3, size: number, thickness = size, round = false) {
    g.beam(frame(...a), frame(...b), size, mat, thickness, round);
  }
  function letters(mat: Paint, f: Face, text: string, x: number, y: number, z: number, w: number, h: number) {
    const geo = new THREE.ShapeGeometry(font.generateShapes(text, 1), 2);
    geo.computeBoundingBox();
    const size = geo.boundingBox!.getSize(new THREE.Vector3());
    geo.center().scale(w / size.x, h / size.y, 1);
    const p = geo.attributes.position, ix = geo.index!.array, indices = [];
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i], b = ix[i + 1], c = ix[i + 2];
      const area = (p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) -
        (p.getX(c) - p.getX(a)) * (p.getY(b) - p.getY(a));
      if (Math.abs(area) > 4e-8) indices.push(a, b, c);
    }
    geo.setIndex(indices);
    onFace(g, f, geo.translate(x, y, z), mat);
  }
  const lights: Vec3[] = [];
  // UV0 of the existing interior shader carries contact and diffuse return.
  // Assign in plan space so the repeated panels respect the physical apertures.
  function build() {
    const group = site.group();
    const det = ex * sz - ez * sx;
    for (const child of group.children) {
      const mesh = child as THREE.Mesh<THREE.BufferGeometry, Paint>;
      if (mesh.material.transparent) continue;
      const { position: p, normal: n, uv } = mesh.geometry.attributes;
      for (let i = 0; i < p.count; ++i) {
        const u = p.getX(i) - nw[0], v = p.getZ(i) - nw[1];
        const x = (u * sz - v * sx) / det, z = (v * ex - u * ez) / det;
        const h = p.getY(i) - base, facing = n.getY(i);
        const floorDistance = Math.min(h, height - h);
        const facade = Math.min(x, z, width - x, depth - z);
        const perimeter = Math.max(0, 1 - facade / 5.7);
        const shade = Math.max(0, 1 - floorDistance / .29);
        let occlusion = .972 - .142 * shade * (1 - Math.abs(facing));
        if (facing > .85 && h < .025) {
          let near = Math.max(0, 1 - facade / 1.12);
          for (const [a, b] of columns) {
            const distance = Math.max(Math.abs(x - a), Math.abs(z - b));
            near = Math.max(near, Math.min(1, 1.42 - distance * 1.55));
          }
          occlusion -= .455 * near;
        }
        let light = .047 + .076 * perimeter;
        for (const [a, y, b] of lights) {
          const dx = a - x, dz = b - z, dy = y - h;
          const d2 = dx * dx + dz * dz + dy * dy;
          if (d2 < 8) light += .21 * (1 - d2 / 8) ** 2;
        }
        uv.setXY(i, Math.max(.24, occlusion), Math.min(light, .53));
      }
    }
    return group;
  }
  return { m, g, frame, faces, floor, columns, height, width, depth, lights, edge, box, pane,
    cut, beam, letters, paint, build };
}
