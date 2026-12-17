import { Vector2, Vector3 } from 'three';
import { factoryDegrees, fourDiscSeat, increasingTravel, type FactoryHardware } from '../turnFeel';
import { F } from './factoryThreeCore';
import { huangLongDial } from './factoryThreeHuangLong';
import { yjAero, yjHousing, yjRatchet, yjScrewHead, yjSeat } from './factoryThreeYJ';
import { boss, centerSkirt, printDial, radial, relief } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { block, circle, coilProgress, sheet, WIRE_SIDES } from './smartCore';
import { LATCH, type Mold, turn, X, Y, Z } from './speedMold';

const tau = 2 * Math.PI;
const rad = Math.PI / 180;
export const usesStarDial = (hw: FactoryHardware) => hw.id === '333-tornado-v5' || hw.id.startsWith('333-m-pro-v3');
export const capAxis = (hw: FactoryHardware) => hw.id === '333-zhanchi-v5' && hw.edition === 'premium';
export const innerTravel = (hw: FactoryHardware) => usesStarDial(hw) || hw.brand === 'DaYan' || hw.brand === 'YJ'
  || hw.id === '333-tg-v2' || hw.id === '333-waverider-v2' || hw.id === '333-huanglong-v2' || !!hw.controls.screw;
const rings = (hw: FactoryHardware) => hw.id === '333-tianma-x3-plus-v4' ? 5 : 2;

/** The spring has close-wound ends. Use the same samples as the pose code
 * so the wire diameter stays constant when the pitch changes. */
function spring(m: Mold, tapered: boolean, radius = 3.52, endRadius = radius) {
  const turns = tapered ? 4.54 : 4.22, n = Math.round(turns * 28);
  let prev: number[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const d = radial(tau * u * turns, 1);
    const z = 20.21 + 1.35 * u + 1.56 * coilProgress(u);
    // The last half turn of the WaveRider spring seats under the
    // smaller upper washer. Keep the rest visible through the two slots.
    const coil = radius + (endRadius - radius) * Math.max(0, (u - .86) / .14);
    const center = d.clone().multiplyScalar(tapered ? 4.23 - 1.67 * u : coil).setZ(z);
    const row = Array.from({ length: WIRE_SIDES }, (_, j) => {
      const a = tau * j / WIRE_SIDES;
      const normal = d.clone().multiplyScalar(Math.cos(a)).setZ(Math.sin(a));
      return m.vertex(center.clone().addScaledVector(normal, .145), normal, F.wire, .81);
    });
    if (prev.length) m.link(prev, row);
    if (!i || i === n) for (let j = 2; j < row.length; j++) m.triangle(row[0], row[j - 1], row[j]);
    prev = row;
  }
}

function ring(m: Mold, id: number, z: number, h: number, r: number, bore: number) {
  const b = Math.min(.086, h / 3);
  turn(m, Z, id, [[z, bore + b], [z, r - b], [z + b, r], [z + h - b, r],
    [z + h, r - b], [z + h, bore + b], [z + h - b, bore], [z + b, bore], [z, bore + b]], 48);
}

/** GuHong Pro+ teardown and ZhanChi V5 booklet p.5. The four small
 * magnets face one annulus. The blue group in the diagram is separate
 * from the cap magnets. Sizes are scaled from the loose pink carrier. */
function dayanSuspension(m: Mold) {
  ring(m, F.bottom, 19.84, 1.06, 5.98, 3.65);
  const seat = F.colors + 1;
  const r = 6.11;
  ring(m, seat, 22.89, .59, r, 1.56);
  ring(m, seat, 22.36, .55, 3.21, 1.56);
  ring(m, seat, 22.28, .19, 2.37, 1.56);
  for (let i = 0; i < 4; i++) {
    const p = radial(i * tau / 4, .782 * r);
    const size = .161 * r;
    // Each ear has its own open rim. Leave the nickel face proud of
    // the moulding, with no coplanar plastic over the magnet.
    turn(m, Z, seat, [[22.25, size + .085], [22.25, 1.30], [22.32, 1.39],
      [22.89, 1.44], [23.29, 1.38], [23.37, 1.31], [23.37, size + .018],
      [22.32, size + .018], [22.25, size + .085]], 28, p);
    turn(m, Z, F.top, [[22.16, 0], [22.16, size - .066], [22.22, size],
      [22.81, size], [22.87, size - .055], [22.87, 0]], 28, p);
  }
}

function suspension(m: Mold, hw: FactoryHardware) {
  if (hw.id === '333-waverider-v2') {
    ring(m, F.bottom, 19.84, .2, 5.96, 1.96);
    ring(m, F.top, 23.29, .2, 5.25, 1.96);
    return spring(m, false, 5.52, 5.02);
  }
  if (!hw.mechanism.startsWith('maglev')) {
    ring(m, F.bottom, 19.84, .2, 4.88, 1.96);
    ring(m, F.top, 23.29, .2, 4.55, 1.96);
    spring(m, hw.id === '333-zhanchi-v5');
    return;
  }
  if (fourDiscSeat(hw)) return dayanSuspension(m);
  // Tianma has a separate bottom ring to position the corner foot.
  const stack = rings(hw);
  // Tornado V5 Pioneer, plates 20–21. The small lower ring can nest
  // inside the larger ring. Increasing compression closes the air gap.
  if (hw.id === '333-tornado-v5') {
    ring(m, F.bottom, 19.84, 1.12, 3.13, 1.93);
    ring(m, F.top, 22.34, 1.14, 4.76, 3.23);
    return;
  }
  const h = stack > 2 ? .335 : .83;
  for (let i = 0; i < stack; i++) {
    const lower = i < Math.ceil(stack / 2);
    const z = lower ? 19.84 + i * (h + .038) : 23.48 - h - (stack - 1 - i) * (h + .038);
    ring(m, !i ? F.bottom : i === stack - 1 ? F.top : F.layer + i - 1, z, h, 4.63, 2.26);
  }
}

