import * as THREE from 'three';
import { block, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { lower, belt, middle } from './space-bund-waitanyuan-kit';
import { regentGlass } from './space-shanghai-glass';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const both = [-1, 1] as const;
export const floor = lower + .034;
export const gallery = belt + .024;
export const lid = gallery - .298;
export const high = 11.072;
export const east = 8.866, west = 47.718, lightWell = 29.12;
export const stair = { x: -4.22, radius: 2.34, start: 17.96, run: 4.65, width: 2.04, steps: 15 };
export type Paint = THREE.Material;
export type House = ReturnType<typeof workshop>;
export type Frame = House['main'];

// X increases towards the south wing. Z increases towards Yuanmingyuan Road.
// This is a right-handed frame, with the same sill heights as the old estate.
export function workshop(lots: Lot, material: MaterialFactory, name = 'Waitanyuan One interior') {
  const [b, a] = lots.get('way/160152535')!.points.slice(5, 7);
  const anchor: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const angle = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const site = block(name, anchor, lots, material);
  const { g, finish } = site;
  const paint = (name: string, key: PeaceInteriorRole, color: number, rough = .59, metal = .026, glow = .124) =>
    peaceInteriorFinish(finish(name, color, metal, rough, glow), key);
  const m = {
    wall: paint('ochre plaster', 'plaster', 0xe6d4b7),
    mould: paint('lime mouldings', 'plaster', 0xfff7e7, .51),
    tile: paint('polished limestone', 'marble', 0xf5edda, .33),
    stair: paint('pearl grey granite', 'marble', 0xc5bfb2, .46),
    inlay: paint('black stone inlays', 'nero', 0x292426, .265),
    timber: paint('French polished walnut', 'walnut', 0x693b25, .32),
    dark: paint('sapele mouldings', 'walnut', 0x42241b, .29),
    brass: paint('aged brass', 'brass', 0xbc894a, .34, .62),
    gilding: paint('gilt details', 'brass', 0xe4b965, .27, .56),
    iron: paint('blued iron', 'plaster', 0x29282a, .413, .35),
    enamel: paint('painted sashes', 'plaster', 0xf8f1e3, .45),
    gauze: paint('pleated drapes', 'silk', 0xc7aa7b, .86),
    green: paint('sage upholstery', 'silk', 0x59705b, .82),
    red: paint('claret piping', 'silk', 0x943631, .83),
    leaf: paint('palm fronds', 'plaster', 0x3b633b, .73),
    china: paint('glazed porcelain', 'plaster', 0xe7ebdf, .19),
    lapis: paint('cobalt ceramic', 'plaster', 0x244474, .296),
    lamp: paint('opal pendants', 'opal', 0xffdfad, .37, .015, 1.25),
    diffuse: paint('ribbed daylight glass', 'frosted', 0xe1f1ff, .3, .04, .037),
    parquet: regentFinish(finish('oak parquet', 0x976744, .04, .47, .38), 'oak'),
    glass: regentGlass(finish('restored glazing', 0xb5c7cc, .082, .15, .005)),
    shade: finish('retained blind returns', 0x726252, .038, .84, .053),
  };
  m.leaf.side = THREE.DoubleSide;
  const sources: Vec3[] = [];
  const contacts: [number, number, number, number][] = [];
  const cube = new THREE.BoxGeometry().toNonIndexed();
  function frame(x = 0, y = 0, z = 0, theta = 0) {
    const c = Math.cos(theta), s = Math.sin(theta);
    const point = (u: number, v: number, d: number): Vec3 => [x + c * u - s * d, y + v, z + s * u + c * d];
    function at(u: number, v: number, d: number, turn = 0) {
      return frame(...point(u, v, d), theta + turn);
    }
    function shape(mat: Paint, geo: THREE.BufferGeometry, u = 0, v = 0, d = 0) {
      if (theta) geo.rotateY(-theta);
      g.add(geo, mat, point(u, v, d));
    }
    function box(mat: Paint, u: number, v: number, d: number, w: number, h: number, t: number) {
      shape(mat, cube.clone().scale(w, h, t), u, v, d);
    }
    function line(mat: Paint, a: Vec3, b: Vec3, w: number, depth = w, round = false) {
      g.beam(point(...a), point(...b), w, mat, depth, round);
    }
    function turn(mat: Paint, u: number, v: number, d: number, path: Plan, n = 12) {
      shape(mat, new THREE.LatheGeometry(path.map(p => new THREE.Vector2(...p)), n), u, v, d);
    }
    function ball(mat: Paint, u: number, v: number, d: number, rx: number, ry: number, rz: number, detail = 0) {
      const geo = new THREE.IcosahedronGeometry(1, detail);
      if (!detail) geo.setAttribute('normal', geo.getAttribute('position').clone());
      shape(mat, geo.scale(rx, ry, rz), u, v, d);
    }
    function face(mat: Paint, u: number, v: number, d: number, w: number, h: number) {
      shape(mat, new THREE.PlaneGeometry(w, h), u, v, d);
    }
    function tile(mat: Paint, u: number, v: number, d: number, w: number, h: number, grid = Infinity, down = false) {
      const geo = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w / grid)), Math.max(1, Math.ceil(h / grid)));
      shape(mat, geo.rotateX((down ? 1 : -1) * pi / 2), u, v, d);
    }
    function relief(mat: Paint, points: Plan, d: number, thick: number) {
      const outline = new THREE.Shape(points.map(p => new THREE.Vector2(...p)));
      shape(mat, new THREE.ExtrudeGeometry(outline, { depth: thick, bevelEnabled: false }), 0, 0, d);
    }
    function plate(mat: Paint, points: Plan, bottom: number, h: number, holes?: Plan[]) {
      const geo = new THREE.ExtrudeGeometry(shanghaiShape({ points, holes }), { depth: h, bevelEnabled: false });
      shape(mat, geo.rotateX(-pi / 2), 0, bottom, 0);
    }
    function glow(u: number, v: number, d: number) { sources.push(point(u, v, d)); }
    function shade(r: number) { contacts.push([x, y, z, r]); }
    return { at, shape, point, box, line, turn, ball, tile, relief, face, plate, glow, shade };
  }

  function complete() {
    const result = site.group();
    for (const mesh of result.children as THREE.Mesh<THREE.BufferGeometry, Paint>[]) {
      const geo = mesh.geometry;
      const { position: p, normal: n, uv } = geo.attributes;
      // These existing interior shaders take ambient accessibility and lamp
      // energy in UV. Work in the building's axes before baking its old yaw.
      if (mesh.material !== m.glass && mesh.material !== m.shade) {
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
          const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
          const foot = Math.min(Math.abs(y - floor), Math.abs(y - gallery));
          const edge = Math.min(1, foot * 3);
          const half = Math.abs(x);
          const daylight = Math.max(0, 1 - Math.min(Math.abs(z - east), Math.abs(z - west)) / 8);
          const top = Math.max(0, 1 - Math.hypot(x * .095, (z - lightWell) * .13));
          const towards = nz * (z < lightWell ? -1 : 1);
          let open = .708 + .104 * ny + .121 * edge - .127 * (1 - edge) * (1 - Math.abs(ny));
          open += .098 * nx * Math.max(-1, Math.min(1, -x / 3)) + .081 * towards + daylight * .099;
          let light = .036 + .082 * top * (1 + .7 * ny) + .114 * daylight * (1 + towards * .62);
          if (foot < .13 && ny > .7) {
            let obstruction = .39 * Math.max(0, 1 - (7.32 - half) / .68);
            for (const [a, h, b, r] of contacts) {
              if (Math.abs(h - y) > .17 || Math.abs(x - a) > 2 * r || Math.abs(z - b) > 2 * r) continue;
              const rr = ((a - x) ** 2 + (b - z) ** 2) / (r * r);
              obstruction = Math.max(obstruction, .57 / (1 + rr * rr));
            }
            open *= 1 - Math.min(.53, obstruction);
          }
          for (const [a, h, b] of sources) {
            const dx = a - x, dy = h - y, dz = b - z;
            const d = dx * dx + dy * dy + dz * dz;
            if (d > 23) continue;
            const incidence = Math.max(0, nx * dx + ny * dy + nz * dz);
            light += .42 * incidence * (1 - d / 23) / (.51 + d);
          }
          uv.setXY(i, Math.max(.19, Math.min(1, open)), Math.min(.52, light));
        }
      }
      geo.translate(-middle, 0, 0).rotateY(angle);
    }
    return result;
  }
  return { main: frame(), m, paint, complete };
}
