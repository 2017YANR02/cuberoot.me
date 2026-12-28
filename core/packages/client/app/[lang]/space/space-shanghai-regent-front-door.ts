import * as THREE from 'three';
import type { CityGeometry } from './space-shanghai-geometry';
import { onFace, panel, type Face } from './space-shanghai-block';
import { arrival, drum, move, pool, type Paint } from './space-bund-regent-kit';

function pin(g: CityGeometry, f: Face, x: number, y: number, d: number, r: number, metal: THREE.Material) {
  const head = new THREE.CylinderGeometry(r, r * 1.19, r * .72, 8);
  onFace(g, f, head.rotateX(Math.PI / 2).translate(x, y, d), metal);
}

// Retain the original opal glass, black metal housings and their arms.
// The cage is open over the luminous core, with a turned pendant above.
function hangingLantern(g: CityGeometry, m: Paint, x: number) {
  const f = move(arrival, x, .106 + .578);
  const mid = 2.714;
  drum(g, f(0, 4.01), .109, .046, m.frame, .131, 16);
  drum(g, f(0, 3.979), .068, .036, m.brass, .107, 16);
  drum(g, f(0, 3.918), .046, .09, m.black, .057);
  drum(g, f(0, 3.632), .017, .542, m.frame);
  drum(g, f(0, 3.367), .056, .068, m.black, .039);
  drum(g, f(0, 3.321), .138, .046, m.brass, .069, 16);
  for (const s of [-1, 1]) {
    drum(g, f(0, mid + .538 * s), .281, .039, m.frame, .278, 24);
    drum(g, f(0, mid + .519 * s), .298, .019, m.brass, .297, 24);
    panel(g, f, [.596, .021, .031], [0, mid + .458 * s, .321], m.frame);
    panel(g, f, [.017, .933, .027], [s * .279, mid, .321], m.brass);
    panel(g, f, [.018, .034, .536], [s * .332, mid + .419, 0], m.frame);
    panel(g, f, [.021, .046, .541], [s * .332, mid - .419, 0], m.frame);
    // Very fine bronze ribs are kept full-size only on the visible flanks.
    for (let i = 1; i <= 8; i++) {
      const d = .029 * i;
      for (const side of [-1, 1]) {
        panel(g, f, [.012, .795, .006], [s * .334, mid, d * side], m.frame);
      }
    }
  }
  for (let k = -10; k <= 10; k++) {
    if (Math.abs(k) === 9) continue;
    panel(g, f, [.006, .9, .012], [.025 * k, mid, .317], m.frame);
  }
  // Small bronze blocks and a ring at the wall end of each bracket.
  for (const h of [2.141, 3.287]) {
    panel(g, f, [.156,.079,.066], [0,h,-.424], m.black);
    for (const s of [-1, 1]) pin(g, f, .065 * s, h, -.389, .009, m.nickel);
  }
  drum(g, f(0, 2.108), .064, .029, m.brass, .093);
  drum(g, f(0, 2.073), .028, .045, m.black, .052);
  pool(m, f(0, mid - .18, .188), .57, 1.62);
}

// The small brass tablet and its hood are visible under the western
// lantern. The inscription cannot be resolved from the street photograph.
function tablet(g: CityGeometry, m: Paint) {
  const f = move(arrival, 4.049, .145);
  panel(g, f, [.323,.287,.019], [0,1.461,.007], m.frame);
  panel(g, f, [.305,.268,.014], [0,1.461,.023], m.brass);
  for (const side of [-1, 1]) {
    for (const k of [-1, 1]) pin(g, f, .131 * side, 1.461 + .114 * k, .032, .007, m.gold);
    panel(g, f, [.014,.02,.102], [side * .116,1.628,.047], m.frame);
  }
  panel(g, f, [.344,.027,.071], [0,1.637,.089], m.brass);
  panel(g, f, [.285,.008,.028], [0,1.621,.094], m.warm);
  pool(m, f(0, 1.607, .095), .016, .411);
}

function automaticDoor(g: CityGeometry, m: Paint) {
  // The open leaves and bronze stile handles belong to the host building.
  // Keep the 2 m central opening and the ramp free all the way into the hall.
  const f = move(arrival, 0, -1.91);
  for (const s of [-1, 1]) {
    const stile = move(f, s * 1.111);
    for (const side of [-1, 1]) {
      for (const y of [.739,.782,1.502,1.546]) {
        drum(g, stile(0, y, side * .126), .052, .012, m.brass, .052, 16);
      }
      for (const y of [.288, 3.308]) {
        drum(g, stile(0, y, side * .127), .036, .049, m.gold);
      }
    }
    const pivot = move(f, s * 2.164, .004);
    for (const y of [.261, .328, 3.54, 3.608]) drum(g, pivot(0, y), .123, .021, m.brass, .123, 20);
    for (const y of [.27, 3.601]) {
      panel(g, f, [.952,.021,.033], [s * 1.558,y,.047], m.brass);
      for (const k of [-1, 1]) pin(g, f, s * 1.558 + k * .397, y, .066, .008, m.nickel);
    }
    // A polished, tapered return at the recess beside the sidelights.
    panel(g, f, [.034,3.737,1.879], [s * 3.709,2.055,1.027], m.frame);
    for (const d of [.14,1.915]) {
      panel(g, f, [.048,3.746,.042], [s * 3.693,2.057,d], m.brass);
    }
    panel(g, f, [.042,.092,1.785], [s * 3.678,.257,1.027], m.brass);
  }
  panel(g, f, [.633,.153,.091], [0,3.834,.17], m.frame);
  panel(g, f, [.554,.101,.04], [0,3.822,.225], m.black);
  const nose = new THREE.CylinderGeometry(.053,.053,.356,12,1,false,0,Math.PI);
  onFace(g, f, nose.rotateY(-Math.PI / 2).rotateZ(Math.PI / 2).translate(0,3.825,.242), m.grille);
  for (const s of [-1, 1]) {
    pin(g, f, .235 * s, 3.832, .247, .013, m.brass);
    panel(g, f, [1.719,.049,.045], [s * 1.205,3.818,.142], m.frame);
    panel(g, f, [1.642,.012,.022], [s * 1.205,3.835,.167], m.brass);
  }
}

export function entryHardware(g: CityGeometry, m: Paint) {
  hangingLantern(g, m, -4.049);
  hangingLantern(g, m, 4.049);
  tablet(g, m);
  automaticDoor(g, m);
}
