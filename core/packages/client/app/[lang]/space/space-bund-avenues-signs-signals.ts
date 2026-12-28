import * as THREE from 'three';
import type { Face } from './space-shanghai-block';
import { pivot, type SignKit } from './space-bund-avenues-signs-kit';

// The vehicle routes move continuously. Model one coherent through phase.
// Walk signals across the main road are red. Across Guangdong Road they are
// green, parallel to traffic. Leave the countdown windows unnumbered.
export function heads(kit: SignKit) {
  const { g, dark, rubber, alloy, graphite, white, stop, go, plate, box, add, disc, ink, print } = kit;
  const hood = (f: Face, r: number, depth: number) => {
    // Open bottom and rolled edge. Extend the top over the glazing so the
    // light remains visible from below and disappears from high viewpoints.
    const profile = [[r, -.009], [r, depth], [r - .009, depth], [r - .009, -.007]];
    // Keep the rim sharp. Averaging its normals with both cylindrical
    // surfaces would make the narrow front edge shade inside out.
    for (let band = 0; band < 3; band++) {
      const points = profile.slice(band, band + 2).map(([a, b]) => new THREE.Vector2(a, b));
      const visor = new THREE.LatheGeometry(points, 10, Math.PI * .5 - .23, Math.PI + .46)
        .rotateX(Math.PI / 2);
      const p = visor.getAttribute('position');
      for (let i = 0; i < p.count; ++i) {
        if (p.getZ(i) > depth / 2) p.setZ(i, depth * (.53 + .47 * p.getY(i) / r));
      }
      visor.computeVertexNormals();
      add(f, visor, [0, 0, 0], rubber);
    }
  };

  const figure = (f: Face) => {
    disc(f, .022, [0, .093, 0], stop, 12);
    ink(f, [[-.033,.063],[.033,.063],[.047,.048],[.047,-.015],[.033,-.015],
      [.031,.027],[.026,.027],[.026,-.108],[.006,-.108],[.004,-.018],
      [-.004,-.018],[-.006,-.108],[-.026,-.108],[-.026,.027],[-.031,.027],
      [-.033,-.015],[-.047,-.015],[-.047,.048]], [0, 0, 0], stop);
  };

  function camera(f: Face, x: number, beam: number) {
    box(f, [.061, .146, .065], [x, beam - .095, 0], alloy);
    add(f, new THREE.CylinderGeometry(.053, .118, .129, 12), [x, beam - .197, 0], white);
    add(f, new THREE.SphereGeometry(.105, 12, 4, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
      [x, beam - .255, 0], dark);
  }

  function monitor(pole: Face) {
    const p = pivot(pole, 0, 0, 0, Math.PI / 2);
    box(p, [2.367, .128, .134], [-1.192, 5.862, 0], graphite);
    box(p, [.191, .303, .242], [-.121, 5.862, 0], graphite);
    camera(p, -1.68, 5.862);
    box(p, [.34, .047, .056], [-.165, 3.314, 0], graphite);
    box(p, [.171, .087, .131], [-.286, 3.374, 0], alloy);
    disc(p, .034, [-.286, 3.374, .068], dark, 10);
  }

  function traffic(pole: Face, reach: number, equipment: 'plain' | 'camera' | 'array') {
    // On each pavement the mast's positive u follows traffic. A quarter
    // turn faces the driver, with negative x now above the carriageway.
    const f = pivot(pole, 0, 0, 0, Math.PI / 2);
    add(f, new THREE.CylinderGeometry(.121, .127, .32, 12), [0, 5.918, 0], graphite);
    plate(f, [.081, .35, .235], .031, [-.134, 5.925, 0], graphite);
    g.beam(f(-.155, 5.92), f(-reach - .102, 6.261), .159, graphite, .155);
    g.beam(f(-.16, 5.824), f(-.645, 5.966), .043, graphite, .153);
    box(f, [.145, .245, .223], [-reach, 6.265, 0], graphite);
    box(f, [.065, 1.233, .068], [-reach, 6.264, .145], alloy);
    for (const y of [5.686, 6.845]) {
      box(f, [.12, .056, .119], [-reach, y, .189], graphite);
    }
    const h = pivot(f, -reach, 6.264, .32);
    plate(h, [.455, 1.34, .165], .042, [0, 0, -.014], graphite);
    plate(h, [.489, 1.383, .027], .052, [0, 0, .069], white);
    plate(h, [.455, 1.348, .019], .044, [0, 0, .089], rubber);
    for (const row of [-1, 0, 1]) {
      const y = row * .443;
      const lens = pivot(h, 0, y, .1);
      if (row === 0) {
        // A dormant rectangular countdown window occupies the centre.
        box(lens, [.313, .342, .016], [0, 0, .002], graphite);
        box(lens, [.288, .315, .011], [0, 0, .01], dark);
        continue;
      }
      disc(lens, .172, [0, 0, 0], dark, 20);
      add(lens, new THREE.RingGeometry(.154, .163, 20), [0, 0, .004], graphite);
      if (row === -1) {
        disc(lens, .149, [0, 0, .005], go, 24);
      }
      hood(lens, .18, .274);
    }
    for (const side of [-1, 1]) for (const y of [-.45, 0, .45]) {
      box(h, [.026, .086, .047], [side * .231, y, -.016], graphite);
    }
    if (equipment !== 'plain') {
      const d = reach * (equipment === 'array' ? .706 : .55);
      camera(f, -d, 5.92 + .341 * (d - .155) / (reach - .053));
    }
    if (equipment === 'array') {
      for (const [x, y] of [[-2.96,6.217],[-2.45,6.166],[-2.061,6.127]]) {
        box(f, [.058, .173, .058], [x, y + .118, 0], graphite);
        add(f, new THREE.BoxGeometry(.154, .11, .286).rotateX(.172), [x, y + .249, 0], graphite);
        add(f, new THREE.CylinderGeometry(.045, .046, .047, 10).rotateX(Math.PI / 2),
          [x, y + .222, .145], dark);
      }
    }
  }

  function pedestrian(f: Face) {
    for (const y of [2.404, 3.033]) {
      box(f, [.052, .06, .169], [0, y, .136], graphite);
    }
    const h = pivot(f, 0, 2.72, .278);
    plate(h, [.348, .755, .163], .029, [0, 0, 0], graphite);
    plate(h, [.371, .787, .022], .04, [0, 0, .082], rubber);
    for (const side of [-1, 1]) {
      const lens = pivot(h, 0, side * .19, .097);
      disc(lens, .146, [0, 0, 0], dark, 16);
      hood(lens, .154, .178);
      if (side > 0) figure(pivot(lens, 0, 0, .005));
    }
  }

  function walking(f: Face) {
    disc(f, .02, [.024, .089, 0], go, 12);
    ink(f, [[-.052,.044],[.011,.065],[.028,.059],[.043,.02],[.069,.005],[.061,-.008],
      [.027,.009],[.018,.025],[.004,-.009],[.05,-.05],[.052,-.103],[.032,-.103],
      [.029,-.058],[-.01,-.032],[-.026,-.071],[-.073,-.1],[-.084,-.084],[-.044,-.053],
      [-.03,.003],[-.017,.04],[-.04,.033],[-.056,.003],[-.068,.009]], [0, 0, 0], go);
  }

  // Paired warning columns have several distinct windows. The narrow
  // lateral LEDs let people on the approach see the phase edge-on.
  function warning(f: Face, crossStreet = false) {
    const led = crossStreet ? go : stop;
    plate(f, [.49, 3.17, .239], .023, [0, 1.555, 0], graphite);
    plate(f, [.454, 3.11, .016], .016, [0, 1.555, .12], rubber);
    for (const y of [2.928, 2.62, 2.312]) {
      box(f, [.238, .246, .018], [0, y, .133], dark);
      box(f, [.265, .018, .052], [0, y + .132, .148], graphite);
    }
    if (crossStreet) walking(pivot(f, 0, 2.312, .146));
    else figure(pivot(f, 0, 2.926, .146));
    box(f, [.264, .699, .012], [0, 1.787, .133], dark);
    disc(f, .031, [0, 1.973, .141], graphite, 12);
    disc(f, .022, [0, 1.973, .143], rubber, 12);
    disc(f, .004, [-.006, 1.98, .145], alloy, 8);
    box(f, [.341, 1.024, .012], [0, .866, .133], dark);
    for (const [i, row] of ['遵守', '交通', '信号'].entries()) {
      print(f, row, .272, .122, [0, 1.18 - .305 * i, .145], led);
    }
    // Pale skyline on the plinth of the column opposite No. 3.
    ink(f, [[-.218,0],[-.218,.079],[-.192,.079],[-.192,.046],[-.16,.046],[-.147,.104],
      [-.135,.119],[-.123,.104],[-.123,.137],[-.102,.137],[-.092,.028],[-.038,.028],
      [-.022,.115],[-.008,.081],[.004,.081],[.004,.045],[.051,.045],[.051,.143],
      [.078,.157],[.084,.124],[.096,.124],[.096,.091],[.111,.091],[.126,.246],
      [.144,.246],[.147,.059],[.179,.059],[.179,.168],[.208,.147],[.217,0]],
      [0, .005, .131], alloy);
    for (const [y, r] of [[.074,.02],[.156,.013]]) disc(f, r, [-.062, y, .133], alloy, 9);
    ink(f, [[-.085,0],[-.067,.072],[-.062,.216],[-.057,.072],[-.039,0]],
      [0, .009, .132], alloy);
    for (const side of [-1, 1]) {
      const panel = pivot(f, 0, 0, 0, side * Math.PI / 2);
      box(panel, [.095, 2.747, .01], [0, 1.634, .243], rubber);
      box(panel, [.032, 2.127, .009], [0, 1.675, .252], led);
    }
    // The service door and louvres face waiting pedestrians.
    const back = pivot(f, 0, 0, 0, Math.PI);
    plate(back, [.441, 2.549, .014], .015, [0, 1.45, .119], graphite);
    for (const h of [.527, 1.48, 2.439]) {
      for (let n = 0; n < 5; n++) {
        ink(back, [[-.143,0],[.143,0],[.143,.008],[-.143,.008]], [0, h + n * .02, .128], rubber);
      }
      disc(back, .01, [.194, h, .13], alloy, 7);
    }
  }
  return { traffic, monitor, pedestrian, warning };
}
