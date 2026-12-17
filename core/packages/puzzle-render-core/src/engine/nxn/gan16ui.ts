import { Vector3 } from 'three';
import { centerMechanism, ganCornerFoot, ganEdgeFoot, GES } from './gan16';
import { keyEnd, keyedHead, octants, socketBall, spindles } from './gan17Ball';
import type { HardwareMold } from './hardwareMold';
import { type Mold, POM, turn, X, Y, Z } from './speedMold';

// Split by assembly as well as material so the housing, cell, board and
// encoders can move apart without distorting the flexible circuit.
const upper = 103, lower = 104, north = 105, south = 106, contact = 107;
const board = 108, ink = 109, solder = 110, packageBody = 111, land = 112;
const cell = 113, sleeve = 114, ribbon = 115, trace = 116, cradle = 117;
const axle = 118, rotor = 124, sensor = 130, button = 131, collar = 132;
const tongue = 134, leads = 135;

function block(m: Mold, id: number, at: Vector3, size: [number, number, number], angle = 0) {
  const frame = [X, Y, Z].map(v => v.clone().applyAxisAngle(Y, angle));
  for (let i = 0; i < 3; i++) for (const sign of [-1, 1]) {
    const a = (i + 1) % 3, b = (i + 2) % 3;
    const n = frame[i].clone().multiplyScalar(sign);
    const center = at.clone().addScaledVector(n, size[i] / 2);
    const face = [-1, 1].flatMap(u => [-1, 1].map(v => m.vertex(center.clone()
      .addScaledVector(frame[a], u * size[a] / 2).addScaledVector(frame[b], v * size[b] / 2), n, id, .82)));
    m.triangle(face[0], face[1], face[2]);
    m.triangle(face[1], face[2], face[3]);
  }
}

const quarter = Math.PI / 2;
const diagonal = quarter / 2;

// Outlines and component positions from the factory soldering footage
// (02:20). Traces and miniature passives are illustrative, not a netlist.
function mainBoard(m: Mold) {
  const outline: Vector3[] = [];
  for (let i = 0; i < 4; i++) {
    for (const [x, z] of [[-2.6, 5.4], [2.6, 5.4], [3.5, 6.2], [3.89, 6.2], [6.2, 3.89], [6.2, 3.5]]) {
      outline.push(new Vector3(x, 0, z).applyAxisAngle(Y, i * quarter));
    }
  }
  for (const sign of [-1, 1]) {
    const y = 1.71 + sign * .24, n = Y.clone().multiplyScalar(sign);
    const center = m.vertex(new Vector3(0, y, 0), n, board, .78);
    const row = outline.map(p => m.vertex(p.clone().setY(y), n, board, .79));
    row.forEach((p, i) => m.triangle(center, p, row[(i + 1) % row.length]));
  }
  outline.forEach((p, i) => {
    const q = outline[(i + 1) % outline.length];
    const n = Y.clone().cross(q.clone().sub(p)).negate().normalize();
    const face = [p,q].flatMap(v => [1.47, 1.95].map(y => m.vertex(v.clone().setY(y), n, board, .7)));
    m.triangle(face[0], face[1], face[2]);
    m.triangle(face[1], face[2], face[3]);
  });
  // One square package at the centre and two on the long diagonal.
  for (const [x, z, width] of [[0, 0, 1.89], [2.94, 2.94, 2.48], [-3.84, -3.84, 1.68]]) {
    const body = new Vector3(x, 2.24, z);
    block(m, packageBody, body, [width, .56, width], diagonal);
    for (let i = 0; i < 4; i++) {
      const a = i * quarter + diagonal;
      for (let j = -2; j <= 2; j++) {
        const pin = new Vector3(j * width * .18, -.19, width * .53).applyAxisAngle(Y, a).add(body);
        block(m, solder, pin, [.16, .14, .33], a);
      }
    }
    turn(m, Y, ink, [[2.53, .1], [2.53, 0]], 8, new Vector3(x, 0, z + width * .41));
  }
  for (let i = 0; i < 4; i++) {
    const a = i * quarter;
    for (const [x, z] of [[1.1, 4.43], [2.28, 3.72], [3.75, -3.81], [4.71, -4.22], [3.06, -.72],
      [3.86, .14], [3.31, 1.1], [1.57, 2.75], [4.21, 2.53]]) {
      if (i === 2 && Math.abs(z) < 1.7) continue;
      if (!(i % 2) && (x > 3.1 && z > 2 || x < 2.1 && z < 3)) continue;
      const p = new Vector3(x, 2.06, z).applyAxisAngle(Y, a);
      block(m, solder, p, [.92, .15, .41], a + diagonal);
      block(m, ink, p.setY(2.16), [.58, .26, .46], a + diagonal);
    }
    for (const [x, z, w] of [[2.28, 1.23, .89], [3.18, .84, .93], [3.92, .97, 1.38], [4.65, 1.82, .89]]) {
      block(m, ink, new Vector3(x, 1.965, z).applyAxisAngle(Y, a), [w, .025, .075], a - diagonal);
    }
    for (let j = 0; j < 3; j++) {
      const p = new Vector3(-2.01 + j * .82, 0, 4.72).applyAxisAngle(Y, a);
      turn(m, Y, land, [[1.966, .24], [1.966, .12]], 12, p);
    }
  }
  for (let j = -3; j <= 3; j++) {
    block(m, land, new Vector3(-2.9, 2.04, j * .44), [1.02, .14, .29]);
  }
}

