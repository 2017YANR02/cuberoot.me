import type { Plan } from './space-shanghai-block';
import { arc, corner, flat, half } from './space-bund-yuanming-kit';
import {
  bay, ceiling, chamfered, lower, pi, sideLights, signs, soffit, stairVoid, upper, type Atelier,
} from './space-shanghai-yuanming-explore-kit';

type Opening = [centre: number, width: number, rise?: number];

// Positive local depth faces out of the building. Each actual rough opening
// in the retained brickwork gets one sheet of clear glazing behind the sash.
function lining(k: Atelier, a: number, b: number, lights: Opening[], first: boolean, side = false) {
  const { box, motif, m } = k;
  const floor = first ? lower : upper, top = first ? soffit : ceiling;
  const sill = first ? 1.596 : side ? 5.919 : 5.913;
  const head = first ? side ? 3.925 : 3.915 : side ? 8.209 : 8.237;
  const peak = head + (lights[0][2] ?? 0);
  const trim = first ? m.walnut : m.honey;
  const course = (bottom: number, end: number, z: number, depth: number, mat = m.plaster) =>
    box(mat, (a + b) / 2, (bottom + end) / 2, z, b - a, end - bottom, depth);
  course(floor, sill, -.415, .065);
  course(peak, top, -.415, .065);
  course(floor, floor + .15, -.463, .059, m.walnut);
  course(floor + .14, floor + .178, -.48, .042, trim);
  course(sill - .179, sill - .114, -.478, .093, trim);
  course(sill - .123, sill - .099, -.512, .041, m.brass);
  course(top - .175, top + .014, -.458, .137, first ? m.chalk : m.walnut);
  course(top - .197, top - .161, -.49, .089, m.brass);
  let last = a;
  for (const [x, w, rise = 0] of lights) {
    const lo = x - w / 2, hi = x + w / 2;
    box(m.plaster, (last + lo) / 2, (sill + peak) / 2, -.415, lo - last, peak - sill, .065);
    last = hi;
    const cap = arc(x, head, w / 2, rise, 10);
    motif(m.glass, [[lo, sill], ...cap, [hi, sill]], first ? -.344 : -.286);
    for (const s of signs) {
      box(trim, x + s * (w / 2 + .021), (head + sill) / 2, -.405, .065, head - sill + .073, .163);
      box(m.brass, x + s * (w / 2 + .068), (head + sill) / 2, -.451, .018, head - sill + .068, .024);
    }
    if (rise) {
      const brow = arc(x, head + .074, w / 2 + .059, rise, 10);
      k.plaque(trim, [...cap, ...brow.reverse()], -.48, .165);
    } else box(trim, x, head + .028, -.394, w + .134, .072, .177);
    box(m.marble, x, sill - .019, -.461, w + .185, .062, .269);
  }
  box(m.plaster, (last + b) / 2, (sill + peak) / 2, -.415, b - last, peak - sill, .065);
}

// Single inward-swinging iron shop door. The two fixed side lights, porch
// columns, landing stones and all the transom lights remain in the old shell.
function entry(k: Atelier) {
  const { m, box, place, motif, plaque, pane, rod, bead, stroke } = k;
  box(m.brass, 0, .458, -.417, 1.824, .016, .224);
  for (const s of signs) {
    box(m.ink, s * .994, 1.681, -.477, .19, 2.453, .139);
    box(m.brass, s * .514, 1.699, -.488, .029, 2.457, .083);
    box(m.walnut, s * .763, 1.703, -.53, .405, 2.479, .041);
    box(m.ink, s * .765, 2.068, -.563, .293, 1.431, .029);
    box(m.glow, s * .764, 2.079, -.58, .223, 1.354, .009);
    box(m.brass, s * .766, 2.082, -.592, .019, 1.36, .018);
    box(m.plaster, s * 1.513, 2.419, -.404, 1.001, 4.006, .079);
    box(m.walnut, s * 1.061, 2.319, -.451, .148, 3.781, .167);
  }
  box(m.walnut, 0, 3.621, -.551, 2.118, 1.389, .078);
  box(m.ink, 0, 3.025, -.595, 2.194, .165, .112);
  box(m.brass, 0, 2.962, -.631, 2.216, .034, .048);
  box(m.plaster, 0, 4.332, -.403, 2.134, .217, .09);
  place(.479, 0, -.322, 1.622, () => {
    const r = -.467;
    pane(r, 1.898, 0, .815, 1.867);
    for (const x of [-.9, -.034]) box(m.ink, x, 1.699, 0, .066, 2.422, .075);
    for (const y of [.524, .993, 2.883]) box(m.ink, r, y, .003, .832, .078, .068);
    box(m.ink, r, .749, 0, .843, .404, .059);
    for (const sign of signs) {
      box(m.brass, r, .766, .032 * sign, .73, .299, .015);
      box(m.ink, r, .766, .041 * sign, .675, .243, .012);
      for (const u of [-.206, 0, .206]) {
        box(m.ink, r + u, 1.939, sign * .014, .026, 1.84, .031);
        box(m.brass, r + u, 1.953, sign * .033, .013, 1.829, .009);
      }
      for (const y of [1.433, 1.687, 2.035, 2.288]) box(m.ink, r, y, sign * .011, .829, .027, .029);
      rod(m.brass, [-.81, 1.354, sign * .122], [-.81, 1.921, sign * .122], .031);
      for (const y of [1.392, 1.882]) rod(m.brass, [-.81, y, sign * .009], [-.81, y, sign * .126], .026);
      place(r, 1.86, .047 * sign, sign > 0 ? 0 : pi, () => {
        plaque(m.ink, chamfered(.344, .344, .056), -.008, .015);
        motif(m.brass, chamfered(.319, .319, .052), .009);
        motif(m.cloud, chamfered(.295, .295, .047), .012);
        // Pressed-glass squirrel medallion in the centre of the grille.
        bead(m.chalk, -.019, -.025, .022, .038, .066, .019, .24);
        bead(m.chalk, -.06, .022, .021, .036, .031, .017);
        bead(m.marble, -.049, .055, .021, .012, .024, .013, .24);
        bead(m.ink, -.069, .03, .036, .005);
        k.tube(m.chalk, [[-.009, -.068, .021], [.081, -.033, .021], [.083, .076, .021],
          [.041, .083, .021], [.027, .041, .021]], .017, 10);
        stroke(m.chalk, [[-.02, -.017, .03], [-.068, -.019, .03], [-.086, -.002, .03]], .011);
      });
    }
  });
}

