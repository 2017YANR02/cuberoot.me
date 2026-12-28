import { front as edgeFace, length, localFace, type Face, type Plan } from './space-shanghai-block';
import { screen } from './space-shanghai-advert';
import { channels } from './space-shanghai-huaneng-letters';
import { back, both, footprint, front, grade, lobby, mezz, roof, wings, type Kit } from './space-shanghai-huaneng-kit';

const bay = 12.029;
const line = (x: number) => 43.1342 - .046154 * x;
const upper = (roof - mezz) / 4;

// The central curtain is set back behind the two projecting wings.
// The lower lobby and both porches remain open through the survey slab.
export const base: Plan = [
  [-18.43, -18.5], [-9.98, -18.5], [-9.98, -15.91], [9.98, -15.91], [9.98, -18.5],
  [18.36, -18.5], ...wings.slice(0, 3), [bay, line(bay)], [bay, 39.62],
  [-bay, 39.62], [-bay, line(-bay)], ...wings.slice(3),
];

function wing(k: Kit, f: Face, w: number, n: number, seed: number, low = true) {
  const { m, pane, rect } = k;
  const span = w / n, start = low ? lobby : mezz;
  if (low) {
    pane(m.dark, f, -w / 2, w / 2, lobby - .08, mezz, -.28, seed, 0, n * 4, 1);
    rect(m.stripe, f, 0, lobby + .189, -.184, w, .392, .377);
  }
  pane(m.blue, f, -w / 2, w / 2, mezz, roof - .277, -.28, seed, 1, n * 4, 4);
  for (let i = 0; i < n; i++) {
    const x = -.5 * w + i * span;
    rect(m.rose, f, x + .278, (start + roof) / 2, -.126, 1.038, roof - start, .762);
    for (let j = 1; j <= 3; j++) {
      rect(m.graphite, f, x + span * j / 4 + .245, (start + roof) / 2, -.248, .071, roof - start, .111);
    }
  }
  rect(m.rose, f, w / 2 - .176, (start + roof) / 2, -.176, .632, roof - start, .688);
  for (let level = 0; level < 4; level++) {
    const y = mezz + upper * level;
    rect(m.rose, f, 0, y - .176, -.092, w, level === 0 ? 1.493 : 1.174, .493);
    rect(m.stripe, f, 0, y + .226, .167, w - .034, .116, .078);
    rect(m.trim, f, 0, y + .473, .042, w + .072, .105, .553);
  }
  rect(m.rose, f, 0, roof - .421, -.018, w, .849, .496);
}

function exterior(k: Kit) {
  const { m, slab, pane, rect, sign } = k;
  slab(m.marble, base, 0, lobby);
  // Inset the corner pier above the plinth to clear the 4 m service
  // drive (965047365), which skims the northern end of the rear wall.
  const corner: Plan[number] = [-18.43, -18.091];
  for (const i of [1, 2, 3, 5, 6, 7]) {
    const a = footprint[i], b = i === 7 ? corner : footprint[i + 1], span = length(a, b);
    wing(k, edgeFace(a, b), span, Math.max(1, Math.round(span / 8.111)), i * 15);
  }
  const segments: Plan[] = [
    [wings[2], [bay, line(bay)]], [[-bay, line(-bay)], wings[3]],
    [corner, [-9.98, -18.5]], [[9.98, -18.5], [18.36, -18.5]],
  ];
  segments.forEach(([a, b], i) => {
    const f = edgeFace(a, b), span = length(a, b);
    wing(k, f, span, i < 2 ? 3 : 1, i * 28 + 102);
    if (i >= 2) return;
    rect(m.ivory, f, 0, 7.17, .417, span - .34, 1.893, .218);
    const offset = i === 0 ? .274 : -3.34;
    channels(m.graphite, f, '永诚保险', 7.241, .638, 1.552, 1.287, offset);
    sign(m.safety, f, 'AIC', 5.679 + offset, 7.251, .559, 3.091, 1.087);
  });
  wing(k, localFace(0, -18.5, Math.PI), 19.959, 3, 64, false);
  for (const s of both) {
    const d = line(bay * s) - 39.57;
    rect(m.rose, front, s * bay, roof / 2, 39.571 + d / 2, .488, roof, d);
    rect(m.rose, back, s * 9.98, 3.0455, 17.201, .418, 6.091, 2.612);
  }
  // Broad bow above the west entrance, separate from the office shaft.
  const at = (x: number) => 39.625 + 1.569 * (1 - (x / bay) ** 2);
  for (let i = 0; i < 16; i++) {
    const a = bay * (i / 8 - 1), b = a + bay / 8, d = at(a), q = at(b);
    const f = edgeFace([b, q], [a, d]), w = Math.hypot(b - a, q - d);
    pane(m.clear, f, -w / 2, w / 2, mezz - .138, mezz + upper, 0);
    pane(m.film, f, -w / 2, w / 2, mezz, mezz + upper, .026, i, 1);
    rect(m.teal, f, 0, mezz + upper - .497, -.124, w, 1.066, .222);
    rect(m.teal, f, 0, mezz + .202, -.124, w, .407, .221);
    pane(m.dark, f, -w / 2, w / 2, mezz + upper, roof, 0, i, 2, 1, 3);
    rect(m.steel, f, 0, mezz + 1.118, -.044, w, .078, .111);
    rect(m.teal, front, a, (mezz + roof) / 2, d + .043, .088, roof - mezz, .117);
    for (let j = 0; j < 4; j++) rect(m.graphite, f, 0, mezz + j * upper, .022, w, .127, .115);
  }
}