// A flexible arm follows a bend from the cell frame to each of the four
// radial sensors. Carry the copper tracks around the bend, too.
function flex(m: Mold) {
  const bend = [[1.01, -2.17], [5.34, -2.17], [5.86, -2.04], [6.21, -1.57],
    [6.26, -1.28], [6.26, 1.05]];
  for (let i = 0; i < 4; i++) {
    const a = -quarter + i * quarter;
    const end = i ? [] : [bend[bend.length - 1], [6.16, 1.7], [5.92, 1.98],
      [5.58, 2.18], [4.15, 2.18], [3.22, 2.18]];
    const path = [...bend, ...end];
    const strip = (id: number, x: number, w: number, offset: number) => {
      let prev: number[] = [];
      path.forEach(([r, h], k) => {
        const [r0, h0] = path[k-1] ?? path[k], [r1, h1] = path[k+1] ?? path[k];
        const n = new Vector3(0, r0 - r1, h1 - h0).normalize().applyAxisAngle(Y, a);
        const spread = k === path.length - 1 && !i ? 1.61 : 1;
        const row = [x - w, x + w].map(u => m.vertex(new Vector3(u * spread, h, r).applyAxisAngle(Y, a)
          .addScaledVector(n, offset), n, k < bend.length ? id : id === ribbon ? tongue : leads, .83));
        if (prev.length && k !== bend.length) {
          m.triangle(prev[0], prev[1], row[0]);
          m.triangle(row[0], row[1], prev[1]);
        }
        prev = row;
      });
    };
    strip(ribbon, 0, 1.04, 0);
    for (let j = -3; j <= 3; j++) strip(trace, j * .27, .049, .025);
  }
  // The upper encoder sits on the green PCB. The lower one is carried
  // by the centre of the FPC, with four arms folded around the battery.
  block(m, ribbon, new Vector3(0, -2.17, 0), [2.21, .15, 2.21]);
  block(m, cradle, new Vector3(0, -2.47, 0), [2.18, .47, 2.18]);
  for (const axis of spindles) {
    if (axis.y > 0) continue;
    const offset = axis.y ? 2.91 : 6.37;
    const size: [number, number, number] = [1.92, 1.92, 1.92];
    size[axis.x ? 0 : axis.y ? 1 : 2] = .41;
    block(m, sensor, axis.clone().multiplyScalar(offset), size);
  }
  // Clear snap frame. The board and battery sit on opposite shoulders.
  for (const a of [0, quarter, 2 * quarter, 3 * quarter]) {
    const p = new Vector3(0, 0, 5.63).applyAxisAngle(Y, a);
    for (const u of [-1, 1]) {
      const leg = p.clone().addScaledVector(new Vector3(1, 0, 0).applyAxisAngle(Y, a), 1.58 * u);
      block(m, cradle, leg, [.67, 3.75, .65], a);
      block(m, cradle, leg.setY(1.23).multiplyScalar(.98), [.71, .44, 1.28], a);
      block(m, cradle, leg.setY(-1.69), [.71, .35, 1.57], a);
    }
  }
}