/** The crown is an open annulus, not a closed cylinder. A triangular
 * saddle below each printed mark engages the stationary finger. */
function wheel(m: Mold, hw: FactoryHardware, key: 'travel' | 'tension', outer: boolean) {
  const travel = key === 'travel';
  const id = travel ? F.travel : F.tension, ink = travel ? F.travelInk : F.tensionInk;
  const steps = hw.controls[key] ?? 0;
  const pitch = factoryDegrees(hw)[key] * rad;
  const count = pitch ? Math.round(tau / Math.abs(pitch)) : 12;
  // On the GuHong the two slots on the axle read the inner scale. Both
  // printed 1s therefore start on the horizontal diameter, not at the top.
  const zero = hw.id === '333-guhong-pro-plus' ? tau / 4 : 0;
  const top = (outer ? 24.66 : 25.34) - (capAxis(hw) ? .55 : 0);
  const bottom = outer ? 21.33 : 23.51;
  const radius = outer ? hw.smart ? 7.31 : 7.81 : 5.11;
  const bore = outer ? 5.24 : 1.91;
  const wide = outer && fourDiscSeat(hw);
  const reliefDepth = outer ? hw.id === '333-longlin' ? .98 : .56 : .16;
  const tooth = hw.id === '333-longlin'
    ? [[-.5, 1], [-.39, .89], [-.11, .071], [0, 0], [.11, .071], [.39, .89]]
    : [[-.5, 1], [-.39, .97], [-.31, .22], [-.25, 0], [.25, 0], [.31, .22], [.39, .97]];
  const outerContour: Vector3[] = [], aperture: Vector3[] = [];
  const inset = outer ? .112 : .057;
  for (let i = 0; i < count; i++) {
    const a = zero + i * tau / count;
    const mark = 1 + (pitch > 0 ? (count - i) % (steps || 1) : i % (steps || 1));
    for (const [t, d] of tooth) {
      const angle = a + t * tau / count;
      outerContour.push(radial(angle, radius - d * reliefDepth));
      aperture.push(radial(angle, bore));
    }
    if (steps > 0) {
      printDial(m, ink, String(mark), a, outer ? (bore + radius) / 2 - .07 : 3.71,
        top + .022, Math.min(1.15, outer ? .925 : 8.34 * Math.PI / count * .8));
    }
    const r = wide ? 6.73 : outer ? bore + .49 : bore + 1.06;
    block(m, id, radial(a, r, bottom - .12), Z, radial(a, 1), .76,
      Math.min(1.36, r * tau / count * .62), .25 + .049 * (mark - 1));
  }
  const rim = relief(m, id, outerContour, [[bottom, -inset, -1.56], [bottom + inset, 0, 0],
    [top - inset, 0, 0], [top - .03, -.037, .7], [top, -inset, 1.56]]);
  // The outer wheel needs a step under the scale for the larger carrier.
  const recess = wide ? 1.06 : 0;
  const wall = relief(m, id, aperture, [[bottom, recess + .06, -1.56], [bottom + .08, recess, Math.PI],
    ...(wide ? [[23.86, recess, Math.PI], [23.91, 1, -1.57], [23.91, .08, -1.57],
      [23.96, 0, Math.PI]] as [number, number, number][] : []),
    [top - .08, 0, Math.PI], [top, .06, 1.56]]);
  m.link(rim, wall);
  if (hw.id === '333-guhong-pro-plus') {
    // Dye viewed through several millimetres of clear pink ABS. A thin
    // inner band gives the thicker wall more colour than its bevel.
    if (travel) {
      // A raised six-sided pink rim straddles the two horizontal index
      // marks on the orange spindle (GuHong Pro+ unboxing at 21:10).
      turn(m, Z, id, [[top - .09, 2.95], [top + .26, 2.95], [top + .34, 2.86],
        [top + .34, 2.51], [top + .28, 2.43], [top - .09, 2.43]], 6);
    }
    const tint = F.colors + (travel ? 0 : 8);
    ring(m, tint, top - .46, .16, radius - reliefDepth - .18, bore + .21);
    for (let i = 0; i < count; i++) {
      const a = i * tau / count;
      block(m, tint, radial(a, radius - .43, top - .35), Z, radial(a, 1),
        outer ? .43 : .29, outer ? .94 : .64, .36);
    }
  }
  m.link(relief(m, id, outerContour, [[bottom, -inset, -1.57]]),
    relief(m, id, aperture, [[bottom, recess + .06, -1.57]]));
  if (wide) {
    ring(m, id, 19.40, .436, 6.87, 1.86);
    ring(m, id, 19.81, 1.54, 6.8, 6.3);
  } else if (outer) {
    ring(m, id, 20.23, .91, 6.77, 5.21);
    ring(m, id, 19.40, .436, 6.08, 1.86);
    ring(m, id, 19.81, .49, 5.88, 5.24);
  }
}

