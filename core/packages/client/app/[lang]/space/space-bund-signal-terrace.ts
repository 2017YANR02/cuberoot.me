import * as THREE from 'three';
import { front, localFace, onFace, type Face, type Plan } from './space-shanghai-block';
import { deckY, drum, floor, neckX, neckZ, pair, range, rearZ, roofY, tau, wallX, type Kit } from './space-bund-signal-kit';

// The upper landing passes through a gap in the gallery rail. The top of
// the stair and both ends of the stringer derive from the same polar curve.
function stair(k: Kit) {
  const { m, box, g, rod, tube, pole } = k;
  const f = drum(Math.PI + .334, 3.271);
  const tread = (a: number, y: number, r: number) => f(r * Math.cos(a), y, 1.253 + r * Math.sin(a));
  const n = 23, run = 1.965 * tau, bottom = roofY + .036;
  const level = (i: number) => bottom + i * (deckY - bottom) / n;
  const angle = (i: number) => run * (1 - i / n);
  const axis = tread(0, 0, 0);
  pole(axis[0], axis[2], bottom - .039, deckY + .94, .079, m.iron);
  pole(axis[0], axis[2], bottom - .017, bottom + .043, .159, m.zinc);
  g.beam(tread(run, bottom, .997), tread(run, bottom + .942, .997), .039, m.iron);
  box(f, .512, deckY - .054, .58, 1.063, .108, 1.389, m.iron);
  for (let i = 1; i <= n; i++) {
    const a = angle(i - 1), b = angle(i);
    const pts: Plan = [[.067, a], [1.012, a], [1.012, (a + b) / 2], [1.012, b], [.067, b]].map(([r, t]) => {
      const [x, , z] = tread(t, 0, r);
      return [x, z];
    });
    g.extrude({ points: pts }, level(i) - .046, .046, m.iron);
    g.beam(tread(b, level(i) - .027, .99), tread(b, level(i) + .939, .99), .029, m.iron);
  }
  for (const dy of [-.057, .464, .946]) {
    tube(range(n + 1).map(i => tread(angle(i), level(i) + dy, .997)), dy < 0 ? .068 : .029, m.iron, 48, 5);
    for (const u of [.02, 1.011]) rod(f, [u, deckY + dy, -.064], [u, deckY + dy, 1.253], .036, m.iron);
  }
  for (const u of [.021, 1.013]) box(f, u, deckY + .454, .124, .043, .956, .043, m.iron);
}

function railing(k: Kit, f: Face, length: number, spans: number) {
  const { m, box, tube } = k;
  const w = length / spans;
  const y = roofY + .039;
  box(f, 0, y + .264, 0, length, .022, .028, m.iron);
  box(f, 0, y + .833, 0, length, .042, .044, m.iron);
  for (const i of range(spans)) {
    const u = i * w - length / 2, x = u + w / 2;
    box(f, u, y + .435, 0, .035, .843, .037, m.iron);
    box(f, u, y + .097, -.018, .313, .216, .242, m.red);
    k.bead(f(u, y + .849, 0), .053, .061, m.iron, 6);
    if (w < .74) {
      box(f, x, y + .547, 0, .022, .568, .024, m.iron);
      continue;
    }
    for (const s of pair) {
      const scroll: Plan = [[.213, .448], [.14, .498], [.173, .625], [.288, .659], [.368, .552],
        [.351, .394], [.227, .264], [.064, .475], [0, .831]];
      tube(scroll.map(([a, b]) => f(x + s * a * w, y + b, .005)), .013, m.iron, 14);
    }
  }
}

function furniture(k: Kit, x: number, z: number, rotation: number) {
  const { m, box, pole, g } = k;
  const y = roofY + .036;
  pole(x, z, y - .009, y + .053, .246, m.iron, .177);
  pole(x, z, y + .039, y + .706, .052, m.iron, .044, 8);
  pole(x, z, y + .704, y + .765, .376, m.pale, .37, 20);
  for (const a of [rotation, rotation + Math.PI - .187]) {
    const f = localFace(x, z, a);
    const seat = (u: number, h: number, d: number) => f(u, y + h, .655 + d);
    box(f, 0, y + .448, .655, .424, .081, .447, m.jade);
    for (const s of pair) for (const v of pair) {
      const back = v > 0;
      g.beam(seat(.197 * s, -.003, v * .206), seat(.17 * s, back ? .86 : .429, v * .169), .036, m.walnut);
    }
    for (const h of [.617, .774, .855]) box(f, 0, y + h, .826, .389, .047, .034, m.walnut);
  }
}

function stairHead(k: Kit) {
  const { m, g, box } = k;
  const h = roofY + 1.913, x = 1.285, z = -2.24, w = 1.899, d = 2.394;
  box(floor, x, h, z, w + .102, .071, d + .111, m.iron);
  const outline: Plan = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2],
    [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
  for (const [i, p] of outline.entries()) {
    const face = front(p, outline[(i + 1) % 4]);
    const span = i % 2 ? d : w;
    onFace(g, face, new THREE.PlaneGeometry(span, 1.858).translate(0, h - .937, 0), m.clear);
    for (const s of pair) box(face, s * span * .5, h - 1.008, -.012, .066, 2.014, .064, m.iron);
    box(face, 0, h - .945, .014, .047, 1.893, .053, m.iron);
    box(face, 0, h - .364, .004, span, .05, .04, m.iron);
    if (i === 2) box(face, -.131, h - 1.025, .049, .044, .343, .082, m.gold);
  }
  box(floor, x, roofY + .052, z, w - .029, .12, d - .043, m.dark);
  for (let i = 0; i < 5; i++) {
    box(floor, x - .186, roofY + .137, z + (i - 1.97) * .298, 1.235, .047, .066, m.zinc);
  }
}

export function signalTerrace(k: Kit) {
  const { m, box } = k;
  const w = wallX - .058;
  const guard: Plan = [[-neckX + .051, -5.616], [-neckX + .051, neckZ + .054],
    [-w, neckZ + .054], [-w, rearZ - .341], [.344 - w, rearZ - .047],
    [w - .344, rearZ - .047], [w, rearZ - .341], [w, neckZ + .054],
    [neckX - .051, neckZ + .054], [neckX - .051, -5.616]];
  guard.reverse();
  for (let i = 0; i < guard.length - 1; i++) {
    const a = guard[i], b = guard[i + 1], f = front(a, b);
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const spans = a[1] === b[1] && length > 5 ? 3 : Math.max(1, Math.round(length / 1.604));
    railing(k, f, length, spans);
  }
  for (const i of range(37)) {
    const x = (i - 18) * .164;
    box(floor, x, roofY + .008, (neckZ + rearZ) * .5, .157, .054, rearZ - neckZ - .241, m.oak);
  }
  for (const i of range(32)) box(floor, (i - 15.5) * .164, roofY + .009, (neckZ - 4.721) / 2,
    .157, .049, 4.721 + neckZ + .128, m.oak);
  box(floor, 0, roofY + .01, neckZ + .092, 5.254, .049, .051, m.walnut);
  // Low, two-seat marble tables leave the central circulation aisle clear.
  // Their current positions are not documented in the reopening photographs.
  furniture(k, -1.676, 1.24, .492);
  furniture(k, 1.73, 3.813, .279);
  furniture(k, -1.397, 6.29, -.856);
  stairHead(k);
  stair(k);
}
