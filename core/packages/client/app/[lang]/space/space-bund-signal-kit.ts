import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { block, localFace, onFace, panel, type Face, type Lot, type Plan, type Point } from './space-shanghai-block';
import type { MaterialFactory } from './space-shanghai-geometry';
import { regentGlass } from './space-shanghai-glass';
import { heritageFinish } from './space-bund-heritage-finish';
import { signalFinish } from './space-bund-signal-finish';
import { bundPlazaY } from './space-bund-promenade-grade';
import type { Vec3 } from './space-state';

export type Mat = THREE.Material;
export type Kit = ReturnType<typeof signalKit>;
export const pair = [-1, 1];
export const tau = Math.PI * 2;
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const drumZ = -6.62, drumR = 2.833, deckY = 13.105, roofY = 8.99;
export const wallX = 3.255, neckX = 2.692, neckZ = -1.414, rearZ = 8.685;
export const porchZ = 9.947, landingY = .486, balconyY = 4.747;
export const porchR = .509;
export const south = localFace(0, porchZ, 0);
export const upper = localFace(0, rearZ, 0);
export const floor = localFace(0, 0, 0);
export const side = (s: number, z = 0, width = wallX) => localFace(s * width, z, -s * Math.PI / 2);
export const move = (f: Face, x: number, d = 0): Face => (u, y, z = 0) => f(x + u, y, z + d);

// Angle zero faces the north end. Follow the arc for the cement courses,
// but put cut stone, window frames and doors on their own tangent planes.
export function drum(a: number, radius = drumR): Face {
  return localFace(Math.sin(a) * radius, drumZ - Math.cos(a) * radius, Math.PI + a);
}
export function arcFace(a: number, r: number): Face {
  return (u, y, d = 0) => [Math.sin(a - u / r) * (r + d), y, drumZ - Math.cos(a - u / r) * (r + d)];
}
export const arch = (r: number, h: number, rise = r, n = 16): Plan =>
  range(n + 1).map(i => [-r * Math.cos(i * Math.PI / n), h + rise * Math.sin(i * Math.PI / n)]);

