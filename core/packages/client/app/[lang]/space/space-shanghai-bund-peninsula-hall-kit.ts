import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, length, localFace, type Lot, type Plan, type Point } from './space-shanghai-block';
import { shanghaiShape, type MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { peaceInteriorFinish, type PeaceInteriorRole } from './space-bund-peace-arcade-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import type { Vec3 } from './space-state';

export const pi = Math.PI;
export const sides = [-1, 1] as const;
export const gallery = 5.12;
export const ceiling = 9.42;
export const aisle = -13.76;
export type Hall = ReturnType<typeof hallKit>;
export type Frame = Hall['main'];
type Mat = THREE.Material;

export function hallKit(lots: Lot, material: MaterialFactory, font: Font) {
  // Same XZ grid as the six parts of peninsulaBund. The paving of the
  // existing porte-cochère rises to 0.176 above its own -0.44 datum.
  const site = block('The Peninsula Shanghai Lobby', [-1360, 1120], lots, material);
  const { g, finish } = site;
  g.group.position.y = -.26;
  const start = site.outline(177929846)[24];
  const end: Point = [-2.08, -35.2];
  const pitch = length(start, end) / 5;
  const skew = Math.atan2(end[1] - start[1], end[0] - start[0]);
  const cx = start[0] + .3 * (end[0] - start[0]);
  const cz = start[1] + .3 * (end[1] - start[1]);
  const west = cx - 10, east = cx + 10;

  const inside = (label: string, role: PeaceInteriorRole, color: number, metal = .022, rough = .63, light = .118) =>
    peaceInteriorFinish(finish(label, color, metal, rough, light), role);
  const m = {
    cream: inside('limestone walls', 'plaster', 0xf5edde),
    mould: inside('cast plaster', 'plaster', 0xfff9ec, .018, .48),
    column: inside('ivory scagliola', 'marble', 0xfffcf6, .018, .37),
    black: inside('Noir Saint Laurent', 'nero', 0x191b20, .08, .25),
    bronze: inside('oil rubbed bronze', 'brass', 0x513521, .48, .29),
    gold: inside('polished brass', 'brass', 0xd1a462, .57, .22),
    gilt: inside('brushed silk brass', 'brass', 0xcfbc90, .51, .36),
    jade: inside('celadon relief', 'brass', 0x9ca78e, .38, .32),
    ash: inside('macassar ebony', 'walnut', 0x46271f, .042, .29),
    ink: inside('piano lacquer', 'plaster', 0x252228, .155, .163),
    steel: inside('silver tea service', 'brass', 0xc7cacb, .76, .16),
    opal: inside('illuminated opal', 'opal', 0xffda9f, .067, .32, 1.18),
    honey: inside('etched ceiling glass', 'opal', 0xeab764, .079, .39, .82),
    flame: inside('cut prisms', 'wick', 0xffdd98, .042, .21, 2.3),
    curtain: inside('linen drapery', 'silk', 0xddcbb2, .018, .77),
    china: inside('eggshell porcelain', 'plaster', 0xfffdf0, .071, .266),
    rim: inside('celadon china', 'plaster', 0xa5c4b8, .043, .252),
    weave: inside('celadon jacquard', 'silk', 0x9daf9d, .016, .89),
    red: inside('carmine velvet', 'silk', 0xac2639, .021, .86),
    leaf: inside('parlour palm', 'plaster', 0x3d5a30),
    lime: inside('new fronds', 'plaster', 0x8b9944),
    violet: inside('hydrangea blue', 'silk', 0x5965a7),
    blush: inside('pink peony', 'silk', 0xe85f83),
    biscuit: inside('baked scones', 'plaster', 0xc78042),
    rug: regentFinish(finish('loop carpet', 0xc8bea0, .01, .91, .48), 'rings'),
    clear: regentGlass(finish('vestibule glazing', 0xb0c4ca, .09, .12, .002)),
  };

  // All forms are baked into one layer of metre geometry, even when a
  // chair, a handle or a teacup is placed in its own frame.
  function frame(x = 0, h = 0, z = 0, heading = 0) {
    const face = localFace(x, z, heading);
    const point = (u: number, y: number, v: number): Vec3 => face(u, h + y, v);
    const at = (u: number, y: number, v: number, turn = 0) =>
      frame(...point(u, y, v), heading + turn);
    function add(mat: Mat, geo: THREE.BufferGeometry, u = 0, y = 0, v = 0) {
      if (heading) geo.rotateY(-heading);
      g.add(geo, mat, point(u, y, v));
    }
    function box(mat: Mat, u: number, y: number, v: number, w: number, height: number, depth: number) {
      add(mat, new THREE.BoxGeometry(w, height, depth), u, y, v);
    }
    function bar(mat: Mat, a: Vec3, b: Vec3, width: number, depth = width) {
      g.beam(point(...a), point(...b), width, mat, depth);
    }
    function disc(mat: Mat, u: number, y: number, v: number, r: number, height: number, top = r, n = 16, open = false) {
      add(mat, new THREE.CylinderGeometry(top, r, height, n, 1, open), u, y, v);
    }
    function oval(mat: Mat, u: number, y: number, v: number, rx: number, ry: number, rz: number, detail = 0) {
      const geo = new THREE.IcosahedronGeometry(1, detail);
      if (!detail) geo.setAttribute('normal', geo.getAttribute('position').clone());
      add(mat, geo.scale(rx, ry, rz), u, y, v);
    }
    function turn(mat: Mat, u: number, y: number, v: number, profile: Plan, segments = 16) {
      add(mat, new THREE.LatheGeometry(profile.map(([r, t]) => new THREE.Vector2(r, t)), segments), u, y, v);
    }
    function sheet(mat: Mat, u: number, y: number, v: number, w: number, height: number, nx = 1, ny = 1) {
      add(mat, new THREE.PlaneGeometry(w, height, nx, ny), u, y, v);
    }
    function tile(mat: Mat, u: number, y: number, v: number, w: number, d: number, step = Infinity, down = false) {
      const geo = new THREE.PlaneGeometry(w, d, Math.max(1, Math.ceil(w / step)), Math.max(1, Math.ceil(d / step)));
      add(mat, geo.rotateX(down ? pi / 2 : -pi / 2), u, y, v);
    }
    function slab(mat: Mat, points: Plan, bottom: number, height: number, holes?: Plan[]) {
      const geo = new THREE.ExtrudeGeometry(shanghaiShape({ points, holes }), { depth: height, bevelEnabled: false });
      add(mat, geo.rotateX(-pi / 2), 0, bottom, 0);
    }
    function text(mat: Mat, line: string, u: number, y: number, v: number, w: number, height: number, flat = false) {
      for (const c of line) if (!font.data.glyphs[c]) throw Error('Missing Peninsula glyph ' + c);
      // Clean the typeface's straight-line samples in glyph space. A
      // submillimetre cap can collapse once placed next to the marble inlay.
      const path = (curve: THREE.Path) => {
        const points = curve.getPoints(2);
        if (points[0].distanceToSquared(points[points.length - 1]) < 1e-12) points.pop();
        return points.filter((v, i) => {
          const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length];
          return Math.abs((v.x - a.x) * (b.y - v.y) - (v.y - a.y) * (b.x - v.x)) > 1e-8;
        });
      };
      const shapes = font.generateShapes(line, 1).map(letter => {
        const shape = new THREE.Shape(path(letter));
        shape.holes = letter.holes.map(hole => new THREE.Path(path(hole)));
        return shape;
      });
      const geo = new THREE.ShapeGeometry(shapes, 2);
      geo.computeBoundingBox();
      const size = geo.boundingBox!.getSize(new THREE.Vector3());
      geo.center().scale(w / size.x, height / size.y, 1);
      if (flat) geo.rotateX(-pi / 2);
      add(mat, geo, u, y, v);
    }
    return { point, at, add, box, bar, disc, oval, turn, sheet, tile, slab, text };
  }

  const main = frame();
  const garden = frame(cx, 0, cz, skew);
  // The two interior shader families read ambient exposure and warm light
  // from UV. Compute short-range contact and window falloff at authoring time.
  // Only floor samples need the registered table and chair footprints.
  const contacts: {x: number; z: number; radius: number; depth: number}[] = [];
  function contact(f: ReturnType<typeof frame>, radius: number, depth = .42) {
    const [x,,z] = f.point(0, 0, 0);
    contacts.push({ x, z, radius, depth });
  }
  const lamps: Vec3[] = [];
  function complete() {
    const group = site.group();
    for (const mesh of group.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      if (mesh.material === m.clear) continue;
      const { position: p, normal: n, uv } = mesh.geometry.attributes;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i);
        const floor = y < .055 && ny > .85;
        const edge = Math.min(1, Math.abs(y > gallery - .045 ? y - gallery : y) * 3.6);
        const gardenLight = Math.max(0, Math.min(1, (-z - 20) / 15)) * (.11 - .062 * n.getZ(i));
        let light = .024 + .031 * edge + .036 * Math.max(0, ny) + gardenLight;
        let ao = 0;
        if (floor) for (const seat of contacts) {
          const a = x - seat.x, b = z - seat.z;
          if (Math.abs(a) > 1.6 || Math.abs(b) > 1.6) continue;
          const k = (a * a + b * b) / (seat.radius * seat.radius);
          ao = Math.max(ao, seat.depth / (1 + k * k));
        }
        for (const lamp of lamps) {
          const dx = lamp[0] - x, dz = lamp[2] - z, dy = lamp[1] - y;
          const d = dx * dx + dy * dy + dz * dz;
          if (d > 35) continue;
          const dot = dx * n.getX(i) + ny * dy + dz * n.getZ(i);
          light += Math.max(0, dot) * (1 - d / 35) * .44 / (d + .74);
        }
        // The garden is the key light on the paired columns. The return
        // bounce favours the side of a detail that faces the centre aisle.
        const nx = n.getX(i), nz = n.getZ(i);
        const side = Math.max(-1, Math.min(1, .215 * (cx - x)));
        const wall = Math.max(0, 1 - Math.abs(ny));
        let open = .727 + .14 * edge + .094 * ny - .194 * (1 - edge) * wall;
        open += nx * (.13 + .181 * side) - .148 * nz;
        if (mesh.material === m.weave || mesh.material === m.steel || mesh.material === m.leaf) {
          open += .168 * nx - .127 * nz - .128 * wall;
        }
        if (mesh.material === m.column && y < 2.38 && Math.abs(Math.abs(x - cx) - 5.972) < .76) {
          const dx = Math.abs(x - cx) - 5.972;
          const dz = z + 22.88 - Math.round((z + 22.88) / 6.95) * 6.95;
          const radius = Math.hypot(dx, dz);
          if (radius >= .69 && radius <= .733) open -= .314 * (1 - (radius - .696) / .034);
        }
        if ((mesh.material === m.gilt || mesh.material === m.jade) && y > .52 && z < -20) {
          open += .308 * ny - .297 * nz - .124;
        }
        if (mesh.material === m.cream && y > gallery && z > -12.96) open -= .129;
        const exposure = Math.max(.17, Math.min(open, 1)) * (1 - ao);
        uv.setXY(i, exposure, Math.min(.51, light) * exposure);
      }
    }
    return group;
  }
  return { m, main, garden, pitch, cx, west, east, lamps, contact, complete };
}

// Thin mouldings are set into the face; the long pair owns each corner.
export function rim(f: Frame, mat: Mat, w: number, h: number, band: number, d: number) {
  for (const s of sides) {
    f.box(mat, 0, s * (h - band) / 2, 0, w, band, d);
    f.box(mat, s * (w - band) / 2, 0, 0, band, h - 2 * band, d);
  }
}
