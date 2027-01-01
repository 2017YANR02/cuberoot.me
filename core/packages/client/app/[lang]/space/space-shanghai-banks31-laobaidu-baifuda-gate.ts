import { at, both, frame, type Kit } from './space-shanghai-banks31-laobaidu-baifuda-kit';
import { baifuda } from './space-shanghai-banks31-laobaidu-baifuda-plan';
import { digit, glyph } from './space-shanghai-banks31-laobaidu-glyphs';
import { courtyardTrees } from './space-shanghai-banks31-laobaidu-trees';
import { windowBay } from './space-shanghai-banks31-laobaidu-windows';
import { planPoint } from './space-shanghai-block';
import { sheet } from './space-shanghai-residential';

// Photo pair showing the sign, partly screened by the curve of the front
// garden, and the pole on the opposite side of the open vehicle lane.
// https://sh.centanet.com/xiaoqu/xq-peaswwwrps/
function globe(k: Kit, x: number, z: number, y: number) {
  const r = .244, n = 12;
  const p = (a: number, b: number) => frame(x + r * Math.cos(b) * Math.cos(a),
    y + r * Math.sin(b), z + r * Math.cos(b) * Math.sin(a));
  for (let i = 0; i < n; i++) {
    const a = i * Math.PI * 2 / n, b = (i + 1) * Math.PI * 2 / n;
    for (let j = -2; j < 2; j++) {
      const c = j * Math.PI / 6, d = (j + 1) * Math.PI / 6;
      k.lamp.quad(p(a, c), p(a, d), p(b, d), p(b, c));
    }
    k.lamp.triangle(p(a, Math.PI / 3), frame(x, y + r, z), p(b, Math.PI / 3));
    k.lamp.triangle(p(a, -Math.PI / 3), p(b, -Math.PI / 3), frame(x, y - r, z));
  }
}

function gate(k: Kit) {
  const { box, lamp: gold, ivory, red, charcoal, aluminium, stone } = k;
  const { gate, lane } = baifuda;
  const [x, z] = gate[0];
  for (const [a, b] of gate) {
    box(stone, frame, a, -.368, b, .842, 2.934, .842);
    box(aluminium, frame, a, 2.439, b, .934, .124, .934);
    box(ivory, frame, a, 2.529, b, .988, .132, .988);
    globe(k, a, b, 2.871);
  }
  const face = at(x + .422, z, -Math.PI / 2);
  box(charcoal, face, 0, 1.758, .036, .754, .532, .078);
  [1, 6, 5, 0].forEach((n, i) => digit(gold, face, n, -.265 + i * .146, 2.084, .086, .178));
  glyph(gold, face, '弄', .283, 2.084, .087, .162);
  for (const s of both) sheet(gold, face, 1.879 + .071 * s, 1.918 + .071 * s, -.285, .285, .089);
  const front = at(x + .107, -7.342, -Math.PI / 2);
  box(charcoal, front, 0, -.365, -.237, 5.453, 2.216, .499);
  box(ivory, front, 0, 1.851, -.212, 5.467, .099, .524);
  for (const [i, ch] of [...'百富达公寓'].entries()) {
    const u = (i - 2) * .924;
    if (ch === '达') glyph(gold, front, ch, u, 1.457, .071, .634);
    else k.label(gold, front, ch, u, 1.457, .071, .661, .619);
  }
  // The opening boom is stored upright; it does not block 1429734882.
  const motor = at(x + .613, lane - 3.192, -Math.PI / 2);
  box(aluminium, motor, 0, -.379, 0, .627, 1.628, .628);
  box(charcoal, motor, 0, 1.247, 0, .649, .239, .658);
  box(k.gold, motor, 0, 1.367, -.039, .139, 3.502, .146);
  for (let i = 0; i < 6; i++) box(red, motor, 0, 1.501 + i * .594, -.037, .159, .229, .162);
  sheet(charcoal, motor, .436, 1.041, -.255, .255, .328);
  sheet(gold, motor, .694, .774, -.198, .198, .352);
  for (const a of [-1, 1]) {
    const x = a * .182;
    sheet(ivory, motor, .517, .592, x - .032, x + .032, .347);
  }
}

