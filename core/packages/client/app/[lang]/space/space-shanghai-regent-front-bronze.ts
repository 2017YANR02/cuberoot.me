import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import {
  front, length, offsetPoint, onFace, panel, planPoint, ribbon, type Face, type Plan,
} from './space-shanghai-block';
import { arrival, cubic, move, pool, type Paint } from './space-bund-regent-kit';
import type { Vec3 } from './space-state';

// The 2025 event booklet shows the returns of the raised woven panel.
// Keep the existing 8 x 7 opal lenses, their concealed backlight and the
// surrounding stone piers. The short louvres project from the old backplate.
function blades(g: CityGeometry, f: Face, m: Paint, span: number, y0: number, y1: number, count: number) {
  for (let i = 0; i < count; i++) {
    const y = y0 + (i + .5) * (y1 - y0) / count;
    const blade = new THREE.BoxGeometry(span, .014, .126).rotateX(.324);
    onFace(g, f, blade.translate(0, y, .072), m.brass);
    panel(g, f, [span, .014, .011], [0, y - .023, .131], m.gold);
  }
}

function screen(g: CityGeometry, m: Paint) {
  const w = 6.979, h = 5.107, sill = 4.493;
  const du = w / 8, dy = h / 7, mid = sill + h / 2;
  const head = 9.691, top = 10.144;
  for (const side of [-1, 1]) {
    const f = move(arrival, side * 3.803);
    panel(g, f, [.036, top - sill, .182], [side * .165, (sill + top) / 2, .093], m.frame);
    panel(g, f, [.013, top - sill, .021], [side * .165, (sill + top) / 2, .188], m.brass);
    for (let j = 0; j < 7; j++) {
      const y = sill + j * dy;
      blades(g, f, m, .327, y + .026, y + dy - .012, 8);
      panel(g, f, [.328, .03, .162], [0, y + .011, .082], m.frame);
    }
    blades(g, f, m, .328, head, top, 5);
    panel(g, f, [.329, .078, .163], [0, head - .052, .082], m.frame);
  }

  for (let j = 0; j < 9; j++) {
    const x = (j - 4) * du;
    panel(g, arrival, [.037, top - head, .169], [x, (top + head) / 2, .085], m.brass);
    if (j === 8) break;
    const f = move(arrival, x + du / 2);
    blades(g, f, m, du - .034, head, top, 5);
    // Brass folds descend in the gaps, behind the alternate full and half
    // cassettes. Their dark lower returns catch the light from the street.
    if (j > 0) {
      panel(g, arrival, [.044, h, .167], [x, mid, .251], m.frame);
      panel(g, arrival, [.018, h - .018, .023], [x, mid, .344], m.gold);
    }
    const seat = front(planPoint(f, du * .442, .344), planPoint(f, -du * .442, .428));
    for (let i = 0; i < 7 + j % 2; i++) {
      const y = sill + Math.max(0, i - .5 * (j % 2)) * dy;
      panel(g, seat, [du * .88, .016, .205], [0, y + .01, -.087], m.black);
      panel(g, seat, [du * .873, .013, .015], [0, y + .016, .018], m.brass);
    }
    for (const y of [5.12, 7.02, 8.94]) pool(m, f(0, y, .555), .158, 1.22);
  }
  panel(g, arrival, [7.955, .031, .172], [0, top + .009, .084], m.frame);
}