function drive(m: Mold, hw: FactoryHardware) {
  const screw = !!hw.controls.screw;
  const top = capAxis(hw) ? 25.16 : 25.75;
  if (hw.id === '333-guhong-pro-plus') {
    turn(m, Z, F.driver, [[23.7, .98], [23.7, 1.58], [25.27, 1.58], [25.34, 1.94],
      [25.44, 1.94], [25.51, 1.81]], 36);
    // Cut the orange face to the same six flats as the socket. A circular bore
    // hides the socket corners when the adjuster is viewed at an angle.
    const face = (bore: boolean) => Array.from({ length: 36 }, (_, i) => {
      const a = i * tau / 36;
      const r = bore ? .58 * Math.cos(tau / 12) / Math.cos(((i % 6) - 3) * tau / 36) : 1.81;
      return m.vertex(new Vector3(r * Math.cos(a), r * Math.sin(a), 25.51), Z, F.driver, .58);
    });
    m.link(face(false), face(true));
    for (const sign of [-1, 1]) {
      block(m, F.key, new Vector3(1.39 * sign, 0, 25.52), Z, X, .89, .33, .061);
    }
    turn(m, Z, F.key, [[25.51, .58], [25.45, .52],
      [25.34, .52], [25.31, .46], [25.31, 0]], 6);
    return;
  }
  if (screw) {
    // The loose screw comes out through the dial. Start the thread above
    // the tapped boss, leaving a long polished shoulder under the head.
    turn(m, Z, F.driver, [[6.7, 0], [6.7, .65], [7.03, .91], [22.81, .91], [22.89, 1.08],
      [24.67, 1.08], [24.79, 1.44]], 24);
    let prior: number[] = [];
    for (let i = 0; i <= 164; i++) {
      const a = i * tau / 16, z = 7.13 + i * .045;
      const line = [[.9, -.24], [1.13, -.035], [1.13, .035], [.9, .24]].map(([r, h]) =>
        m.vertex(radial(a, r, z + h), radial(a, 1, 3 * h).normalize(), F.driver, .67));
      if (prior.length) m.link(prior, line, [false, false, false, true]);
      prior = line;
    }
  }
  if (screw && yjHousing(hw)) return yjScrewHead(m, top);
  turn(m, Z, F.driver, [[top - 1.96, 1.45], [top - 1.96, 1.74], [top - .53, 1.74],
    [top - .4, 2.42], [top - .14, 2.42], [top, 2.23], [top, 1.43], [top - .1, 1.29],
    [top - .1, 0]], 36);
  if (screw) {
    for (const d of [X, Y]) block(m, F.key, Z.clone().multiplyScalar(top - .086), Z, d, 2.38, .54, .05);
  } else {
    turn(m, Z, F.key, [[top - .09, 0], [top - .09, 1.17], [top - .04, 1.17],
      [top - .04, .78], [top - .084, .73], [top - .084, 0]], 6);
    for (const sign of [-1, 1]) {
      const p = new Vector3(sign * 1.88, 0, 0);
      turn(m, Z, F.key, [[top + .01, .29], [top + .01, 0]], 12, p);
    }
    if (hw.controls.travel) {
      const a = m.vertex(new Vector3(0, 2.84, top + .018), Z, F.key, 1);
      m.triangle(a, m.vertex(new Vector3(-.43, 1.53, top + .018), Z, F.key, 1),
        m.vertex(new Vector3(.43, 1.53, top + .018), Z, F.key, 1));
    }
  }
}

/** Four cap latches and access windows. The thinner stem and alternating
 * detent fingers on the double ring remain visible between the shoulders. */
function catches(m: Mold, hw: FactoryHardware, lip: number) {
  const grouped = hw.id === '333-longlin';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const d = radial(a, 1), across = radial(a + Math.PI / 2, 1);
    block(m, F.shell, radial(a, 8.02, 20.87), d, Z, 3.25, 1.86, .42);
    const top = grouped ? 25.49 : 25.92;
    const h = 23.96;
    block(m, F.shell, radial(a, 8.21, top), d, Z, .59, 2.58, .61);
    for (const sign of [-1, 1]) {
      const seat = radial(a, 8.18, h).addScaledVector(across, 1.56 * sign);
      block(m, F.shell, seat, d, Z, 3.93, .48, .52);
      block(m, F.shell, radial(a, 8.15, lip - .46).addScaledVector(across, 1.56 * sign),
        Z, across, .51, .69, .75);
    }
    if (!hw.smart) {
      const pos = radial(a + Math.PI / 4, 8.62);
      turn(m, Z, F.shell, [[19.55, .93], [24.89, .93], [25.16, .88], [25.26, .79],
        [25.26, .54], [25.17, .48], [23.32, .48], [23.32, 0]], 16, pos);
    }
    if (!i && !usesStarDial(hw)) {
      boss(m, F.well, [radial(-.063, 8.56), radial(.063, 8.56), radial(0, 7.51)],
        [[25.16, 0, 0], [25.31, -.02, 1.57]]);
    }
  }
  if (usesStarDial(hw)) {
    // A gap between each pair of fixed tabs points to the outer row.
    const y = hw.smart ? 7.49 : 8.07;
    for (const sign of [-1, 1]) for (const side of [-1, 1]) {
      block(m, F.shell, new Vector3(side * .75, y * sign, 25.24), Z, Y, 1.12, .94, 1.17);
      block(m, F.well, new Vector3(side * .26, y * sign, 25.46), Z, Y, .88, .083, .52);
    }
  }
}

/** Zhanchi premium manual, pp 2, 5–6. Four matching magnets in the
 * replaceable carrier and four in the centre lid. */
