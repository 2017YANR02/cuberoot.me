import { Vector2, Vector3 } from 'three';
import { F } from './factoryThreeCore';
import { printDial } from './gan16';
import type { MovePart } from './hardwareMold';
import { circle, cornerAxis, edgeAxis, sheet } from './smartCore';
import { type Mold, speedDimensions, turn, axes, X, Y } from './speedMold';

const tau = Math.PI * 2;
const center = 23.18;
const drivers = [F.edge, F.dial, F.backEdge];
const marks = [F.edgeLabel, F.label, F.backLabel];

/** TG V2 Anniversary cutaways 18, 20 and 24. Three transverse pinions
 * join the corner shaft and two join an edge. Model the bevels and their
 * drive shafts inside the shell, with the teeth visible through clear ABS.
 * Tooth widths and the gear ratio are estimates from the photographs. */
function gear(m: Mold, id: number, axis: Vector3, start: Vector3, radius: number, bore: number) {
  const depth = radius * .29;
  const up = axis.clone().cross(Math.abs(axis.x) < .8 ? X : Y).normalize();
  const levels = [[0, -.09, -.65], [.088, 0, 0], [depth - .08, .045, 0], [depth, -.03, .71]];
  const outline: Vector3[] = [];
  for (let tooth = 0; tooth < 18; tooth++) {
    for (const [t, width] of [[-.5, .855], [-.34, .855], [-.2, .982], [-.124, 1], [.124, 1], [.2, .982], [.34, .855]]) {
      outline.push(up.clone().applyAxisAngle(axis, (tooth + t) * tau / 18).multiplyScalar(width * radius));
    }
  }
  let last: number[] = [];
  for (const [z, shift, bevel] of levels) {
    const row = outline.map((p, j) => {
      const n = outline[(j+1) % outline.length].clone().sub(outline[(j+outline.length-1) % outline.length]).cross(axis).normalize();
      const point = start.clone().addScaledVector(axis, z).add(p).addScaledVector(n, shift);
      return m.vertex(point, n.addScaledVector(axis, bevel).normalize(), id, .77);
    });
    if (last.length) m.link(last, row);
    if (!z || z === depth) {
      const lip = outline.map(p => m.vertex(start.clone().addScaledVector(axis, z)
        .add(p.clone().setLength(bore)), z === 0 ? axis.clone().negate() : axis, id, .74));
      m.link(lip, row);
    }
    last = row;
  }
}

/** A smooth cylinder under the keyed plunger and a short toothed skirt
 * transmit the selector's rotation to the magnet in the foot. */
export function tgCrown(m: Mold, edge: boolean) {
  const n = edge ? edgeAxis : cornerAxis;
  const start = edge ? 21.42 : 22.29;
  const end = edge ? 29.15 : 36.41;
  gear(m, F.drum, n, n.clone().multiplyScalar(end), edge ? 4.83 : 5.08, 2.21);
  turn(m, n, F.drum, [[start, 1.23], [start, 2.31], [start+.34, 2.52], [start+1.01, 2.52],
    [start+1.29, 2.32], [end-2.48, 2.32], [end-2.16, 3.19], [end-.47, 3.22],
    [end, 3.51], [end+1.46, 2.26], [end+1.53, 2.15], [end+1.53, 1.27], [start, 1.27]], 24);
  turn(m, n, F.trim, [[start-2.41, 1.96], [start, 1.96], [start+.19, 2.45], [start+.47, 2.47],
    [start+.53, 2.52], [start+.53, 3.06], [start+.42, 3.19], [start+.19, 3.19],
    [start+.09, 2.91], [start-.18, 2.89], [start-.35, 2.31], [start-2.41, 2.31]], 30);
}

/** Drilled, rounded slot through a circular cover. Two opposing triangle
 * marks move with it. The embossed scale stays on the stationary rim. */
export function tgPad(m: Mold, edge: boolean, w: number, o: Vector3, axis: Vector3, radius: number, glyph: Mold) {
  const i = edge ? axis.y > 0 ? 0 : 2 : w;
  const id = drivers[i], ink = marks[i];
  const right = axes[(w + 1) % 3], up = axis.clone().cross(right);
  const run = edge ? 4.52 : 6.18;
  gear(m, id, axis, o.clone().addScaledVector(axis, -run), radius - .08, 1.19);
  turn(m, axis, id, [[-run-.11, 0], [-run-.11, 1.33], [-run+1.21, 1.33],
    [-run+1.34, 1.47], [-1.12, 1.47], [-.91, 1.61], [-.33, 1.61], [-.26, 1.74],
    [-.14, 1.74], [-.064, 1.64]], 28, o);
  turn(m, axis, edge ? F.edgeSeat : F.cornerSeat, [[0, radius], [-.08, radius-.08],
    [-1.79, radius-.08], [-1.99, radius-.29], [-1.99, 1.79], [-.11, 1.79],
    [-.057, 1.92], [-.057, radius-.21]], 36, o);
  const slot = circle(new Vector2(), .45, 16).map(p => new Vector2(p.x + (p.x < 0 ? -.58 : .58), p.y));
  const at = (p: Vector2, z: number) => o.clone().addScaledVector(axis, z).addScaledVector(right, p.x).addScaledVector(up,p.y);
  sheet(m, id, circle(new Vector2(), 1.64, 28), [slot], p => at(p, -.064), axis);
  const lip = slot.map(p => m.vertex(at(p, -.064), axis, id, .71));
  const bore = slot.map(p => m.vertex(at(p, -.33), axis, id, .29));
  m.link(lip, bore);
  // The plunger recedes independently of the selector. Looking into the
  // slot reveals a round magnet below a short retaining sleeve.
  turn(m, axis, id, [[-2.82, 1.21], [-.48, 1.21], [-.33, 1.13], [-.33, 1.09],
    [-.54, 1.13], [-2.82, 1.13]], 24, o);
  turn(m, axis, F.sidePole + i, [[-1.97, 0], [-1.97, 1.08], [-.43, 1.08], [-.361, 1.01], [-.361, 0]], 22, o, .78);
  for (const sign of [-1, 1]) {
    const a = sign * 1.07;
    const point = (x: number, y: number) => m.vertex(at(new Vector2(x,y), -.052), axis, ink, 1);
    m.triangle(point(-.175,a), point(.175,a), point(0,a + sign*.32));
  }
  for (let k = 0; k < 18; k++) {
    printDial(glyph, F.well, String(1 + k % (edge ? 9 : 6)), k * tau / 18, (radius + 1.74) / 2, -.045, .561);
  }
}

/** Corner and edge dial axes are orthogonal, though their driving hub
 * runs along the diagonal of the part. Keep each pivot on its own pad. */
export function tgPose(move: MovePart, edge: boolean, angle: number, stroke: number) {
  move(F.drum, 0, -angle, edge ? edgeAxis : cornerAxis);
  const cut = speedDimensions[3].cut;
  for (const i of edge ? [0, 2] : [0, 1, 2]) {
    const n = edge ? Y.clone().multiplyScalar(1 - i) : axes[i].clone().negate();
    const o = new Vector3(center, center, center).setComponent(edge ? 1 : i, edge ? (1 - i) * (cut - .34) : cut + .31);
    move(drivers[i], 0, angle, n, o);
    move(marks[i], 0, angle, n, o);
    move(F.sidePole + i, -stroke, 0, n);
  }
}
