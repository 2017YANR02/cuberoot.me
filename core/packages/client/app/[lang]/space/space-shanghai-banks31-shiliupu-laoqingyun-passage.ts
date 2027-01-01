import { between, front, length, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import type { Members } from './space-shanghai-tower-members';
import type { Historic } from './space-shanghai-banks31-shiliupu-xiaodongmen-kit';
import { passageHead, roomsTop } from './space-shanghai-banks31-shiliupu-laoqingyun-plan';

export function numberPlate(k: Historic, f: Face, enamel: Members, digits: string, x: number, y: number) {
  const g = shift(f, x, .341);
  box(g, k.plinth, 0, y, -.058, .487, .268, .161);
  box(g, enamel, 0, y, .031, .464, .244, .037);
  for (const s of [-1, 1]) sheet(k.trim, g, y + s * .098 - .006, y + s * .098 + .005, -.211, .211, .059);
  k.sign(g, k.trim, digits, 0, y, .062, .187, .119);
}

// The upper flats are independent of the three-bay main hall.
// There is no ground wall across the old entrance at No. 63.
function portal(k: Historic, f: Face, w: number, enamel: Members) {
  const { relief, trim, pier, sash, plinth } = k;
  const y = passageHead;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .061);
    k.pavingBlock(f, pier, x, y + .361, .098, .439, .441);
    for (let i = 0; i < 6; i++) box(f, trim, x, .476 + i * .548, .163, .504, .525, .342);
    k.pavingBlock(f, plinth, x, .48, .214, .564, .44);
    for (const [h, a] of [[3.479, .554], [3.589, .605], [3.742, .661]])
      box(f, relief, x, h, .178, a, .103, .456);
    for (let j = -2; j <= 2; j++) cap(f, plinth, x + j * .09, 3.668, .376, .039, .186, .111);
  }
  box(f, relief, 0, y + .507, .109, w + .305, 1.014, .463);
  box(f, trim, 0, y + .469, .301, 2.729, .75, .198);
  box(f, pier, 0, y + .469, .394, 2.547, .602, .047);
  k.sign(f, sash, '敬老弄', 0, y + .493, .439, 1.717, .419);
  for (const s of [-1, 1]) {
    const g = shift(f, 1.846 * s, .369);
    box(g, pier, 0, y + .464, -.037, .771, .709, .194);
    for (const t of [-1, 1]) {
      relief.strut(g(t * .272, y + .188, .11), g(-t * .272, y + .734, .11), .096);
      for (const u of [-1, 1]) {
        const p = g(t * .206, y + .461 + u * .175, .075);
        trim.strut(p, g(t * .304, y + .462 + u * .16, .194), .146, 6);
      }
    }
  }
  for (const [v, h] of [[4.738, .103], [4.894, .184], [5.017, .101]])
    box(f, trim, 0, v, .143, w + .336, h, .513);
  numberPlate(k, f, enamel, '63', w / 2 - .056, 2.53);
}

export function passage(k: Historic, p: Plan, enamel: Members) {
  const [a, b, c, d] = p;
  const f = front(c, d), w = length(c, d);
  k.slab(p, passageHead + .199, roomsTop - passageHead - .199, k.pier);
  k.slab(p, roomsTop - .043, .104, k.roof);
  portal(k, f, w, enamel);
  for (const [face, width] of [[f, w], [front(a, b), length(a, b)]] as const) {
    for (const s of [-1, 1]) {
      const x = width * .219 * s;
      k.window(face, x, 5.716, 1.462, 2.126, 2, false);
      k.window(face, x, 9.283, 1.497, 2.044, 3, false);
      const g = shift(face, x, 0);
      if (face === f && s === -1) {
        sheet(k.sash, g, 9.361, 11.257, -.689, .689, .122);
        for (const t of [-1, 1]) {
          const u = t * .357;
          for (let i = 0; i < 13; i++) box(g, k.plinth, u, 9.444 + i * .144, .137, .637, .048, .057);
        }
      }
      box(g, k.trim, 0, 5.379, .062, 1.863, .479, .162);
      box(g, k.pier, 0, 5.37, .14, 1.632, .323, .063);
    }
    k.eaves(face, width, roomsTop);
    box(face, k.pier, 0, roomsTop + .283, -.082, width, .622, .297);
    box(face, k.trim, 0, roomsTop + .601, -.081, width + .137, .104, .376);
  }
  for (const face of [front(a, d), front(c, b)]) {
    box(face, k.plinth, 0, .286, .013, 9.36, .892, .131);
    box(face, k.trim, 0, .757, .026, 9.448, .083, .145);
    for (const u of [-3.017, 0, 3.017]) {
      const g = shift(face, u, .033);
      box(g, k.relief, 0, 2.155, .027, 1.848, 1.739, .093);
      sheet(k.plinth, g, 1.401, 2.917, -.809, .81, .099);
      box(g, k.trim, 0, 1.341, .088, 1.886, .129, .157);
      for (let j = -3; j <= 3; j++) cap(g, k.dark, j * .215, 2.151, .108, .027, 1.522, .043);
    }
  }
  for (let i = 0; i <= 5; i++) {
    const t = .018 + i * .192, u = between(a, d, t), v = between(b, c, t);
    const g = front(v, u), w = length(u, v);
    box(g, k.plinth, 0, passageHead + .115, -.062, w + .092, .229, .227);
    for (const s of [-1, 1]) {
      const x = s * (w / 2 + .014);
      k.pavingBlock(g, k.trim, x, passageHead + .032, -.026, .214, .253);
      box(g, k.relief, x, 3.574, -.034, .328, .293, .372);
    }
  }
}
