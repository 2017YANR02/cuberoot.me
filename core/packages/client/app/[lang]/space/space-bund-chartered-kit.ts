import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { localFace, removeCollinearCaps, type Face, type Point, type block } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';
import { regentGlass } from './space-shanghai-glass';

// The origin is at the centre of the east door. Looking from the pavement,
// positive u points north (right) and d points out towards the Huangpu.
export const river = localFace(0, 0, Math.PI);
export const both = [-1, 1];
export const tau = Math.PI * 2;
export const series = (n: number) => Array.from({ length: n }, (_, i) => i);
export type Bay = [u: number, width: number, low: number, high: number];
type Material = THREE.Material;

export function charteredKit({ g, finish }: ReturnType<typeof block>, font: Font) {
  const m = {
    stone: heritageFinish(finish('limestone', 0xbeb6a5, .018, .84, .064), 'ashlar'),
    granite: heritageFinish(finish('chiselled stone', 0xb6afa1, .036, .81, .049), 'granite'),
    relief: heritageFinish(finish('pale relief', 0xdcd3c1, .021, .73, .081), 'trim'),
    order: heritageFinish(finish('Ionic drums', 0xcfc6b0, .026, .79, .086), 'column'),
    course: heritageFinish(finish('arris', 0xcbc3b2, .019, .79, .074), 'trim'),
    under: heritageFinish(finish('weathered soffits', 0x847d71, .023, .89, .048), 'granite'),
    reveal: heritageFinish(finish('deep reveals', 0x524e46, .02, .94, .014), 'granite'),
    iron: heritageFinish(finish('iron oxide', 0x38352f, .415, .5, .037), 'bronze'),
    black: heritageFinish(finish('cast grilles', 0x262327, .39, .52, .026), 'bronze'),
    bronze: heritageFinish(finish('antique bronze', 0x71563c, .47, .38, .13), 'bronze'),
    brass: heritageFinish(finish('beaten brass', 0xc29958, .61, .355, .19), 'bronze'),
    blue: heritageFinish(finish('sky reflections', 0x465564, .36, .227, .026), 'window'),
    amber: heritageFinish(finish('dining rooms', 0x565963, .312, .268, .495), 'window'),
    silk: heritageFinish(finish('silk blinds', 0xb4aa9a, .159, .321, .255), 'window'),
    glass: regentGlass(finish('clear retail glass', 0xabc5cf, .23, .14, .001)),
    light: finish('ivory channel letters', 0xffefc9, .11, .36, 1.85),
    red: finish('rouge enamel', 0x931b21, .145, .38, .465),
    stoneBlue: finish('blue enamel', 0x173653, .18, .42, .12),
    walnut: heritageFinish(finish('walnut deck', 0x6c4f44, .058, .617, .114), 'deck'),
    cushion: finish('saffron leather', 0xb8743b, .046, .639, .281),
    cobalt: finish('luminous table', 0x5774b9, .147, .254, 2.79),
    cove: finish('cove strips', 0xff647c, .145, .261, 3.31),
    slate: heritageFinish(finish('terrace stone', 0x8b8277, .04, .81, .065), 'paving'),
    roof: finish('roof zinc', 0x6b6b69, .31, .67, .035),
  };

  // Build every extrusion in its own elevation frame. This also preserves
  // smooth lathed profiles at corners where onFace would rebuild the normals.
  function view(f: Face) {
    const o = f(0, 0), east = f(1, 0);
    const yaw = -Math.atan2(east[2] - o[2], east[0] - o[0]);
    const add = (geo: THREE.BufferGeometry, mat: Material, u: number, y: number, d: number) =>
      g.add(geo.rotateY(yaw), mat, f(u, y, d));
    const box = (u: number, y: number, d: number, w: number, h: number, t: number, mat: Material) =>
      add(new THREE.BoxGeometry(w, h, t), mat, u, y, d);
    function line(a: Point, b: Point, d: number, w: number, t: number, mat: Material) {
      const x = b[0] - a[0], y = b[1] - a[1];
      add(new THREE.BoxGeometry(Math.hypot(x, y), w, t).rotateZ(Math.atan2(y, x)), mat,
        (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d);
    }
    function prism(points: Point[], d: number, depth: number, mat: Material) {
      const contour = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
      const geo = new THREE.ExtrudeGeometry(contour, { depth, bevelEnabled: false });
      removeCollinearCaps(geo);
      add(geo, mat, 0, 0, d);
    }
    function disc(u: number, y: number, d: number, r: number, depth: number, mat: Material, n = 12) {
      add(new THREE.CylinderGeometry(r, r, depth, n).rotateX(Math.PI / 2), mat, u, y, d);
    }
    function moulding(u: number, y: number, d: number, w: number, h: number, t: number, mat: Material,
      bead = .084, sill = true) {
      for (const sign of both) box(u + sign * (w + bead) / 2, y, d, bead, h, t, mat);
      box(u, y + (h + bead) / 2, d, w + 2 * bead, bead, t, mat);
      if (sill) box(u, y - (h + bead) / 2, d, w + 2 * bead, bead, t, mat);
    }

    // Real openings with returns, instead of putting shutters over a solid wall.
    // The sweep makes doors that share the plinth baseline possible as well.
    function course(left: number, right: number, low: number, high: number, d: number,
      depth: number, bays: Bay[], mat: Material) {
      const spans = new Set([low, high, ...bays.flatMap(b => [b[2], b[3]])]);
      const edges = [...spans].filter(y => y >= low && y <= high).sort((a, b) => a - b);
      for (let i = 1; i < edges.length; i++) {
        const bottom = edges[i - 1], top = edges[i];
        const fill = (x: number, end: number) => {
          if (end - x > .001) box((x + end) / 2, (top + bottom) / 2, d - depth / 2, end - x, top - bottom, depth, mat);
        };
        let cursor = left;
        const openings = bays.filter(b => b[2] < top && b[3] > bottom).sort((a,b) => a[0] - b[0]);
        for (const [u, w] of openings) {
          fill(cursor, u - w / 2);
          cursor = u + w / 2;
        }
        fill(cursor, right);
      }
    }

    function sash(u: number, y: number, d: number, w: number, h: number, glazing: Material,
      n = 2, levels: number[] = [.68], frame = .061) {
      box(u, y, d - .036, w + .04, h + .03, .066, glazing);
      moulding(u, y, d + .014, w - frame * 2, h - frame * 2, .115, m.iron, frame);
      for (let j = 1; j < n; j++) box(u - w / 2 + j * w / n, y, d + .047, frame * .66, h - frame * 2, .066, m.black);
      for (const v of levels) box(u, y + (v - .5) * h, d + .045, w - frame * 2, frame * .79, .083, m.iron);
    }
    return { f, add, box, line, prism, disc, moulding, course, sash };
  }

  return { g, finish, m, font, view, front: view(river) };
}
export type Chartered = ReturnType<typeof charteredKit>;
export type Elevation = Chartered['front'];
