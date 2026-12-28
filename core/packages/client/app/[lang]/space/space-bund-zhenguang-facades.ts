import { front, planPoint, type Face, type Plan } from './space-shanghai-block';
import { shift, sides, sill, type TrueLight } from './space-bund-zhenguang-kit';
import type { Brickwork } from './space-bund-zhenguang-brick';

// Huqiu Road. The monolithic rose-coloured Gothic arch belongs only to
// the west building. Its three windows per floor remain behind the reveal.
function society({ g, m, west, rect, box, section, quad }: TrueLight, { run, sash, pier, header }: Brickwork) {
  const { face: f, span } = west;
  const reach = span / 2 - .40, width = 3.063, opening = 1.525;
  const spring = 23.794, rise = 2.645, radius = (rise * rise + opening * opening) / (2 * opening);
  const seat: Plan = [[opening - .016, spring - .297], [2.008, spring], [width, spring]];
  for (const s of sides) {
    const l = s === 1 ? width + .181 : -reach, r = s === 1 ? reach : -width - .181;
    run(f, l, r, 5, 2, 8, s + 186, { crest: true, rails: true, reverse: s > 0 });
    // Chamfered sides of the two shafts with a slightly recessed joint.
    const profile: Plan = [[opening, -.37], [opening, -.086], [2.008, .365], [2.61, .365], [width, .059], [width, -.582]];
    const pts = profile.map(([x, z]) => planPoint(f, s * x, z));
    g.extrude({ points: pts }, 4.293, spring - 4.293, m.rose);
    for (let j = 1; j < 19; j++) {
      const y = 4.293 + j * (spring - 4.293) / 19;
      for (let i = 2; i <= 4; i++) {
        const [x, z] = profile[s === 1 ? i - 1 : i], [u, d] = profile[s === 1 ? i : i - 1];
        quad(m.soldier, f(s * x, y, z + .008), f(s * u, y, d + .008), f(s * u, y + .015, d + .008), f(s * x, y + .015, z + .008));
      }
    }
    // Two short chamfers join the broad head to the faceted shafts.
    for (let i = 1; i < seat.length; i++) {
      const [a, low] = seat[s > 0 ? i - 1 : i], [b, high] = seat[s > 0 ? i : i - 1];
      quad(m.shade, f(s * a, low, .381), f(s * b, high, .381),
        f(s * b, high + .025, .381), f(s * a, low + .025, .381));
    }
    for (const y of [16.37, 22.45]) {
      for (let i = 1; i < 5; i++) pier(shift(f, 0, .112), l + (r - l) * i / 5, .235, y - .631, y - .023, false, .409, .93);
    }
  }
  const half: Plan = [];
  for (let i = 0; i <= 10; i++) {
    const a = i * Math.asin(rise / radius) / 10;
    half.push([-opening + radius * (1 - Math.cos(a)), spring + radius * Math.sin(a)]);
  }
  const arc = [...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y] as [number, number])];
  const left = seat.slice().reverse().map(([x, y]) => [-x, y] as [number, number]);
  section(f, [...left, ...arc, ...seat, [width, 27.812], [width - .409, 28.34],
  [-width + .409, 28.34], [-width, 27.812]], -.463, .373, m.rose);
  box(f, 0, 28.382, -.058, 2 * width - .818, .094, .903, m.jamb);
  for (let i = 2; i < half.length; i += 3) {
    const [x, y] = half[i];
    for (const s of sides) rect(f, s < 0 ? -width : -x, s < 0 ? x : width, y, y + .016, .384, m.soldier);
  }
  for (const y of [26.85, 27.828]) rect(f, -width, width, y, y + .016, .384, m.soldier);
  const recessed = shift(f, 0, -.178);
  rect(recessed, -opening - .015, opening + .015, 4.281, 26.573, -.259, m.umber);
  for (let i = 0; i < 3; i++) {
    const left = (i - 1.5) * 2 * opening / 3, l = left + .068, r = left + 2 * opening / 3 - .068;
    for (let storey = 2; storey <= 8; storey++) {
      const y = sill(storey);
      sash(recessed, l, r, y, 1.975, 31 * storey + 7 * i);
      header(recessed, l, r, y + 1.975, -.108);
      rect(recessed, l - .013, r + .013, y + 2.197, storey === 8 ? 26.488 : y + 2.949, -.116, m.umber);
    }
  }
  for (let i = 0; i <= 3; i++) {
    const x = (i - 1.5) * 2 * opening / 3;
    const t = i === 0 || i === 3 ? 24.07 : 26.13;
    box(f, x, (4.27 + t) / 2, -.293, .169, t - 4.27, .479, m.stone);
    box(f, x, (4.30 + t) / 2, -.041, .129, t - 4.323, .04, m.claw);
  }
}

