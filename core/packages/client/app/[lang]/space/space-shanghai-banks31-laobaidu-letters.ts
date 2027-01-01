import type { Face, Plan } from './space-shanghai-block';
import type { Members } from './space-shanghai-tower-members';

// Straight, individually batched strokes for small engraved captions. The
// same short outlines keep the large cinema panel readable from far away.
const letters = {
  A: [[[-.81, -1], [0, 1], [.81, -1]], [[-.53, -.344], [.53, -.344]]],
  C: [[[.68, 1], [-.68, 1], [-.68, -1], [.68, -1]]],
  D: [[[-.69, -1], [-.69, 1], [.323, 1], [.738, .543], [.738, -.543], [.323, -1], [-.69, -1]]],
  E: [[[.68, 1], [-.68, 1], [-.68, -1], [.68, -1]], [[-.68, 0], [.473, 0]]],
  F: [[[-.688, -1], [-.688, 1], [.711, 1]], [[-.687, .046], [.437, .046]]],
  G: [[[.689, .619], [.361, 1], [-.436, 1], [-.713, .613], [-.713, -.624],
    [-.398, -1], [.339, -1], [.702, -.594], [.702, -.081], [.053, -.081]]],
  H: [[[-.71, -1], [-.71, 1]], [[.71, -1], [.71, 1]], [[-.71, 0], [.71, 0]]],
  I: [[[0, -1], [0, 1]], [[-.517, -1], [.517, -1]], [[-.517, 1], [.517, 1]]],
  J: [[[.471, 1], [.471, -.694], [.273, -1], [-.411, -1], [-.696, -.738]]],
  K: [[[-.712, 1], [-.712, -1]], [[.706, 1], [-.712, -.242]], [[-.135, .256], [.757, -1]]],
  L: [[[-.73, 1], [-.73, -1], [.73, -1]]],
  M: [[[-.81, -1], [-.81, 1], [0, -.42], [.81, 1], [.81, -1]]],
  N: [[[-.71, -1], [-.71, 1], [.71, -1], [.71, 1]]],
  O: [[[-.397, 1], [.397, 1], [.746, .646], [.746, -.646], [.397, -1],
    [-.397, -1], [-.746, -.646], [-.746, .646], [-.397, 1]]],
  P: [[[-.68, -1], [-.68, 1], [.461, 1], [.688, .731], [.688, .307], [.372, .058], [-.68, .058]]],
  S: [[[.687, .773], [.457, 1], [-.423, 1], [-.666, .746], [-.666, .419],
    [-.427, .161], [.419, -.101], [.667, -.343], [.667, -.739], [.434, -1], [-.41, -1], [-.678, -.773]]],
  T: [[[-.729, 1], [.729, 1]], [[0, 1], [0, -1]]],
  U: [[[-.687, 1], [-.687, -.624], [-.38, -1], [.38, -1], [.687, -.624], [.687, 1]]],
  V: [[[-.805, 1], [0, -1], [.805, 1]]],
  X: [[[-.739, -1], [.739, 1]], [[.739, -1], [-.739, 1]]],
  Y: [[[-.817, 1], [0, .04], [.817, 1]], [[0, .04], [0, -1]]],
  Z: [[[-.721, 1], [.714, 1], [-.721, -1], [.714, -1]]],
  ' ': [],
} satisfies Record<string, Plan[]>;

type Legend = 'LANXIN' | 'CINEMA' | 'CHINA POST' | 'JI HOTEL' | 'HOTEL' | 'KETING' | 'LUJIAZUI'
  | 'FINANCIAL CITY' | 'NAVALE' | 'PUDONG HOTEL';

export function capitals(m: Members, f: Face, text: Legend, x: number, y: number, depth: number,
  pitch: number, scale: number, halfWeight = .109) {
  for (const [i, ch] of [...text].entries()) {
    const u = x + (i - (text.length - 1) / 2) * pitch;
    for (const line of letters[ch as keyof typeof letters]) {
      for (let j = 1; j < line.length; j++) {
        const [a, b] = line[j - 1], [c, d] = line[j];
        const w = halfWeight * scale / Math.hypot(c - a, d - b);
        const dx = (c - a) * w, dy = (d - b) * w;
        const p = u + a * scale - dx * .863, q = y + b * scale - dy * .863;
        const r = u + c * scale + dx * .863, t = y + d * scale + dy * .863;
        m.quad(f(p + dy, q - dx, depth), f(r + dy, t - dx, depth),
          f(r - dy, t + dx, depth), f(p - dy, q + dx, depth));
      }
    }
  }
}