function chargingLeaves(m: Mold) {
  // The four flat brass tongues are inboard of the diagonal magnets on
  // the lower cover (assembly video, step 3). Bend each stamped contact
  // around the shell instead of putting a second pin through a magnet.
  for (let i = 0; i < 4; i++) {
    const a = diagonal + i * quarter;
    const axis = new Vector3(Math.sin(a), 0, Math.cos(a));
    const across = Y.clone().cross(axis);
    const seat = axis.clone().multiplyScalar(5.17).setY(-4.62);
    block(m, contact, seat, [1.26, 5.33, .18], a);
    block(m, contact, axis.clone().multiplyScalar(5.07).setY(-2.02), [1.26, .15, 1.02], a);
    block(m, contact, axis.clone().multiplyScalar(5.17).setY(-8.14), [1.26, 2.21, .21], a);
    let prev: number[] = [];
    for (let j = 0; j <= 10; j++) {
      const angle = .48 + .026 * j;
      const n = axis.clone().multiplyScalar(Math.sin(angle)).addScaledVector(Y, -Math.cos(angle));
      const w = j === 0 || j === 10 ? .7 : .86;
      const row = [[w, 10.51],[-w, 10.51],[-w, 10.28],[w, 10.28]].map(([t, r]) =>
        m.vertex(n.clone().multiplyScalar(r).addScaledVector(across, t), n, contact, .79));
      if (prev.length) m.link(prev, row);
      prev = row;
    }
  }
}

function battery(m: Mold) {
  turn(m, Y, cell, [[-1.78, 0], [-1.78, 4.25], [-1.73, 4.42], [-1.58, 4.66],
    [-1.51, 4.96], [-1.45, 5.17], [1.02, 5.17], [1.15, 4.94], [1.15, 0]], 48);
  turn(m, Y, sleeve, [[-1.62, 4.63], [-1.62, 5.24], [-1.47, 5.41],
    [.94, 5.41], [1.09, 5.28], [1.11, 5.15]], 48);
  for (const s of [-1, 1]) {
    block(m, cell, new Vector3(s * 4.84, 1.19, 0), [1.36, .12, .83]);
  }
}

function core(m: Mold) {
  mainBoard(m);
  battery(m);
  flex(m);
  for (const [i, axis] of spindles.entries()) {
    // The magnet under each rotating colour-keyed spindle faces its sensor.
    const h = axis.y ? 3.88 : 6.96;
    turn(m, axis, rotor + i, [[h, 0], [h, 1.03], [h + .08, 1.13], [h + .78, 1.13]], 24);
    turn(m, axis, rotor + i, [[9.85, 1.61], [9.85, 1.81], [9.94, 1.92],
      [10.03, 1.92], [10.08, 1.84], [10.08, 1.45]], 32);
    turn(m, axis, axle + i, [[h + .71, 1.08], [h + .71, 1.58], [8.08, 1.67],
      [8.47, 2.47], [9.08, 2.47], [9.29, 2.31], [9.31, 1.61], [10.14, 1.61],
      [10.31, 1.45], [11.56, 1.45], [11.63, 1.59], [17.61, 1.59],
      [17.72, 1.47], [18.34, 1.47], [18.44, 1.55], [18.75, 1.55],
      [18.84, 1.25], [22.24, 1.25]], 28);
    keyEnd(m, axis, axle + i);
  }
  for (const axis of octants) {
    turn(m, axis, axis.y > 0 ? north : south, [[8.1, 0], [8.1, 1.47], [8.19, 1.56],
      [10.18, 1.56], [10.27, 1.46], [10.27, 0]], 24);
  }
  chargingLeaves(m);
  for (const axis of octants) {
    const id = axis.y > 0 ? upper : lower;
    turn(m, axis, id, [[7.91, 0], [7.91, 1.74], [8.04, 1.91], [10.17, 1.91],
      [10.36, 1.81], [10.36, 1.66], [10.19, 1.59]], 24);
  }
  for (const [i, axis] of spindles.entries()) {
    const id = axis.y ? (axis.y > 0 ? upper : lower) : collar + i;
    turn(m, axis, id, [[7.85, 2.59], [7.85, 2.81], [9.86, 2.85], [10.06, 2.73],
      [10.06, 1.8], [9.93, 1.76], [9.44, 1.76], [9.44, 2.59], [7.85, 2.59]], 28);
  }
  socketBall(m, 10.42, upper, lower, false);
}