// Yuanmingyuan Road. The 2+2 central lancets and the small, deeply set
// attic above are offset from both of the ordinary terrace setbacks.
function baptist({ g, m, east, rect, box, quad }: TrueLight, { run, sash, peak, lancet, pier }: Brickwork) {
  const { face: f, span } = east;
  const p = (span - .826) / 16;
  run(f, -8 * p, 8 * p, 16, 2, 6, 461, { rails: true });
  const seven = shift(f, 0, -.426), eight = shift(f, 0, -.924);
  for (const s of sides) {
    const l = s === 1 ? 3.168 * p : -7.71 * p, r = s === 1 ? 7.71 * p : -3.168 * p;
    run(seven, l, r, 4, 7, 7, 131 + s, { rails: true });
    const a = s === 1 ? 2.87 * p : -7.925 * p, b = s === 1 ? 7.925 * p : -2.87 * p;
    run(eight, a, b, 5, 8, 8, 311 + s, { crest: true, thin: true, rails: true });
    // Projecting red brick cheeks flanking the pointed windows.
    box(f, s * 2.598 * p, 22.652, -.863, .771 * p, 6.774, 1.17, m.red);
    box(f, s * 2.598 * p, 22.428, -.278, .863 * p, .067, .322, m.claw);
    const rib = shift(f, 0, -.192);
    pier(rib, s * 2.945 * p, .292, 19.327, 25.878, false, .443);
    pier(rib, s * 2.193 * p, .291, 19.328, 25.862, false, .438);
    for (let i = 0; i < 3; i++) {
      const x = s * (2.209 + i * .373) * p;
      pier(shift(f, 0, -.354), x, .215, 25.391, 25.918, false, .327, .844);
    }
  }
  // A short raised return at the north end interrupts the apparent
  // symmetry in the measured elevation. Three teeth finish its coping.
  const ne = shift(eight, 6.94 * p, -.353);
  box(ne, 0, 26.914, -1.81, 2.062 * p, 1.592, 3.153, m.umber);
  for (const i of [-1, 0, 1]) pier(ne, i * p, .212, 26.056, 27.878, false, .296);
  for (const s of sides) peak(ne, s < 0 ? -p : 0, s < 0 ? 0 : p, 27.666, .143, m.umber);
  box(ne, 0, 27.751, -1.842, 2.047 * p, .104, 3.071, m.jamb);
  const middle = shift(f, 0, -.133);
  run(middle, -2 * p, 2 * p, 4, 7, 7, 119, { thin: true, rails: true });
  rect(middle, -2.213 * p, 2.213 * p, 22.385, 25.975, -.344, m.umber);
  for (let i = 0; i <= 4; i++) {
    const x = (i - 2) * p;
    pier(middle, x, .221 * p, 22.43, 25.643, false, .371);
    if (i === 4) continue;
    const l = x + .102 * p, r = x + .898 * p;
    lancet(middle, (l + r) / 2, r - l, sill(8), i + 23);
    rect(middle, l, r, 25.201, 25.675, -.248, m.red);
    peak(middle, l, r, 25.656, .173, m.plum);
    box(middle, (l + r) / 2, sill(8) - .119, -.064, r - l, .092, .299, m.jamb);
  }

  const attic = shift(f, 0, -.496);
  const half = 2.725 * p;
  box(attic, 0, 27.294, -3.493, half * 2, 3.634, 6.319, m.plum);
  for (let j = 0; j <= 6; j++) {
    const x = (j / 3 - 1) * half;
    pier(attic, x, .214, 25.919, 29.127, false, .252, .855);
    if (j === 6) continue;
    const a = x + .095, b = x + half / 3 - .095;
    if (j === 0 || j === 5) rect(attic, a, b, 25.975, 29.119, -.109, m.umber);
    else {
      rect(attic, a, b, 25.94, 26.945, -.097, m.red);
      sash(attic, a, b, 26.974, .686, j + 101, true, false);
      rect(attic, a, b, 27.658, 29.122, -.088, m.umber);
    }
    for (const y of [26.423, 28.294]) {
      const mid = (a + b) / 2;
      for (const u of [a, b]) g.beam(attic(u, y, -.071), attic(mid, y + .216, -.071), .098, m.soldier, .058);
    }
    const y = 29.122;
    for (const s of sides) {
      const l = s < 0 ? a : (a + b) / 2, r = s < 0 ? (a + b) / 2 : b;
      const y1 = y + (s < 0 ? .076 : 0), y2 = y + (s > 0 ? .076 : 0);
      quad(m.claw, attic(l, y1 - .094, -.03), attic(r, y2 - .094, -.03), attic(r, y2, -.03), attic(l, y1, -.03));
      quad(m.claw, attic(l, y1, -.03), attic(r, y2, -.03), attic(r, y2, -.392), attic(l, y1, -.392));
    }
  }
  // Attic returns, coping and lightning conductor, visible from above.
  for (const s of sides) {
    const side: Face = (u, y, z = 0) => attic(s * (half + z), y, -3.5 - u * s);
    for (let j = 0; j < 5; j++) {
      const x = (j - 2) * 1.224;
      pier(side, x, .212, 25.873, 28.813, false, .251, .885);
      box(side, x + .515, 28.679, .041, .78, .808, .093, m.umber);
    }
  }
  box(attic, 0, 29.152, -3.544, 2 * half + .085, .11, 6.285, m.roof);
  for (const s of sides) {
    for (let i = 0; i < 8; i++)
      box(attic, (i - 3.5) * .729, 29.248, -3.538 + s * 3.007, .018, .15, .017, m.zinc);
    box(attic, 0, 29.32, -3.538 + s * 3.007, 2 * half - .16, .019, .018, m.zinc);
    box(attic, s * (half - .08), 29.321, -3.538, .019, .018, 6.011, m.zinc);
  }
}