function ribbonBoard(k: Kit) {
  const { g, m, rect } = k;
  const f = edgeFace(wings[2], wings[3]), h = 25.974;
  rect(m.graphite, f, 0, h, -.318, 64.454, 9.037, .916);
  rect(m.steel, f, 0, h, .123, 64.708, 9.314, .263);
  screen(g, f, 0, h, 29.52, 8.66, .712, m.graphite.material, m.led.material, 2);
  for (const s of both) {
    rect(m.trim, f, s * 23.457, h, .294, 16.79, 8.908, .127);
    for (let j = 0; j < 3; j++) {
      const x = s * 23.36 + 1.094 * (j - 1), y = h + .84;
      const mat = j === 0 ? m.safety : m.graphite;
      mat.quad(f(x + .43, y - 2.18, .433), f(x + .43, y + 1.524 - j * .587, .433),
        f(x - .38, y + 2.24 - j * .625, .433), f(x - .38, y - 2.18, .433));
    }
    rect(m.graphite, f, s * 23.36, h - 2.19, .443, 5.421, .174, .093);
    rect(m.stripe, f, s * 23.36, h - 2.864, .446, 3.741, .112, .083);
    rect(m.wash, f, 0, h + 4.588 * s, .346, 64.6, .123, .05);
  }
  for (let i = -7; i <= 7; i++) {
    const u = i * 4.394;
    rect(m.steel, f, u, h + .812, -.777, .193, 7.618, .193);
    m.steel.strut(f(u, roof, -1.432), f(u, h + 4.314, -.808), .134);
  }
}

function door(k: Kit, f: Face, d: number, span: number, main: boolean) {
  const { m, rect, pane, sign } = k;
  const y = lobby, height = mezz - lobby, mid = (mezz + lobby) / 2;
  for (const i of [-1, 0, 1]) {
    const x = 5.005 * i;
    rect(m.rose, f, x, mid, d + .067, 1.562, height, .747);
    for (let j = 0; j < 4; j++) rect(m.stripe, f, x, y + .46 + j * 1.47, d + .441, 1.569, .225, .036);
    rect(i ? m.steel : m.brass, f, x, y + 2.677, d + .496, .709, .535, .068);
    if (!i) sign(m.graphite, f, '958', 0, y + 2.671, d + .537, .439, .194);
    else for (let j = -1; j <= 1; j++) rect(m.graphite, f, x, y + 2.666 + .082 * j, d + .538, .389 - j * .061, .021, .028);
  }
  for (const s of both) {
    const x = s * 2.5025, w = 3.462;
    pane(m.clear, f, x - w / 2, x + w / 2, y + 2.868, mezz - .031, d);
    rect(m.steel, f, x, y + 2.793, d + .042, w, .322, .348);
    rect(m.graphite, f, x, y + 2.811, d + .226, .274, .099, .089);
    rect(m.lamp, f, x, y + 2.81, d + .273, .184, .039, .021);
    for (const t of both) {
      const a = x + t * 1.285;
      pane(m.clear, f, a - .433, a + .433, y, y + 2.683, d);
      rect(m.steel, f, x + t * 1.681, mid, d, .095, height, .23);
      rect(m.steel, f, x + t * .851, y + 1.332, d, .068, 2.653, .198);
      rect(m.steel, f, a, y + .084, d, .85, .138, .204);
      rect(m.steel, f, a, y + 1.434, d + .029, .864, .116, .014);
      rect(m.safety, f, a, y + 1.44, d + .042, .442, .029, .018);
    }
    if (s === 1) {
      pane(m.clear, f, x - .838, x + .838, y, y + 2.679, d - .028);
      rect(m.steel, f, x, y + 1.328, d - .024, .081, 2.649, .129);
      rect(m.steel, f, x, y + 1.43, d - .009, 1.67, .129, .023);
      for (const j of both) rect(m.safety, f, x + .419 * j, y + 1.437, d + .021, .439, .038, .028);
    }
    const side = (span + 5.719) / 2;
    pane(m.clear, f, s * side - (span - 5.719) / 2, s * side + (span - 5.719) / 2, y, mezz, d);
    for (let i = 1; i <= 3; i++) rect(m.steel, f, s * (5.73 + i * (span - 5.73) / 3), mid, d, .091, height, .196);
    rect(m.steel, f, s * side, y + 2.741, d, span - 5.727, .127, .134);
    rect(m.stripe, f, s * side, y + .392, d - .019, span - 5.727, .816, .276);
  }
  rect(m.rose, f, 0, mezz - .189, d + .129, span * 2, .361, .643);
  const step = (lobby - grade) / 4;
  const landing = main ? 2.082 : 1.146;
  rect(m.black, f, 0, y - .34, d + landing / 2 + .028, 10.178, .68, landing + .096);
  for (let i = 0; i < 4; i++) {
    const h = step * (4 - i);
    rect(m.black, f, 0, grade + h / 2, d + landing + .207 + i * .379, 10.217 + i * .135, h, .389);
    rect(m.steel, f, 0, grade + h - .019, d + landing + .348 + i * .379, 10.216 + i * .135, .041, .039);
  }
  for (const s of both) {
    const u = s * 6.078, depth = landing + 1.404;
    rect(m.russet, f, u, .668, d + depth / 2, 1.516, 1.279, depth);
    rect(m.rose, f, u, 1.309, d + depth / 2, 1.662, .108, depth + .091);
    const [x, , z] = f(u, 0, d + depth / 2 + .406);
    k.plant(x, 1.362, z, 1.173);
  }
}

