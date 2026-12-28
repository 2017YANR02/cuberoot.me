import * as THREE from 'three';
import { onFace, panel, planPoint, type Face } from './space-shanghai-block';
import type { CityGeometry } from './space-shanghai-geometry';

type Mat = THREE.Material;
type Materials = {
  stone: Mat; buff: Mat; trim: Mat; lintel: Mat; rebate: Mat; wash: Mat;
  sheet: Mat; sash: Mat; grille: Mat; iron: Mat; lens: Mat;
};

// The two attic pavilions, small terrace windows, balcony rails and
// plinth lighting have been individually aligned in the Blender source.
export function customsAttic(g: CityGeometry, front: Face, back: Face, materials: Materials) {
  const { stone, buff, trim, lintel, rebate, wash, sheet, sash, grille, iron, lens } = materials;
  const box = (f: Face, x: number, y: number, d: number, w: number, h: number, t: number, m: Mat) =>
    panel(g, f, [w, h, t], [x, y, d], m);
  // The river wall meets two different OSM edges at its ends. Close
  // the open cuts up to the cornice without extending the frontage or
  // obstructing either return's first column of windows.
  for (const [s, edge, wall] of [[-1, -20.35, -20.202], [1, 17.626, 16.26]]) {
    const returnPlan = [[wall - s * .167, 3.051], [wall, 3.051], [edge, 4.436],
      [edge, 5.186], [wall - s * .167, 5.186]];
    g.extrude({ points: returnPlan.map(([u, d]) => planPoint(front, u, d)) }, 31.647, -.467, stone);
    for (const [y, h, width] of [[6.655, .191, .095], [7.261, .168, .079],
      [10.738, .159, .062], [29.387, .193, .112], [30.621, .132, .215]]) {
      const points = returnPlan.map(([u, d], i) =>
        planPoint(front, i === 0 || i === 4 ? u : u + s * width, d + width));
      g.extrude({ points }, h, y - h / 2, trim);
    }
  }
  // A stone soffit under the projecting tower. The old cut for the attic
  // left a gap from its cornice (d=2.61) to the east tower wall (d=7.25).
  box(front, 0, 34.545, 4.792, 14.492, .267, 4.895, lintel);
  box(front, 0, 34.491, 5.324, 14.564, .146, 4.048, trim);
  box(front, 0, 33.636, 4.801, 14.438, 1.562, 4.726, stone);
  box(front, 0, 32.929, 5.034, 14.514, .159, 4.496, trim);
  box(front, 0, 33.085, 7.213, 14.513, .087, .334, wash);
  box(front, 0, 34.012, 7.181, 14.464, .111, .109, trim);
  box(front, 0, 35.364, 7.925, 14.703, .136, .046, wash);
  for (const x of [-3.805, 0, 3.805]) {
    box(front, x, 33.858, 7.222, .216, .193, .199, sheet);
    box(front, x, 33.765, 7.252, .147, .027, .123, lens);
  }
  for (const s of [-1, 1]) {
    box(front, s * 6.28, 34.319, 5.293, 1.751, .201, 3.923, buff);
    box(front, s * 6.28, 34.121, 5.183, 1.595, .223, 3.772, stone);
  }
  // Offset end pavilions do not share the tower centreline. Each return
  // closes its own opening without extending across the arched windows.
  for (const [x, d, s] of [[11.138, 5.948, 1], [-12.752, 6.198, -1]]) {
    const end = x + .681 * s, start = 7.205 * s;
    const mid = (start + end) / 2, span = Math.abs(end - start);
    box(front, x + .397 * s, 32.817, 2.434, .858, 3.431, .309, stone);
    box(front, x + .765 * s, 32.834, (2.39 + d) / 2, .244, 3.419, d - 2.31, stone);
    box(front, mid, 34.513, 3.96, span + .047, .246, 3.282, trim);
    box(front, mid, 34.368, 4.137, span + .044, .117, 2.644, wash);
    box(front, mid, 34.269, 4.245, span + .032, .113, 2.227, rebate);
    box(front, x + .659 * s, 31.191, 4.216, .837, .171, 3.699, stone);
  }

  // Clear the five small original terrace lights. Their piers carry
  // the projecting soffit, with the wash strongest just under the lip.
  for (let i = 0; i < 6; i++) {
    const x = -11.362 + i * 4;
    const pier = new THREE.BoxGeometry(2.398, 1.644, 1.282);
    const { position, normal, uv } = pier.attributes;
    for (let k = 0; k < position.count; k++) {
      if (normal.getZ(k) > .5) uv.setXY(k, 256 + position.getX(k), 255.216 + position.getY(k));
    }
    onFace(g, front, pier.translate(x, 32.048, 3.117), stone);
    box(front, x, 32.719, 3.808, 2.515, .17, .351, trim);
    box(front, x, 32.817, 3.911, 2.57, .103, .341, buff);
    box(front, x, 32.617, 3.836, .504, .043, .087, lens);
  }

  // The openings are not centred on the clock, and the two balconies
  // differ in depth by 25 cm. Reuse the old centre mullion and two rails.
  for (const [x, d, span] of [[15.088, 6.248, 6.65], [-16.972, 6.498, 7.19]]) {
    const out = Math.sign(x);
    // The projecting corners taper back to the street wall. Leave the
    // old balcony, handrail and spotlight lenses in front of each sill.
    for (const [y, drop, along, reach] of [[31.102, .178, .406, .087],
      [30.932, .183, .256, -.106], [30.786, .141, .112, -.251]]) {
      box(front, x - out * .062, y, 4.659, span + along * 2, drop, 2 * (d + reach - 4.659), trim);
    }
    const pane = new THREE.Shape();
    pane.moveTo(x - .816, 31.644);
    pane.lineTo(x + .816, 31.644);
    pane.absarc(x, 34.04, .816, 0, Math.PI, false);
    pane.closePath();
    onFace(g, front, new THREE.ShapeGeometry(pane, 16).translate(0, 0, d - .572), grille);
    for (const k of [1, 2, 4, 5]) {
      const a = k * Math.PI / 6;
      g.beam(front(x, 34.04, d - .531), front(x + .816 * Math.cos(a),
        34.04 + .816 * Math.sin(a), d - .531), .032, iron);
    }
    for (const sign of [-1, 1]) {
      const u = x + sign * 1.133;
      box(front, x + sign * .822, 32.832, d - .326, .048, 2.432, .642, lintel);
      box(front, u, 35.158, d + .293, .333, .163, .298, trim);
      box(front, u, 34.984, d + .226, .271, .204, .246, lintel);
      box(front, u, 34.804, d + .216, .213, .213, .183, buff);
      box(front, u, 32.413, d + .382, .108, .117, .125, sheet);
      g.add(new THREE.SphereGeometry(.085, 10, 5), sash, front(u, 32.525, d + .382));
      for (const y of [32.742, 33.407]) {
        box(front, x + sign * .404, y, d - .51, .791, .037, .041, sash);
      }
    }
    for (const [y, depth, extra] of [[37.129, .356, .204], [38.01, .417, .277], [38.53, .247, .152]]) {
      box(front, x, y, d + depth, span + extra, .092, .047, wash);
    }
  }

  // Eleven recessed squares read across the front in Shanghai Daily's
  // September 2025 frame. The shallow new frieze clears the original nine.
  box(front, 0, 42.253, 7.381, 10.461, 1.034, .317, rebate);
  box(front, 0, 41.737, 7.398, 10.487, .121, .423, trim);
  box(front, 0, 41.903, 7.381, 10.403, .176, .316, buff);
  for (let k = -5; k <= 5; k++) {
    const x = k * .939;
    box(front, x, 42.27, 7.532, .901, .847, .069, lintel);
    box(front, x, 42.27, 7.576, .638, .591, .077, buff);
    for (const s of [-1, 1]) {
      box(front, x + s * .414, 42.27, 7.582, .092, .826, .083, trim);
      box(front, x, 42.27 + s * .38, 7.577, .749, .095, .089, trim);
    }
  }

  // The paired piers at the river edge retain their original square
  // coffers. Return the stone down the sides and finish all four corners
  // with the ribbed metal caps visible from the promenade and from above.
  function attic(f: Face, river: boolean) {
    for (const s of [-1, 1]) {
      const x = s * 6.1;
      box(f, x, 43.88, 6.415, 1.795, 1.288, 1.658, stone);
      if (!river) {
        box(f, x, 39.52, 7.359, 1.8, 10.159, .435, stone);
        box(f, x, 34.729, 7.338, 1.987, .372, .706, trim);
        for (const [y, w, h, d] of [[43.061, 2.07, .144, 7.805], [43.898, 2.13, .183, 7.855],
          [44.338, 2.43, .286, 7.98], [44.597, 2.04, .187, 7.81]]) {
          box(f, x, y, 7.5, w, h, (d - 7.5) * 2, trim);
        }
        for (const shift of [-.56, 0, .56]) {
          box(f, x + shift, 43.486, 7.617, .506, .502, .129, lintel);
          box(f, x + shift, 43.486, 7.686, .396, .392, .065, buff);
        }
      }
      box(f, x, 43.892, 6.416, 2.121, .168, 1.683, trim);
      box(f, x, 44.335, 6.418, 2.401, .264, 1.842, wash);
      box(f, x, 44.329, 7.976, 2.436, .217, .053, wash);
      for (const sign of [-1, 1]) {
        box(f, x + sign * 1.211, 44.329, 7.467, .041, .216, 1.041, wash);
      }
      box(f, x, 44.589, 6.455, 2.013, .19, 1.74, trim);
      box(f, x, 44.75, 6.733, 1.838, .152, 1.804, sheet);
      box(f, x, 44.92, 6.737, 1.961, .224, 1.918, sash);
      for (let k = -4; k <= 4; k++) {
        box(f, x + k * .202, 44.918, 7.697, .029, .209, .032, sheet);
        box(f, x + s * .984, 44.918, 6.737 + k * .202, .03, .208, .029, sheet);
      }
      box(f, x, 45.057, 6.737, 2.041, .069, 1.998, sheet);
    }
  }
  attic(front, true);
  attic(back, false);
}
