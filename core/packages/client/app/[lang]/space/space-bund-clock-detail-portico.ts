import * as THREE from 'three';
import type { Font } from 'three/addons/loaders/FontLoader.js';
import { onFace, panel, wordmark, type block, type Face, type Plan } from './space-shanghai-block';
import { heritageFinish } from './space-bund-heritage-finish';

type Kit = ReturnType<typeof block>;
type Mat = THREE.Material;
type Materials = {
  buff: Mat; trim: Mat; lintel: Mat; stone: Mat; sash: Mat; iron: Mat; tin: Mat;
  sheet: Mat; lens: Mat; copper: Mat;
};

// The 2025 front view records the ironwork and all three sets of plates.
// The 7 May 2026 Huangpu photograph shows the central pair swung aside.
export function customsPortico(g: Kit['g'], finish: Kit['finish'], font: Font, f: Face, m: Materials) {
  const letters = finish('door lettering', 0xeabd7d, .37, .39, .38);
  const paving = heritageFinish(finish('landing granite', 0xb0aa9b, .035, .82, .048), 'granite');
  const window = heritageFinish(finish('entry glazing', 0x44515b, .062, .35, .075), 'window');
  const door = heritageFinish(finish('bronze door leaves', 0x423430, .36, .51, .072), 'bronze');
  const box = (x: number, y: number, d: number, w: number, h: number, t: number, mat: Mat) =>
    panel(g, f, [w, h, t], [x, y, d], mat);
  const strut = (x: number, y: number, u: number, v: number, d: number, w: number, mat: Mat) =>
    g.beam(f(x, y, d), f(u, v, d), w, mat);
  const section = (outline: Plan, back: number, depth: number, mat: Mat, face = f) => {
    const shape = new THREE.Shape(outline.map(p => new THREE.Vector2(...p)));
    onFace(g, face, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, back), mat);
  };
  const signs = [-1, 1];
  // A previous cut left the original step fronts standing without their
  // upper surfaces. Keep the shafts on their old .25 m plinth and close
  // the landing back to the .30 m door sill, including the exposed ends.
  const stairs = [
    [3.779, -.258, 21.194], [3.492, -.081, 21.138], [3.218, .097, 21.074], [2.895, .275, 21.021],
  ];
  stairs.forEach(([edge, top, width], i) => {
    const low = i ? stairs[i - 1][1] - .019 : -.491;
    box(0, (top + low) / 2, (edge + .101) / 2, width, top - low, edge - .101, paving);
    box(0, top - .038, edge + .011, width + .009, .064, .037, m.buff);
    for (let j = -7; j <= 7; j++) {
      const back = i === stairs.length - 1 ? .139 : stairs[i + 1][0];
      box(j * 1.379, top, (edge + back) / 2, .009, .007, edge - back, m.sheet);
    }
  });
  for (const x of [-6, -2, 2, 6]) {
    for (const s of signs) {
      const u = x + s * .332;
      g.add(new THREE.CylinderGeometry(.122, .119, .028, 16), m.sash, f(u, .281, 1.936));
      g.add(new THREE.CylinderGeometry(.089, .093, .019, 16), m.lens, f(u, .298, 1.936));
    }
    for (const [y, r] of [[5.652, .532], [5.705, .541], [5.759, .568]]) {
      g.add(new THREE.TorusGeometry(r, .019, 5, 36).rotateX(Math.PI / 2), m.trim, f(x, y, .94));
    }
  }

  // Square coffers behind the Doric architrave. The suspended shades share
  // the existing time-of-day response and do not create extra spotlights.
  function porticoCeiling(x: number) {
    for (const u of [-.93, 0, .93]) for (const d of [-.206, .717]) {
      box(x + u, 6.041, d, .926, .108, .92, m.lintel);
      box(x + u, 5.985, d, .707, .04, .699, m.buff);
      for (const s of signs) {
        box(x + u + s * .388, 5.957, d, .092, .124, .84, m.trim);
        box(x + u, 5.962, d + s * .372, .696, .099, .092, m.trim);
      }
    }
    if (Math.abs(x) === 8) return;
    const d = .432;
    g.beam(f(x, 5.948, d), f(x, 5.176, d), .026, m.iron, .026, true);
    g.add(new THREE.CylinderGeometry(.056, .182, .126, 14), m.sash, f(x, 5.166, d));
    g.add(new THREE.SphereGeometry(.144, 14, 6).scale(1, .628, 1), m.lens, f(x, 5.117, d));
  }

  // Swing the grilles towards the river on the existing pins. The inner
  // pair opens into the vestibule, clear of the stone jambs and lintel.
  function leaf(x: number, side: number, grille: boolean): Face {
    if (x !== 0) return f;
    const pivot = grille ? 1.537 : 1.395, depth = grille ? .342 : -.571;
    const angle = grille ? 1.04 : -1.18, c = Math.cos(angle), s = Math.sin(angle);
    return (u, y, d = 0) => {
      const a = side * u - pivot, b = d - depth;
      return f(side * (pivot + a * c + b * s), y, depth - a * s + b * c);
    };
  }

  function doorhead(x: number) {
    const centre = Math.abs(x) < 7;
    // Reflections sit behind the transom grille, a full metre behind the
    // front gate. The deep returns, column splines and glass remain in situ.
    const base = centre ? 3.643 : 3.341;
    box(x, (5.88 + base) / 2, -.667, 3.087, 5.88 - base, .04, window);
    for (const y of [base, 5.542, 5.873]) box(x, y, -.564, 3.105, .066, .138, m.iron);
    for (let i = -6; i <= 6; i++) {
      box(x + i * .252, (5.89 + base) / 2, -.584, i % 3 === 0 ? .057 : .021, 5.91 - base, .069, m.sash);
    }
    for (const s of signs) {
      box(x + s * 1.491, 1.942, -.56, .124, 3.28, .171, door);
      const inner = leaf(x, s, false);
      panel(g, inner, [1.312, x === 0 ? 2.278 : 2.456, .044], [x + s * .739, x === 0 ? 1.457 : 1.532, -.571], window);
      panel(g, inner, [.098, x === 0 ? 2.272 : 2.44, .131], [x + s * .078, x === 0 ? 1.46 : 1.534, -.471], m.sash);
      panel(g, inner, [.035, .524, .06], [x + s * .142, 1.392, -.353], letters);
      panel(g, inner, [1.315, .316, .081], [x + s * .753, .475, -.501], door);
    }
    box(x, (base + 2.61) / 2, -.567, 3.102, base - 2.61, .165, door);
    if (!centre) return;
    section([[x - 1.247, 2.909], [x + 1.247, 2.909], [x, 3.255]], -.517, .128, m.iron);
    for (const [y, width, depth] of [[2.743, 2.18, -.419], [2.812, 2.289, -.399], [2.903, 2.49, -.369]]) {
      box(x, y, depth, width, .064, .188, m.sash);
    }
    for (const s of signs) {
      strut(x, 3.198, x + s * 1.061, 2.912, -.365, .044, door);
      strut(x, 3.279, x + s * 1.263, 2.94, -.336, .069, m.sash);
      strut(x, 3.341, x + s * 1.293, 2.991, -.355, .027, m.copper);
    }
    for (let j = -3; j <= 3; j++) {
      const a = j * .404;
      strut(x, 3.302, x + Math.sin(a) * .183, 3.302 + Math.cos(a) * .188, -.371, .037, m.sash);
    }
  }

  function gate(x: number) {
    const marked = Math.abs(x) < 7;
    for (const s of signs) {
      const outer = leaf(x, s, true);
      const bar: typeof box = (u, y, d, w, h, t, mat) => panel(g, outer, [w, h, t], [u, y, d], mat);
      const u = (distance: number) => x + s * distance;
      for (const a of [.042, .217, 1.52]) bar(u(a), 1.396, .281, .051, 2.114, .087, m.sash);
      for (let i = 0; i < 16; i++) bar(u(.132), .405 + i * .132, .283, .163, .023, .043, m.tin);
      for (const [y, h] of [[.352, .054], [.499, .038], [2.225, .037], [2.418, .056]]) {
        bar(u(.78), y, .292, 1.506, h, .1, m.sash);
      }
      for (const y of [.521, 2.187]) {
        box(u(1.577), y, .243, .169, .092, .163, m.sash);
        g.add(new THREE.CylinderGeometry(.037, .037, .132, 8), m.tin, f(u(1.537), y, .342));
      }
      for (let j = 0; j < 7; j++) {
        const v = .298 + j * .189;
        bar(u(v), 1.357, .257, .029, 1.715, .048, m.sash);
        bar(u(v + .016), 2.324, .306, .047, .16, .051, m.sash);
        if (j === 6) continue;
        bar(u(v + .103), 2.318, .334, .177, .028, .035, m.tin);
        bar(u(v + .095), .424, .322, .045, .126, .045, m.sash);
        if (marked) {
          const centre = u(v + .095);
          section([[centre - .067, 1.292], [centre, 1.112], [centre + .067, 1.292]], .278, .055, m.sash, outer);
        }
      }
      if (marked) {
        bar(u(.862), 1.405, .3, 1.265, .213, .046, door);
        for (const y of [1.107, 1.285, 1.524]) bar(u(.862), y, .334, 1.282, .027, .048, m.sash);
        wordmark(g, outer, font, s === -1 ? 'CUSTOM' : 'HOUSE', [u(.857), 1.406, .356],
          s === -1 ? 1.056 : .922, .153, letters, { weight: 0, depth: .032, spacing: .08, curveSegments: 2 });
      }
    }
  }
  for (const x of [-8, -4, 0, 4, 8]) {
    gate(x);
    doorhead(x);
    porticoCeiling(x);
  }

  // The five portals terminate in antae. Keep the two narrow outer
  // windows open in the rough-faced granite courses on the wings.
  for (const s of signs) {
    box(s * 14.742, -.176, .041, 8.518, .538, .288, m.lintel);
    box(s * 10.052, 3.17, .68, .854, 5.815, 1.159, m.stone);
    box(s * 11.594, 2.901, .423, 2.251, 6.737, .644, m.stone);
    for (const [y, width, edge] of [[.484, .977, 1.36], [5.724, .957, 1.332],
      [5.842, 1.026, 1.442], [6.018, 1.116, 1.568]]) {
      box(s * 10.052, y, edge / 2, width, .127, edge, m.trim);
    }
    for (let row = 0; row < 12; row++) {
      const y = -.238 + row * .518;
      const blockFace = (a: number, b: number) => {
        const depth = .221 + .013 * ((row * 7 + Math.round(a)) % 4);
        const section = new THREE.Shape([
          new THREE.Vector2(a * s, y - .183), new THREE.Vector2(b * s, y - .183),
          new THREE.Vector2(b * s, y + .183), new THREE.Vector2(a * s, y + .183),
        ]);
        const slab = new THREE.ExtrudeGeometry(section, {
          depth, bevelThickness: .066, bevelSize: .056, bevelSegments: 1,
        });
        onFace(g, f, slab.translate(0, 0, .166), row % 4 === 1 ? m.lintel : m.buff);
      };
      if (y + .25 < 1.35 || y - .25 > 4.72) blockFace(12.788, 18.94);
      else {
        blockFace(12.788, 15.005);
        blockFace(17, 18.94);
      }
    }
    box(s * 16, 1.301, .224, 2.129, .103, .573, m.trim);
    box(s * 16, 4.823, .224, 2.136, .256, .467, m.trim);
    for (const v of [-.82, .82]) box(s * 16 + v, 3.028, .13, .211, 3.371, .483, m.lintel);
  }
  box(0, 6.879, .776, 25.381, .876, .683, m.stone);
  for (const [y, w, d, h] of [[6.68, 25.423, 1.187, .075], [7.273, 25.715, 1.237, .087],
    [7.391, 25.939, 1.392, .144]]) box(0, y, d / 2, w, h, d, m.trim);
  for (const x of [-11.652, -9.774, -6, -2, 2, 6, 9.774, 11.652]) {
    box(x, 6.972, 1.121, .539, .614, .126, m.lintel);
    for (const shift of [-.18, 0, .18]) box(x + shift, 6.97, 1.198, .119, .604, .076, m.buff);
    for (const y of [6.647, 7.201]) {
      box(x, y, 1.224, .617, .067, .148, m.trim);
      for (let k = -2.5; k <= 2.5; k++) {
        g.add(new THREE.CylinderGeometry(.031, .038, .061, 8), m.buff, f(x + k * .092, y - .058, 1.252));
      }
    }
  }
}