// Short, capped posts leave space for the enlarged smart sphere. These
// are fixed inserts; there is no interchangeable magnetic rod on the ui.
export function smartGanStub(m: Mold, axis: Vector3) {
  const isCorner = axis.y !== 0;
  const r = isCorner ? 2.19 : 1.72;
  if (isCorner) turn(m, axis, GES.disc, [[10.94, 0], [10.94, 1.53], [12.49, 1.53], [12.49, 0]], 20);
  turn(m, axis, POM, [[10.69, 0], [10.71, .51 * r], [10.77, .73 * r],
    [10.92, .88 * r], [11.14, .96 * r], [11.44, r], [12.69, r], [12.9, .96 * r],
    [13.04, .95 * r], [13.17, r], [13.46, r], [13.69, r * 1.07], [14.16, r * 1.12]], 28);
}

export function smartGanCenter(m: Mold, middleMagnets: boolean) {
  centerMechanism(m, 'smart', middleMagnets);
  keyedHead(m, button);
  // The four bores end in shadow above the side windows. Seat the
  // inserts above the latch fillet so it cannot show through the lid.
  for (const x of [-5.82, 5.82]) for (const y of [-5.82, 5.82]) {
    turn(m, Z, POM, [[24.76, 1.11], [24.98, 1.11], [24.98, .98],
      [24.82, .84], [24.62, .61], [24.54, .38], [24.52, 0]], 24, new Vector3(x, y, 0), .74);
  }
}

export const gan16ui: HardwareMold = {
  palette: {
    [upper]: [0xd1dee9, 'clear'], [lower]: [0xd1dee9, 'clear'],
    [north]: [0xaba9a4, 'metal'], [south]: [0xaba9a4, 'metal'], [contact]: [0xffcf62, 'metal'],
    [board]: [0x197d61, 'plastic'], [ink]: [0xe6efeb, 'ink'], [solder]: [0xc5cdcf, 'metal'],
    [packageBody]: [0x27282c, 'plastic'], [land]: [0xf8ca56, 'metal'],
    [cell]: [0xbfc1bd, 'metal'], [sleeve]: [0xfcc628, 'plastic'],
    [ribbon]: [0xd67d13, 'plastic'], [trace]: [0xf5ca6d, 'metal'], [cradle]: [0xcae1e7, 'clear'],
    [axle]: [0xff851a, 'plastic'], [axle + 1]: [0xea1439, 'plastic'],
    [axle + 2]: [0xe4ec18, 'plastic'], [axle + 3]: [0xf9f9f6, 'plastic'],
    [axle + 4]: [0x124cd6, 'plastic'], [axle + 5]: [0x10da5d, 'plastic'],
    [rotor]: [0x909898, 'metal'], [rotor + 1]: [0x909898, 'metal'],
    [rotor + 2]: [0x909898, 'metal'], [rotor + 3]: [0x909898, 'metal'],
    [rotor + 4]: [0x909898, 'metal'], [rotor + 5]: [0x909898, 'metal'],
    [sensor]: [0x2a2a32, 'plastic'], [button]: [0xf4f2eb, 'plastic'],
    [collar]: [0xd1dee9, 'clear'], [collar + 1]: [0xd1dee9, 'clear'],
    [tongue]: [0xd67d13, 'plastic'], [leads]: [0xf5ca6d, 'metal'],
    [collar + 4]: [0xd1dee9, 'clear'], [collar + 5]: [0xd1dee9, 'clear'],
  },
  core,
  center(m) { smartGanCenter(m, true); },
  cornerFoot(m) { ganCornerFoot(m, smartGanStub, true); },
  edgeFoot(m) { ganEdgeFoot(m, smartGanStub, 'gan16-ui'); },
  ganCenter: true,
  pose(kind, _settings, spread, gap, move) {
    if (kind === 'center') move(button, 17.7 * Math.max(0, (spread - .32) / .68) + gap * .85);
    if (kind !== 'core') return;
    const t = Math.max(0, (spread - .46) / .54);
    const lift = t * t * (3 - 2 * t);
    for (const id of [upper, north]) move(id, 10.9 * lift, 0, Y);
    for (const id of [lower, south, contact]) move(id, -10.9 * lift, 0, Y);
    for (const id of [board, ink, solder, packageBody, land, tongue, leads]) move(id, 4.86 * lift, 0, Y);
    for (const id of [ribbon, trace, sensor, cradle]) move(id, -4.57 * lift, 0, Y);
    for (const [i, axis] of spindles.entries()) {
      const travel = (axis.y ? 11.9 : 4.59) * lift;
      move(axle + i, travel, 0, axis);
      move(rotor + i, travel, 0, axis);
      if (!axis.y) move(collar + i, travel, 0, axis);
    }
  },
};