function watch(k: Kit) {
  const { box, ivory, red, dark, pane, stone, aluminium, charcoal, gold } = k;
  const [u, v, w, d] = baifuda.gateRoom;
  const south = at(u, v + d / 2), east = at(u + w / 2, v, -Math.PI / 2);
  box(stone, frame, u, -.375, v, w, 3.721, d);
  box(charcoal, frame, u, 3.294, v, w + .165, .296, d + .167);
  box(ivory, frame, u, 3.117, v, w + .671, .265, d + .623);
  box(aluminium, frame, u, 3.549, v, w - .523, .153, d - .484);
  for (let j = -1; j <= 1; j++) {
    if (j !== 0) windowBay(k, south, j * 2.978, .911, 2.434, 1.927, 3, 1 + j, dark, true);
    windowBay(k, at(u, v - d / 2, Math.PI), j * 2.867, 1.191, 1.689, 1.447, 2, 4 + j, aluminium);
  }
  windowBay(k, east, .182, .873, 3.656, 1.934, 4, 7, dark, true);
  windowBay(k, at(u - w / 2, v, Math.PI / 2), -.351, 1.176, 2.371, 1.519, 3, 9, dark);
  box(charcoal, south, 0, .153, .068, 1.816, 2.594, .154);
  sheet(pane, south, .376, 2.527, -.829, .827, .172, 0, 0, 2, 1);
  box(aluminium, south, 0, .188, .234, .081, 2.529, .076);
  for (const s of both) box(ivory, south, s * .148, 1.094, .316, .044, .647, .055);
  box(stone, south, 0, 2.876, .428, 4.311, .428, .955);
  box(k.lamp, south, 0, 2.818, .693, 2.481, .058, .171);

  const p = (y: number) => south(2.781, y, .139);
  // The brass mast, the barrier upright and the stars form one compact
  // batch. Its supports therefore survive the distant facade pass.
  gold.strut(p(.051), p(7.081), .086, 6);
  const flag = at(u + 2.781, v + d / 2 + .153);
  const point = (a: number, b: number, d = 0) =>
    flag(a * .063, 6.992 - b * .063 - a * .016, .052 * Math.sin(.467 * a) + d);
  for (let i = 0; i < 10; i++) {
    const a = i * 3;
    red.quad(point(a, 0), point(a, 20), point(a + 3, 20), point(a + 3, 0));
    red.quad(point(a, 0, -.009), point(a + 3, 0, -.009), point(a + 3, 20, -.009), point(a, 20, -.009));
  }
  for (const [a, b, r] of [[5, 5, 3], [10, 2, 1], [12, 4, 1], [12, 7, 1], [10, 9, 1]]) {
    const tilt = r === 3 ? Math.PI / 2 : Math.atan2(b - 5, 5 - a);
    const edge = (i: number, d: number) => {
      const h = tilt + i * Math.PI / 5, rad = i % 2 === 0 ? r : r * .382;
      return point(a + rad * Math.cos(h), b - rad * Math.sin(h), d);
    };
    for (let i = 0; i < 10; i++) {
      gold.triangle(point(a, b, .021), edge(i, .021), edge(i + 1, .021));
      gold.triangle(point(a, b, -.031), edge(i + 1, -.031), edge(i, -.031));
    }
  }
}

export function baifudaGate(k: Kit) {
  const { stone, strip, charcoal, aluminium, ivory } = k;
  const { lane, garden } = baifuda;
  gate(k);
  watch(k);
  const outline = garden.map(([x, z]) => planPoint(frame, x, z));
  k.site.g.extrude({ points: outline }, -.382, .994, stone.material);
  k.site.g.extrude({ points: outline.map(([x, z]) => [x * .976 + .611, z * .976 - .18]) }, .556, .118, charcoal.material);
  const tree = courtyardTrees(k.site, 'Entrance garden', 0x3f502e, .018, .701);
  for (const [x, v, crown, h] of [[22.075, .412, 2.672, 6.992], [29.424, 2.183, 3.093, 5.427],
    [26.482, -3.892, 2.727, 4.976]]) {
    tree([...frame(x, .653, v), 3.254, h, crown, crown * .914, baifuda.heading, 2, Math.floor(x * 613)]);
  }
  for (let i = 0; i < 7; i++) {
    const t = i * .228;
    const h = i < 4 ? .242 : .517 + Math.sin(t * 3) * .264;
    tree([...frame(24.834 + 7.843 * Math.sin(t), .657, .322 - 8.831 * Math.cos(t)),
      .088, h, .817, .866, baifuda.heading, 1, 65318 + i]);
  }
  strip(aluminium, frame, -19.197, 34.792, -11.886, 6.185, -.044);
  strip(stone, frame, 12.368, 34.687, -26.496, -17.312, -.043);
  for (const s of both) strip(ivory, frame, 23.421, 34.81, lane + 2.43 * s, lane + 2.43 * s + .079, -.031);
  for (let i = 0; i < 4; i++) {
    const x = 24.921 + i * 1.106;
    strip(ivory, frame, x, x + .195, -11.681, -10.119, -.021);
  }
  for (let i = 0; i < 5; i++) {
    const x = -18.1 + i * 3.166;
    strip(ivory, frame, x, x + .096, -11.681, -7.161, -.038);
  }
}
