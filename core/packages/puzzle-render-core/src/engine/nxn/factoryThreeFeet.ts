import { Vector2, Vector3 } from 'three';
import { factoryDegrees, hasSpareFeet, type FactoryHardware } from '../turnFeel';
import { F, stations } from './factoryThreeCore';
import { bridgeEdge, cupCorner, hasCupShoe } from './factoryThreeCups';
import { huangLongCorner, huangLongEdge, huangLongPad } from './factoryThreeHuangLong';
import { hasWing as wing, yjCorner, yjEdge, yjHousing, yjSwap, yjTabs } from './factoryThreeYJ';
import { tgCrown, tgPad, tgPose } from './factoryThreeTG';
import { printDial } from './gan16';
import type { HardwareMold } from './hardwareMold';
import { camLevel } from './maglevMechanism';
import { block, circle, cornerAxis as C, crossBlade as B, edgeAxis as E, loft, padPlane, sheet } from './smartCore';
import { Mold, speedDimensions, turn, X, Y, Z } from './speedMold';

const tau = Math.PI * 2;
const rad = Math.PI / 180;
const U = X.clone().projectOnPlane(C).normalize(), V = C.clone().cross(U);
const around = (a: number) => U.clone().multiplyScalar(Math.cos(a)).addScaledVector(V, Math.sin(a));
const tianma = (hw: FactoryHardware) => hw.id === '333-tianma-x3-plus-v4';
const relay = (hw: FactoryHardware) => hw.id === '333-tg-v2';
const strip = (hw: FactoryHardware) => hw.id === '333-longlin';

/** Map the existing engraved numerals onto a local wheel, including the
 * mirrored face on the other side of the edge carriage. */
class Engraving extends Mold {
  private readonly up: Vector3;
  constructor(private readonly out: Mold, private readonly origin: Vector3, private readonly axis: Vector3,
      private readonly right: Vector3) {
    super();
    this.up = axis.clone().cross(right);
  }
  override vertex(p: Vector3, _normal: Vector3, id: number, light: number) {
    const world = this.origin.clone().addScaledVector(this.right, p.x).addScaledVector(this.up, p.y).addScaledVector(this.axis, p.z);
    return this.out.vertex(world, this.axis, id, light);
  }
  override triangle(a: number, b: number, c: number) { this.out.triangle(a, b, c); }
}

function slot(m: Mold, surface: number, o: Vector3, n: Vector3, d: Vector3, z: number, size: number) {
  const centre = o.clone().addScaledVector(n, z);
  block(m, surface, centre, n, d, size, .27, .061);
  for (const sign of [-1, 1]) {
    turn(m, n, surface, [[-.02, .141], [.031, .141], [.031, 0]], 10, centre.clone().addScaledVector(d, sign * size / 2));
  }
}

function pole(m: Mold, axis: Vector3, o: Vector3, radius: number, id: number) {
  turn(m, axis, F.trim, [[-1.23, radius + .41], [-.12, radius + .41], [0, radius + .3],
    [0, radius + .12], [-.13, radius + .021], [-1.17, radius + .021]], 18, o);
  turn(m, axis, id, [[-1.15, 0], [-1.15, radius], [-.11, radius],
    [-.052, radius - .08], [-.052, 0]], 18, o, .85);
}

/** LongLin plate 12 shows three rows of oil wells running down each
 * edge pad. Drill through the flat sheet and close each well separately. */
function lubricantWells(m: Mold, holes: Vector2[][], point: (p: Vector2) => Vector3, n: Vector3) {
  // The middle column is staggered. There are 5 + 4 + 5 recesses here
  // and a separate 3 by 2 set on the neck below the contact pad.
  for (const col of [-1, 0, 1]) for (let row = 0; row < (col ? 5 : 4); row++) {
    const t = 20.74 - 1.036 * (row + (col ? 0 : .5)), d = .94 * col;
    const o = new Vector2(t + d, t - d);
    holes.push(circle(o, .468, 12));
    turn(m, n, F.shell, [[0, .468], [-.062, .411], [-.385, .406], [-.491, .33],
      [-.534, .18], [-.534, 0]], 12, point(o), .32);
  }
}

/** GuHong Pro+ teardown BV184xKzJEsr, 1:52–3:12. A small pink cam
 * surrounds the magnet at the inner end of the ivory foot. The three
 * coloured shells meet at the narrow ivory neck. */
