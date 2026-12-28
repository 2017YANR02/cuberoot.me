import { front as edgeFace, planPoint, type Face, type Plan } from './space-shanghai-block';
import { both, eaves, faces, front, office, officeRow, pitch, roof, type Kit } from './space-shanghai-huaneng-kit';

// Horizontal survey section. Each central bow is twelve glass sheets between
// recessed stone reveals. The four corner windows are on their own plane.
const reveal = 9.6, pier = 15.12, depth = 18.41;
const bow = (side: number, u: number) => 17.71 + (side % 2 ? .93 : 1.14) * (1 - (u / reveal) ** 2);
const out = (side: number, u: number) => planPoint(faces[side], u, bow(side, u));
const edge = (side: number) => edgeFace(planPoint(faces[(side + 1) % 4], -pier, depth), planPoint(faces[side], pier, depth));
const cut = (depth - pier) * Math.SQRT1_2;

export function officeSection() {
  const points: Plan = [];
  faces.forEach((f, i) => {
    points.push(planPoint(f, -pier, depth), planPoint(f, -reveal, depth));
    for (let j = 0; j <= 12; j++) points.push(out(i, -reveal + 1.6 * j));
    points.push(planPoint(f, reveal, depth), planPoint(f, pier, depth));
  });
  return points;
}

function bay(k: Kit, f: Face, lo: number, hi: number, d: number, u: number, cols: number, dark = false) {
  const { m, pane, rect } = k;
  const glass = dark ? m.dark : m.blue, width = hi - lo;
  pane(glass, f, lo, hi, roof, office, d, u, 0, cols, officeRow);
  pane(m.clear, f, lo, hi, office, office + pitch, d);
  pane(m.film, f, lo, hi, office, office + pitch, d + .021, u, officeRow, cols, 1);
  pane(glass, f, lo, hi, office + pitch, eaves, d, u, officeRow + 1, cols, 32 - officeRow);
  const mid = (lo + hi) / 2;
  rect(m.teal, f, mid, office + .274, d - .084, width, .56, .15);
  rect(m.teal, f, mid, office + pitch - .421, d - .095, width, .862, .147);
}

function bows(k: Kit, side: number) {
  const { m, rect } = k;
  const f = faces[side], seed = 40 * side;
  for (let i = 0; i < 12; i++) {
    const a = -reveal + 1.6 * i, b = a + 1.6;
    const z = bow(side, a), z2 = bow(side, b);
    const plane = edgeFace(out(side, b), out(side, a)), span = Math.hypot(1.6, z2 - z);
    bay(k, plane, -span / 2, span / 2, 0, seed + i, 1);
    rect(m.graphite, f, a, (eaves + roof) / 2, z + .012, .048, eaves - roof, .067);
    rect(m.steel, f, a, office + 1.874, z - .079, .089, 3.751, .113);
    rect(m.steel, plane, 0, office + 1.107, -.051, span, .054, .073);
    // Tinted spandrels and silver pressure caps wrap around the glass.
    for (let j = 1; j < 33; j++) {
      const y = roof + j * pitch;
      m.teal.quad(f(a, y - .166, z + .026), f(a, y + .114, z + .026),
        f(b, y + .114, z2 + .026), f(b, y - .166, z2 + .026));
      if (j % 2 || side === 0) {
        m.steel.quad(f(a, y - .052, z + .041), f(a, y + .013, z + .041),
          f(b, y + .013, z2 + .041), f(b, y - .052, z2 + .041));
      }
    }
  }
  // A shallow projecting central bay runs down from the roof arch, ending
  // over three banks of silver sunshades. Only the park elevation has it.
  if (side !== 0) return;
  const shoulder = roof + 17 * pitch;
  for (const s of both) {
    rect(m.trim, front, s * 4.8, (shoulder + eaves) / 2, 18.776, .847, eaves - shoulder, .629);
    rect(m.steel, front, s * 5.23, (shoulder + eaves) / 2, 18.781, .102, eaves - shoulder, .39);
    rect(m.wash, front, s * 4.796, (shoulder + eaves) / 2, 19.102, .141, eaves - shoulder, .018);
  }
  for (let j = 0; j < 3; j++) {
    const y = shoulder - (j + .5) * pitch + .38;
    rect(m.graphite, front, 0, y, 19.016, 9.706, 2.397, .799);
    rect(m.steel, front, 0, y - .134, 19.465, 9.734, 1.78, .25);
    for (let i = -8; i <= 8; i++) rect(m.trim, front, i * .554, y - .12, 19.639, .125, 1.81, .177);
    rect(m.graphite, front, 0, y + 1.13, 19.458, 9.669, .163, .512);
  }
  rect(m.trim, front, 0, shoulder + .143, 18.865, 10.43, .711, .63);
  const arch = (u: number, h: number) => front(u, eaves + 1.804 - .068 * u * u + h, 19.067);
  for (let i = -8; i < 8; i++) {
    const a = i * .645, b = a + .645;
    m.trim.quad(arch(a, 0), arch(a, .581), arch(b, .581), arch(b, 0));
    m.trim.quad(arch(a, 0), arch(b, 0), [b, arch(b, 0)[1], 18.37], [a, arch(a, 0)[1], 18.37]);
  }
}

function reveals(k: Kit, side: number) {
  const { m, rect } = k;
  const f = faces[side], mid = (roof + eaves) / 2, height = eaves - roof;
  for (const s of both) {
    rect(m.rose, f, s * 9.958, mid, 17.956, .807, height, 1.079);
    rect(m.trim, f, s * 9.564, mid, 18.157, .099, height, .76);
    rect(m.rose, f, s * 14.529, mid, 17.792, 1.192, height, 1.256);
    rect(m.stripe, f, s * 13.921, mid, 17.997, .125, height, .829);
    const x = 12.14 * s;
    bay(k, f, x - 1.826, x + 1.826, 17.965, 40 * side + (s === 1 ? 15 : 21), 3);
    for (const j of both) rect(m.graphite, f, x + j * .584, mid, 17.977, .065, height, .098);
    for (let j = 0; j <= 33; j++) {
      const y = roof + j * pitch, h = j === 0 || j === 33 ? .906 : 1.793;
      const centre = y + (j === 0 ? .444 : j === 33 ? -.44 : 0);
      rect(m.rose, f, x, centre, 18.231, 3.664, h, .478);
      if (j < 33) {
        rect(m.stripe, f, x, y + .831, 18.197, 3.685, .197, .683);
        rect(m.trim, f, s * 12.379, y + .575, 18.515, 5.517, .151, .103);
      }
    }
  }
  const c = edge(side);
  bay(k, c, -cut, cut, 0, 40 * side + 25, 3, true);
  for (const s of both) {
    rect(m.graphite, c, s * cut / 3, mid, .014, .066, height, .075);
    rect(m.rose, c, s * (cut - .166), mid, .026, .349, height, .38);
  }
  for (let j = 1; j < 33; j++) {
    rect(m.trim, c, 0, roof + j * pitch, .044, 2 * cut - .524, .179, .147);
  }
}

export function shaft(k: Kit) {
  for (let i = 0; i < 4; i++) {
    bows(k, i);
    reveals(k, i);
  }
  k.slab(k.m.graphite, officeSection(), eaves - .34, .42);
}
