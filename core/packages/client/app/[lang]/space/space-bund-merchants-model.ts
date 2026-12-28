import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import type { Vec3 } from './space-state';
import {
  between, block, front, length, localFace, onFace, panel, planPoint, removeCollinearCaps, ribbon,
  type Face, type Lot, type Plan, type Point,
} from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { merchantsFinish } from './space-bund-merchants-finish';
import { heritageFinish } from './space-bund-heritage-finish';

type Mat = THREE.Material;
type Finish = Parameters<typeof heritageFinish>[1];
export type MerchantsModel = ReturnType<typeof merchantsModel>;
export const pair = [-1, 1];
export const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
export const pi = Math.PI;
export const opening = (x: number, bottom: number, spring: number, radius: number, rise = radius) =>
  ({ x, bottom, spring, radius, rise });
export type Opening = ReturnType<typeof opening>;

// The original polygon runs around two rear projections and the splayed
// southern bay. Only edge 17 is the five-bay loggia on Zhongshan Road.
export function merchantsModel(lots: Lot, material: MaterialFactory, font: Font) {
  const way = 178408820;
  const points = lots.get('way/' + way)!.points;
  const { g, outline, finish, group } = block('China Merchants Steam Navigation', between(points[17], points[18], .5), lots, material);
  const ring = outline(way);
  const width = length(ring[18], ring[17]);
  const grade = .21; // World Y = -.44 at the public footway.
  const axis = front(ring[18], ring[17]);
  const street: Face = (x, y, z) => axis(x, grade + y, z);
  const plan = ring.map(([x, z]): Point => {
    const [a, , b] = axis(1, 0);
    return [a * x + b * z, -b * x + a * z];
  });
  const faceAt = (x: number, z: number, angle = 0): Face => {
    const at = localFace(x, z, angle);
    return (u, y, out) => street(...at(u, y, out));
  };
  const edge = (a: Point, b: Point) => faceAt(a[0], a[1], Math.atan2(b[1] - a[1], b[0] - a[0]));
  const off = (f: Face, x: number, z = 0): Face => (u, y, out = 0) => f(x + u, y, out + z);

  const surface = (name: string, role: Finish, color: number, light = .017, metal = .035, rough = .83) =>
    heritageFinish(finish(name, color, metal, rough, light), role);
  const m = {
    ashlar: surface('coursed sandstone', 'ashlar', 0xb0a99c),
    stone: surface('dressed voussoirs', 'granite', 0xbcb3a5, .023),
    grey: surface('weathered plinths', 'granite', 0x897f70),
    trim: surface('grey green mouldings', 'trim', 0xacad98, .022),
    light: surface('carved highlights', 'trim', 0xcec6b4, .029),
    columns: surface('granite shafts', 'column', 0xc2ad98, .047),
    brick: surface('pressed red brick', 'brick', 0xa95d48),
    arcade: merchantsFinish(finish('loggia brickwork', 0x9c503e, .031, .826, .048), 'loggia'),
    terracotta: surface('terracotta arch rings', 'trim', 0x924831, .034),
    reveal: surface('rusticated reveals', 'granite', 0x807464, .032),
    joint: finish('cornice shadows', 0x4e453b, .025, .91, .028),
    bronze: surface('bronze sash', 'bronze', 0x493c35, .054, .42, .45),
    door: surface('patinated double door', 'bronze', 0x674d3a, .114, .48, .41),
    brass: surface('chased fittings', 'bronze', 0xaa8553, .21, .54, .37),
    gilt: finish('gilt lettering', 0xdda85c, .56, .33, .58),
    iron: finish('wrought iron', 0x272525, .44, .49, .026),
    glass: surface('river glass', 'window', 0x32434d, .039, .23, .26),
    shade: surface('shadow glass', 'window', 0x253339, .023, .18, .3),
    lit: surface('office glass', 'window', 0x515452, .254, .18, .34),
    display: surface('foyer lights', 'window', 0x3d5059, .221, .22, .31),
    tiles: surface('hipped slate slopes', 'slate', 0x565759, .032),
    paving: surface('terrace paving', 'paving', 0x99968f, .04),
    lamps: finish('opal lanterns', 0xffdcaf, .025, .32, 2.6),
    leaves: finish('privet hedge', 0x455423, .015, .94, .032),
  };
  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const slab = (path: Plan, bottom: number, top: number, mat: Mat) =>
    g.extrude({ points: path.map(([x, z]) => planPoint(street, x, z)) }, bottom + grade, top - bottom, mat);
  const turn = (f: Face, x: number, y: number, z: number, profile: Point[], mat: Mat, n = 12) => {
    const lathe = new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), n);
    g.add(lathe, mat, f(x, y, z));
  };
  const beam = (f: Face, a: Vec3, b: Vec3, width: number, mat: Mat, depth = width) =>
    g.beam(f(...a), f(...b), width, mat, depth);
  const vectors = (pts: Plan) => pts.map(p => new THREE.Vector2(...p));
  const relief = (f: Face, path: Plan, z: number, depth: number, mat: Mat, holes: Plan[] = []) => {
    const shape = new THREE.Shape(vectors(path));
    shape.holes = holes.map(h => new THREE.Path(vectors(h)));
    if (!depth) {
      onFace(g, f, new THREE.ShapeGeometry(shape).translate(0, 0, z), mat);
      return;
    }
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    removeCollinearCaps(geo);
    onFace(g, f, geo.translate(0, 0, z), mat);
  };
  const arc = (x: number, y: number, rx: number, ry: number, n: number, start = 0, end = pi) =>
    steps(n + 1).map((i): Point => {
      const a = start + (end - start) * i / n;
      return [x + rx * Math.cos(a), y + ry * Math.sin(a)];
    });
  // A moulded arch needs its intrados and its outer return, especially at
  // street height. The flat back is buried in either brick or joinery.
  const mould = (f: Face, x: number, y: number, z: number, rx: number, ry: number,
    w: number, d: number, mat: Mat, n = 12, end = pi) => {
    const path = (r: number, v: number) => arc(x, y, rx + r, ry + r, n, Math.min(0, end), Math.max(0, end)).map(([u, h]) => f(u, h, v));
    const inner = path(0, z), outer = path(w, z);
    ribbon(g, inner, outer, mat);
    if (d) {
      ribbon(g, path(0, z - d), inner, mat);
      ribbon(g, outer, path(w, z - d), mat);
    }
  };
  // Two sloping flanks meet in a raised arris. A ribbon avoids the seams
  // and overlapping caps of individual rods along the scrolls.
  const carving = (f: Face, path: Plan, z: number, half: number, depth: number, mat: Mat) => {
    const ridge = path.map(([x, y]) => f(x, y, z + depth));
    const strip = (d: number) => path.map(([x, y], i) => {
      const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
      const s = d / length(a, b);
      return f(x - (b[1] - a[1]) * s, y + (b[0] - a[0]) * s, z);
    });
    ribbon(g, strip(half), ridge, mat);
    ribbon(g, ridge, strip(-half), mat);
  };
  return { g, m, finish, font, group, street, plan, width, faceAt, edge, off, box, slab, turn, beam, relief, arc, mould, carving };
}

