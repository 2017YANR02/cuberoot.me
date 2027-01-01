import type { Font } from 'three/addons/loaders/FontLoader.js';
import { printSign } from './space-bund-chen-square-inscriptions';
import type { landing } from './space-shanghai-banks31-nanmatou-docks';
import { sheet } from './space-shanghai-residential';
import { signs } from './space-shanghai-banks31-jiangnan-kit';
import { ferryHall, ferryPier, ferryWings } from './space-shanghai-banks31-jiangnan-plan';

type Terminal = ReturnType<typeof landing>;

// The 2021 anniversary photos record the two orange door surrounds,
// blue enamel sign, upper louvres and the open gallery on the river.
// https://resource.zhoudaosh.com/files/cimages/2021/20210105/fa048549df993ff39d080d175900226758a0b5e3.jpg
function portals(k: Terminal, font: Font) {
  const { m, box, frame, face, g } = k;
  const { a, b, back, front } = ferryPier;
  const centre = (a + b) / 2;
  box(m.floor, centre, (back + front) / 2, 1.927, b - a, front - back, 3.683);
  // Thin dark horizontal joints read as individual fibre cement boards.
  for (const [l, r] of [[-10.08, ferryWings[0][1]], [a, b], [ferryWings[1][0], 19.18]]) {
    const w = r - l, x = (l + r) / 2;
    const f = face(r, 22.275, l, 22.275);
    box(m.edge, x, 22.217, 2.041, w, .139, 3.796);
    for (let i = 0; i < 21; i++) {
      const h = .187 + .181 * i;
      sheet(m.garden, f, h, h + .016, -w / 2, w / 2, .019);
    }
    for (const s of signs) {
      box(m.dark, x + s * (w / 2 - .054), 22.265, 1.587, .131, .131, 2.979);
      box(m.trim, x + s * (w / 2 - .428), 22.632, .223, .082, .08, .231);
    }
    m.trim.strut(frame(l + .217, .362, 22.63), frame(r - .217, .362, 22.63), .112, 6);
  }
  // Folding grilles parked at the hinge side leave both OSM lines clear.
  for (const [x, s] of [[-3.06, 1], [3.141, -1], [6.76, 1], [12.71, -1]]) {
    for (let i = 0; i < 4; i++) {
      const u = x + s * i * .158;
      m.trim.strut(frame(u, .126, 21.712), frame(u, 1.853, 21.712), .069);
      for (const t of signs)
        m.trim.strut(frame(u, .987 - t * .598, 21.722), frame(u + s * .154, .987 + t * .598, 21.722), .039);
      box(m.edge, u, 21.725, 1.69, .093, .089, .107);
    }
  }
  box(m.dark, .018, 22.201, 3.463, 8.627, .303, .941);
  box(m.blue, .018, 22.417, 3.46, 8.553, .19, .894);
  box(m.edge, .018, 22.521, 3.074, 8.539, .041, .108);
  box(m.white, -3.234, 22.545, 3.455, 1.088, .057, .882);
  box(m.white, .911, 22.555, 3.46, .026, .039, .896);
  const fascia = face(4, 22.559, -4, 22.559);
  // Draw a red anchor above ripples on the left of the sign.
  for (const s of signs) {
    m.edge.strut(fascia(-3.232, 3.348, .035), fascia(-3.232 + s * .302, 3.592, .035), .065);
    m.glass.strut(fascia(-3.232, 3.196, .035), fascia(-3.232 + s * .305, 3.268, .035), .053);
  }
  m.edge.strut(fascia(-3.232, 3.348, .035), fascia(-3.232, 3.784, .035), .073);
  m.edge.strut(fascia(-3.502, 3.672, .035), fascia(-2.96, 3.672, .035), .069);
  printSign(g, fascia, font, '陆家', [-1.933, 3.521, .023], .986, .483, m.white.material);
  printSign(g, fascia, font, '路渡口', [-.063, 3.521, .023], 1.487, .483, m.white.material);
  printSign(g, fascia, font, 'LU JIA BANG ROAD PIER', [2.554, 3.502, .023], 2.891, .232, m.white.material);
  // The shared typeface has no 浜. Keep its ten strokes in the sign plane.
  for (const [a, b, c, d] of [
    [0, 1, 1.4, 2.1], [0, 3.6, 1.4, 4.7], [0, 8.6, 1.7, 6.1], [8.4, .7, 3.2, 1.49],
    [3.2, 1.49, 3.2, 6.21], [3.2, 3.48, 8.85, 3.48], [7, 3.48, 7, 6.21],
    [2.1, 6.21, 9, 6.21], [4.31, 6.8, 2.57, 8.7], [6.32, 6.8, 8.68, 8.7],
  ]) m.white.strut(fascia(-1.345 + a * .0514, 3.758 - b * .0514, .023),
    fascia(-1.345 + c * .0514, 3.758 - d * .0514, .023), .044);
  // Retain the clock and display layout without inventing a service time.
  box(m.dark, 9.75, 22.341, 3.477, 6.45, .417, .983);
  for (const [u, w, y, mat] of [[10.36, 2.771, 3.701, m.edge], [9.606, 4.161, 3.309, m.glass],
    [12.348, .724, 3.73, m.vault], [12.299, .812, 3.481, m.vault], [12.334, .729, 3.247, m.vault]] as const)
    box(mat, u, 22.57, y, w, .062, .097);
  for (let i = 0; i < 12; i++) {
    const t = i * Math.PI / 6;
    box(m.vault, 7.087 + .327 * Math.sin(t), 22.57, 3.493 + .327 * Math.cos(t), .048, .062, .053);
  }
  for (const x of [5.839, 13.571]) {
    box(m.white, x, 22.366, 1.542, .738, .113, 1.152);
    box(m.blue, x, 22.439, 1.921, .612, .057, .217);
    for (let i = 0; i < 4; i++) box(m.trim, x, 22.438, 1.654 - .163 * i, .533, .064, .041);
  }
  box(m.blue, 5.912, 22.373, 2.721, .871, .123, .402);
  printSign(g, fascia, font, '出口', [5.912, 2.732, -.081], .531, .243, m.white.material);
}