function guHongCorner(m: Mold, hw: FactoryHardware) {
  const facing = C.clone().negate();
  const sections = [[2.16, 10.89], [2.41, 10.73], [3.38, 10.73], [4.39, 10.76],
    [5.43, 10.98], [5.89, 11.28], [6.03, 11.66], [6.09, 12.26], [6.06, 12.87],
    [5.92, 13.34], [5.65, 13.57], [5.28, 13.72], [4.88, 13.76], [3.92, 13.86],
    [2.68, 14.15], [2.12, 14.49], [2.05, 14.15], [2.05, 11.04], [2.16, 10.89]];
  loft(m, F.shoe, sections.map(([width, z]) => Array.from({ length: 72 }, (_, j) => {
    const a = j * tau / 72;
    const r = width * (1 + Math.max(0, width - 3.38) * (.05 * Math.cos(3 * a) + .009 * Math.cos(6 * a)));
    return around(a).multiplyScalar(r).addScaledVector(C, z);
  })), .82);
  turn(m, C, F.shoe, [[13.73, 0], [13.73, 2.11], [14.67, 2.35], [15.49, 2.17],
    [18.48, 2.19], [20.93, 2.3], [22.56, 2.38], [23.12, 2.46], [23.12, 0]], 36);
  turn(m, C, F.shell, [[22.54, 2.37], [22.87, 2.83], [23.96, 4.11], [24.37, 4.41], [24.37, 0]], 36);
  for (let i = 0; i < 3; i++) {
    const d = around(i * tau / 3);
    block(m, F.shoe, C.clone().multiplyScalar(18.8).addScaledVector(d, 2.16), d, C, 8.17, .82, .39);
  }
  turn(m, C, F.rod, [[10.03, 0], [10.03, 1.08], [10.12, 1.21], [12.64, 1.21], [12.64, 0]], 32, undefined, .88);
  // A round nickel disc sits in a hexagonal driver. Use a round
  // bore so the moving pole clears the flats at all five stops.
  turn(m, C, F.dial, [[12.84, 1.25], [10.16, 1.25], [10.06, 1.31],
    [10.06, 1.51], [10.19, 1.62], [12.84, 1.62]], 36, undefined, .83);
  turn(m, C, F.dial, [[12.84, 1.78], [10.24, 1.78], [10.14, 1.82],
    [10.14, 2.02], [10.25, 2.16], [10.61, 2.16], [10.83, 2.03],
    [12.84, 2.03], [12.84, 1.78]], 6, undefined, .86);
  for (let i = 0; i < 6; i++) {
    const d = around((i + .5) * tau / 6);
    block(m, F.dial, d.clone().multiplyScalar(1.88).addScaledVector(C, 10.48),
      d, C, .56, .35, .19, .73);
  }
  // Three circular press points sit just inside the rolled triangular
  // flange. They are moulded in the same ivory plastic as the foot.
  for (let i = 0; i < 3; i++) {
    const p = around(i * tau / 3).multiplyScalar(4.61);
    turn(m, C, F.shoe, [[11.14, .86], [10.72, .86], [10.64, .74], [10.64, .61],
      [10.69, .54], [10.77, .54], [10.77, .49], [10.71, .45], [10.71, 0]], 24, p);
  }
  const pitch = factoryDegrees(hw).magnet * rad;
  const glyphs = new Engraving(m, new Vector3(), facing, U);
  for (let i = 0; i < (hw.controls.magnet ?? 0); i++) {
    printDial(glyphs, F.label, String(i + 1), (i - 2) * pitch, 2.92, -10.696, .84);
  }
  // The numbers stay on the ivory foot. A raised pointer rotates on the cam.
  const first = around(-2 * pitch - Math.PI / 2);
  block(m, F.dial, first.clone().multiplyScalar(2.06).addScaledVector(C, 10.36), facing, first, .92, .38, .34, .81);
}

/** MS3R production photograph and contact plate diagrams. The corner
 * snaps on a translucent stalk. Its triangular foot flares into three
 * rounded lobes. The texture is recessed into the facing contact pads. */
function ms3rCorner(m: Mold) {
  const rings = [[.84, 13.61], [1.1, 13.4], [1.45, 13.22], [3.58, 13.18],
    [4.01, 13.21], [4.58, 13.21], [5.42, 13.28], [5.88, 13.41],
    [5.98, 13.57], [6.04, 14.43], [5.87, 14.63], [5.58, 14.72],
    [4.39, 14.74], [2.21, 14.93]];
  // The stem sits about 16 mm below the gap. Bake the recess into the
  // local light coefficient. The common opening shader restores the
  // transmitted light as the corner is removed from its neighbours.
  loft(m, F.shoe, rings.map(([r, z]) => Array.from({ length: 60 }, (_, j) => {
    const a = j * tau / 60;
    const width = r * (1 + .173 * Math.cos(3 * a) + .036 * Math.cos(6 * a));
    return around(a).multiplyScalar(width).addScaledVector(C, z - .044 * width * width);
  })), .14);
  turn(m, C, F.trim, [[13.58, .98], [15.26, .98], [15.26, 0]], 20, undefined, .13);
  turn(m, C, F.shoe, [[13.96, 1.72], [14.35, 2.51], [14.82, 2.58], [15.2, 2.08],
    [21.72, 2.08]], 36, undefined, .102);
  // The stalk seats inside the shoulder of the shell.
  turn(m, C, F.shell, [[21.72, 2.08], [22.21, 2.99], [23.54, 3.14], [24.11, 4.13], [24.11, 0]], 36);
  for (let i = 0; i < 3; i++) {
    const d = around(i * tau / 3);
    block(m, F.cornerBoss, C.clone().multiplyScalar(15.25).addScaledVector(d, 2.88), d, C, 1.69, .83, 2.37, .116);
    block(m, F.shoe, C.clone().multiplyScalar(18.48).addScaledVector(d, 2.11), d, C, 7.48, .53, .47, .097);
  }
}

/** ZhanChi V5 booklet p. 3. A translucent red hexagonal selector sits at the end
 * of the corner foot. Only its pointer turns against the five marks. */