function lidCoupler(m: Mold) {
  // The white replacement exposes the four recessed octagonal sockets.
  // The round magnets seat against a ledge above their floors.
  const sockets = Array.from({ length: 4 }, (_, i) => radial(Math.PI / 4 + i * Math.PI / 2, 3.94));
  const edge = circle(new Vector2(), 5.32, 64);
  const holes = [circle(new Vector2(), 2.61, 48),
    ...sockets.map(o => circle(new Vector2(o.x, o.y), 1.02, 8))];
  const at = (z: number) => (p: Vector2) => new Vector3(p.x, p.y, z);
  sheet(m, F.cap, edge, holes, at(25.46), Z, .78);
  sheet(m, F.cap, edge, [holes[0]], at(25.16), Z.clone().negate());
  turn(m, Z, F.cap, [[25.16, 5.32], [25.22, 5.39], [25.4, 5.39], [25.46, 5.32]], 64);
  turn(m, Z, F.cap, [[25.46, 2.61], [25.4, 2.55], [25.22, 2.55], [25.16, 2.61]], 48);
  // Give each nickel face a local radius for the concentric finish,
  // including while the carrier is moving between stops.
  const disc = (o: Vector3, id: number, z: number, n: Vector3) => {
    const center = o.clone().setZ(z);
    const mid = m.vertex(center, n, id, .62);
    const rim = Array.from({length: 24}, (_, i) =>
      m.vertex(center.clone().add(radial(i * tau / 24, .82)), n, id, .62, 1));
    rim.forEach((v, i) => m.triangle(mid, v, rim[(i + 1) % rim.length]));
  };
  for (const o of sockets) {
    turn(m, Z, F.cap, [[25.46, 1.02], [25.36, 1.02], [25.36, .81],
      [25.22, .81], [25.22, 0]], 8, o, .18);
    turn(m, Z, F.cap, [[25.46, 1.26], [25.62, 1.26], [25.7, 1.17],
      [25.7, 1.08], [25.63, 1.02], [25.46, 1.02]], 8, o);
    turn(m, Z, F.rotor, [[25.36, 0], [25.36, .88], [25.7, .9],
      [25.78, .82]], 24, o);
    disc(o, F.rotor, 25.78, Z);
    // Each fixed magnet faces the spindle from the underside of the lid
    // at z=26.21. The small bosses and connecting ribs lift with it.
    turn(m, Z, LATCH + 2, [[26.21, .94], [26.06, .94], [26.06, 1.12],
      [26.13, 1.18], [26.21, 1.18]], 24, o);
    turn(m, Z, F.capInk, [[25.94, .82], [26.01, .9],
      [26.21, .9], [26.21, 0]], 24, o);
    disc(o, F.capInk, 25.94, Z.clone().negate());
    const axis = o.y * o.x > 0 ? X : Y;
    block(m, LATCH + 2, o.clone().setZ(26.15).addScaledVector(axis, -o.dot(axis)),
      Z, axis, 3.26, .28, .12);
  }
  for (const sign of [-1, 1]) for (const offset of [-.19, .19])
    block(m, F.cap, new Vector3(sign * 3.98, offset, 25.51), Z, X, 2.54, .14, .1);
}

/** Tornado V5 plate 19 and M Pro V3 plate 03. Both rows of numbers
 * belong to a single 16-point star. Its top and bottom tips are exposed
 * at the two fixed notches in the centre wall. */
function numberedStar(m: Mold, hw: FactoryHardware) {
  const radius = hw.smart ? 7.16 : 7.94;
  const tip = radius - 1.14;
  const teeth = [[-.5, 1], [-.36, .93], [-.076, .037], [0, 0], [.076, .037], [.36, .93]];
  const outer: Vector3[] = [], inner: Vector3[] = [];
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16, mark = 1 + (16 - i) % 8;
    const sector = [];
    for (const [f, d] of teeth) {
      const angle = a + f * tau / 16;
      outer.push(radial(angle, radius - d * 1.14));
      inner.push(radial(angle, 3.42));
      sector.push(radial(angle, radius - d * 1.14 - .083));
    }
    sector.push(radial(a + .5 * tau / 16, tip - .087),
      radial(a + .5 * tau / 16, 3.53), radial(a, 3.53), radial(a - .5 * tau / 16, 3.53));
    boss(m, F.colors + mark - 1, sector, [[24.44, 0, 0], [24.52, 0, 1.57]]);
    // A pair of marks follows each tooth all the way around the wheel.
    printDial(m, F.tensionInk, String(mark), a, 4.48, 24.544, .94);
    printDial(m, F.tensionInk, String(mark), a, radius - 1.09, 24.544, hw.smart ? .84 : .98);
    block(m, F.tension, radial(a, 5.55, 21.02), Z, radial(a, 1), .91, .98, .52 + .06 * mark);
  }
  const skin = relief(m, F.tension, outer, [[21.26, -.18, -1.56], [21.49, 0, 0], [24.31, 0, 0],
    [24.43, -.036, .72], [24.47, -.08, 1.57]]);
  const bore = relief(m, F.tension, inner, [[23.72, .1, -1.56], [23.83, 0, Math.PI],
    [24.39, 0, Math.PI], [24.47, .07, 1.57]]);
  m.link(skin, bore);
  // The spring and suspension rings fit under the shelf in the star.
  const under = inner.map(p => p.clone().setLength(4.95));
  const lip = relief(m, F.tension, under, [[21.26, .07, -1.57], [21.39, 0, Math.PI], [23.72, 0, Math.PI]]);
  m.link(lip, relief(m, F.tension, inner, [[23.72, .1, -1.57]]));
  m.link(relief(m, F.tension, outer, [[21.26, -.18, -1.57]]),
    relief(m, F.tension, under, [[21.26, .07, -1.57]]));
  ring(m, F.tension, 19.39, .44, 5.85, 1.86);
  ring(m, F.tension, 19.82, 1.51, 5.54, 4.95);
}

/** Positive-through apertures. The same contour defines both faces and
 * the bevel. This leaves the printed inner row visible from either side
 * when the cover is separated from the star in the exploded view. */