// The portal and the long band below the two pediments share a running
// vine. Each pair of scrolls turns in the opposite direction to its stems.
export function scrollBand(model: MerchantsModel, f: Face, left: number, right: number,
  y: number, z: number, h: number, count: number, mat: THREE.Material) {
  const pitch = (right - left) / count;
  for (const i of steps(count)) {
    const x = left + (i + .5) * pitch;
    const d = i % 2 ? -1 : 1;
    const vine = (uv: Point[], r: number) => model.carving(f, uv.map(([u, v]) =>
      [x + d * u * pitch, y + v * h]), z, h * r, h * .083, mat);
    vine([[-.5, .02], [-.387, -.258], [-.271, -.355], [-.126, -.405], [.029, -.421], [.149, -.389],
      [.267, -.327], [.341, -.248], [.381, -.139], [.388, -.012],
      [.353, .201], [.242, .323], [.071, .398], [-.134, .354], [-.246, .243], [-.273, .01],
      [-.194, -.147], [-.007, -.208], [.149, -.143], [.209, -.011], [.146, .128], [.023, .144],
      [-.066, .078], [-.022, -.03]], .051);
    vine([[-.5, .314], [-.392, .186], [-.401, -.046], [-.31, -.18]], .043);
    vine([[.446, .234], [.465, .019], [.415, -.241], [.321, -.394]], .041);
  }
}