function zhanChiCorner(m: Mold, hw: FactoryHardware) {
  const facing = C.clone().negate();
  const rings = [[1.99, 10.71], [2.13, 10.56], [3.35, 10.56], [3.59, 10.59],
    [4.68, 10.84], [5.48, 11.1], [5.65, 11.37], [5.67, 12.31], [5.48, 12.48],
    [4.66, 12.74], [3.47, 12.99], [2.07, 13.24]];
  loft(m, F.shoe, rings.map(([w, h]) => Array.from({ length: 60 }, (_, j) => {
    const a = tau * j / 60;
    const r = w + Math.max(0, w - 3.4) * (.41 * Math.cos(3 * a) + .067 * Math.cos(6 * a));
    return around(a).multiplyScalar(r).addScaledVector(C, h);
  })), .78);
  turn(m, C, F.shoe, [[11.82, 1.97], [12.95, 2.46], [13.24, 2.65], [13.59, 2.47],
    [14.36, 2.26], [14.72, 2.78], [14.91, 2.89], [15.26, 2.84],
    [15.56, 1.94], [20.87, 1.94], [22.29, 2.74], [23.98, 4.32], [24.13, 0]], 36);
  turn(m, C, F.rod, [[10.97, 0], [10.97, 1.16], [11.06, 1.26], [12.31, 1.26], [12.31, 0]], 24);
  turn(m, C, F.dial, [[12.3, 1.29], [10.41, 1.29], [10.26, 1.39], [10.26, 1.84],
    [10.39, 2.01], [11.42, 2.01], [12.3, 1.83]], 6);
  const pitch = factoryDegrees(hw).magnet * rad;
  const marks = new Engraving(m, new Vector3(), facing, U);
  for (let i = 0; i < 5; i++) {
    printDial(marks, F.well, String(i + 1), (i - 2) * pitch, 2.69, -10.545, .86);
  }
  const start = around(-2 * pitch - Math.PI / 2);
  turn(m, C, F.label, [[10.21, 0], [10.21, 1.09], [10.31, 1.22], [10.62, 1.22], [10.62, 0]], 36);
  block(m, F.dial, C.clone().multiplyScalar(10.39).addScaledVector(start, 1.95), facing, start, .69, .39, .26);
}

/** A spherical triangular shoe seats between three edges. Its skirt curls
 * back at each tip; relief channels follow the curved track instead of
 * cutting the foot with a flat plane. */
/** The white Pro AI stalk has flats running down to a sloped three-lobed
 * foot. The corner magnet mounts underneath the skirt, facing the ball. */
function mProCorner(m: Mold) {
  const sections = [[1.42, 11.32], [1.62, 11.18], [2.23, 11.14], [3.68, 11.22],
    [4.93, 11.56], [5.72, 11.76], [5.93, 11.96], [5.94, 12.47], [5.79, 12.83],
    [5.44, 13.16], [2.61, 15.06], [2.29, 15.33], [2.11, 15.48], [1.91, 15.48],
    [1.74, 15.04], [1.4, 13.54], [1.4, 11.42], [1.42, 11.32]];
  loft(m, F.shoe, sections.map(([r, z]) => Array.from({ length: 60 }, (_, i) => {
    const a = i * tau / 60;
    const radius = r * (1 + Math.max(0, r - 2.29) * (.041 * Math.cos(3 * a) + .009 * Math.cos(6 * a)));
    return around(a).multiplyScalar(radius).addScaledVector(C, z);
  })), .77);
  turn(m, C, F.rod, [[10.97, 0], [10.97, 1.31], [11.06, 1.44],
    [13.42, 1.44], [13.42, 0]], 28);
  turn(m, C, F.shoe, [[14.2, 0], [14.2, 2.01], [15.29, 2.09],
    [15.62, 1.98], [23.67, 1.98], [23.97, 2.09], [24.31, 2.09], [24.31, 0]], 9);
}

