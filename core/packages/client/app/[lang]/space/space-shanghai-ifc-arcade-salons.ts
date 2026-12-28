import * as THREE from 'three';
import { panel, type Face } from './space-shanghai-block';
import { bag, board, jewels, reveal, shelf, watch } from './space-shanghai-ifc-arcade-displays';
import { pedestal, type Arcade } from './space-shanghai-ifc-arcade-kit';

// A boutique gets its own floor, reveal and soffit. Only the two side
// windows carry glazing. The middle opening is free from floor to lintel.
export function salon(s: Arcade, f: Face, half: number, y: number, h: number, jewellery: boolean) {
  const { g, m } = s;
  const depth = jewellery ? 5.37 : 6.19;
  const tone = jewellery ? m.black : m.wood, trim = jewellery ? m.nickel : m.brass;
  const gap = jewellery ? 1.271 : 1.712;
  board(s, f, -half, half, y, y + h, -depth, tone);
  reveal(s, f, half, y, y + h, -depth, .032, m.soffit);
  shelf(s, f, -half, half, y, -depth, 0, m.stone);
  shelf(s, f, -half, half, y + h, .064, -depth, m.ivory);
  // Along the back wall, separate lit coves sit behind the cabinet shelves.
  const colours = [m.claret, m.cognac, m.jade, m.black, m.fabric];
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * (half * .651);
    const hw = half * .266;
    const frame = (d: number) => -depth + d;
    board(s, f, x - hw, x + hw, y + .597, y + 3.074, frame(.063), jewellery ? m.inlay : m.fabric);
    for (const side of [-1, 1]) {
      const u = x + hw * side;
      panel(g, f, [.063, 2.509, .457], [u, y + 1.829, frame(.239)], trim);
    }
    panel(g, f, [hw * 2, .49, .432], [x, y + .352, frame(.246)], tone);
    for (let k = 0; k < 4; k++) {
      const top = y + .626 + k * .818;
      panel(g, f, [2 * hw, .053, .441], [x, top - .026, frame(.291)], tone);
      board(s, f, x - hw, x + hw, top - .047, top - .025, frame(.516), m.warm);
      if (k === 3) continue;
      if (jewellery) {
        jewels(s, f, [x, top, frame(.273)], (k + i) % 2 === 0);
      } else {
        for (const sign of [-1, 1]) {
          bag(s, f, [x + sign * hw * .454, top, frame(.282)], colours[(k + 2 * i + sign + 1) % 5], 1 + .157 * sign);
        }
      }
    }
    // The suspended ring and the opal diffuser underneath are separate.
    const cord = f(x, y + h, -depth * .683);
    g.beam(cord, f(x, y + h - .794, -depth * .683), .031, m.nickel);
    const pos = f(x, y + h - .811, -depth * .683);
    g.add(new THREE.CylinderGeometry(.32, .402, .126, 12), trim, pos);
    g.add(new THREE.CircleGeometry(.377, 12).rotateX(Math.PI / 2), m.white, [pos[0], pos[1] - .071, pos[2]]);
  }
  for (const side of [-1, 1]) {
    const left = side < 0 ? -half : gap, right = side < 0 ? -gap : half;
    const x = (left + right) / 2, sw = right - left;
    board(s, f, left, right, y, y + h, .035, m.glass);
    panel(g, f, [.067, h, .201], [gap * side, y + h / 2, .014], trim);
    panel(g, f, [sw, .126, .106], [x, y + .066, .026], tone);
    const deck = jewellery ? .985 : .742;
    panel(g, f, [sw * .71, deck - .106, .799], [x, y + (deck - .106) / 2, -.862], tone);
    panel(g, f, [sw * .741, .106, .854], [x, y + deck - .053, -.862], m.stone);
    board(s, f, x - sw * .355, x + sw * .355, y + deck - .162, y + deck - .124, -.452, m.warm);
    if (jewellery) {
      jewels(s, f, [x, y + deck, -.769], side < 0);
      for (const t of [-1, 1]) watch(s, f, [x + t * .532, y + deck, -.685]);
    } else {
      for (const t of [-1, 1]) bag(s, f, [x + t * .533, y + deck, -.805], t > 0 ? m.cognac : m.black, 1.124);
    }
    // Short interior cabinets leave a full-width cross aisle at the rear.
    const u = side * (half - .676);
    panel(g, f, [.787, .866, 2.08], [u, y + .433, -3.117], tone);
    panel(g, f, [.841, .076, 2.159], [u, y + .904, -3.117], trim);
    panel(g, f, [.762, .407, 2.08], [u, y + 1.146, -3.117], m.glass);
    for (let j = -1; j <= 1; j++) {
      const v: [number, number, number] = [u, y + .942, -3.117 + .597 * j];
      if (jewellery) watch(s, f, v);
      else bag(s, f, v, colours[2 + j], .74);
    }
  }
  if (!jewellery) {
    const round = f(.017, y, -2.808);
    pedestal(g, round, [[.712, .003], [.726, .083], [.426, .172], [.463, .716], [.941, .774], [.941, .837]], 18, m.wood);
    g.add(new THREE.CircleGeometry(.941, 18).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), m.wood, [round[0], y + .837, round[2]]);
    pedestal(g, round, [[.935, .793], [.951, .799], [.951, .818], [.935, .823]], 18, m.brass);
    for (let i = -1; i <= 1; i++) bag(s, f, [i * .51, y + .837, -2.808 - .253 * i * i], colours[1 + i], .914);
  } else {
    panel(g, f, [1.751, .28, .621], [0, y + .142, -3.075], m.bronze);
    panel(g, f, [1.839, .178, .694], [0, y + .369, -3.075], m.fabric);
  }
}