function starCover(m: Mold, hw: FactoryHardware) {
  const r = hw.smart ? 5.39 : 5.77;
  const p0 = new Vector2();
  const face = (z: number) => (p: Vector2) => new Vector3(p.x, p.y, z);
  const body = circle(p0, r, 72), shaft = circle(p0, 2.89, 48);
  const windows = [-1, 1].map(s => new Vector2(0, s * 4.48));
  const holes = [shaft, ...windows.map(p => circle(p, .83, 32))];
  sheet(m, F.travel, body, holes, face(25.08), Z, .84);
  sheet(m, F.travel, body, holes, face(24.65), Z.clone().negate(), .66);
  turn(m, Z, F.travel, [[24.65, r], [24.72, r + .07], [25, r + .07], [25.08, r]], 72);
  turn(m, Z, F.travel, [[25.08, 2.89], [24.97, 2.81], [24.74, 2.81],
    [24.65, 2.89]], 48);
  for (const p of windows) {
    turn(m, Z, F.travel, [[25.08, .98], [25.151, .91], [25.151, .86],
      [25.05, .81], [24.72, .79], [24.65, .83]], 32, face(0)(p));
  }
  for (const sign of [-1, 1]) {
    const lug = [];
    for (const end of [-1, 1]) for (let i = 0; i <= 8; i++) {
      const a = i * Math.PI / 8;
      lug.push(new Vector3(4.16 * sign + end * (.42 + .46 * Math.sin(a)), end * .46 * Math.cos(a), 0));
    }
    boss(m, F.travelInk, lug, [[25.07, .037, 0], [25.59, .037, 0], [25.64, -.034, 1.57]]);
    boss(m, F.travel, lug, [[25.64, -.069, 0], [25.7, -.12, 1.57]]);
  }

  // Recessed cross socket and cylindrical retaining collar at the axis.
  turn(m, Z, F.driver, [[23.56, 1.51], [23.56, 2.56], [23.76, 2.72],
    [25.16, 2.72], [25.31, 2.57], [25.31, 2.43], [25.43, 2.33]], 48);
  const cross = [[-.49, 1.79], [.49, 1.79], [.62, 1.66], [.62, .74], [.74, .62],
    [1.66, .62], [1.79, .49], [1.79, -.49], [1.66, -.62], [.74, -.62], [.62, -.74],
    [.62, -1.66], [.49, -1.79], [-.49, -1.79], [-.62, -1.66], [-.62, -.74],
    [-.74, -.62], [-1.66, -.62], [-1.79, -.49], [-1.79, .49], [-1.66, .62],
    [-.74, .62], [-.62, .74], [-.62, 1.66]].map(([x,y]) => new Vector2(x,y));
  sheet(m, F.driver, circle(p0, 2.33, 48), [cross], face(25.43), Z, .88);
  relief(m, F.key, cross.map(face(0)), [[24.4, -.12, Math.PI], [25.32, -.083, Math.PI],
    [25.43, 0, 2.32]]);
  sheet(m, F.key, cross, [], face(24.4), Z, .36);
}

/** The MS3R adjuster has a violet three-spoke wheel inside a cobalt
 * sleeve. Fifteen marks surround the three windows. The click stops and
 * axle are part of the wheel, so there is no metal screw on top. */
function ms3rDial(m: Mold) {
  const pointer = tau * .54;
  ring(m, F.travel, 19.39, .45, 6.02, 1.78);
  ring(m, F.travel, 19.82, 4.48, 6.06, 5.05);
  ring(m, F.travel, 24.27, .66, 6.37, 4.79);
  ring(m, F.travel, 24.82, .38, 6.33, 5.88);
  ring(m, F.travel, 24.89, .24, 5.16, 4.78);
  for (const sign of [-1, 1]) {
    const a = pointer - tau / 4 + (sign < 0 ? Math.PI : 0);
    block(m, F.travel, radial(a, 5.71, 24.95), Z, radial(a, 1), 1.69, 2.39, .41);
    block(m, F.travel, radial(a, 5.76, 20.31), Z, radial(a, 1), 1.96, 2.21, .61);
  }
  boss(m, F.travelInk, [radial(pointer - .101, 6.06), radial(pointer + .101, 6.06),
    radial(pointer, 4.84)], [[24.96, 0, 0], [25.24, -.04, 1.57]]);
  ring(m, F.tension, 23.53, 1.65, 4.64, 3.21);
  ring(m, F.tension, 25.14, .21, 4.67, 3.24);
  // The drive pin extends through the compression spring.
  turn(m, Z, F.tension, [[9.71, 0], [9.71, 1.04], [10.08, 1.27], [20.9, 1.27],
    [21.3, 1.43], [25.2, 1.43], [25.48, 1.31], [25.48, 0]], 32);
  for (let i = 0; i < 3; i++) {
    const a = pointer + tau * (.114 + i / 3);
    block(m, F.tension, radial(a, 2.15, 24.64), Z, radial(a, 1), 2.65, 1.43, 1.38);
  }
  for (let i = 0; i < 15; i++) {
    const a = pointer + i * tau / 15;
    printDial(m, F.tensionInk, String(1 + i % 5), a, 3.96, 25.364, .84);
    block(m, F.tension, radial(a, 3.88, 23.54), Z, radial(a, 1), 1.12, .75, .19 + (i % 5) * .049);
  }
}

/** MS3R primary shell, CCCStore photos 04–05 and the black cutaway.
 * The lip has a rounded exterior and a much squarer octagonal bore.
 * Four opposing latches project from the diagonal flats. Retain the
 * same outer bearing and skirt as the other three-layer moulds. */