export function factoryCorner(m: Mold, hw: FactoryHardware) {
  if (yjHousing(hw)) return yjCorner(m, hw);
  if (hasCupShoe(hw)) return cupCorner(m, hw);
  if (hw.id === '333-m-pro-v3-ai') return mProCorner(m);
  if (hw.id === '333-ms3r') return ms3rCorner(m);
  if (hw.id === '333-zhanchi-v5') return zhanChiCorner(m, hw);
  if (hw.id === '333-guhong-pro-plus') return guHongCorner(m, hw);
  if (hw.id === '333-huanglong-v2') return huangLongCorner(m);
  const lobes = strip(hw) ? .245 : relay(hw) ? .131 : .17;
  const cuts = strip(hw) ? 3 : hw.brand === 'DaYan' ? 2 : 1;
  const bands = [[2.11, 0, 0], [2.65, 0, 0]];
  for (let row = 0; row < cuts; row++) {
    const r = 3.56 + .74 * row;
    bands.push([r - .16, .02, .6], [r - .04, .138, .6], [r + .07, .138, .6], [r + .16, .02, .6]);
  }
  bands.push([5.63, .08, 1], [5.91, .23, 1], [5.99, .44, 1], [6.03, 1.05, 1],
    [5.94, 1.24, 1], [5.61, 1.39, 1], [4.86, 1.42, .8], [3.56, 1.45, .54], [2.1, 1.48, 0]);
  loft(m, F.shoe, bands.map(([width, height, wave]) => Array.from({ length: 60 }, (_, j) => {
    const a = j * tau / 60;
    const r = width * (1 + wave * (lobes * Math.cos(3 * a) + .025 * Math.cos(6 * a)));
    return around(a).multiplyScalar(r).addScaledVector(C, 13.51 + height - (.054 + .006 * height) * r ** 2);
  })), .75);
  const adjustable = !!hw.controls.magnet;
  const facing = C.clone().negate();
  if (stations(hw)) {
    const depth = hw.smart ? 10.88 : hw.id === '333-tornado-v5' ? 10.14 : 10.42;
    const r = adjustable ? 1.31 : 1.49;
    turn(m, C, F.cornerBoss, [[13.15, 0], [12.96, r + .02], [depth + .16, r + .02],
      [depth + .06, r + .14], [depth + .06, 1.82], [depth + .24, 2.01],
      [12.81, 2.01], [12.94, 2.14], [13.56, 2.21]], 28);
    turn(m, C, F.rod, [[depth + .11, 0], [depth + .11, r - .08], [depth + .19, r],
      [depth + 1.57, r], [depth + 1.57, 0]], 24, undefined, .9);
  } else {
    turn(m, C, F.trim, [[12.86, 0], [12.86, .62], [12.82, .75], [12.72, 1.29],
      [12.82, 1.79], [13.39, 2.14], [13.57, 2.14]], 28);
  }
  for (let j = 0; j < 3; j++) {
    const a = j * tau / 3;
    const normal = facing.clone().addScaledVector(around(a), -.43).normalize();
    const o = around(a).multiplyScalar(4.98).addScaledVector(C, 12.06);
    if (tianma(hw)) pole(m, normal, o, .86, F.pole);
    else if (!relay(hw)) {
      // Small oil cups are recessed into the three leaves. The dark
      // bottom is kept below a rounded rim to preserve the moulded lip.
      turn(m, normal, F.shoe, [[-.62, .96], [-.04, .96], [.035, .88], [.035, .67],
        [-.047, .59], [-.39, .59], [-.46, .48], [-.46, 0]], 20, o, .57);
    }
  }
  const end = adjustable && !relay(hw) ? 24.29 : 23.98;
  turn(m, C, F.shoe, [[13.21, 2.12], [14.63, 2.17], [15.28, 1.96], [16.19, 1.91],
    [20.97, 1.91], [21.43, 2.18], [end - .41, 2.79], [end, 4.18], [end + .31, 4.16], [end + .31, 0]], 36);
  for (let j = 0; j < 3; j++) {
    const d = around(tau * j / 3);
    block(m, F.shoe, C.clone().multiplyScalar(18.48).addScaledVector(d, 1.84), d, C, 6.83, .78, .54);
  }
  if (relay(hw)) tgCrown(m, false);
  if (!adjustable || relay(hw)) return;
  const count = hw.controls.magnet!;
  const pitch = factoryDegrees(hw).magnet * rad;
  if (hw.id === '333-tornado-v5') {
    // The settings repeat around the shoulder of the corner. A captive
    // red sleeve turns inside the ivory collar at the shoulder of the foot.
    turn(m, C, F.dial, [[23.98, 2.56], [22.73, 2.56], [22.55, 2.75], [22.47, 4.01],
      [22.33, 4.22], [22.33, 5.31], [22.46, 5.45], [23.95, 5.45]], 54);
    turn(m, C, F.shoe, [[23.9, 2.52], [22.42, 2.52], [22.26, 2.75], [22.26, 4.04],
      [22.47, 4.23], [22.47, 5.49], [22.28, 5.61], [22.28, 5.81], [22.43, 5.94], [23.98, 5.94]], 54);
    const numbers = new Engraving(m, new Vector3(), facing, U);
    for (let i = 0; i < count * 3; i++) {
      const a = -i * pitch;
      printDial(numbers, F.label, String(1 + i % count), a, 4.86, -22.29, .67);
      if (!(i % count)) {
        const n = around(a - Math.PI / 2);
        block(m, F.shoe, n.clone().multiplyScalar(4.22).addScaledVector(C, 22.23), facing, n, .61, .43, .13);
      }
    }
    return;
  }
  turn(m, C, F.dial, [[23.98, 2.56], [22.74, 2.56], [22.67, 2.71], [22.55, 4.16],
    [22.42, 4.23], [22.33, 4.42], [22.33, 5.48], [22.41, 5.59], [22.67, 5.63],
    [23.91, 5.63], [24.02, 5.43], [24.02, 2.56]], 54);
  const glyphs = new Engraving(m, new Vector3(), facing, U);
  for (let i = 0; i < count; i++) {
    const a = -i * pitch;
    printDial(glyphs, F.label, String(1 + i), a, 4.94, -22.29, .78);
    const n = around(a - Math.PI / 2);
    block(m, F.dial, n.clone().multiplyScalar(5.59).addScaledVector(C, 22.94), n, C, 1.03, .53, .42);
  }
  for (const j of [0, 1, 2]) {
    const d = around(-Math.PI / 2 + j * tau / 3);
    block(m, F.trim, d.clone().multiplyScalar(3.82).addScaledVector(C, 22.48), facing, d, 1.33, .46, .34);
  }
}

/** The two pad planes are parallel, but each selector faces outwards
 * from its own piece. Their centres stay fixed as the printed dial turns. */
const seat = (hw: FactoryHardware, edge: boolean) => wing(hw) ? 24.12 : edge && hw.controls.edge && !relay(hw) ? 22.61 : 23.18;
const mounting = (hw: FactoryHardware, sign: number, edge: boolean) => {
  const h = seat(hw, edge), split = speedDimensions[3].cut;
  return new Vector3(h, edge ? sign * (split - .34) : split + .31, h);
};

/** Four concave channels around each MS3R magnet. Keep the ends inside
 * the flat pad so the surrounding rounded body can meet the tile. */
