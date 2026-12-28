import * as THREE from 'three';
import { both, pi, samples, type Studio } from './space-bund-regent-interiors-kit';
import type { Vec3 } from './space-state';

// Reserve the denser vertex-lighting grid for exposed walls and floors.
export function plain(k: Studio, mat: THREE.Material, x: number, y: number, z: number,
  width: number, height: number, depth: number) {
  k.add(mat, new THREE.BoxGeometry(width, height, depth), x, y, z);
}

export function sheet(k: Studio, mat: THREE.Material, nx: number, ny: number,
  evaluate: (u: number, v: number) => Vec3) {
  const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position;
  for (let i = 0; i < p.count; ++i) p.setXYZ(i, ...evaluate(.5 + p.getX(i), .5 - p.getY(i)));
  g.computeVertexNormals();
  k.add(mat, g);
}

export function spots(k: Studio, height: number, positions: number[][]) {
  for (const [x, z] of positions) {
    k.disc(k.m.smoke, x, height - .006, z, .041, .012, .041, 1, 10);
    k.disc(k.m.wick, x, height - .013, z, .025, .006, .025, 1, 8);
  }
}

// Each frame contains a new composition in the palette of the hotel prints.
// The irregular ribbons have finite tips even after the Blender vertex weld.
export function artwork(k: Studio, w: number, h: number, type: 'river' | 'seal' | 'ink') {
  const { m, strip } = k;
  plain(k, m.wenge, 0, 0, .018, w, h, .036);
  plain(k, m.silk, 0, 0, .037, w - .032, h - .032, .01);
  const ink = (mat: THREE.Material, path: number[][], width: number, depth: number, phase: number) => {
    const pts = path.map(([x, y]) => new THREE.Vector2(x * w, y * h));
    const arc = new THREE.SplineCurve(pts);
    strip(mat, 22, (u, high) => {
      const p = arc.getPoint(u), t = arc.getTangent(u);
      const r = width * (.17 + .83 * Math.sin(pi * u) ** .5) *
        (1 + .11 * Math.cos(45 * u + phase) + .16 * Math.cos(26 * u - phase));
      return [p.x - t.y * r * (high ? 1 : -1), p.y + t.x * r * (high ? 1 : -1), depth];
    });
  };
  if (type === 'ink') {
    // Mist over the water, a silhouette and a few dry brush marks.
    for (let i = 0; i < 8; i++) {
      const b = -.22 + .035 * i;
      k.tone(.69 + .03 * i, () => ink(m.washed, [[-.41,b],[.01,b+.06],[.404,b+.011]],
        .019, .043 + .00035 * i, i));
    }
    ink(m.smoke, [[-.39,-.185],[-.16,-.134],[.07,-.04],[.412,.023]], .021, .046, .3);
    ink(m.wenge, [[-.364,-.237],[-.125,-.183],[.062,-.2],[.304,-.095]], .016, .0466, 2.3);
    ink(m.piano, [[-.23,.104],[-.118,.21],[-.043,.187],[.09,.145]], .028, .0472, 3.3);
    ink(m.piano, [[-.101,.205],[-.068,.069],[-.098,-.084],[.082,-.164]], .053, .0478, 1.3);
    ink(m.wenge, [[-.17,-.251],[.028,-.179],[.229,-.202]], .014, .0484, 2.2);
    plain(k, m.cabernet, w * .319, -.277 * h, .044, .028, .033, .003);
  } else if (type === 'seal') {
    for (const s of both) {
      ink(m.smoke, [[-.091,.244*s],[-.095,.414*s],[.107,.385*s],[.084,.221*s],[.095,.064*s],[-.122,.039*s],[-.09,.28*s]],
        .043, .044, .5 + s);
      ink(m.wenge, [[-.042,.334*s],[-.029,.269*s],[-.104,.045*s]], .012, .045, s);
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const d = .014 * i;
      k.tone(.64 + .028 * i, () => ink(i % 3 ? m.aqua : m.grey,
        [[-.447,-.377+d],[.018,-.27+d*.41],[.21,-.104+d],[.431,.317-d*.22]],
        .017 + .005 * Math.cos(46 * i), .043 + .00038 * i, 8 * d));
    }
    // Concentric ink ripples on rice paper.
    for (let j = 0; j < 3; ++j) for (let i = 0; i < 6; ++i) {
      strip(i % 2 ? m.aqua : m.grey, 29, (u, high) => {
        const r = .026 + .0178 * i + (high ? -.003 : .003) + .0018 * Math.sin(22 * u + i);
        const a = u * 5.8 + i * 1.21;
        return [w * (-.195 + j * .223) + r * Math.cos(a),
          h * (-.344 + j * j * .13) + r * .62 * Math.sin(a), .049 + .00056 * j];
      });
    }
  }
}