function ms3rCup(m: Mold, wall: Vector3[], lip: number) {
  const inside = wall.map(p => {
    const d = p.clone().normalize(), x = Math.abs(d.x), y = Math.abs(d.y);
    return d.multiplyScalar(Math.min(7.51 / Math.max(x, y), 11.95 / (x + y)));
  });
  const rim = relief(m, F.shell, wall, [
    [18.77, -.94, -.6], [19.47, -.48, 0], [22.84, -.2, 0], [25.13, -.1, 0],
    [lip - .28, 0, 0], [lip - .082, -.06, .69], [lip, -.22, 1.57],
  ]);
  const bore = relief(m, F.shell, inside, [
    [19.24, -.73, Math.PI], [20.18, -.28, Math.PI], [22.65, -.1, Math.PI],
    [lip - .18, 0, Math.PI], [lip - .04, .096, 2.24], [lip, .18, 1.57],
  ]);
  m.link(rim, bore);
  for (let i = 0; i < 4; i++) {
    const along = tau * i / 4 + tau / 8;
    const d = radial(along, 1);
    // A slot at the root of each keeper is visible through the cap opening.
    block(m, F.shell, radial(along, 8.25, 22.5), d, Z, 5.56, .69, .61);
    block(m, F.shell, radial(along, 7.78, 25.21), d, Z, .59, .87, 1.53);
    block(m, F.shell, radial(along, 7.21, 25.05), d, Z, .77, .79, .47);
    const u = radial(tau * i / 4, 1);
    block(m, F.shell, radial(tau * i / 4, 7.28, 20.47), u, Z, 2.13, 1.99, .69);
  }
}

function standardHousing(m: Mold, hw: FactoryHardware) {
  const huangLong = hw.id === '333-huanglong-v2';
  const { lip, wall } = centerSkirt(m, F.shell, F.shell, 10.1, huangLong ? 3.38 : undefined);
  if (hw.id === '333-ms3r') {
    ms3rCup(m, wall, lip);
    turn(m, Z, F.shell, [[19.28, 8.97], [19.28, 1.67], [10.1, 1.67]], 60);
    return;
  }
  const omit = (z: number, j: number) => !huangLong && z === 25.13 && (j + 2) % 20 < 4;
  const outside = relief(m, F.shell, wall, [[18.77, -.94, -.6], [19.47, -.48, 0], [22.84, -.2, 0],
    [25.13, -.1, 0], [lip - .28, 0, 0], [lip - .079, -.06, .69], [lip, -.22, 1.57], [lip, -.57, 1.57]], false, omit);
  const innerWall = wall.map(p => p.clone().setLength(p.length() - .738));
  const inside = relief(m, F.shell, innerWall, [[19.24, -.13, Math.PI], [22.84, -.06, Math.PI],
    [25.13, 0, Math.PI], [lip - .15, 0, Math.PI], [lip - .03, .051, 2.06]], false, omit);
  m.link(outside, inside);
  turn(m, Z, F.shell, [[19.28, 8.97], [19.28, 1.67], [10.1, 1.67]], 60);
  if (huangLong) {
    for (let i = 0; i < 4; i++) {
      const pos = radial((i + .5) * tau / 4, 9.43);
      turn(m, Z, F.shell, [[19.31,1.31], [lip-.32,1.31], [lip-.2,1.23],
        [lip-.2,.84], [lip-.31,.75], [21.1,.75]], 28, pos);
      turn(m, Z, F.well, [[21.08,.755], [21.13,.755], [21.13,0]], 28, pos);
    }
    return;
  }
  catches(m, hw, lip);
  if (hw.id === '333-tianma-x3-plus-v4') ring(m, F.pole, 13.81, .55, 5.27, 3.14);
}

/** LongLin 7732A-1. The upper ring magnet is visible above a short
 * unnumbered cup. The numbered teeth belong to the outer crown. */
function longLinCenter(m: Mold, hw: FactoryHardware) {
  wheel(m, hw, 'travel', true);
  ring(m, F.tension, 19.92, .43, 5.03, 1.88);
  ring(m, F.tension, 20.31, 3.88, 4.66, 4.12);
  ring(m, F.tension, 23.61, .87, 5.03, 4.19);
  ring(m, F.bottom, 20.36, .88, 4.07, 2.18);
  ring(m, F.top, 24.08, 1.08, 3.88, 2.32);
  for (let i = 0; i < 18; i++) {
    const a = i * tau / 18;
    block(m, F.tension, radial(a, 4.61, 24.58), Z, radial(a, 1), .87, .68, .45);
    const h = .51 + .061 * (i%9);
    block(m, F.tension, radial(a, 4.81, 23.73 - h / 2), Z, radial(a, 1), .54, .61, h);
  }
  // The photo of the removed insert shows a metal rim around a plastic
  // eye. Keep this separate from the moving cup during disassembly.
  turn(m, Z, F.driver, [[23.32, 1.59], [23.32, 2.17], [23.78, 2.19], [23.81, 3.79],
    [24.02, 3.79], [24.06, 2.28], [25.09, 2.28], [25.23, 2.11]], 48);
  const aperture = circle(new Vector2(), .59, 28).map(p => new Vector2(p.x, p.y * 1.76));
  const roof = (p: Vector2) => new Vector3(p.x, p.y, 25.23);
  sheet(m, F.driver, circle(new Vector2(), 2.11, 48), [aperture], roof, Z, .83);
  relief(m, F.key, aperture.map(roof).reverse(), [[24.52, -.08, Math.PI],
    [25.07, -.08, Math.PI], [25.23, 0, 2.2]]);
  sheet(m, F.key, aperture, [], p => new Vector3(p.x,p.y,24.52), Z, .32);
}