function ms3rWeb(m: Mold, holes: Vector2[][], point: (p: Vector2) => Vector3,
                 normal: Vector3, center: Vector2, lo: number, hi: number) {
  const clearance = Math.min(hi - center.x, center.x - lo) - .11;
  if (clearance < 2.18) return;
  for (let quarter = 0; quarter < 4; quarter++) {
    const curve: Vector2[] = [];
    for (const side of [-1, 1]) for (let j = -6; j <= 6; j++) {
      const y = side * j / 6;
      const x = 2.08 + side * .071 + (clearance - 2.16) * y * y;
      curve.push(new Vector2(x, y * 1.92).rotateAround(new Vector2(), quarter * tau / 4).add(center));
    }
    holes.push(curve);
    const lip = curve.map(p => m.vertex(point(p), normal, F.shell, .64));
    const lower = curve.map(p => m.vertex(point(p).addScaledVector(normal, -.165), normal, F.shell, .28));
    m.link(lip, lower);
    sheet(m, F.shell, curve, [], p => point(p).addScaledVector(normal, -.165), normal, .39);
  }
}

/** QiYi's 2026-12-08 M Pro V3 AI cutaway shows a pair of blind wells on
 * the edge and fine oil channels across the coloured corner seam. The
 * single magnet on each side of this pair is enclosed by the moulding. */
function mProPad(m: Mold, plane: ReturnType<typeof padPlane>, lo: number, hi: number, edge: boolean) {
  const { outline, normal, point } = plane;
  const holes: Vector2[][] = [];
  const at = new Vector2(23.18, 23.18);
  turn(m, normal, F.clip, [[-2.81, 0], [-2.81, 1.22], [-.98, 1.22], [-.92, 1.16],
    [-.92, 0]], 24, point(at), .85);
  // Keep cuts clear of the rounded lip where the two plastic halves meet.
  const span = Math.min(5.4, (hi - lo - .38) / (edge ? 2 : 1));
  for (const mirror of [false, true]) {
    const location = (a: number, b: number) => new Vector2(
      hi - .19 - (mirror ? b : a) * span, hi - .19 - (mirror ? a : b) * span);
    for (const t of edge ? [.6] : [.19, .49, .79]) {
      const p = edge ? location(.34, t) : location(t, .115);
      const r = span * (edge ? .145 : .044);
      holes.push(circle(p, r, 18));
      turn(m, normal, F.shell, [[0, r], [-.045, .83 * r], [-.74 * r, .69 * r],
        [-.86 * r, .58 * r], [-.86 * r, 0]], 18, point(p), .45);
    }
    const rows = edge ? [[.18, .43], [.83,1.12], [1.09,1.38], [1.35,1.64], [1.61,1.9]]
      : [[.56, .38], [.56, .86]];
    for (const [a,b] of rows) {
      const contour = [];
      for (const sign of [-1, 1]) for (let i = 0; i <= 6; i++) {
        const angle = i * Math.PI / 6;
        contour.push(location(a + sign * (.096 + .032 * Math.sin(angle)), b + sign * .032 * Math.cos(angle)));
      }
      holes.push(contour);
      const upper = contour.map(p => m.vertex(point(p), normal, F.shell, .78));
      const inside = (p: Vector2) => point(p).addScaledVector(normal, -.13);
      m.link(upper, contour.map(p => m.vertex(inside(p), normal, F.shell, .37)));
      sheet(m, F.shell, contour, [], inside, normal, .45);
    }
  }
  sheet(m, F.shell, outline, holes, point, normal, .69);
}