// Follow the centreline of the original fluting, including both re-entrant
// corners. Only its convex front and the two rolled edges are added here.
function cornice(g: CityGeometry, m: Paint) {
  const half: Plan = [
    ...cubic([5.43,.765], [4.87,.765], [4.56,1.12], [4.56,1.65]),
    ...cubic([4.56,4.57], [4.56,5.27], [4.13,5.73], [3.42,5.73]),
  ];
  const path = half.concat(half.slice().reverse().map(([x, d]) => [-x, d] as [number, number]))
    .map(([x, d]) => planPoint(arrival, x, d));
  const contour = (height: number, out: number): Vec3[] => path.map((_, i) => {
    const [x, z] = offsetPoint(path, i, -out);
    return [x, height, z];
  });
  const lip = (section: Plan, finish: THREE.Material) => {
    for (let j = 1; j < section.length; j++) {
      ribbon(g, contour(...section[j - 1]), contour(...section[j]), finish);
    }
    // Close the end of each roll where it meets the flat eyebrow.
    for (const side of [-1, 1]) {
      const i = side > 0 ? 0 : path.length - 2;
      const a = path[i], b = path[i + 1];
      const shape = new THREE.Shape(section.map(([y, d]) => new THREE.Vector2(-side * d, y)));
      const cap = new THREE.ShapeGeometry(shape).rotateY(side * Math.PI / 2);
      onFace(g, front(a, b), cap.translate(side * length(a, b) / 2, 0, 0), finish);
    }
  };
  lip([[4.026,.002],[4.037,.052],[4.048,.069],[4.066,.071],[4.083,.054],[4.089,.021]], m.brass);
  lip([[4.121,.02],[4.124,.051],[4.134,.053],[4.139,.026]], m.gold);
  lip([[4.354,.021],[4.359,.06],[4.373,.067],[4.386,.058],[4.391,.027]], m.brass);
  lip([[4.437,.026],[4.443,.057],[4.455,.067],[4.475,.064],[4.481,.018],[4.458,-.032]], m.gold);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1], b = path[i], span = length(a, b);
    const n = Math.max(1, Math.round(span / .108)), f = front(a, b);
    for (let j = 0; j < n; j++) {
      const u = span * ((j + .5) / n - .5);
      const arc = (y: number) => Array.from({ length: 7 }, (_, k) => {
        const t = Math.PI * k / 6;
        return f(u + span / n * .278 * Math.cos(t), y, .023 + .026 * Math.sin(t));
      });
      ribbon(g, arc(4.13), arc(4.365), m.gold);
    }
  }

  // Deep shadow line next to the luminous strip, just inside the drip.
  lip([[4.044,-.152],[4.016,-.151],[4.004,-.128],[4.011,-.103],[4.04,-.099]], m.frame);
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.102;
    for (const s of [-1, 1]) {
      panel(g, arrival, [.016, .015, 5.19], [x + s * .044, 3.992, 2.578], m.brass);
      panel(g, arrival, [.014, .015, 5.172], [x + s * .03, 4.490, 2.576], m.nickel);
    }
    for (const d of [.831, 2.499, 4.362]) pool(m, arrival(x, 3.79, d), .173, 1.22);
  }
}

// Narrow frames around the existing recessed lights. The long opaque
// panels on either side of the entrance retain their own dressed joints.
function bays(g: CityGeometry, m: Paint) {
  const axes = [-27.4, -23.58, -19.71, -15.84, -11.97, -8.1, -4.23, 4.23, 7.27, 10];
  for (let i = 1; i < axes.length; i++) {
    const a = axes[i - 1], b = axes[i], span = b - a;
    if (a === -4.23) continue;
    const f = move(arrival, (a + b) * .5);
    for (const s of [-1, 1]) {
      const seat = move(f, s * (span / 2 - .438), .414);
      panel(g, seat, [.184,.019,.367], [0,4.471,0], m.black);
      for (const hand of [-1, 1]) {
        panel(g, seat, [.023,.056,.403], [hand * .093,4.504,0], m.frame);
        panel(g, seat, [.174,.052,.019], [0,4.503,hand * .189], m.brass);
      }
      pool(m, seat(0, 4.609, 0), .214, 1.393);
    }
    // High-level vent blades project beyond the curtain-wall cap.
    for (const side of [-1, 1]) {
      const vent = move(f, side * (span - .52) * .25, .105);
      blades(g, vent, m, (span - .568) / 2, 9.511, 10.134, 6);
    }
    panel(g, f, [.044,.656,.142], [0,9.822,.173], m.frame);
    panel(g, f, [span-.517,.036,.153], [0,9.506,.17], m.brass);
    if (a === -23.58) {
      for (const s of [-1, 1]) {
        const trim = move(f, s * (span * .5 - .095));
        panel(g, trim, [.083,3.874,.114], [0,2.085,.233], m.frame);
        panel(g, trim, [.037,3.748,.031], [0,2.081,.296], m.brass);
        for (const y of [.584,1.776,2.967]) {
          panel(g, trim, [.136,.102,.063], [s * -.077,y,.225], m.nickel);
        }
      }
      panel(g, f, [span-.262,.041,.18], [0,.151,.274], m.brass);
    } else {
      const modules = Math.ceil(span / .739);
      // A recessed foot and short stepped bronze returns divide the grazers.
      panel(g, f, [span-.022,.045,.14], [0,.136,.268], m.frame);
      for (let j = 1; j < modules; j++) {
        const x = span * (j / modules - .5);
        panel(g, f, [.019,.059,.176], [x,.173,.253], m.brass);
      }
    }
  }
}

export function bronzeFrontage(g: CityGeometry, m: Paint) {
  screen(g, m);
  cornice(g, m);
  bays(g, m);
}
