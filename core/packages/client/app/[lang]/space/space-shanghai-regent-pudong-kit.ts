import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentFinish } from './space-bund-regent-interiors-finish';
import { localFace, planPoint, wordmark, type block, type Plan, type Point } from './space-shanghai-block';
import { curtain } from './space-shanghai-curtain';
import { exteriorFinish } from './space-shanghai-finishes';
import { reflectivePool, regentGlass } from './space-shanghai-glass';
import { logoLight } from './space-shanghai-super-cladding';
import type { Vec3 } from './space-state';

type Mat = THREE.Material;
export type Studio = ReturnType<typeof studio>;
export type Frame = ReturnType<Studio['frame']>;
export const pi = Math.PI;
export const hands = [-1, 1] as const;
export const grade = .21;
export const gallery = 5.55;
export const hotel = 109.8;
export const roomPitch = 3.72;
export const bedroom = hotel + 7 * roomPitch;
export const pool = 151.2;
export const rx = 21.5, rz = 21.3;
export const moduleZ = rz / 14;
export const range = (count: number) => Array.from({ length: count }, (_, i) => i);
export const rect = (left: number, near: number, right: number, far: number): Plan =>
  [[left, near], [right, near], [right, far], [left, far]];

// In the tower frame X runs along Century Avenue towards the podium.
// Small local frames keep the 41F joinery and the lobby independent of
// the map rotation. Only metre coordinates are baked into the final meshes.
export function studio({ g, finish }: ReturnType<typeof block>, font: Font) {
  const m = {
    office: curtain(finish('silver insulated glass', 0x81a3b5, .21, .184, .001), 'bluecap'),
    corner: curtain(finish('flush corners', 0x6289a2, .228, .195, .001), 'laminate'),
    hotel: curtain(finish('hotel glazing', 0x7e99a6, .201, .221, .001), 'guestbay'),
    shop: curtain(finish('retail frontage', 0x39565e, .21, .22, .001), 'entrance'),
    clear: regentGlass(finish('low iron glazing', 0xafc9ca, .14, .118, .001)),
    pool: reflectivePool(finish('lap pool', 0x005344, .43, .127, .001)),
    silver: finish('aluminium blades', 0xd1d9dd, .36, .286, .077),
    iron: finish('dark bronze mullions', 0x433d39, .332, .312, .081),
    vents: exteriorFinish(finish('air intakes', 0x414a51, .43, .43, .017), 'louvre'),
    jade: heritageFinish(finish('celadon granite', 0x98a797, .047, .593, .132), 'ashlar'),
    pavers: heritageFinish(finish('grey setts', 0x988f84, .046, .68, .083), 'paving'),
    gold: finish('champagne brass', 0xd3a568, .59, .284, .29),
    letters: logoLight(finish('lit gold lettering', 0xffd87d, .25, .257, .002)),
    white: regentFinish(finish('warm plaster', 0xf7f2eb, .018, .75, .357), 'solid'),
    marble: regentFinish(finish('veined marble', 0xfff2dd, .048, .33, .5), 'calacatta'),
    grey: regentFinish(finish('smoked stone', 0x5d5b54, .065, .335, .407), 'soot'),
    mirror: finish('polished smoked steel', 0x606e79, .529, .109, .14),
    wood: heritageFinish(finish('Macassar ebony', 0x593827, .043, .39, .255), 'wood'),
    teak: heritageFinish(finish('teak slats', 0xc59868, .047, .513, .368), 'deck'),
    teal: regentFinish(finish('peacock velvet', 0x2b7778, .012, .716, .41), 'velvet'),
    red: regentFinish(finish('Shanghai red', 0xad3429, .038, .598, .389), 'velvet'),
    silk: regentFinish(finish('white sateen', 0xfff9ee, .009, .747, .605), 'bed'),
    rug: regentFinish(finish('woven carpet', 0xc7b5a3, .012, .817, .396), 'cloth'),
    green: finish('leaf green', 0x737c4b, .025, .674, .255),
    glow: regentFinish(finish('alabaster', 0xffdb9a, .052, .367, .94), 'shade'),
    malachite: regentFinish(finish('jade pool stone', 0x0f655a, .035, .24, .61), 'jade'),
    cool: finish('lit jade liner', 0x33b7a9, .074, .211, 1.51),
    peridot: finish('green blown glass', 0x9ec846, .064, .216, 1.08),
  };

  // The reflective skin lets the stone lining and the submerged rungs
  // show through. Opacity and depthWrite travel with the Blender parts.
  m.pool.transparent = true;
  m.pool.depthWrite = false;
  m.pool.opacity = .735;

  function frame(x = 0, y = 0, z = 0, heading = 0) {
    const axis = localFace(x, z, heading);
    const point = (u: number, h: number, v = 0): Vec3 => axis(u, y + h, v);
    const at = (u: number, h: number, v: number, turn = 0) => frame(...point(u, h, v), heading + turn);
    function add(mat: Mat, geo: THREE.BufferGeometry, u = 0, h = 0, v = 0) {
      if (heading) geo.rotateY(-heading);
      g.add(geo, mat, point(u, h, v));
    }
    function box(mat: Mat, u: number, h: number, v: number, w: number, height: number, d: number,
      bevel = 0, tilt = 0, roll = 0) {
      const geo = bevel ? new RoundedBoxGeometry(w, height, d, 1, bevel) : new THREE.BoxGeometry(w, height, d);
      if (tilt) geo.rotateX(tilt);
      if (roll) geo.rotateZ(roll);
      add(mat, geo, u, h, v);
    }
    function bar(mat: Mat, a: Vec3, b: Vec3, width: number, depth = width, round = false) {
      g.beam(point(...a), point(...b), width, mat, depth, round);
    }
    function pipe(mat: Mat, path: Vec3[], radius: number, segments = path.length * 2, sides = 6) {
      const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
      add(mat, new THREE.TubeGeometry(curve, segments, radius, sides));
    }
    function disc(mat: Mat, u: number, h: number, v: number, r: number, height: number, bottom = r, sides = 16) {
      add(mat, new THREE.CylinderGeometry(r, bottom, height, sides), u, h, v);
    }
    function oval(mat: Mat, u: number, h: number, v: number, a: number, b: number, c: number, n = 10) {
      add(mat, new THREE.SphereGeometry(1, n, Math.max(4, n / 2)).scale(a, b, c), u, h, v);
    }
    function slab(mat: Mat, plan: Plan, base: number, height: number, holes: Plan[] = []) {
      const project = (p: Point) => planPoint(axis, ...p);
      g.extrude({ points: plan.map(project), holes: holes.map(ring => ring.map(project)) }, y + base, height, mat);
    }
    // A single outward-facing sheet with an integer address per pane.
    function pane(mat: Mat, a: number, b: number, lo: number, hi: number, out = 0, cols = 1, rows = 1, col = 0, row = 0) {
      const geo = new THREE.PlaneGeometry(b - a, hi - lo);
      const uv = geo.getAttribute('uv');
      for (let i = 0; i < uv.count; i++) uv.setXY(i, col + uv.getX(i) * cols, row + uv.getY(i) * rows);
      add(mat, geo, (a + b) / 2, (lo + hi) / 2, out);
    }
    function sign(text: string, u: number, h: number, v: number, w: number, height: number, depth: number, ink = m.letters) {
      wordmark(g, point, font, text, [u, h, v], w, height, ink, { depth, weight: 0, curveSegments: 2, spacing: .042 });
    }
    return { at, point, add, box, bar, pipe, disc, oval, slab, pane, sign };
  }

  // The existing interior shaders use the two UV channels for bounce and
  // ambient light. Leave pane addresses, timber joints and paving UVs alone.
  function shade(group: THREE.Group) {
    const cloth = new Set([m.silk, m.teal, m.rug, m.red]);
    for (const child of group.children as THREE.Mesh<THREE.BufferGeometry, Mat>[]) {
      const mat = child.material;
      if (mat === m.pool) {
        child.castShadow = false;
        continue;
      }
      if (!cloth.has(mat) && mat !== m.white && mat !== m.marble && mat !== m.grey && mat !== m.glow && mat !== m.malachite) continue;
      const { position, normal, uv } = child.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const py = position.getY(i), ny = normal.getY(i);
        // Keep the underwater light falloff authored in the basin grid.
        if (mat === m.malachite && py < pool - .94 && py > pool - 1.48 && ny > .98) continue;
        const level = py >= pool - 2 ? pool : py >= bedroom - 1 ? bedroom : py > gallery ? gallery : grade;
        const above = Math.max(0, py - level);
        const contact = Math.min(1, above * 3.8);
        const ambient = .796 + .114 * ny + .086 * contact;
        const light = .047 + .116 * contact + .08 * Math.max(0, ny)
          + (mat === m.white && ny < -.5 ? .213 : 0)
          + (mat === m.malachite && py >= pool - 1.44 ? .128 : 0);
        uv.setXY(i, ambient, cloth.has(mat) ? light * .87 : light);
      }
    }
  }
  return { g, m, frame, shade };
}