export function factoryPad(hw: FactoryHardware): NonNullable<HardwareMold['pad']> {
  const degrees = factoryDegrees(hw);
  return (m, w, plane, lo, hi, edge) => {
    const pad = padPlane(w, plane, lo, hi, edge);
    if (hw.id === '333-huanglong-v2') return huangLongPad(m, pad, edge);
    if (hw.id === '333-m-pro-v3-ai') return mProPad(m, pad, lo, hi, edge);
    const { normal, outline, point } = pad;
    const at = seat(hw, edge), center = new Vector2(at, at), o = point(center);
    if (hw.id === '333-guhong-pro-plus' || hw.id === '333-waverider-v2' || hw.id === '333-m-pro-v3'
        || hw.id === '333-aolong-v5-ai') {
      // The shell covers the side magnets. Keep the metal under each
      // contact face without cutting the windows found on other models.
      turn(m, normal, F.clip, [[-2.43, 0], [-2.43, 1.48], [-.65, 1.48],
        [-.56, 1.39], [-.56, 0]], 24, o, .84);
      return sheet(m, F.shell, outline, [], point, normal, .65);
    }
    const weight = hw.id === '333-vin3' && !edge && w === 1;
    const split = hw.surface?.form === 'split';
    if (!edge && hw.id === '333-tornado-v5') {
      // The corner carries the rectangular, fixed side of the magnet pair.
      // Only the round selector in the neighbouring edge changes position.
      const hole = [[-1.61,-.93], [1.61,-.93], [1.61,.93], [-1.61,.93]]
        .map(([x,y]) => new Vector2(x,y).rotateAround(new Vector2(), -tau/8).add(center));
      sheet(m, F.shell, outline, [hole], point, normal, .65);
      const axis = normal.clone().cross(C).normalize();
      block(m, F.cornerBoss, o.clone().addScaledVector(normal, -.62), normal, axis, 3.24, 1.9, 1.22);
      block(m, F.clip, o.clone().addScaledVector(normal, -1.55), normal, axis, 3.16, 1.84, 1.37);
      return;
    }
    const zhanChi = hw.id === '333-zhanchi-v5';
    if (relay(hw) && (!edge || hw.controls.edge)) {
      const aperture = Math.min(3.16, hi - at - .03, at - lo - .03);
      sheet(m, F.shell, outline, [circle(center, aperture, 36)], point, normal, .72);
      return tgPad(m, edge, w, o, normal, aperture, new Engraving(m, o, normal, pad.u));
    }
    const steps = edge ? hw.controls.edge : 0;
    const ms3r = hw.id === '333-ms3r';
    const r = steps ? edge ? 3.42 : 2.93 : ms3r || split || zhanChi ? 1.72 : wing(hw) ? 1.94 : 2.39;
    const holes = [circle(center, r, 32)];
    if (ms3r) ms3rWeb(m, holes, point, normal, center, lo, hi);
    if (yjHousing(hw)) yjTabs(m, pad, w, lo, hi, holes);
    if (edge && hw.id === '333-longlin') lubricantWells(m, holes, point, normal);
    sheet(m, F.shell, outline, holes, point, normal, .61);
    const bearing = edge ? F.edge : weight ? F.cap : F.dial;
    const ink = edge ? F.edgeLabel : weight ? F.capInk : F.label;
    const gear = steps || weight;
    const negative = edge && plane < 0;
    const dial = negative ? F.backEdge : bearing;
    const tick = negative ? F.backLabel : ink;
    const magnet = steps ? negative ? F.counter : F.traveller : F.clip;
    const radius = steps ? 1.22 : ms3r || tianma(hw) || zhanChi ? 1.02 : split ? 1.29 : wing(hw) ? 1.38 : 1.53;
    turn(m, normal, magnet, [[-1.94, 0], [-1.94, radius], [-.38, radius], [-.27, radius - .1], [-.27, 0]], 28, o, .84);
    turn(m, normal, split && !tianma(hw) ? F.shell : edge ? F.edgeSeat : F.cornerSeat, [[0, r], [-.061, r - .13], [-1.92, r - .13],
      [-2.08, r - .27], [-2.08, radius + .12], [-.11, radius + .12],
      [-.05, radius + .18], [-.05, r - .21]], 32, o);
    if (!gear) {
      turn(m, normal, yjHousing(hw) ? F.cornerSeat : F.lens, [[-.2, radius + .1], [-.079, radius + .1], [-.027, radius],
        [-.008, radius - .09], [.01, 0]], 28, o, .92);
      return;
    }
    const right = Z.clone(), up = normal.clone().cross(right);
    if (zhanChi) {
      turn(m, normal, dial, [[-.19, 0], [-.19, 1.45], [-.097, 1.45], [-.064, 1.39],
        [-.064, 1.01], [-.038, .95], [-.038, 0]], 36, o);
    } else turn(m, normal, dial, [[-.37, 1.55], [-.137, 1.67], [-.059, 1.6],
      [-.011, 1.51], [-.011, 0]], 28, o);
    if (weight) {
      // VIN CFRS rotates a weighted slider 180 degrees. The arrow points
      // down the diagonal on the inner stop, outwards on the second stop.
      const axis = E.clone().negate(), side = normal.clone().cross(axis);
      block(m, F.cap, o.clone().addScaledVector(normal, -1.73).addScaledVector(axis, .92), normal, axis, 1.22, 2.22, 1.68);
      block(m, F.capInk, o.clone().addScaledVector(axis, -.26), normal, axis, 1.44, .45, .035);
      const tip = (x: number, y: number) => m.vertex(o.clone().addScaledVector(axis, x)
        .addScaledVector(side, y).addScaledVector(normal, .022), normal, F.capInk, .97);
      m.triangle(tip(1.27, 0), tip(.24, -.81), tip(.24, .81));
      return;
    }
    const pitch = (edge ? degrees.edge : degrees.magnet) * rad;
    const glyph = new Engraving(m, o, normal, right);
    const start = -pitch * (steps! - 1) / 2;
    for (let i = 0; i < steps!; i++) {
      printDial(glyph, F.well, String(i + 1), start + i * pitch, zhanChi ? r - 1 : r - .74, -.027, zhanChi ? .76 : edge ? .66 : .59);
    }
    const d = up.multiplyScalar(Math.cos(start)).addScaledVector(right, Math.sin(start));
    // The separate pin is visible in the groove. Use a single moving
    // surface per side even when the normal is reversed.
    slot(m, tick, o, normal, d, .007, 1.7);
  };
}

const power = (value: number, exponent: number) => Math.sign(value) * Math.abs(value) ** exponent;
/** Cast blue torpedo. The two bowed tracks wrap around the hub. A row of
 * small rounded bosses on the outer lips distributes lubricant. */