function gallery(k: Terminal) {
  const { m, box, frame, face } = k;
  const x = 4.668;
  box(m.dark, x, 16.281, 5.981, 29.678, 11.779, 3.713);
  box(m.trim, x, 14.366, 4.102, 30.711, 17.009, .421);
  box(m.white, x, 14.067, 7.917, 31.083, 17.725, .422);
  box(m.trim, x, 15.266, 8.102, 31.187, 15.571, .12);
  box(m.white, x, 22.829, 4.234, 30.021, .573, .568);
  for (const s of signs) {
    box(m.white, x + s * 14.628, 22.653, 2.229, .614, .672, 4.396);
    box(m.white, x + s * 14.976, 16.748, 5.83, .353, 11.681, 3.436);
  }
  const street = face(19.5, 22.205, -10.164, 22.205);
  sheet(m.glass, street, 4.452, 7.761, -14.63, 14.63, .048, 0, 0, 18, 2);
  for (let row = 0; row < 3; row++) {
    const y = 4.702 + 1.103 * row;
    box(m.white, x, 22.476, y, 29.786, .292, .461);
    for (let i = 0; i < 3; i++) box(m.trim, x, 22.543, y + .331 + .129 * i, 29.791, .408, .087);
  }
  for (let i = 0; i <= 17; i++) {
    const u = x + 29.589 * (i / 17 - .5);
    box(m.dark, u, 22.266, 6.152, .084, .081, 3.348);
    if (i % 2) box(m.trim, u, 23.119, 4.234, .021, .02, .561);
  }
  // The public exhibit wall is a row of sloping panels, under a dark
  // perforated soffit. Represent the permanent framing only.
  box(m.deck, x, 7.752, 7.658, 30.923, 4.716, .132);
  box(m.garden, x, 10.021, 7.34, 29.769, .487, .476);
  for (let i = 0; i < 9; i++) {
    const u = x + (i - 4) * 3.264;
    box(m.floor, u, 10.149, 5.69, 3.249, .582, 2.925);
    box(m.trim, u, 7.862, 7.553, .162, 4.804, .144);
    box(m.light, u + .189, 7.821, 7.566, .07, 4.537, .098);
    m.vault.strut(frame(u - 1.62, 4.321, 9.781), frame(u - 1.17, 7.05, 9.781), .096);
    if (i % 2 === 0) {
      box(m.dark, u, 9.828, 5.825, 1.871, .146, 1.227);
      box(m.glass, u, 9.743, 5.825, 1.741, .063, 1.096);
      box(m.white, u - 1.505, 6.326, 5.983, .406, .391, 3.672);
    }
  }
  // Near-black angled stanchions and a broad continuous cap face the water.
  for (let i = 0; i <= 20; i++) {
    const u = x + 30.267 * (i / 20 - .5);
    m.dark.strut(frame(u, 4.282, 6.26), frame(u, 5.496, 5.836), .097, 4, .123);
  }
  for (const y of [4.572, 4.83, 5.101, 5.492])
    box(m.dark, x, 6.256 - .351 * (y - 4.282), y, 30.38, y > 5.4 ? .351 : .043, y > 5.4 ? .093 : .045);
  for (const s of signs) {
    const u = x + s * 15.131;
    box(m.white, u, 9.061, 6.014, .396, .419, 3.589);
    for (const y of [4.602, 4.857, 5.134, 5.479])
      box(m.dark, u, 7.698, y, y > 5.4 ? .279 : .051, 3.56, .082);
  }
  for (let i = 0; i < 6; i++) {
    const u = x + (i - 2.5) * 4.391;
    box(m.vault, u, 16.305, 8.471, 2.361, 3.748, .637);
    box(m.trim, u, 16.305, 8.816, 2.329, 3.69, .16);
  }
}