// Local X points towards the river, local Z along the long axis to the
// entrance on the southeast. OSM way/440730276 includes only the two-storey
// hall. The 1907 tower is on its north end, not centred on the footprint.
export function signalKit(lots: Lot, material: MaterialFactory, font: Font) {
  const id = 'way/440730276';
  const footprint = lots.get(id)!.points;
  const [a, b, c] = footprint;
  const bearing = Math.atan2(c[0] - b[0], c[1] - b[1]);
  const centre: Point = [(a[0] + c[0]) * .5, (a[1] + c[1]) * .5];
  const { g, finish, group } = block('Gutzlaff Signal Tower', centre, lots, material);
  g.group.position.y = bundPlazaY;
  const stone = (name: string, colour: number, power = .044) =>
    heritageFinish(finish(name, colour, .025, .846, power), 'granite');
  const m = {
    mortar: stone('lime joints', 0xc8beab),
    pale: stone('pale cement courses', 0xe5dac5),
    red: stone('oxide red courses', 0x924e41),
    clay: stone('umber courses', 0x864439),
    trim: heritageFinish(finish('cream mouldings', 0xeaddc6, .025, .81, .066), 'trim'),
    edge: heritageFinish(finish('fillets and capitals', 0xf3e8d1, .027, .797, .096), 'trim'),
    shade: stone('recesses', 0xa39884),
    shaft: signalFinish(finish('milk white signal shaft', 0xe5e2d6, .026, .821, .017), 'shaft'),
    glow: signalFinish(finish('floodlit gallery', 0xeadabe, .04, .66, .033), 'gallery'),
    dark: finish('deep openings', 0x221e1e, .03, .94, .029),
    iron: finish('wrought iron', 0x23252a, .52, .48, .085),
    zinc: finish('patinated fittings', 0x5a5751, .553, .422, .137),
    gold: heritageFinish(finish('brass rails', 0xca914f, .583, .361, .304), 'bronze'),
    walnut: signalFinish(finish('dark mahogany', 0x502923, .102, .457, .136), 'wood'),
    oak: signalFinish(finish('oiled deck boards', 0x99684e, .076, .594, .112), 'wood'),
    glass: heritageFinish(finish('bay glazing', 0x314049, .233, .244, .116), 'window'),
    dusk: heritageFinish(finish('cafe glazing', 0x48423a, .162, .279, .55), 'display'),
    clear: regentGlass(finish('clear panes', 0x6c8a91, .14, .18, .001)),
    amber: signalFinish(finish('leaded amber glass', 0xf0a843, .16, .276, 1.245), 'opal'),
    ruby: finish('leaded ruby glass', 0x8f2631, .179, .311, .322),
    jade: finish('sage upholstery', 0x677356, .042, .79, .222),
    lamp: signalFinish(finish('warm opal lights', 0xffd189, .062, .316, 2.632), 'opal'),
    white: finish('gallery lamps', 0xfff4da, .072, .344, 2.394),
    base: stone('basalt steps', 0x514c4b, .088),
    sign: finish('enamel street plate', 0x16467d, .165, .49, .297),
  };

  const box = (f: Face, x: number, y: number, z: number, w: number, h: number, d: number, mat: Mat) =>
    panel(g, f, [w, h, d], [x, y, z], mat);
  const rod = (f: Face, a: Vec3, b: Vec3, w: number, mat: Mat, round = false) =>
    g.beam(f(...a), f(...b), w, mat, w, round);
  const pole = (x: number, z: number, lo: number, hi: number, r: number, mat: Mat, rt = r, n = 12) =>
    g.add(new THREE.CylinderGeometry(rt, r, hi - lo, n), mat, [x, (lo + hi) / 2, z]);
  const bead = (p: Vec3, r: number, h: number, mat: Mat, n = 8) =>
    g.add(new THREE.SphereGeometry(1, n, 5).scale(r, h, r), mat, p);
  const cast = (f: Face, pts: Plan, d: number, depth: number, mat: Mat) => {
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    onFace(g, f, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, d), mat);
  };
  const tube = (path: Vec3[], r: number, mat: Mat, steps = 8, sides = 4) =>
    g.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p))),
      steps, r, sides), mat);
  const print = (f: Face, text: string, x: number, y: number, z: number, width: number, height: number, mat: Mat,
    reverse = false) => {
    const chars = [...text];
    const advance = (letter: string) => {
      const glyph = font.data.glyphs[letter];
      if (!glyph) throw Error('Missing signal tower glyph: ' + letter);
      return glyph.ha / font.data.resolution + .068;
    };
    const size = width / chars.reduce((w, char) => w + advance(char), 0);
    let left = x - width / 2;
    for (const char of chars) {
      const step = advance(char) * size;
      if (char !== ' ') {
        const p = new THREE.ShapeGeometry(font.generateShapes(char, 1), 2);
        p.computeBoundingBox();
        const { min, max } = p.boundingBox!;
        const scale = Math.min(step * .926 / (max.x - min.x), height / (max.y - min.y));
        p.translate(-(min.x + max.x) / 2, -(min.y + max.y) / 2, 0);
        p.scale(scale, scale, 1).translate(left + step / 2, y, z);
        // Tiny counters in the bronze captions can collapse under 1e-5
        // vertex welding after the building has been rotated. Cull them
        // before the tangent transform, while still in the plane of the type.
        const attr = p.getAttribute('position'), index = p.index!.array, faces: number[] = [];
        for (let i = 0; i < index.length; i += 3) {
          const a = index[i], b = index[i + 1], c = index[i + 2];
          const s = (attr.getX(b) - attr.getX(a)) * (attr.getY(c) - attr.getY(a)) -
            (attr.getY(b) - attr.getY(a)) * (attr.getX(c) - attr.getX(a));
          if (Math.abs(s) > 2e-8) faces.push(a, reverse ? c : b, reverse ? b : c);
        }
        p.setIndex(faces);
        onFace(g, f, p, mat);
      }
      left += step;
    }
  };

  function complete() {
    const result = group();
    for (const part of result.children as THREE.Mesh[]) part.geometry.rotateY(bearing);
    return result;
  }
  return { g, m, bearing, box, rod, pole, bead, cast, tube, print, complete };
}
