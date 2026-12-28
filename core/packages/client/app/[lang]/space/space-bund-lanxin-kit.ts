import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import {
  between, block, length, localFace, onFace, panel, ribbon, type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { architecturalGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';

// Local X reads left to right from the pavement, Y starts at paving level,
// Z points out towards Yuanmingyuan Road. The southern wall is shared.
export const south = .033, tower = 7.18, stair = (tower + south) / 2;
export const frontZ = -.12, shaftZ = .098, upperZ = -5.72;
export const east = localFace(0, 0, 0);
export const pair = [-1, 1];
export const sequence = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Mat = THREE.Material;
export type Opening = { x: number; w: number; lo: number; hi: number };
type Sconces = { axes: number[]; y: number; hooded?: boolean };
// X and Z mitre vectors let an open moulding terminate against a party wall.
export type Corner = [x: number, z: number, dx: number, dz: number];

export function lyceumKit(lots: Lot, material: MaterialFactory, font: Font) {
  const site = lots.get('way/446934736')!;
  const [ne, se, sw, nw] = site.points;
  const anchor = between(se, nw, .5);
  const { g, finish, group } = block('Lyceum Building', anchor, lots, material);
  const width = length(ne, se), azimuth = Math.atan2(ne[1] - se[1], ne[0] - se[0]);
  const depth = ([x, z]: Point) => (x - se[0]) * Math.sin(azimuth) - (z - se[1]) * Math.cos(azimuth);
  const ds = depth(sw), dn = depth(nw);
  const back = (x: number) => -ds + (ds - dn) * x / width;
  const north = localFace(width, 0, -Math.PI / 2);
  const build = () => {
    const result = group();
    result.position.y = -.44;
    for (const child of result.children as THREE.Mesh[]) {
      child.geometry.rotateY(-azimuth).translate(se[0] - anchor[0], 0, se[1] - anchor[1]);
    }
    return result;
  };

  const coat = (label: string, color: number, role: Parameters<typeof heritageFinish>[1],
    glow = .048, metal = .04, rough = .81) => heritageFinish(finish(label, color, metal, rough, glow), role);
  const m = {
    brick: coat('brown facing brick', 0x917b68, 'brick'),
    soldier: coat('soldier courses', 0x806b58, 'granite'),
    granite: coat('granite podium', 0xb4aba5, 'granite'),
    stone: coat('pale limestone', 0xcac6bf, 'granite'),
    trim: coat('carved stone', 0xdad8d1, 'trim', .066),
    cove: coat('recessed mouldings', 0x9f988f, 'trim', .038),
    column: coat('gallery shafts', 0xd9d7cf, 'column', .07),
    shade: coat('deep reveals', 0x514237, 'granite', .018),
    render: coat('infilled north lights', 0xaf9f91, 'granite', .032),
    slate: coat('red tiled hip', 0x8e463b, 'slate', .044),
    ridge: coat('ridge tile', 0xb3705b, 'granite'),
    zinc: coat('zinc flashings', 0x56524b, 'bronze', .033, .47, .48),
    iron: coat('blackened steel', 0x252525, 'bronze', .031, .48, .4),
    dark: coat('bronze lettering', 0x49301e, 'bronze', .046, .45, .35),
    brass: coat('brushed brass', 0xd3b97c, 'bronze', .087, .48, .35),
    steel: coat('shop rails', 0xa8a49b, 'bronze', .125, .47, .32),
    glass: [
      coat('blue sash', 0x3b4c5e, 'window', .021, .18, .29),
      coat('curtains', 0x62707d, 'window', .054, .12, .36),
      coat('occupied offices', 0x776e62, 'window', .45, .11, .36),
    ],
    light: coat('gallery lights', 0x63707a, 'window', .33, .15, .32),
    clear: architecturalGlass(finish('clear street glazing', 0x789096, .068, .23, .001)),
    deck: coat('terrace pavers', 0x8c8177, 'paving', .029),
    canvas: coat('folded parasol', 0x24403a, 'granite', .024, .008, .92),
    leaves: finish('terrace leaves', 0x475837, .01, .92, .014),
    wood: coat('oak coffers', 0x986144, 'wood', .066, .025, .49),
    ochre: coat('buff ceramic tile', 0xdbc9a9, 'granite', .32, .04, .54),
    green: coat('green ceramic tile', 0x508781, 'granite', .24, .07, .41),
    mint: coat('sage terrazzo', 0xa2b39c, 'granite', .25, .025, .42),
    lamp: coat('warm opal diffusers', 0xffefcb, 'display', 1.58, .04, .37),
  };

  // The shared stone shader reads offsets from a wall light in metres at
  // UV (256,256). Only the front face of a projecting pier catches it.
  const light = (geometry: THREE.BufferGeometry, x: number, y: number) => {
    const { position, normal, uv } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (normal.getZ(i) > .99) uv.setXY(i, 256 + position.getX(i) - x, 256 + position.getY(i) - y);
    }
    return geometry;
  };
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat, lamp?: Point) => {
    if (!lamp && mat !== m.wood) return panel(g, f, [w, h, d], [x, y, z], mat);
    const geo = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    if (mat === m.wood) {
      // Grain follows the long dimension of each beam in actual metres.
      const { position: p, uv, normal: n } = geo.attributes;
      for (let i = 0; i < p.count; i++) {
        if (n.getY(i)) uv.setXY(i, d > w ? p.getZ(i) : p.getX(i), d > w ? p.getX(i) : p.getZ(i));
        else uv.setXY(i, n.getX(i) ? p.getZ(i) : p.getX(i), p.getY(i));
      }
    }
    onFace(g, f, lamp ? light(geo, ...lamp) : geo, mat);
  };
  const pane = (f: Face, x: number, y: number, z: number, w: number, h: number, mat: Mat, lamp?: Point) => {
    const plane = new THREE.PlaneGeometry(w, h).translate(x, y, z);
    onFace(g, f, lamp ? light(plane, ...lamp) : plane, mat);
  };
  const cylinder = (f: Face, x: number, y: number, z: number, radius: number, h: number,
    mat: Mat, top = radius, segments = 10) =>
    g.add(new THREE.CylinderGeometry(top, radius, h, segments), mat, f(x, y, z));
  const prism = (f: Face, points: Plan, z: number, d: number, mat: Mat) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    onFace(g, f, new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }).translate(0, 0, z), mat);
  };

  // Each sash, deep reveal and wall opening use one shared extent. Leave the
  // reveals open at the back for real glazing or a shop interior.
  function facade(f: Face, left: number, right: number, low: number, high: number,
    z: number, mat: Mat, openings: Opening[], lamps?: Sconces) {
    const breaks = new Set([low, high, ...openings.flatMap(o => [o.lo, o.hi])]);
    if (lamps?.hooded && lamps.y > low && lamps.y < high) breaks.add(lamps.y);
    const rows = [...breaks].sort((a, b) => a - b);
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1], b = rows[j];
      const span = (x: number, end: number) => {
        if (end - x <= .0001) return;
        if (!lamps || (lamps.hooded && a >= lamps.y)) {
          pane(f, (x + end) / 2, (a + b) / 2, z, end - x, b - a, mat);
          return;
        }
        // Split at the midline between lamps, including across lintels.
        for (const [i, axis] of lamps.axes.entries()) {
          const l = i === 0 ? x : Math.max(x, (lamps.axes[i - 1] + axis) / 2);
          const r = i === lamps.axes.length - 1 ? end : Math.min(end, (lamps.axes[i + 1] + axis) / 2);
          if (r - l > .0001) pane(f, (l + r) / 2, (a + b) / 2, z, r - l, b - a, mat, [axis, lamps.y]);
        }
      };
      let cursor = left;
      for (const o of openings.filter(o => o.lo < b && o.hi > a).sort((a, b) => a.x - b.x)) {
        if (o.x - o.w / 2 < cursor - .0001 || o.x + o.w / 2 > right + .0001)
          throw new Error('Overlapping or out-of-bounds Lyceum aperture');
        span(cursor, o.x - o.w / 2);
        cursor = o.x + o.w / 2;
      }
      span(cursor, right);
    }
  }
  const reveal = (f: Face, { x, w, lo, hi }: Opening, top: number, base: number, mat: Mat) => {
    const a = x - w / 2, b = x + w / 2;
    const edge = (z: number) => [f(a, lo, z), f(b, lo, z), f(b, hi, z), f(a, hi, z), f(a, lo, z)];
    ribbon(g, edge(base), edge(top), mat);
  };
  // Sweep the stone profile once around all returns. Offsets are measured
  // perpendicular to the face, so mitres stay closed even at a large throw.
  function mould(path: Corner[], profile: Point[], mat: Mat) {
    const edge = ([y, out]: Point) => path.map(([x, z, dx, dz]) => east(x + out * dx, y, z + out * dz));
    for (let i = 1; i < profile.length; i++) ribbon(g, edge(profile[i - 1]), edge(profile[i]), mat);
  }

  function frame(f: Face, { x, w, lo, hi }: Opening, z: number, rail: number, d: number, mat: Mat) {
    for (const s of pair) {
      box(f, x + s * (w - rail) / 2, (lo + hi) / 2, z, rail, hi - lo, d, mat);
      box(f, x, (s < 0 ? lo : hi) - s * rail / 2, z - .003, w - 2 * rail, rail, d, mat);
    }
  }

  // Paint, enamel or an engraved plate. The large relief letters above the
  // entrance are separate solids. Keep this face flat to avoid bevel noise.
  function print(f: Face, text: string, x: number, y: number, z: number, w: number, h: number, mat: Mat) {
    const ink = new THREE.ShapeGeometry(font.generateShapes(text, 1), 3);
    ink.computeBoundingBox();
    const b = ink.boundingBox!;
    ink.translate(-(b.max.x + b.min.x) / 2, -(b.min.y + b.max.y) / 2, 0);
    ink.scale(w / (b.max.x - b.min.x), h / (b.max.y - b.min.y), 1);
    // At plaque scale a sampled curve may form a cap sliver thinner than
    // the exporter's 10 µm weld. Cull those before transforming the plate.
    const p = ink.getAttribute('position'), idx = ink.getIndex()!.array;
    const keep: number[] = [];
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i], b = idx[i + 1], c = idx[i + 2];
      const ux = p.getX(b) - p.getX(a), uy = p.getY(b) - p.getY(a);
      const vx = p.getX(c) - p.getX(a), vy = p.getY(c) - p.getY(a);
      const span = Math.max(Math.hypot(ux, uy), Math.hypot(vx, vy), Math.hypot(vx - ux, vy - uy));
      if (Math.abs(ux * vy - uy * vx) > span * .000015) keep.push(a, b, c);
    }
    ink.setIndex(keep);
    onFace(g, f, ink.translate(x, y, z), mat);
  }
  return { g, m, width, back, north, font, build, box, pane, cylinder, prism, facade, reveal, mould, frame, print };
}
export type Lyceum = ReturnType<typeof lyceumKit>;