export function station(k: Terminal, font: Font) {
  const { m, face, frame, footing, guard, box } = k;
  footing(2.11, 15.13, 41.612, 16.865, .107);
  for (const [a, b] of ferryWings) {
    const w = b - a, x = (a + b) / 2;
    box(m.floor, x, ferryHall.z, 1.867, w, ferryHall.d, 3.668);
    box(m.trim, x, 14.77, 3.817, w + .212, 15.051, .281);
    const f = face(a, 7.375, b, 7.375);
    sheet(m.glass, f, .588, 3.223, -w / 2 + .31, w / 2 - .31, .031, 0, 1, 9, 2);
    const bays = Math.round(w / 1.788);
    for (let i = 0; i <= bays; i++) {
      const t = w * (i / bays - .5);
      m.white.strut(f(t, .151, .124), f(t, 3.594, .124), .173);
    }
    for (const y of [.603, 2.571, 3.261]) m.trim.strut(f(-w / 2, y, .119), f(w / 2, y, .119), .09);
    for (const s of signs) {
      const side = face(x + s * w / 2, 14.77 - s * 7.395, x + s * w / 2, 14.77 + s * 7.395);
      sheet(m.glass, side, 1.084, 2.936, -6.932, 6.932, .039, 0, 0, 7, 1);
      for (let i = -3; i <= 3; i++) m.white.strut(side(i * 1.964, .224, .119), side(i * 1.964, 3.52, .119), .122);
    }
  }
  // Small side rooms return behind the projecting silver fascia.
  for (const [l, r] of [[-17.956, -10.351], [19.683, 21.871]]) {
    const w = r - l, x = (l + r) / 2;
    const n = Math.ceil(w / 2.84), step = w / n;
    box(m.trim, x, 22.369, .329, w, .421, .458);
    box(m.white, x, 22.357, 3.68, w + .107, .721, .389);
    for (let i = 0; i < n; i++) {
      const u = l + step * (i + .5);
      box(m.dark, u, 22.199, 1.829, step - .277, .116, 2.579);
      box(m.glass, u, 22.271, 1.8, step - .381, .084, 2.367);
      box(m.trim, u, 22.347, 1.577, .083, .172, 2.138);
      for (let j = 0; j < 5; j++) box(m.trim, u, 22.396, 2.445 + .127 * j, step - .321, .172, .064);
    }
  }
  box(m.white, 4.83, 14.833, 3.796, 16.283, 15.78, .277);
  for (const u of [-3.012, 4.93, 12.641]) {
    for (const v of [7.91, 15.92]) {
      box(m.trim, u, v, 1.981, .241, .257, 3.862);
      box(m.floor, u, v, .344, .522, .579, .687);
      for (const s of signs) m.white.strut(frame(u, 2.86, v), frame(u + s * 1.286, 3.713, v), .161);
    }
  }
  for (const u of [-2.66, 2.68, 7.19, 12.327]) {
    guard(u, 9.76, u, 19.29, .114);
    box(m.light, u, 15.891, 3.631, .131, 10.27, .103);
  }
  for (const u of [3.91, 5.89]) {
    box(m.blue, u, 19.411, .754, .538, 1.695, 1.287);
    box(m.trim, u, 19.411, 1.449, .558, 1.731, .167);
    box(m.light, u, 20.303, 1.081, .302, .085, .266);
  }
  portals(k, font);
  gallery(k);
}