/** TG V2. The upper hub has six pairs of notches. Its eighteen printed
 * stops repeat 1–6 three times. The low, smooth outer ledge carries two
 * runs of 1–9, leaving the spring visible between the two scales. */
function tgCenter(m: Mold) {
  ring(m, F.tension, 19.47, .36, 6.61, 1.78);
  ring(m, F.tension, 19.77, 2.17, 6.49, 5.06);
  ring(m, F.tension, 21.78, .94, 7.64, 5.06);
  ring(m, F.tension, 22.68, .14, 7.59, 7.39);
  ring(m, F.tension, 22.68, .14, 5.34, 5.09);
  for (let i = 0; i < 18; i++) {
    const a = tau * i / 18;
    printDial(m, F.tensionInk, String(1 + i % 9), a, 6.39, 22.737, 1.13);
    printDial(m, F.travelInk, String(1 + i % 6), a, 3.09, 26.018, 1.08);
    block(m, F.tension, radial(a, 6.72, 21.08), Z, radial(a, 1), .91, 1.02, .67 + (i % 9) * .086);
  }
  // The recessed face and paired slots allow the key to turn the hub.
  ring(m, F.travel, 23.52, 1.02, 3.93, 1.49);
  ring(m, F.travel, 24.43, 1.57, 4.14, 1.55);
  ring(m, F.travel, 24.36, 1.33, 4.47, 4.02);
  for (let i = 0; i < 6; i++) {
    const a = tau * i / 6;
    for (const [lo, hi] of [[-.437, -.192], [-.078, .078], [.192, .437]]) {
      const points = Array.from({ length: 5 }, (_, j) => a + lo + (hi - lo) * j / 4);
      const arc = [...points.map(t => radial(t, 4.82)), ...points.reverse().map(t => radial(t, 4.13))];
      boss(m, F.travel, arc, [[24.37, -.05, -1.55], [24.5, 0, 0], [25.89, 0, 0], [26.05, -.076, 1.55]]);
    }
  }
  // A short double-flat keyway sits in the axle, with the flats parallel
  // to the fixed pointers. The numbers move around the keyway.
  turn(m, Z, F.driver, [[23.99, 1.41], [25.89, 1.47], [26.002, 1.4], [26.002, 1.21],
    [25.89, 1.12], [25.21, 1.12]], 48);
  turn(m, Z, F.key, [[25.21, 1.13], [25.21, 0]], 36, undefined, .23);
  for (const side of [-1, 1]) {
    const a = side > 0 ? 0 : Math.PI;
    block(m, F.driver, new Vector3(.989 * side, 0, 25.59), Z, Y, 1.1, .68, .8);
    boss(m, F.key, [radial(a - .193, 1.16), radial(a + .193, 1.16), radial(a, 1.98)],
      [[26.006, 0, 0], [26.029, -.016, 1.57]]);
  }
}

/** HT001–HT004. The scales read in opposite directions. The spring
 * shows through the two keyways in the outer purple collar. */
function waveRiderDial(m: Mold) {
  const count = 128;
  const rim: Vector3[] = [], bore: Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const a = i * tau / count;
    const j = Math.min(i % 64, 64 - i % 64);
    const notch = j < 2 ? 1.68 - .09*j : j === 2 ? 1.34 : 0;
    rim.push(radial(a, 7.83));
    bore.push(radial(a, 5.12 + notch));
  }
  const face = relief(m, F.tension, rim, [[23.43,-.13,-1.57], [23.56,0,0],
    [24.87,0,0], [24.96,-.04,.82], [25.02,-.16,1.57]]);
  m.link(face, relief(m, F.tension, bore, [[23.43,.08,-1.57], [23.54,0,Math.PI],
    [24.92,0,Math.PI], [25.02,.09,1.57]]));
  m.link(relief(m, F.tension, rim, [[23.43,-.13,-1.57]]),
    relief(m, F.tension, bore, [[23.43,.08,-1.57]]));
  ring(m, F.tension, 19.42, .4, 6.89, 1.77);
  ring(m, F.tension, 19.81, 3.7, 6.85, 6.17);
  ring(m, F.travel, 23.49, 1.23, 5.04, 1.92);
  ring(m, F.travel, 24.64, .15, 3.38, 1.89);
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16;
    const label = String(1 + i % 8);
    printDial(m, F.tensionInk, label, a, i % 8 ? 6.57 : 7.24, 25.039, i % 8 ? 1.04 : .74);
    printDial(m, F.travelInk, label, Math.PI / 2 - a, 4.18, 24.744, .91);
  }
  // Recessed fastener with a pair of radial tabs. The gap between the
  // flats is the horizontal index for the inner scale.
  turn(m, Z, F.driver, [[22.61,0], [22.61,1.42], [24.4,1.44], [24.49,1.86],
    [25.04,1.86], [25.14,1.75], [25.14,1.2], [25.05,1.12], [24.71,1.12]], 36);
  turn(m, Z, F.key, [[24.69,1.15], [24.71,1.15], [24.71,0]], 36);
  turn(m, Z, F.driver, [[24.7,0],[24.7,.96],[24.96,.96],[25.04,.88],[25.04,0]], 28);
  for (const s of [-1,1]) {
    block(m, F.driver, new Vector3(1.06*s,0,25.12), Z, X, 1.01,.64,.23);
    block(m, F.key, new Vector3(1.63*s,0,25.15), Z, X, .32,.12,.035);
  }
}

