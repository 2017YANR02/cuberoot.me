import { planPoint, type Face, type Plan } from './space-shanghai-block';
import { box, cap, shift } from './space-shanghai-bund-bfc-kit';
import { sheet } from './space-shanghai-residential';
import { grade } from './space-shanghai-banks31-shiliupu-kit';
import { arc, bend, lobby, side, type Plaza, type Tower } from './space-shanghai-banks31-shiliupu-xinyuan-kit';

const landing = .574;
const head = 4.077;

function revolvingDoor(k: Plaza, f: Face) {
  const { dark, frame, warm } = k;
  const pane = k.clear();
  const p = (j: number, r: number, y: number) => f(r * Math.cos(j * Math.PI / 16), y, r * Math.sin(j * Math.PI / 16));
  for (let i = 0; i < 32; i++) {
    const a = p(i, 1.692, head), b = p(i + 1, 1.692, head);
    frame.quad(a, p(i, 1.692, head + .365), p(i + 1, 1.692, head + .365), b);
    dark.triangle(f(0, head), a, b);
    if (i < 4 || i > 27 || (i >= 12 && i < 20)) {
      pane.quad(p(i, 1.681, landing), a, b, p(i + 1, 1.681, landing));
      frame.strut(p(i, 1.671, landing + .068), p(i + 1, 1.671, landing + .068), .104);
    }
    if (i % 4 === 0 && i % 8 === 4) frame.strut(p(i, 1.681, landing), a, .079, 6);
    warm.strut(p(i, 1.379, head - .046), p(i + 1, 1.379, head - .046), .059);
  }
  frame.strut(f(0, landing), f(0, head), .171, 8);
  for (let i = 0; i < 4; i++) {
    const blade = shift(f, 0, 0, i * Math.PI / 2 + .467);
    sheet(pane, blade, landing + .096, head - .061, .071, 1.598, 0);
    box(blade, frame, 1.597, (landing + head) / 2, 0, .059, head - landing, .079);
    for (const y of [landing + .112, landing + 1.11, head - .072])
      box(blade, frame, .842, y, 0, 1.562, .046, .071);
  }
}

function doorway(k: Plaza, f: Face, w: number) {
  const { pier, frame, lobby: pane, warm } = k;
  for (let i = 0; i < 3; i++) {
    const y = landing - i * .111;
    k.pavingBlock(f, pier, 0, y, .35 + .174 * i, w + 2.376 + i * .346, 6.268 + i * .348);
    box(f, frame, 0, y - .046, 3.49 + i * .348, w + 2.262 + i * .346, .053, .043);
  }
  sheet(pane, f, landing, head, -w / 2, w / 2, -2.147, 0, 0, 5, 1);
  for (const s of [-1, 1]) {
    const a = shift(f, s * (w / 2 - 1.232), .485);
    sheet(pane, a, landing, head, -1.137, 1.137, .092, 0, 0, 2, 1);
    for (const x of [-1.128, 0, 1.128]) box(a, frame, x, (landing + head) / 2, .141, .098, head - landing, .125);
    for (const x of [-.143, .143]) frame.strut(a(x, landing + .643, .296), a(x, landing + 1.873, .296), .057, 6);
    const u = s * (w / 2 - 2.441);
    box(f, pier, u, (head + landing) / 2, -.873, .292, head - landing, 3.217);
    box(f, warm, u, 2.132, .746, .064, 1.487, .08);
  }
  revolvingDoor(k, shift(f, 0, .17));
  box(f, frame, 0, head + .351, -.135, w + .122, .243, 4.771);
}

function canopy(k: Plaza, f: Face, width: number) {
  const { frame, warm, dark } = k;
  const pane = k.clear();
  const count = 18, y = 4.715;
  const node = (j: number, out: number, h = 0) => {
    const p = 2 * j / count - 1;
    return f(p * width / 2, y + h + out * .019, out + 1.668 * (1 - p * p));
  };
  for (let j = 0; j <= count; j++) {
    frame.strut(node(j, -.971), node(j, 2.022), .136, 4, .204);
    if (j === count) break;
    pane.quad(node(j, -.813, .108), node(j, 1.966, .108), node(j + 1, 1.966, .108), node(j + 1, -.813, .108));
    frame.strut(node(j, 2.06), node(j + 1, 2.06), .213, 8);
    dark.strut(node(j, .848), node(j + 1, .848), .075);
    warm.strut(node(j, 1.783, -.119), node(j + 1, 1.783, -.119), .064);
  }
}

// Return the glazing around the opening. Clear the revolving leaves
// completely before the second door plane at the back of the vestibule.
export function towerDoor(k: Plaza, t: Tower) {
  const { pier, bronze, frame, lobby: glass } = k;
  const shell: Plan = [], curb: Plan = [];
  for (const i of [0, 3, 2, 1]) {
    const { f, w, long } = side(t, i);
    const n = long ? 8 : 6, rise = long ? 1.292 : .915;
    const inside = arc(shift(f, 0, -.337), w - .674, rise, n);
    if (i === 0) {
      shell.push(...inside.slice(0, 3), planPoint(f, -w / 6, -2.484), planPoint(f, w / 6, -2.484),
        ...inside.slice(4, -1));
      doorway(k, f, w / 3);
      canopy(k, f, w - .842);
    } else shell.push(...inside.slice(0, -1));
    const outer = arc(f, w, rise, n);
    curb.push(...outer.slice(0, -1));
    bend(outer, (face, span, j) => {
      const portal = i === 0 && (j === 2 || j === 3), half = span / 2;
      const lo = portal ? head + .213 : grade;
      sheet(glass, face, lo, lobby, -half, half, .029, 0, 0, 3, 2);
      if (!portal) {
        box(face, pier, 0, .457, .11, span, .467, .31);
        box(face, bronze, 0, head, .072, span, .182, .17);
      }
      if (i !== 0 || j !== 3) {
        cap(face, pier, -half, (lobby + grade) / 2, .094, .836, lobby - grade, .745);
        cap(face, bronze, -half, (lobby + grade) / 2, .491, .123, lobby - grade, .064);
      }
      for (const dx of [-1, 1])
        cap(face, frame, dx * span / 6, (lobby + lo) / 2, .089, .084, lobby - lo, .136);
      if (i === 0 && j === 4) {
        box(face, bronze, -half, 2.278, .556, .811, .696, .12);
        k.sign(face, k.warm, t.east ? '268' : '318', -half, 2.27, .641, .649, .308);
      }
    });
  }
  k.foundation(curb, .253, pier);
  k.slab(shell, 0, lobby - .16, k.dark);
}