// Raised Roman capitals on the two open crown faces and driveway plaque.
// Coordinates are in cap heights. The R counter is an actual opening.
export function regentLetters(f: Frame, ink: Mat, width: number, height: number, depth: number) {
  const r = new THREE.Shape().moveTo(0, 0).lineTo(.42, 0).lineTo(.42, .039)
    .lineTo(.296, .066).lineTo(.296, .458).lineTo(.378, .458)
    .bezierCurveTo(.549, .382, .622, .044, .789, .005).lineTo(.973, -.014)
    .lineTo(.974, .023).bezierCurveTo(.821, .065, .749, .277, .553, .479)
    .bezierCurveTo(.951, .591, .883, 1, .452, 1).lineTo(0, 1).lineTo(0, .96)
    .lineTo(.118, .931).lineTo(.118, .064).lineTo(0, .041).closePath();
  r.holes.push(new THREE.Path().moveTo(.296, .516).lineTo(.296, .935).lineTo(.414, .935)
    .bezierCurveTo(.692, .935, .692, .516, .41, .516).closePath());
  const e = new THREE.Shape().moveTo(0, 0).lineTo(.773, 0).lineTo(.828, .236)
    .lineTo(.781, .236).lineTo(.693, .076).lineTo(.292, .076).lineTo(.292, .483)
    .lineTo(.595, .483).lineTo(.626, .37).lineTo(.666, .37).lineTo(.666, .666)
    .lineTo(.626, .666).lineTo(.595, .557).lineTo(.292, .557).lineTo(.292, .926)
    .lineTo(.67, .926).lineTo(.735, .797).lineTo(.781, .797).lineTo(.761, 1)
    .lineTo(0, 1).lineTo(0, .959).lineTo(.117, .934).lineTo(.117, .067).lineTo(0, .04).closePath();
  const g = new THREE.Shape().moveTo(.884, .94)
    .bezierCurveTo(.38, 1.157, 0, .868, 0, .5).bezierCurveTo(0, .086, .412, -.147, .917, .065)
    .lineTo(.917, .371).lineTo(1.003, .404).lineTo(1.003, .449).lineTo(.583, .449)
    .lineTo(.583, .404).lineTo(.743, .371).lineTo(.743, .093)
    .bezierCurveTo(.39, -.028, .199, .215, .199, .519)
    .bezierCurveTo(.199, .986, .746, 1.118, .867, .729)
    .lineTo(.909, .729).closePath();
  const n = new THREE.Shape().moveTo(0, 0).lineTo(.357, 0).lineTo(.357, .04).lineTo(.227, .072)
    .lineTo(.227, .777).lineTo(.89, -.016).lineTo(.944, -.016).lineTo(.944, .921)
    .lineTo(1.057, .959).lineTo(1.057, 1).lineTo(.704, 1).lineTo(.704, .959)
    .lineTo(.846, .926).lineTo(.846, .274).lineTo(.245, 1).lineTo(0, 1)
    .lineTo(0, .957).lineTo(.123, .908).lineTo(.123, .071).lineTo(0, .039).closePath();
  const t = new THREE.Shape().moveTo(.211, 0).lineTo(.713, 0).lineTo(.713, .044)
    .lineTo(.55, .073).lineTo(.55, .921).lineTo(.82, .921).lineTo(.892, .751)
    .lineTo(.937, .751).lineTo(.914, 1).lineTo(.014, 1).lineTo(-.013, .751)
    .lineTo(.033, .751).lineTo(.108, .921).lineTo(.373, .921).lineTo(.373, .072)
    .lineTo(.211, .041).closePath();
  const glyphs = [r, e, g, e, n, t];
  const starts = [0, 1.021, 1.923, 3.018, 3.949, 5.084];
  glyphs.forEach((glyph, i) => {
    const geo = new THREE.ExtrudeGeometry(glyph, { depth, bevelEnabled: false, curveSegments: 6 });
    geo.translate(starts[i] - 3.01, -.5, 0).scale(width / 6.021, height, 1);
    f.add(ink, geo);
  });
}