function ms3rEdge(m: Mold) {
  const tracks = [[13.34, .2, 1.1], [13.4, 1.81, 5.02], [13.62, 2.03, 6.43],
    [13.78, 2.13, 7.31], [13.89, 2.3, 7.53], [14.12, 2.58, 7.68],
    [14.92, 2.61, 7.7], [15.04, 2.5, 7.53], [15.16, 2.08, 7.33],
    [15.22, 1.8, 6.71], [15.4, 1.66, 4.55], [15.8, 1.71, 4.46],
    [16.04, 3.52, 5.94], [16.17, 3.69, 6.08], [16.51, 3.67, 6.05],
    [16.68, 3.38, 5.87], [16.88, 2.07, 3.16], [17.21, 1.84, 2.2]];
  // The long arc spans the two adjacent centre stems. Both ends
  // round off before the conical skirt on each stem.
  const at = (x: number, along: number, z: number) => {
    const y = along * .82;
    return E.clone().multiplyScalar(z - y * y / 30.6)
      .addScaledVector(B, y).addScaledVector(Y, -x);
  };
  loft(m, F.rotor, tracks.map(([z, w, l]) => Array.from({ length: 56 }, (_, i) => {
    const a = i * tau / 56;
    return at(w * power(Math.cos(a), .5), l * power(Math.sin(a), .5), z);
  })), .188);
  turn(m, E, F.rotor, [[13.28, 0], [13.31, .98], [13.49, 1.36],
    [16.91, 1.93], [17.49, 1.78], [20.23, 1.78], [20.64, 2.17],
    [21.74, 2.31], [22.36, 3.18], [22.49, 0]], 32, undefined, .194);
  for (const sign of [-1, 1]) {
    const n = Y.clone().multiplyScalar(-sign);
    for (let j = -5; j <= 5; j++) {
      const y = j * 1.23;
      const x = sign * 2.58 * Math.pow(1 - (y / 7.7) ** 4, .25);
      turn(m, n, F.sleeve, [[-.17, .49], [.011, .48], [.081, .4], [.13, .29], [.17, 0]],
        12, at(x, y, 14.53), .23);
    }
  }
}

// GuHong Pro+ photographs 35201, 35209 and 35213. The two moulded
// halves continue up the waist to a rounded split foot, with a blind
// bore in the end face. A narrow lip curls down on the two outer ends.
function guHongEdge(m: Mold) {
  // Axial position, transverse and longitudinal half-width, profile
  // exponent and the sag across the rounded end. Photo estimates.
  const profile = [
    [14.81, .82, .82, 1, 0], [14.68, .98, .98, 1, 0], [13.52, 1.11, 1.11, 1, 0],
    [13.34, 1.22, 1.22, 1, 0], [13.30, 1.36, 1.36, 1, 0],
    [13.30, 2.45, 2.17, .79, .045], [13.37, 2.71, 2.29, .83, .08],
    [13.51, 2.94, 2.42, .83, .09], [13.78, 3.17, 2.48, .84, .11],
    [14.39, 3.28, 2.71, .84, .12], [14.63, 3.43, 3.06, .79, .13],
    [14.76, 3.76, 3.86, .75, .19], [14.91, 4.27, 4.81, .81, .17],
    [15.08, 4.44, 5.27, .81, .13], [15.39, 4.44, 5.38, .81, .1],
    [15.59, 4.32, 5.2, .84, .09], [15.85, 3.17, 4.26, .82, .1],
    [16.15, 3.01, 3.77, .8, .16], [17.96, 3.25, 4.13, .79, .21],
    [19.36, 3.62, 4.64, .78, .25], [20.54, 3.92, 5.1, .77, .31],
    [21.76, 4.82, 5.95, .77, .39], [22.36, 5.31, 6.39, .74, .43],
  ];
  loft(m, F.shell, profile.map(([h, width, length, exponent, curve]) =>
    Array.from({ length: 56 }, (_, i) => {
      const a = i * tau / 56;
      const u = power(Math.cos(a), exponent), v = power(Math.sin(a), exponent);
      return E.clone().multiplyScalar(h + curve * (u * u - 1.18 * v * v))
        .addScaledVector(B, width * u).addScaledVector(Y, length * v);
    })), .77);
  turn(m, E, F.shell, [[14.82, 0], [14.82, .86], [14.75, .93]], 32, undefined, .33);
  for (const sign of [-1, 1]) {
    const axis = B.clone().multiplyScalar(sign);
    turn(m, axis, F.shell, [[2.56, 1.29], [3.39, 1.26], [4.46, 1.12],
      [4.67, .92], [4.72, .61], [4.72, 0]], 24, E.clone().multiplyScalar(15.64), .77);
  }
}

