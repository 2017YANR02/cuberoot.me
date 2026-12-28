import * as THREE from 'three';
import { bundFlag } from './space-bund-flag';
import { onFace, type Face, type Point } from './space-shanghai-block';
import type { Vec3 } from './space-state';
import { range, sides, type Mat, type Council } from './space-bund-council-kit';

export function facade(k: Council) {
  const {
    g, finish, east, half, pitch, joint, wing, apron,
    box, slab, strip, turned, section, storeys, planting,
    stone, lintel, reveals, plinth, pewter,
  } = k;

  // The intermediate floor band stops at the two stone returns. The upper
  // cornice has corbels, a shaded soffit and the parapet set behind its rim.
  function cornice(f: Face, centre: number, w: number, z: number, y: number, teeth: number) {
    const band = (h: number, rise: number, projection: number, m: Mat) =>
      box(f, centre, y + rise, z + projection / 2 - .054, w - .06 + projection * .1, h, projection + .09, m);
    band(.078, -.496, .147, stone);
    band(.18, -.38, .075, reveals);
    band(.134, -.238, .409, plinth);
    band(.196, -.082, .56, lintel);
    band(.058, .044, .497, pewter);
    const dx = w / teeth;
    for (const i of range(teeth)) {
      const x = centre + (i - (teeth - 1) / 2) * dx;
      box(f, x, y - .424, z + .143, .315, .312, .418, stone);
      box(f, x, y - .565, z + .117, .237, .083, .343, lintel);
    }
  }

  const mainXs = range(7).flatMap(i => sides.map(t => (i - 3) * pitch + t * .867));
  const shoulder = .025;
  storeys(east, -joint, joint, apron, mainXs, 'centre', 23.12);
  cornice(east, 0, joint * 2, apron, 22.05, 43);
  slab(0, 17.555, -.101, joint * 2, .404, .244, stone);
  slab(0, 17.364, -.068, joint * 2, .082, .302, reveals);
  slab(0, 17.787, -.019, joint * 2, .102, .412, lintel);
  slab(0, 17.892, -.088, joint * 2, .087, .259, stone);
  slab(0, 22.617, -.269, joint * 2 + .08, 1.083, .382, stone);
  slab(0, 23.172, -.277, joint * 2 + .104, .125, .5, lintel);

  for (const s of sides) {
    const x = s * (half + joint) / 2;
    const left = x - wing / 2, right = x + wing / 2;
    const xs = [-2.608, -1.01, 1.01, 2.608].map(offset => x + offset);
    storeys(east, left, right, shoulder, xs, 'wing', 27.12);
    // Close the short return between the two facade planes.
    const u = s * joint;
    const outside = s === 1 ? apron : shoulder, inside = s === 1 ? shoulder : apron;
    strip(east(u, 5.91, outside), east(u, 5.91, inside), east(u, 26.2, inside), east(u, 26.2, outside), stone);
    cornice(east, x, wing, shoulder, 22.07, 13);
    slab(x, 17.51, .121, wing - .026, .279, .33, stone);
    slab(x, 17.738, .172, wing - .013, .18, .438, lintel);
    slab(x, 17.894, .104, wing - .027, .143, .315, plinth);
    for (const t of sides) {
      // Three recessed spandrels sit between tall, finely outlined jambs.
      const bay = x + t * 1.809;
      for (const j of range(3)) {
        const y = 9.797 + j * 3.85;
        slab(bay, y, .044, 2.936, 1.04, .058, stone);
        for (const q of sides) {
          slab(bay, y + q * .474, .093, 2.771, .049, .069, lintel);
          slab(bay + q * 1.365, y, .085, .042, .91, .052, lintel);
        }
      }
      const upright = x + t * (wing / 2 - .708);
      slab(upright, 11.96, .101, 1.35, 11.53, .217, stone);
      for (const q of sides) slab(upright + q * .583, 12.07, .207, .054, 10.79, .057, lintel);
      slab(upright, 19.796, .163, 1.37, 3.707, .302, stone);
      slab(upright, 19.81, .301, 1.014, 3.194, .095, plinth);
      slab(upright, 19.823, .357, .902, 3.073, .092, stone);
      for (const j of range(6)) {
        const y = 18.259 + j * .566;
        for (const q of sides) slab(upright + .613 * q, y, .298, .216, .501, .205, lintel);
      }
      // Tapered drops under the wing consoles and a second, narrower cap.
      section(east, [[upright - .425, 17.37], [upright + .425, 17.37],
        [upright + .332, 16.088], [upright - .332, 16.088]], .204, .17, stone);
      slab(upright, 17.343, .321, .996, .218, .302, lintel);
      slab(upright, 16.076, .281, .79, .143, .261, lintel);
      slab(upright, 15.947, .261, .58, .131, .191, plinth);
      slab(upright, 23.863, .064, 1.296, 3.27, .15, stone);
      slab(upright, 26.36, .08, 1.193, .775, .17, stone);
      for (const q of sides) slab(upright + q * .425, 26.36, .182, .07, .659, .138, lintel);
      slab(upright, 26.339, .173, .661, .516, .088, plinth);
      slab(upright, 26.339, .226, .502, .401, .038, stone);
    }
    slab(x, 13.954, .079, .546, 15.006, .134, stone);
    for (const t of sides) slab(x + .239 * t, 13.975, .155, .054, 14.803, .087, lintel);
    slab(x, 25.612, .082, wing - .049, .214, .298, stone);
    slab(x, 25.795, .196, wing - .014, .169, .489, lintel);
    slab(x, 25.921, .129, wing - .021, .081, .317, pewter);
    slab(x, 26.966, -.094, wing - .03, .152, .436, lintel);
    slab(x, 27.184, -.11, wing - 2.489, .478, .49, stone);
    slab(x, 27.484, -.1, wing - 2.324, .13, .549, lintel);
    for (const dx of [-2.609, -1.012, 1.012, 2.609]) slab(x + dx, 26.261, .058, .979, .063, .085, reveals);
  }

  // The two stone balconies over the third floor have pierced rails
  // with six eight-spoke wheels between the square corner posts.
  for (const s of sides) {
    const x = s * 2 * pitch;
    slab(x, 14.128, .305, 4.631, .219, 1.098, stone);
    slab(x, 14.256, .297, 4.842, .089, 1.182, lintel);
    slab(x, 14.385, .693, 4.386, .147, .245, stone);
    slab(x, 15.096, .698, 4.5, .128, .239, lintel);
    for (const t of sides) {
      const u = x + t * 2.043;
      slab(u, 14.765, .698, .363, .974, .353, stone);
      slab(u, 15.226, .687, .444, .097, .401, lintel);
      slab(u, 14.788, .234, .224, .696, .679, stone);
      slab(u, 15.113, .216, .312, .133, .734, lintel);
      const side: Face = (du, y, d = 0) => east(u + d, y, -du);
      section(side, [[.24, 14.02], [-.744, 14.02], [-.744, 13.78], [-.669, 13.663],
        [-.568, 13.586], [-.414, 13.478], [-.327, 13.4], [-.222, 13.25], [-.164, 13.081],
        [-.118, 12.792], [-.015, 12.651], [.253, 12.651]], -.203, .406, stone);
      slab(u, 14.012, .253, .534, .176, 1.029, lintel);
      slab(u, 12.638, -.037, .425, .143, .376, lintel);
      for (const q of sides) {
        const wheel = new THREE.TorusGeometry(.112, .022, 5, 12).translate(-.52, 13.814, q * .205);
        onFace(g, side, wheel, lintel);
      }
    }
    for (const i of range(6)) {
      const cx = x + (i - 2.5) * .625;
      const point = (r: number, angle: number): Vec3 =>
        east(cx + r * Math.cos(angle), 14.749 + r * Math.sin(angle), .708);
      for (const j of range(8)) {
        const angle = j * Math.PI / 4;
        const r = j % 2 ? .373 : .295;
        g.beam(point(.067, angle), point(r, angle), .078, stone, .087);
        g.beam(point(.211, angle), point(.211, angle + Math.PI / 4), .044, lintel, .06);
      }
      slab(cx, 14.749, .716, .159, .159, .147, lintel);
      if (i !== 5) slab(cx + .3125, 14.742, .697, .067, .635, .148, stone);
    }
    planting(x, 15.056, .493, 3.81, s + 859);
  }

  // Low oval cartouche and scrolled shoulders at the foot of the flagstaff.
  for (const s of sides) {
    const pts: Point[] = [[.175, 22.29], [1.819, 22.29], [1.819, 22.577], [1.413, 22.665],
      [1.02, 22.826], [.819, 23.056], [.7, 23.476], [.565, 23.577], [.432, 23.341]];
    section(east, pts.map(([x, y]) => [s * x, y]), -.146, .229, stone);
    for (let i = 0; i < 5; i++) {
      const angle = .462 * i;
      const leaf = new THREE.SphereGeometry(.096, 8, 5).scale(.93, 1.831, .64)
        .rotateZ(-s * (.61 + angle * .27)).translate(s * (.619 + .253 * Math.cos(angle)),
          22.945 + .337 * Math.sin(angle), .102);
      onFace(g, east, leaf, lintel);
    }
  }
  const oval = new THREE.SphereGeometry(1, 22, 10).scale(.463, .686, .133).translate(0, 23.022, .115);
  onFace(g, east, oval, stone);
  for (const r of [.48, .573]) {
    const trim = new THREE.TorusGeometry(r, .043, 6, 32).scale(1, 1.411, 1).translate(0, 23.022, .126);
    onFace(g, east, trim, lintel);
  }
  turned(0, 23.676, .025, [[.147, 0], [.19, .075], [.121, .172], [.153, .246], [.04, .322]], lintel);
  bundFlag(g, finish, east(0, 22.022, -.705), 6.875, 2.29, .042);
}
