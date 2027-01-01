import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import type { SchoolKit } from './space-shanghai-banks31-laobaidu-puming-school';
import { school } from './space-shanghai-banks31-laobaidu-puming-school-plan';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';

// The red surround measured against green/1429734853 is 21 by 39 m.
// Keep the existing green and the alley alignment untouched. The order
// of the city-wide park seed list must not change for a small playfield.
const middle = 31.761, top = 5.513, bottom = 23.724;
const half = 10.437, inner = 6.263, lane = 1.056;
function field(k: SchoolKit) {
  const { box, frame: f, ivory, pitch, track, charcoal } = k;
  const start = middle - half, end = middle + half;
  const z = (top + bottom) / 2;
  box(track, f, middle, -.364, z, 2 * half, .396, bottom - top + 2 * half);
  for (const x of [start - .175, end + .175]) {
    box(charcoal, f, x, -.363, z, .342, .413, bottom - top + 2 * half);
    for (let i = 0; i < 77; i++) {
      const u = top - half + .238 + i * .506;
      box(ivory, f, x, .042, u, .269, .026, .057);
    }
  }
  function apron(m: Members, a: number, b: number, left: number, right: number, y: number) {
    m.quad(f(left, y, b), f(right, y, b), f(right, y, a), f(left, y, a));
  }
  apron(pitch, top, bottom, middle - inner, middle + inner, .054);
  // Use the same angles and tangencies for the infill, all four lane
  // lines and the two straight sides. No separate intersecting ellipses.
  for (const s of [-1, 1]) {
    const base = s > 0 ? top : bottom;
    const p = (i: number, r: number, y: number) => {
      const angle = i * Math.PI / 28;
      return f(middle + s * r * Math.cos(angle), y, base - s * r * Math.sin(angle));
    };
    for (let j = 0; j < 28; j++)
      pitch.triangle(f(middle, .054, base), p(j, inner, .054), p(j + 1, inner, .054));
    for (let i = 0; i <= 3; i++) {
      const r = inner + i * lane, x = middle + s * r;
      apron(ivory, top, bottom, x - .036, x + .036, .071);
      for (let j = 0; j < 28; j++) ivory.quad(p(j, r + .036, .071), p(j + 1, r + .036, .071),
        p(j + 1, r - .036, .071), p(j, r - .036, .071));
    }
  }
  apron(ivory, 22.132, 22.229, middle + inner, middle + inner + 3 * lane, .091);
  for (let i = 0; i < 3; i++) {
    const a = middle + inner + i * lane, b = a + lane;
    apron(ivory, 8.417 + i * 1.681, 8.511 + i * 1.681, a, b, .093);
    for (let j = 0; j < 4; j++) {
      const y = 20.387 + .389 * j;
      apron(ivory, y, y + .047, a + .036, a + .234, .086);
    }
  }
}

function enclosure(k: SchoolKit) {
  const { box, ivory, aluminium, paint, charcoal, at } = k;
  for (const [a, b, x, z] of school.yard) {
    const width = Math.hypot(x - a, z - b), n = Math.ceil(width / 4.378);
    const f = at(a, b, Math.atan2(z - b, x - a));
    const h = b === school.south && z === school.south ? .653 : .893;
    box(paint, f, width / 2, -.381, 0, width, h + .381, .231);
    box(ivory, f, width / 2, h - .042, 0, width, .126, .31);
    for (let i = 0; i <= n; i++) {
      const u = i * width / n;
      box(ivory, f, u, h + .026, 0, .226, 1.936 - h, .291);
      box(charcoal, f, u, 1.939, 0, .298, .076, .328);
      if (i === n) continue;
      const l = u + .094, r = u + width / n - .094, count = Math.ceil((r - l) / .197);
      for (const y of [h + .163, 1.631, 1.817]) aluminium.strut(f(l, y), f(r, y), .052);
      for (let j = 1; j < count; j++) {
        const x = l + (r - l) * j / count;
        sheet(aluminium, f, h + .117, 1.89, x - .021, x + .021, .011);
        aluminium.quad(f(x + .021, h + .117, -.01), f(x - .021, h + .117, -.01),
          f(x - .021, 1.89, -.01), f(x + .021, 1.89, -.01));
      }
    }
  }
}