export function factoryEdge(m: Mold, hw: FactoryHardware) {
  if (hw.id === '333-guhong-pro-plus') return guHongEdge(m);
  if (hw.id === '333-huanglong-v2') return huangLongEdge(m);
  if (hw.id === '333-ms3r') return ms3rEdge(m);
  if (yjHousing(hw)) return yjEdge(m, hw);
  if (hasCupShoe(hw)) return bridgeEdge(m, hw);
  const square = .91;
  const width = relay(hw) ? 5.68 : 5.39;
  // Rise over the adjacent corner's retaining lip before spreading
  // into the broad edge flange. The two ends follow the same arc.
  const profile = [[13.68, 1.18, 1.21], [13.88, 2.31, 2.34], [14.49, 3.11, 4.69],
    [14.86, width * .88, 6.41], [15.11, width, 7.11], [15.27, width + .13, 7.29],
    [15.63, width + .19, 7.45], [15.79, width + .08, 7.26], [15.86, width - .31, 6.84],
    [16.03, 3.74, 4.92], [16.27, 3.66, 4.65], [16.52, 3.67, 4.72],
    [17.11, 4.42, 5.63], [17.4, 4.53, 5.68], [17.52, 4.42, 5.54],
    [17.69, 3.92, 5.11], [20.43, 3.91, 5.11], [21.22, 4.08, 5.39],
    [21.78, 4.93, 5.92], [22.34, 5.31, 6.37]];
  if (strip(hw)) profile.splice(16, 0, [18.3, 3.93, 5.15], [18.46, 4.47, 5.57], [18.65, 4.47, 5.55],
    [18.84, 3.95, 5.14], [19.56, 3.95, 5.15], [19.7, 4.51, 5.54], [19.92, 4.51, 5.56], [20.08, 3.96, 5.19]);
  const at = (x: number, y: number, z: number) => E.clone().multiplyScalar(z + .173 * (Math.hypot(x, 1) - 1) - .015 * y * y)
    .addScaledVector(B, x).addScaledVector(Y, y);
  const sections = profile.map(([h, w, length]) => Array.from({ length: 56 }, (_, i) => {
    const a = i * tau / 56;
    return at(w * power(Math.cos(a), square), length * power(Math.sin(a), square), h);
  }));
  const proAI = hw.id === '333-m-pro-v3-ai';
  if (proAI) {
    // A coloured skirt meets the translucent white sliding plate at the
    // narrow waist. The same diagonal seam runs through shell and skirt.
    loft(m, F.shoe, sections.slice(0, 13), .78);
    loft(m, F.shell, sections.slice(12), .72);
  } else loft(m, F.shoe, sections, .73);
  const repelling = hw.mechanism.includes('repelling');
  if (relay(hw) && hw.controls.edge) tgCrown(m, true);
  if (repelling) {
    turn(m, E, F.trim, [[12.51, 0], [12.38, 1.07], [10.84, 1.07],
      [10.76, 1.15], [10.76, 1.41], [10.92, 1.57], [11.75, 1.57],
      [11.87, 1.32], [13.18, 1.39], [13.32, 1.64], [13.53, 1.75], [13.7, 1.64], [13.91, 1.42]], 26);
    turn(m, E, F.slug, [[10.8, 0], [10.8, .96], [10.91, 1.05], [11.93, 1.05], [11.93, 0]], 24);
  } else turn(m, E, F.shoe, [[13.81, 0], [13.81, .64], [13.43, .73], [13.43, 1.12], [13.48, 1.28], [13.84, 1.38]], 22);
  for (const s of [-1, 1]) {
    if (tianma(hw)) {
      const n = Y.clone().multiplyScalar(s).addScaledVector(E, -.42).normalize();
      pole(m, n, at(0, s * 7.08, 16.15), .89, F.pin);
    }
    if (proAI || strip(hw)) continue;
    if (hw.id === '333-longlin') {
      for (const dx of [-1, 0, 1]) for (const z of [19.78, 20.98]) {
        const a = dx * .329, x = 3.91 * Math.sin(a), y = 5.11 * Math.cos(a) * s;
        const n = B.clone().multiplyScalar(Math.sin(a)).addScaledVector(Y, Math.cos(a) * s).normalize();
        turn(m, n, F.shoe, [[-.49,.57], [.099,.57], [.156,.52], [.156,.42],
          [.088,.36], [-.18,.36], [-.24,.27], [-.24,0]], 14, at(x, y, z));
      }
      continue;
    }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j % 2; i++) {
      const a = (i - (3 - j % 2) / 2) * .29;
      const x = 3.91 * Math.sin(a), y = 5.12 * Math.cos(a) * s;
      const n = B.clone().multiplyScalar(x / 3.91 ** 2).addScaledVector(Y, y / 5.12 ** 2).normalize();
      const r = .53 - .042 * j;
      turn(m, n, F.shoe, [[-.35, r], [-.01, r], [.047, r - .08], [.047, r - .16],
        [-.22, r - .23], [-.22, 0]], 12, at(x, y, 20.57 - j * 1.16));
    }
  }
}

export function shoePose(hw: FactoryHardware): NonNullable<HardwareMold['pose']> {
  const pitch = factoryDegrees(hw);
  return (kind, s, spread, _gap, move) => {
    if (kind === 'corner') {
      if (hw.controls.magnet) {
        const angle = (s.magnet - 1) * pitch.magnet * rad;
        const level = camLevel(s.magnet, hw.controls.magnet);
        const stroke = .101 * (hw.controls.magnet - 1 - level);
        if (relay(hw)) tgPose(move, false, angle, stroke);
        else {
          move(F.dial, 0, angle, C.clone().negate());
          if (hw.id !== '333-guhong-pro-plus') move(F.label, 0, angle, C.clone().negate());
        }
        move(F.rod, stroke, 0, C);
      }
      if (hw.id === '333-vin3') {
        const angle = ((s.cap ?? 1) - 1) * pitch.cap * rad;
        for (const id of [F.cap, F.capInk]) move(id, 0, angle, Y.clone().negate(), mounting(hw, 1, false));
      }
    } else if (kind === 'edge' && hasSpareFeet(hw)) {
      yjSwap(move, s.cap ?? 1, spread);
    } else if (kind === 'edge' && hw.controls.edge) {
      const setting = s.edgeMagnet ?? 1;
      const angle = (setting - 1) * pitch.edge * rad;
      const level = camLevel(setting, hw.controls.edge);
      if (relay(hw)) {
        const stroke = .087 * (hw.controls.edge - 1 - level);
        tgPose(move, true, angle, stroke);
        move(F.slug, stroke, 0, E);
      } else {
        for (const id of [F.edge, F.edgeLabel]) move(id, 0, angle, Y, mounting(hw, 1, true));
        for (const id of [F.backEdge, F.backLabel]) move(id, 0, -angle, Y, mounting(hw, -1, true));
        const stroke = .091 * (hw.controls.edge - 1 - level);
        move(F.counter, stroke, 0, Y);
        move(F.traveller, -stroke, 0, Y);
      }
    }
  };
}