export function factoryCenter(m: Mold, hw: FactoryHardware) {
  if (yjHousing(hw)) yjSeat(m, hw);
  else standardHousing(m, hw);
  if (hw.id === '333-longlin') return longLinCenter(m, hw);
  suspension(m, hw);
  if (hw.id === '333-waverider-v2') return waveRiderDial(m);
  if (hw.id === '333-huanglong-v2') return huangLongDial(m);
  if (hw.id === '333-stellar' && hw.edition === 'core') {
    // No verified numbered system on the Core. A plain washer supports
    // the seat, without copying the Ultra's keyed 9-step ratchet.
    ring(m, F.driver, 23.5, .43, 4.14, 1.69);
    turn(m, Z, F.driver, [[23.91,1.68],[23.91,2.63],[24.61,2.63],[24.8,2.44],[24.8,0]], 32);
    for (const d of [X,Y]) block(m, F.key, Z.clone().multiplyScalar(24.81), Z, d, 3.2, .6, .034);
    return;
  }
  if (yjHousing(hw)) {
    if (!hw.controls.screw) return yjAero(m);
    yjRatchet(m);
    return drive(m, hw);
  }
  if (usesStarDial(hw)) {
    numberedStar(m, hw);
    starCover(m, hw);
    return;
  }
  if (hw.id === '333-ms3r') return ms3rDial(m);
  if (hw.id === '333-tg-v2') return tgCenter(m);
  const inner = innerTravel(hw);
  wheel(m, hw, inner ? 'tension' : 'travel', true);
  wheel(m, hw, inner ? 'travel' : 'tension', false);
  drive(m, hw);
  if (capAxis(hw)) lidCoupler(m);
}

export function centerPose(hw: FactoryHardware): NonNullable<HardwareMold['pose']> {
  const pitch = factoryDegrees(hw), inner = innerTravel(hw);
  const direction = increasingTravel(hw) ? 1 : -1;
  const c = hw.controls;
  return (kind, s, spread, gap, move, moveCoil) => {
    if (kind !== 'center') return;
    const l = Math.max(0, (spread - .23) / .77);
    const rise = c.travel ? direction * .061 * camLevel(s.travel, c.travel) : 0;
    const compression = c.tension ? (hw.id === '333-tornado-v5' && hw.edition.startsWith('pioneer') ? .188 : .078)
      * camLevel(s.tension, c.tension) : 0;
    const turns = c.screw ? s.screwTurns ?? 0 : 0;
    const axis = rise - turns * .45;
    const lower = 7.6 * l + .28 * gap + compression;
    const upper = (hw.id === '333-longlin' ? 14.51 : 11.13) * l + .5 * gap + axis;
    move(F.bottom, lower);
    if (!fourDiscSeat(hw)) move(F.top, upper);
    if (!hw.mechanism.startsWith('maglev')) moveCoil(F.wire, lower, upper);
    else {
      const count = rings(hw);
      for (let i = 1; i < count - 1; i++) {
        const installed = i < Math.ceil(count / 2) ? lower : upper;
        const loose = lower + (upper - lower) * i / (count - 1);
        move(F.layer + i - 1, installed + (loose - installed) * l);
      }
    }
    const liftedCup = (yjHousing(hw) && c.screw) || hw.id === '333-tg-v2';
    const follower = liftedCup ? compression * (1 - l) : 0;
    const outer = 4.44 * l + .17 * gap + follower;
    const nut = 13.2 * l + .68 * gap + axis;
    const travel = (s.travel - 1) * pitch.travel * rad;
    // GuHong compression is read against the 1 on the travel ring. Changing
    // travel carries the outer ring, including during fractional detent moves.
    const floatingPointer = hw.id === '333-guhong-pro-plus' || hw.id === '333-ms3r';
    const tension = (s.tension - 1) * pitch.tension * rad + (floatingPointer ? travel : 0);
    const huangLong = hw.id === '333-huanglong-v2';
    if (huangLong) move(F.layer, lower, tension);
    if (fourDiscSeat(hw)) {
      move(F.colors + 1, upper, travel);
      move(F.top, upper, travel);
    }
    if (usesStarDial(hw)) {
      // Both scales rotate with tension. The travel setting is the offset of
      // the two circular windows relative to the same moving star.
      const lift = outer + axis;
      move(F.tension, lift, tension);
      move(F.tensionInk, lift, tension);
      for (let i = 0; i < 8; i++) move(F.colors + i, lift, tension);
      move(F.travel, nut, tension + travel);
      move(F.travelInk, nut, tension + travel);
    } else {
      // The YuXin travel setting is read against a moving yellow pointer.
      const reading = huangLong ? tension + travel : travel;
      for (const id of [F.travel, F.travelInk]) move(id, inner ? nut : outer, reading);
      const cup = hw.id === '333-longlin' ? lower : inner ? outer : nut;
      for (const id of [F.tension, F.tensionInk]) move(id, cup, tension);
      if (hw.id === '333-guhong-pro-plus') {
        move(F.colors, nut, travel);
        move(F.colors + 8, outer, tension);
      }
    }
    const bolt = (c.screw ? 17.8 : 15.56) * l + .82 * gap + axis;
    for (const id of [F.driver, F.key]) move(id, bolt, (turns - (c.screw ? Math.min(6, spread * 11) : 0)) * tau);
    if (hw.smart) for (const id of [F.sleeve, F.contact]) move(id, 2.24 * l + .1 * gap);
    if (capAxis(hw)) {
      // The fixed magnets use the lid transform, outside the adjuster.
      const cover = 17.81 * l + .91 * gap;
      const angle = ((s.cap ?? 3) - 1) * pitch.cap * rad;
      move(F.cap, cover, angle);
      move(F.rotor, cover, angle);
    }
  };
}