export function streetFacades(site: TrueLight, brick: Brickwork) {
  const { plan, south, east, west, box, m } = site;
  society(site, brick);
  baptist(site, brick);
  const [left, right] = south;
  // The long elevation follows both surveyed lot lines with a small bend
  // at the shared pier. Only the easternmost bay stops below the terraces.
  const bend = left.span / 2;
  brick.run(left.face, -bend + .42, bend, 18, 2, 8, 73, { crest: true, omitEnd: true, rails: true });
  const end = right.span / 2 - .367, change = end - (right.span - .367) / 14;
  brick.run(right.face, -right.span / 2, change, 13, 2, 8, 91, { crest: true, omitEnd: true, rails: true });
  brick.run(right.face, change, end, 1, 2, 6, 17, { rails: true });
  site.coping([planPoint(right.face, change), plan[8], planPoint(left.face, -bend + .404)],
    .333, .641, 25.636, .456, m.plum);
  brick.pier(right.face, change, .485, sill(7) - .153, 26.08, true, .602);
  for (const f of [west, east]) {
    for (const s of sides) {
      const x = s * (f.span / 2 - .286);
      box(f.face, x, 11.82, -.286, .566, 15.068, .542, m.plum);
      const shiftX = f === east ? .965 : 0;
      box(f.face, x, 22.675, -.284 - shiftX, .572, 6.678, .556, m.plum);
      if (f === east) box(f.face, x, 20.848, -.624, .58, 3.144, .539, m.plum);
    }
  }
  // Rainwater leaders in the deeper troughs of Hong Kong Road.
  for (const [face, span, count, j] of [
    [front(plan[8], plan[9]), left.span, 18, 11],
    [right.face, right.span, 14, 5],
  ] as const) {
    const margin = face === right.face ? -.367 * j / count : .42 * (1 - j / count);
    const x = (j / count - .5) * span + margin;
    site.g.beam(face(x, 4.328, .247), face(x, 25.002, .247), .083, m.zinc, .083, true);
    box(face, x, 25.019, .241, .177, .165, .192, m.zinc);
    for (let k = 2; k <= 8; k++) box(face, x, sill(k) + .217, .244, .144, .034, .107, m.steel);
  }
}