export function rooms(k: Atelier) {
  const { m, slab, box, place, pane } = k;
  const plan = (end: number): Plan => [[2.532, -.318], [9.118, -.318], [11.883, -3.083],
    [11.883, end], [2.532, end]];
  // Keep a genuine two-flight stair void in the ceiling lining and parquet.
  // The corresponding four original belt courses are pierced at the same XZ.
  slab(m.floor, plan(-18.805), .264, lower - .264);
  slab(m.plaster, plan(-12.631), soffit, .059, [stairVoid]);
  slab(m.oak, plan(-12.631), 4.861, upper - 4.861, [stairVoid]);
  slab(m.plaster, plan(-12.631), ceiling, .195);
  box(m.plaster, 2.601, 4.67, -6.475, .142, 8.512, 12.325);
  for (const first of [true, false]) {
    const floor = first ? lower : upper;
    lining(k, 2.617, 9.18, [[bay - 1.468, first ? 1.463 : 1.445], [bay + 1.468, first ? 1.463 : 1.445]], first);
    place(half, 0, 0, -pi / 2, () => {
      lining(k, 2.913, 5.808, [[sideLights[0], 1.45]], first, true);
    });
    place(half + .12, 0, 0, -pi / 2, () => {
      lining(k, 5.796, 12.405, [[sideLights[1], .94, first ? .113 : .149],
        [sideLights[2], 1.45, first ? .113 : .149], [sideLights[3], .94, first ? .113 : .149]], first, true);
    });
    place((flat + half) / 2, 0, -corner / 2, -pi / 4, () => {
      if (first) entry(k);
      else {
        for (const s of signs) {
          box(m.plaster, s * 1.203, 6.906, -.424, 1.389, 4.034, .085);
          box(m.walnut, s * .552, 6.599, -.414, .089, 3.144, .159);
          box(m.brass, s * .614, 6.602, -.457, .021, 3.151, .042);
        }
        box(m.walnut, 0, 8.187, -.416, 1.243, .083, .138);
        box(m.plaster, 0, 8.541, -.422, 1.244, .676, .097);
        box(m.marble, 0, 4.979, -.423, 1.218, .135, .196);
        pane(0, 6.6005, -.281, 1.027, 3.119);
        box(m.walnut, 0, 8.821, -.503, 3.633, .164, .143);
      }
    });
    box(m.walnut, 2.698, floor + .109, -6.494, .075, .224, 12.15);
    box(m.brass, 2.713, floor + .227, -6.494, .079, .022, 12.137);
    box(m.plaster, 11.736, first ? 2.465 : 6.92, -12.445, .31, 4.051, .111);
  }
  // Rear division to the jade display. The visitor passes through the
  // east-facing centre portal. The salon above closes on the triptych.
  const portalLo = jadeDoor - 1.012, portalHi = jadeDoor + 1.012;
  for (const [a, b] of [[2.543, portalLo], [portalHi, 11.828]]) {
    box(m.plaster, (a + b) / 2, 2.465, -12.534, b - a, 4.028, .176);
    box(m.walnut, (a + b) / 2, .584, -12.415, b - a, .265, .085);
  }
  box(m.plaster, jadeDoor, 3.922, -12.534, 2.027, 1.172, .176);
  box(m.plaster, 7.148, 6.923, -12.54, 9.215, 4.056, .193);
  box(m.walnut, 7.168, 5.083, -12.41, 9.104, .351, .11);
  box(m.walnut, 7.164, 8.763, -12.352, 9.201, .267, .214);
  for (const s of signs) {
    const x = jadeDoor + 1.033 * s;
    box(m.dark, x, 1.924, -12.53, .172, 2.962, .298);
    box(m.cloud, x, 1.923, -12.352, .113, 2.94, .084);
    box(m.brass, x + s * .092, 1.918, -12.359, .021, 2.94, .039);
  }
  box(m.dark, jadeDoor, 3.487, -12.528, 2.254, .326, .294);
  box(m.glow, jadeDoor, 3.468, -12.372, 2.09, .162, .045);
  box(m.brass, jadeDoor, 3.627, -12.372, 2.316, .036, .083);
}

export const jadeDoor = 7.527;