function canopy(k: Kit, f: Face, d: number, main: boolean) {
  const { m, rect, pane, sign } = k;
  const end = main ? 46.15 : 20.157, span = main ? 14.758 : 10.661, y = main ? 6.923 : 6.093;
  const depth = end - d;
  const frame = (u: number, z: number, h: number) => f(u, y + h, d + z);
  for (const s of both) {
    if (main) {
      rect(m.rose, f, s * span, y / 2, end - 1.964, 1.579, y, 3.274);
      rect(m.stripe, f, s * span, .59, end - 1.964, 1.737, .924, 3.347);
    }
    rect(m.rose, f, s * span, y + .727, end - depth / 2, 1.589, 1.647, depth);
    rect(m.lamp, f, s * (span - .852), y + .021, end - depth / 2, .139, .132, depth);
  }
  rect(m.rose, f, 0, y + .756, end - .322, span * 2 + 1.566, 1.683, .737);
  rect(m.stripe, f, 0, y + 1.551, end - .258, span * 2 + 1.644, .163, .837);
  rect(m.steel, f, 0, y - .078, end - .342, span * 2, .158, .917);
  const bays = main ? 22 : 16, spanX = 2 * (span - .706) / bays, dz = depth / 5;
  for (let j = 0; j <= 5; j++) {
    const z = j * dz;
    m.steel.strut(frame(-span, z, -.112), frame(span, z, -.112), .094);
    if (j === 5) break;
    const a = frame(-span, z, -.052), b = frame(span, z, -.052);
    m.clear.quad(a, b, frame(span, z + dz, -.052), frame(-span, z + dz, -.052));
    for (let i = 0; i < bays; i++) {
      const u = -span + .706 + i * spanX;
      m.steel.strut(frame(u, z, -.139), frame(u, z + dz, -.139), .072);
      if (j === 4 || i % 3 === 1) {
        const p = frame(u + spanX / 2, z + dz / 2, -.798);
        m.steel.strut(frame(u, z + dz, -.131), p, .054);
        m.steel.strut(frame(u + spanX, z + dz, -.131), p, .054);
        m.steel.strut(frame(u, z, -.131), p, .054);
        if (i < bays - 1 && j === 4) m.steel.strut(p, frame(u + spanX * 1.5, z + dz / 2, -.798), .06);
      }
    }
  }
  channels(m.brass, f, '华能联合大厦', y + 2.592, end - .292, 2.937, 1.683);
  sign(m.brass, f, 'HUANENG UNION TOWER', 0, y + .716, end + .079, main ? 17.137 : 13.33, .731);
  for (let i = -5; i <= 5; i++) rect(m.graphite, f, i * 1.469, y + 2.316, end - .488, .072, 1.745, .119);
  for (const h of [2.173, 2.96]) rect(m.graphite, f, 0, y + h, end - .377, 16.109, .063, .072);
  if (main) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 2.437;
      rect(m.steel, f, x, 5.219, end - 2.123, .099, 3.081, .108);
      rect(m.lamp, f, x, 5.35, end - 2.129, .214, 1.701, .209);
    }
    // Distinct sawtooth reflections, with real glazing between steel webs.
    pane(m.clear, f, -span + .914, span - .914, y - .75, y - .084, end - .014);
  }
}

export function podium(k: Kit) {
  const { m, slab } = k;
  exterior(k);
  ribbonBoard(k);
  slab(m.apron, [[-33.708, 44.452], [30.61, 41.41], [30.662, 45.308], [-33.686, 47.482]], 0, grade);
  slab(m.apron, [[-12.43, 39.552], [12.43, 39.552], [12.43, 44.771], [-12.43, 44.402]], .016, grade - .007);
  slab(m.apron, [[-10.513, -18.834], [10.643, -19.228], [10.539, -15.71], [-10.472, -15.729]], .014, grade - .014);
  door(k, front, 39.62, bay, true);
  door(k, back, 15.91, 9.98, false);
  canopy(k, front, 41.264, true);
  canopy(k, back, 15.786, false);
}