// A tapered silk shade on a counterbalanced two-link arm. Desk face is +Z.
export function taskLamp(k: Studio, x: number, y: number, z: number, sign: number) {
  const { m, place, rod, ball, disc, turn } = k;
  place(x, y, z, 0, () => {
    disc(m.smoke, 0, .013, 0, .112, .026, .112, .95, 20);
    for (const s of both) {
      rod(m.silver, [.012*s,.022,0], [.038*sign+.012*s,.671,0], .011);
      rod(m.silver, [.038*sign,.671,.011*s], [.603*sign,.854,.011*s], .011);
    }
    rod(m.silver, [.603*sign,.854,0], [.663*sign,1.014,0], .017);
    rod(m.smoke, [.603*sign,.854,0], [.616*sign,.774,0], .028);
    ball(m.silver, .038*sign, .671, 0, .038, .038, .038, 8);
    ball(m.smoke, .603*sign, .854, 0, .022, .022, .026, 8);
    turn(m.glow, .616*sign, .521, 0, [[.175,0],[.177,.018],[.118,.245],[.116,.259],[.006,.259]], 1, 22);
    disc(m.silk, .616*sign, .532, 0, .171, .01, .171, 1, 22);
    disc(m.wick, .616*sign, .521, 0, .044, .017);
  });
}

// A continuous steam-bent horseshoe arm and three raking back stiles.
export function roundChair(k: Studio) {
  const { m, rod, tube, add } = k;
  const arm = (a: number): Vec3 => [.292 * Math.sin(a), .812 + .117*Math.cos(a), -.281*Math.cos(a)];
  tube(m.piano, samples(16, f => arm(4.41*(f-.5))), .021, 29);
  for (const s of both) {
    rod(m.piano, [.261*s,.009,.201], [.235*s,.463,.19], .033, .032, false);
    rod(m.piano, [.239*s,.009,-.23], [.21*s,.443,-.19], .034, .034, false);
    rod(m.piano, [.238*s,.452,.189], arm(2.11*s), .028);
    rod(m.piano, [.21*s,.443,-.19], arm(.83*s), .026);
    rod(m.piano, [.249*s,.128,-.216], [.25*s,.128,.209], .019, .027, false);
    rod(m.piano, [-.242,.155,.215*s], [.242,.155,.215*s], .021, .027, false);
  }
  sheet(k, m.piano, 4, 9, (u, v) =>
    [(u-.5)*(.081+.031*v), .928-v*.481, -.28+.07*v+.046*Math.sin(v*pi)+.017*Math.sin(u*pi)]);
  add(m.piano, new THREE.CylinderGeometry(.249,.249,.046,24).scale(1.105,1,.968), 0,.439,0);
  k.disc(m.wenge, 0, .466, 0, .238, .012, .214, 1, 20);
}

export function hotelTV(k: Studio, x: number, y: number, z: number, heading: number) {
  const { m, place, box, disc } = k;
  place(x, y, z, heading, () => {
    box(m.smoke, 0, .013, 0, .454, .026, .239, .011);
    plain(k, m.piano, 0, .094, -.036, .081, .162, .05);
    box(m.piano, 0, .411, 0, 1.102, .633, .047, .013);
    plain(k, m.aqua, 0, .416, .0248, 1.078, .597, .003);
    disc(m.silver, .449, .102, .028, .0024, .004, .0024, 1, 6);
  });
}