// An open gate at the end of service/1429734878. The cadastral
// dimensions fix the available approach, not the shape of the sign.
function entry(k: SchoolKit) {
  const { at, box, ivory, paint, aluminium, name, lamp, track, charcoal } = k;
  const { gate, plaque, south } = school;
  const f = at(0, south), mid = (gate.left + gate.right) / 2;
  const w = plaque.right - plaque.left, x = (plaque.left + plaque.right) / 2;
  box(paint, f, x, -.361, 0, w, plaque.height + .361, gate.depth);
  box(charcoal, f, x, .073, .254, w - .356, 2.089, .239);
  box(ivory, f, x, 2.191, .127, w, .151, .979);
  box(aluminium, f, x, 2.328, .136, w, .051, 1.027);
  for (const s of [-1, 1]) {
    box(lamp, f, x + s * 1.934, 2.135, .483, 2.748, .062, .116);
    box(ivory, f, x + s * 3.791, .497, .397, .033, 1.218, .036);
  }
  for (const [i, text] of (['浦', '明', '附', '小'] as const).entries())
    glyph(name, f, text, x + (i - 1.5) * 1.536, 1.238, .426, 1.11);
  for (const u of [gate.left, gate.right]) {
    box(track, f, u, -.376, 0, gate.post, 4.068, gate.depth + .146);
    for (let i = 0; i < 8; i++) box(paint, f, u, i * .439 + .118, 0, gate.post + .032, .047, gate.depth + .191);
    box(ivory, f, u, 3.591, 0, gate.post + .294, .218, 1.303);
    box(lamp, f, u, 3.412, .416, .474, .114, .177);
  }
  box(ivory, f, mid, 3.748, .076, 7.351, .261, 2.264);
  box(aluminium, f, mid, 3.919, .064, 7.492, .174, 2.317);
  for (let i = -3; i <= 3; i++) box(aluminium, f, mid + .728 * i, 3.644, .04, .087, .122, 1.935);
  for (const s of [-1, 1]) box(lamp, f, mid + 1.064 * s, 3.627, .042, .689, .13, 1.213);
  const u = gate.right;
  box(aluminium, f, u, 1.459, .426, .629, .407, .106);
  for (const i of [0, 1]) digit(name, f, i ? 5 : 2, u + (i - .5) * .206, 1.656, .493, .278);
  const column = gate.right + .528;
  box(charcoal, f, column, -.364, 0, .469, 1.648, .471);
  box(lamp, f, column, 1.031, .225, .253, .081, .077);
}

function parking(k: SchoolKit) {
  const { box, frame, ivory, paint, charcoal } = k;
  const pitch = 2.535;
  for (let i = 0; i <= 6; i++) {
    const x = -17.943 + i * pitch;
    box(ivory, frame, x, -.012, -15.803, .072, .024, 4.828);
    if (i === 6) break;
    box(ivory, frame, x + pitch / 2, -.011, -18.193, pitch - .066, .025, .076);
    box(charcoal, frame, x + pitch / 2, -.018, -17.423, 1.257, .238, .224);
    for (const s of [-1, 1]) box(paint, frame, x + pitch / 2 + s * .316, .136, -17.424, .191, .092, .24);
  }
}

export function schoolYard(k: SchoolKit) {
  const { frame, box, track, pitch, ivory, charcoal, site } = k;
  // Keep every paving edge on the school side of the two lane curbs.
  box(pitch, frame, -13.038, -.36, 15.313, 65.587, .367, 10.418);
  box(pitch, frame, 16.236, -.36, 1.61, 9.466, .373, 19.153);
  box(charcoal, frame, 31.859, -.369, -6.483, 26.129, .386, 3.274);
  box(ivory, frame, 15.711, -.371, 20.419, 6.174, .428, 2.314);
  box(charcoal, frame, 47.529, -.372, -8.793, 11.212, .386, 18.816);
  const [a, b, x, z] = school.yard[0];
  charcoal.quad(frame(x, -.015, z), frame(4.867, -.015, z),
    frame(4.867, -.015, b), frame(a, -.015, b));
  charcoal.quad(frame(4.867, -.014, 0), frame(42.116, -.014, 0),
    frame(42.116, -.014, b), frame(4.867, -.014, b));
  box(pitch, frame, 47.851, -.368, 19.287, 10.543, .402, 37.844);
  box(pitch, frame, 31.761, -.371, 36.157, 21.379, .385, 4.121);
  box(track, frame, 19.965, -.373, 29.484, 2.287, .416, 17.662);
  const tree = courtyardTrees(site, 'School garden', 0x3c4b2c, .016, .717);
  school.trees.forEach(([x, z], i) => {
    const larger = x > 35;
    const radius = larger ? 3.399 : 1.938;
    box(charcoal, frame, x, .006, z, .971, .136, .975);
    tree([...frame(x, .135, z), larger ? 2.471 : 1.557, (larger ? 8.793 : 5.582) + .854 * Math.sin(3.7 * i),
      radius, radius * .816, school.heading + .339 * i, 1, 8246 + i]);
  });
  // Sliding windows behind a line of timber planting troughs can be
  // seen in the ground-floor view in the former school's photo essay.
  school.pots.forEach(([u, v], i) => {
    box(charcoal, frame, u, .026, v, 2.752, .572, .534);
    for (let j = 0; j < 4; j++) box(track, frame, u, .083 + j * .122, v, 2.803, .106, .594);
    box(ivory, frame, u, .526, v + .286, 2.845, .089, .069);
    for (const s of [-1, 1]) box(charcoal, frame, u + s * .873, .014, v, .068, .622, .643);
    for (let j = 0; j < 3; j++) tree([...frame(u + (j - 1) * .844, .567, v), .081,
      .579 + .263 * Math.sin(3.1 * j + i), .644, .462, school.heading, 1, 11673 + 5 * i + j]);
  });
  field(k);
  enclosure(k);
  entry(k);
  parking(k);
}
