import type { CityGeometry } from './space-shanghai-geometry';
import { front, length, localFace, panel, planPoint, type Face, type Point } from './space-shanghai-block';
import { arrival, drum, type Paint } from './space-bund-regent-kit';

// Huangpu Road in the same local metres as the old porte-cochere.
// The four tangents come from bankGardens, including the change of
// direction beside the water sign. Positive offsets face the hotel.
function station([x, z]: Point, [a, b]: Point) {
  return localFace(x, z, Math.atan2(b - z, a - x));
}
const west = station([-34.5,-18.9], [-8.6,-22.9]);
const sidewalk = station([-8.6,-22.9], [-2.8,-23.8]);
const bend = station([-2.8,-23.8], [2.6,-25.5]);
const east = station([10.1,-30.5], [45.3,-57.4]);

// Fill the triangular strip between the outer edge of the existing
// 5.536 m carriageway and the hotel slab. Keep both driveways flush.
function apron(g: CityGeometry, m: Paint) {
  const first = planPoint(east, 11.2464, 2.768);
  const corner = planPoint(arrival, -30.727, 8.818);
  const end = planPoint(east, 24.5598, 2.768);
  g.extrude({ points: [first, corner, end] }, .021, .093, m.drive);

  // Return the base of both projecting troughs into the pavement.
  // The old water and sheet-metal lips stay visible on all sides.
  for (const side of [-1, 1]) {
    panel(g, arrival, [6.771, .104, .571], [0,.0845,7.097 + side * .461], m.black);
  }
}

const top = .718;
const bottom = .295;
function grille(g: CityGeometry, m: Paint, a: Point, b: Point) {
  const span = length(a, b), f = front(b, a);
  const end = span / 2 - .026;
  panel(g, f, [2 * end, .031, .037], [0,bottom,0], m.black);
  g.beam(f(-end,top), f(end,top), .041, m.black, .041, true);
  const bars = Math.round(span / .146);
  for (let i = 1; i < bars; i++) {
    const u = span * (i / bars - .5);
    panel(g, f, [.016, top - bottom - .014, .018], [u,(top + bottom) / 2,0], m.frame);
  }
}

function standard(g: CityGeometry, m: Paint, f: Face, h: number) {
  panel(g, f, [.197,.036,.125], [0,h + .016,0], m.black);
  panel(g, f, [.106,.047,.091], [0,h + .054,0], m.frame);
  for (const side of [-1, 1]) {
    drum(g, f(side * .076,h + .037), .012, .012, m.nickel, .012, 6);
  }
  panel(g, f, [.056,top - h - .038,.055], [0,(h + top) / 2 + .042,0], m.black);
  panel(g, f, [.069,.019,.069], [0,top + .028,0], m.grille);
  panel(g, f, [.051,.014,.051], [0,top + .043,0], m.frame);
}

// Short dark guard sections are visible along the curve in the hotel
// event booklet (p. 3). Break at the sign, both drives and the crossing.
// The original raised kerb in the middle run has its own higher grade.
function railRun(g: CityGeometry, m: Paint, road: Face, start: number, end: number,
  d: number, pieces: number, previous?: Point): Point {
  const existing = road === sidewalk;
  const h = existing ? .2065 : .154;
  const w = end - start;
  if (!existing) {
    const count = Math.ceil((w + .218) / 1.196);
    const span = (w + .218) / count;
    panel(g, road, [w + .211,.115,.129], [(start + end) / 2,.082,d], m.reveal);
    for (let k = 0; k < count; k++) {
      const s = start - .109 + span * (k + .5);
      panel(g, road, [span - .007,.122,.141], [s,h - .061,d], m.drive);
    }
  }
  let last = previous;
  for (let k = 0; k <= pieces; k++) {
    const s = start + w * k / pieces;
    const p = planPoint(road, s, d);
    const foot: Face = (u, y, z = 0) => road(s + u, y, d + z);
    standard(g, m, foot, h);
    if (last) grille(g, m, last, p);
    last = p;
  }
  return last!;
}

export function kerbDetails(g: CityGeometry, m: Paint) {
  apron(g, m);
  const a = railRun(g, m, west, 16.844, 26.051, 2.812, 5);
  const b = railRun(g, m, sidewalk, .111, 5.76, 2.82, 3, a);
  // The kerb stones on either side end square. Two tapered returns
  // follow the exact mitres without covering the older raised kerb.
  g.extrude({ points: [
    planPoint(west, 26.1575, 2.7415), planPoint(west, 26.1575, 2.8825),
    planPoint(sidewalk, -.0205, 2.8995), planPoint(sidewalk, -.0205, 2.7445),
  ] }, .032, .121, m.drive);
  g.extrude({ points: [
    planPoint(sidewalk, 5.89, 2.7445), planPoint(sidewalk, 5.89, 2.8995),
    planPoint(bend, .0234, 2.8825), planPoint(bend, .0234, 2.7415),
  ] }, .032, .121, m.drive);
  railRun(g, m, bend, .13, 5.101, 2.812, 3, b);
  // Stay outside the paint and the journey wheel path. The break is
  // wider than the garage opening in the original row of hedges.
  railRun(g, m, east, 2.873, 8.373, 2.744, 3);
  railRun(g, m, east, 13.27, 20.76, 2.812, 4);
}
